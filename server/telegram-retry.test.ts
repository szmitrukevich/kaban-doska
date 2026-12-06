import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { sendDailyDigest } from './daily-digest.ts';
import { openPlannerStore } from './db.ts';

const settings = { token: '123:example', chatId: '456' };
const date = '2026-12-02';

for (const { status, retryAfter, wait } of [
  { status: 503, retryAfter: undefined, wait: 300_000 },
  { status: 429, retryAfter: 17, wait: 17_000 },
]) {
  test(`an explicit Telegram ${status} triggers one retry after ${wait} ms`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const store = openPlannerStore(':memory:');
    t.after(() => store.close());
    const bodies: string[] = [];
    const request: typeof fetch = async (_url, init) => {
      bodies.push(String(init?.body));
      return Response.json({ ok: false, error_code: status, parameters: { retry_after: retryAfter } }, { status });
    };

    const delivery = assert.rejects(sendDailyDigest(store, settings, date, request), /Telegram отклонил запрос/);
    await setImmediate();
    assert.equal(bodies.length, 1);
    await sendDailyDigest(store, settings, date, request);
    t.mock.timers.tick(wait - 1);
    assert.equal(bodies.length, 1);
    t.mock.timers.tick(1);
    await delivery;
    assert.deepEqual(bodies, [bodies[0], bodies[0]]);
  });
}

test('an unconfirmed gateway response and a permanent rejection are never retried', async (t) => {
  const store = openPlannerStore(':memory:');
  t.after(() => store.close());
  const gateway: typeof fetch = async () => new Response('Bad Gateway', { status: 502 });
  const forbidden: typeof fetch = async () => Response.json({ ok: false, error_code: 403 }, { status: 403 });
  await assert.rejects(sendDailyDigest(store, settings, date, gateway), /Подтверждение доставки Telegram не получено/);
  await assert.rejects(sendDailyDigest(store, settings, '2026-12-03', forbidden), /код 403/);
});
