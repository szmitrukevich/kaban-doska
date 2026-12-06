import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RecurringRule } from '../contracts/recurring.ts';
import { createApp } from './app.ts';
import { openPlannerStore } from './db.ts';
import type { StoredRule } from './db.ts';
import { matchesSchedule, nextScheduleDate, runScheduledTasks, startScheduler } from './schedule.ts';

test('weekly schedules use ISO weekdays and monthly rules use the last valid day', () => {
  assert.equal(nextScheduleDate({ frequency: 'weekly', day: 1 }, '2026-12-02'), '2026-12-07');
  assert.equal(matchesSchedule({ frequency: 'monthly', day: 31 }, '2027-02-28'), true);
  assert.equal(matchesSchedule({ frequency: 'monthly', day: 31 }, '2028-02-29'), true);
  assert.equal(matchesSchedule({ frequency: 'monthly', day: 31 }, '2028-02-28'), false);
});

test('scheduler waits for the next Moscow midnight and skips past dates', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: new Date('2026-12-01T21:00:30.000Z') });
  const dates: string[] = [];
  const stop = startScheduler((date) => { dates.push(date); }, (error) => { throw error; });
  t.mock.timers.tick(86_369_999);
  assert.deepEqual(dates, []);
  t.mock.timers.tick(1);
  assert.deepEqual(dates, ['2026-12-03']);
  stop();
});

test('starting after 08:00 Moscow skips that morning and schedules the following day', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: new Date('2026-12-02T05:00:01Z') });
  const dates: string[] = [];
  const stop = startScheduler((date) => { dates.push(date); }, (error) => { throw error; }, 8);
  t.after(stop);
  t.mock.timers.tick(86_398_999);
  assert.deepEqual(dates, []);
  t.mock.timers.tick(1);
  assert.deepEqual(dates, ['2026-12-03']);
});

test('rules create independent occurrences on the recurring board with inherited fields', async (t) => {
  const store = openPlannerStore(':memory:');
  let now = new Date('2026-12-01T18:00:00Z');
  const app = createApp(store, () => now);
  t.after(() => app.close());
  const url = '/api/recurring-rules';
  const draft = {
    title: 'Ревью', description: 'Проверить задачи', priority: 'blocker', assigneeId: 'local-user',
    schedule: { frequency: 'daily' }, subtasks: ['Подготовить правки'],
  };
  const added = await app.inject({ method: 'POST', url, payload: draft });
  assert.equal(added.statusCode, 201);
  const rule = added.json<RecurringRule>();
  const ruleUrl = `${url}/${rule.id}`;
  assert.equal(rule.nextDate, '2026-12-02');
  assert.equal(runScheduledTasks(store, '2026-12-01'), 0);
  assert.equal(runScheduledTasks(store, '2026-12-02'), 1);
  assert.equal(runScheduledTasks(store, '2026-12-02'), 0);
  const [first] = store.tasks.list();
  assert.equal(first.status, 'new');
  assert.equal(first.board, 'recurring');
  assert.equal(first.assignee?.id, 'local-user');
  assert.deepEqual(first.assignees.map(({ id }) => id), ['local-user']);
  assert.equal(first.priority, 'blocker');
  assert.equal(first.dueDate, '2026-12-02');
  assert.deepEqual(first.subtasks.map(({ title, done }) => [title, done]), [['Подготовить правки', false]]);
  const check = await app.inject({
    method: 'PATCH', url: `/api/tasks/${first.id}/subtasks/${first.subtasks[0].id}`, payload: { done: true },
  });
  assert.equal(check.statusCode, 200);
  assert.equal(runScheduledTasks(store, '2026-12-03'), 1);
  const [checked, second] = store.tasks.list();
  assert.equal(checked.subtasks[0].done, true);
  assert.equal(checked.status, 'new');
  assert.equal(second.subtasks[0].done, false);
  assert.notEqual(second.subtasks[0].id, first.subtasks[0].id);
  assert.equal(second.dueDate, '2026-12-03');

  now = new Date('2026-12-03T10:00:00Z');
  assert.equal((await app.inject({ method: 'PATCH', url: ruleUrl,
    payload: { active: false, title: 'Другое ревью' } })).json<RecurringRule>().nextDate, null);
  assert.equal(runScheduledTasks(store, '2026-12-04'), 0);
  assert.equal((await app.inject({ method: 'PATCH', url: ruleUrl,
    payload: { active: true } })).json<RecurringRule>().nextDate, '2026-12-04');
  assert.equal(runScheduledTasks(store, '2026-12-04'), 1);
  assert.deepEqual(store.tasks.list().map(({ title }) => title), ['Ревью', 'Ревью', 'Другое ревью']);

  const third = store.tasks.list()[2];
  assert.equal(store.tasks.remove(third.id), true);
  assert.equal(runScheduledTasks(store, '2026-12-04'), 0);
  assert.equal((await app.inject({ method: 'DELETE', url: ruleUrl })).statusCode, 204);
  assert.equal(store.tasks.list().length, 2);
  assert.equal(runScheduledTasks(store, '2026-12-05'), 0);
});

test('stored rules from the previous version also use the date of the current run', async (t) => {
  const store = openPlannerStore(':memory:');
  const app = createApp(store, () => new Date('2026-12-01T18:00:00Z'));
  t.after(() => app.close());

  const legacyRule = {
    id: 'legacy', title: 'Полить растения', description: '', priority: 'major' as const,
    assignee: { id: 'old', name: 'Сохранённый' }, active: true,
    schedule: { frequency: 'daily' as const }, startsOn: '2026-12-02',
    dueAfterDays: 5,
  };
  store.rules.insert(legacyRule as unknown as StoredRule);
  const rule = (await app.inject('/api/recurring-rules')).json<Record<string, unknown>[]>()[0];
  assert.equal('dueAfterDays' in rule, false);
  assert.equal(runScheduledTasks(store, '2026-12-02'), 1);
  assert.equal(store.tasks.list()[0].dueDate, '2026-12-02');
  assert.deepEqual(store.tasks.list()[0].assignees, [legacyRule.assignee]);
  assert.deepEqual(store.tasks.list()[0].subtasks, []);
});
