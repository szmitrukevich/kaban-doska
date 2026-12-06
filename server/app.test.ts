import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Expense } from '../contracts/expense.ts';
import type { Task } from '../contracts/task.ts';
import { createApp } from './app.ts';
import { openPlannerStore } from './db.ts';

const current = '/api/boards/current/tasks';

test('new database is empty, API validates tasks, and status changes persist across restarts', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'planner-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'planner.sqlite');
  const app = createApp(openPlannerStore(path));
  let task: Task;

  try {
    for (const url of [current, '/api/boards/recurring/tasks', '/api/expenses', '/api/recurring-rules']) {
      assert.deepEqual((await app.inject(url)).json(), []);
    }
    assert.deepEqual((await app.inject('/api/assignees')).json(), [{ id: 'local-user', name: 'Локальный пользователь' }]);

    for (const payload of [
      { title: 'Нет приоритета' },
      { title: ' ', priority: 'major' },
      { title: 'Задача', priority: 'normal' },
      { title: 'Задача', priority: 'major', status: 'done' },
      { title: 'Задача', priority: 'major', dueDate: '2026-02-29' },
      { title: 'Задача', priority: 'major', assigneeId: 'missing' },
    ]) {
      assert.equal((await app.inject({ method: 'POST', url: current, payload })).statusCode, 400);
    }

    const response = await app.inject({ method: 'POST', url: current, payload: {
      title: ' План ', priority: 'critical', assigneeId: 'local-user', dueDate: '2026-12-10',
    } });
    assert.equal(response.statusCode, 201);
    task = response.json<Task>();
    assert.equal(task.title, 'План');
    assert.equal(task.status, 'new');
    assert.equal(task.assignee?.name, 'Локальный пользователь');

    const moved = await app.inject({ method: 'PATCH', url: `/api/tasks/${task.id}`, payload: { status: 'done' } });
    assert.equal(moved.statusCode, 200);
    assert.deepEqual(moved.json(), { ...task, status: 'done' });
    assert.deepEqual((await app.inject('/api/boards/recurring/tasks')).json(), []);
  } finally {
    await app.close();
  }

  const reopened = createApp(openPlannerStore(path));
  try {
    assert.deepEqual((await reopened.inject(current)).json(), [{ ...task, status: 'done' }]);
    const cleared = await reopened.inject({ method: 'PATCH', url: `/api/tasks/${task.id}`,
      payload: { dueDate: null, assigneeId: null } });
    assert.equal(cleared.statusCode, 200);
    assert.equal(cleared.json<Task>().assignee, null);
    assert.equal(cleared.json<Task>().dueDate, null);
    assert.equal((await reopened.inject({ method: 'DELETE', url: `/api/tasks/${task.id}` })).statusCode, 204);
  } finally {
    await reopened.close();
  }
});

test('expenses use integer rubles and support create, edit and delete', async (t) => {
  const app = createApp(openPlannerStore(':memory:'));
  t.after(() => app.close());
  const url = '/api/expenses';
  const draft = { title: 'Интернет', rubles: 890, date: '2026-12-10' };
  for (const invalid of [890.5, '890', 0]) {
    const response = await app.inject({ method: 'POST', url, payload: { ...draft, rubles: invalid } });
    assert.equal(response.statusCode, 400);
  }
  const added = await app.inject({ method: 'POST', url, payload: draft });
  assert.equal(added.statusCode, 201);
  const saved = added.json<Expense>();
  const itemUrl = `${url}/${saved.id}`;
  const edited = await app.inject({ method: 'PUT', url: itemUrl, payload: { ...draft, rubles: 900 } });
  assert.deepEqual(edited.json(), { ...saved, rubles: 900 });
  assert.equal((await app.inject({ method: 'DELETE', url: itemUrl })).statusCode, 204);
  assert.deepEqual((await app.inject(url)).json(), []);
});

test('tasks accept multiple saved assignees and independently update checklist items', async (t) => {
  const store = openPlannerStore(':memory:');
  const app = createApp(store);
  t.after(() => app.close());
  const second = { id: 'existing', name: 'Сохранённый' };
  store.tasks.insert({
    id: 'seed', title: 'Старые данные', description: '', priority: 'minor',
    status: 'new', board: 'current', dueDate: null, assignee: second,
  } as Parameters<typeof store.tasks.insert>[0]);
  const subtasks = [
    { id: 'one', title: 'Первая', done: false },
    { id: 'two', title: 'Вторая', done: false },
  ];
  const draft = { title: 'Два исполнителя', priority: 'major', assigneeIds: ['existing', 'local-user'], subtasks };
  for (const invalid of [
    { ...draft, assigneeIds: ['existing', 'existing'] },
    { ...draft, assigneeId: 'local-user' },
    { ...draft, subtasks: [subtasks[0], { ...subtasks[1], id: 'one' }] },
  ]) {
    assert.equal((await app.inject({ method: 'POST', url: current, payload: invalid })).statusCode, 400);
  }
  const created = await app.inject({ method: 'POST', url: current, payload: draft });
  assert.equal(created.statusCode, 201);
  const task = created.json<Task>();
  assert.deepEqual(task.assignees.map(({ id }) => id), draft.assigneeIds);
  const url = `/api/tasks/${task.id}/subtasks`;
  assert.equal((await app.inject({ method: 'PATCH', url: `${url}/one`, payload: { done: true } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'PATCH', url: `${url}/missing`, payload: { done: true } })).statusCode, 404);
  const saved = store.tasks.find(task.id);
  assert.deepEqual(saved?.assignees, task.assignees);
  assert.equal(saved?.status, 'new');
  assert.deepEqual(saved?.subtasks.map(({ done }) => done), [true, false]);
});
