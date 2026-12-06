import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from './app.ts';
import { openPlannerStore } from './db.ts';
import { readTelegramSettings } from './telegram.ts';

const token = '123:fake-test-token';
const telegram = readTelegramSettings({ TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_IDS: '456,457' });
const now = () => new Date('2026-12-06T09:00:00Z');
const authDate = now().getTime() / 1000;

function initData(userId: number, date = authDate) {
  const firstName = userId === 456 ? 'Анна User +' : 'Борис & =';
  const user = JSON.stringify({ id: userId, first_name: firstName, language_code: 'ru' });
  const checkString = `auth_date=${date}\nquery_id=sample\nsignature=example\nuser=${user}`;
  const key = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', key).update(checkString).digest('hex');
  return new URLSearchParams({ user, query_id: 'sample', hash, signature: 'example', auth_date: String(date) }).toString();
}

test('Telegram mode protects planner resources and writes', async (t) => {
  const store = openPlannerStore(':memory:');
  const app = createApp(store, now, { telegram, requireTelegram: true });
  t.after(() => app.close());

  for (const url of ['/api/assignees', '/api/boards/current/tasks', '/api/expenses', '/api/recurring-rules']) {
    const response = await app.inject(url);
    assert.equal(response.statusCode, 401);
    assert.equal(response.headers['cache-control'], 'no-store');
  }
  const input = {
    method: 'POST', url: '/api/boards/current/tasks',
    payload: { title: 'Общая задача', priority: 'major', assigneeIds: ['telegram:457'] },
  } as const;
  assert.equal((await app.inject(input)).statusCode, 401);
  assert.equal((await app.inject({ ...input, headers: { authorization: `tma ${initData(458)}` } })).statusCode, 403);
  assert.equal(store.telegramName('458'), undefined);
  assert.equal(store.tasks.list().length, 0);

  const accepted = await app.inject({ ...input, headers: { authorization: `tma ${initData(456)}` } });
  assert.equal(accepted.statusCode, 201);
  assert.equal(accepted.headers['cache-control'], 'no-store');
  assert.equal(store.tasks.list().length, 1);
  assert.equal(store.tasks.list()[0].assignees[0].id, 'telegram:457');
  const second = { authorization: `tma ${initData(457)}` };
  const shared = await app.inject({ url: input.url, headers: second });
  assert.equal(shared.statusCode, 200);
  assert.equal(shared.json()[0].id, accepted.json().id);
  const people = await app.inject({ url: '/api/assignees', headers: second });
  assert.deepEqual(people.json(), [
    { id: 'telegram:456', name: 'Анна User +' }, { id: 'telegram:457', name: 'Борис & =' },
  ]);
});

test('Telegram mode rejects modified, expired, future and ambiguous launch data', async (t) => {
  const app = createApp(openPlannerStore(':memory:'), now, { telegram, requireTelegram: true });
  t.after(() => app.close());

  const forged = new URLSearchParams(initData(457));
  forged.set('user', JSON.stringify({ id: 456 }));
  for (const raw of [
    forged.toString(), initData(456, authDate - 86_401), initData(456, authDate + 61),
    `${initData(456)}&user=%7B%22id%22%3A456%7D`,
  ]) {
    const response = await app.inject({ url: '/api/assignees', headers: { authorization: `tma ${raw}` } });
    assert.equal(response.statusCode, 401);
  }
});
