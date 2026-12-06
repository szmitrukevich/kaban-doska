import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Assignee, Task } from '../contracts/task.ts';
import { sendDailyDigests } from './daily-digest.ts';
import { openPlannerStore } from './db.ts';
import { readTelegramSettings } from './telegram.ts';

const date = '2026-12-06';
const env = { TELEGRAM_BOT_TOKEN: '123:fake-test-token', TELEGRAM_CHAT_IDS: '456, 457' };
const first: Assignee = { id: 'telegram:456', name: 'Первый' };
const second: Assignee = { id: 'telegram:457', name: 'Второй' };
const base: Task = {
  id: 'task', title: 'Задача', description: '', status: 'new', priority: 'major',
  dueDate: date, subtasks: [], assignee: first, assignees: [first],
};

test('Telegram team config requires unique private chat IDs and preserves an explicitly configured legacy member', () => {
  assert.deepEqual(readTelegramSettings(env)?.members, [
    { chatId: '456', assigneeId: first.id }, { chatId: '457', assigneeId: second.id },
  ]);
  assert.deepEqual(readTelegramSettings({ ...env, TELEGRAM_CHAT_ID: '457' })?.members, [
    { chatId: '456', assigneeId: first.id }, { chatId: '457', assigneeId: 'local-user' },
  ]);
  assert.throws(() => readTelegramSettings({ ...env, TELEGRAM_CHAT_ID: '458' }), /должен входить/);
  for (const list of ['456, 456', '456,', '456, -457', '456, abc']) {
    assert.throws(() => readTelegramSettings({ ...env, TELEGRAM_CHAT_IDS: list }), /TELEGRAM_CHAT_IDS/);
  }
});

test('each member receives their own tasks plus shared tasks and expenses once per date', async (t) => {
  const store = openPlannerStore(':memory:');
  t.after(() => store.close());
  const config = readTelegramSettings(env);
  assert.ok(config);
  store.tasks.insert({ ...base, board: 'current', title: 'Только первому' });
  store.tasks.insert({
    ...base, id: 'two', board: 'recurring', title: 'Только второму', assignee: second, assignees: [second],
  });
  store.tasks.insert({ ...base, id: 'both', board: 'current', title: 'Общая задача', assignees: [first, second] });
  store.tasks.insert({ ...base, id: 'none', board: 'current', title: 'Без назначения', assignee: null, assignees: [] });
  store.expenses.insert({ id: 'expense', title: 'Общая трата', rubles: 250, date });
  const sent = new Map<string, string>();
  const failures: string[] = [];
  const request: typeof fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body)) as { chat_id: string; text: string };
    assert.ok(!sent.has(body.chat_id));
    sent.set(body.chat_id, body.text);
    return body.chat_id === '456'
      ? Response.json({ ok: false, error_code: 403 }, { status: 403 })
      : Response.json({ ok: true });
  };
  const onError = (_error: unknown, chatId: string) => { failures.push(chatId); };
  await sendDailyDigests(store, config, date, onError, request);
  await sendDailyDigests(store, config, date, onError, request);
  assert.deepEqual(failures, ['456']);
  const messageOne = sent.get('456') ?? '';
  const messageTwo = sent.get('457') ?? '';
  assert.match(messageOne, /Только первому/);
  assert.match(messageTwo, /Только второму/);
  assert.doesNotMatch(messageOne, /Только второму/);
  assert.doesNotMatch(messageTwo, /Только первому/);
  for (const message of [messageOne, messageTwo]) {
    assert.match(message, /Общая задача/);
    assert.match(message, /Общая трата/);
    assert.doesNotMatch(message, /Без назначения/);
  }
});
