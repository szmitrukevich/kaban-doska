import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localAssignee } from './api-data.ts';
import { sendDailyDigest } from './daily-digest.ts';
import { openPlannerStore } from './db.ts';
import { startScheduler } from './schedule.ts';
import { readTelegramSettings, telegramTextLimit } from './telegram.ts';

const date = '2026-12-02';
const settings = { token: '123:example', chatId: '456' };
const task = {
  id: 'today', title: 'На сегодня', description: '', priority: 'major', status: 'new',
  board: 'current', dueDate: date, assignee: localAssignee, assignees: [localAssignee],
  subtasks: [],
} satisfies Parameters<ReturnType<typeof openPlannerStore>['tasks']['insert']>[0];

function captureMessage() {
  const messages: { chat_id: string; text: string }[] = [];
  const request: typeof fetch = async (url, init) => {
    assert.equal(url, 'https://api.telegram.org/bot123:example/sendMessage');
    assert.equal(init?.method, 'POST');
    messages.push(JSON.parse(String(init?.body)));
    return Response.json({ ok: true });
  };
  return { request, messages };
}

test('08:00 Moscow sends one personal digest with three sections', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: new Date('2026-12-02T04:59:59.900Z') });
  const store = openPlannerStore(':memory:');
  t.after(() => store.close());
  const other = { id: 'other', name: 'Другой' };
  store.tasks.insert(task);
  store.tasks.insert({ ...task, id: 'late-minor', title: 'Давно просрочена', priority: 'minor', dueDate: '2026-11-30' });
  store.tasks.insert({
    ...task, id: 'late-blocker', title: 'Срочная', priority: 'blocker', dueDate: '2026-12-01',
    assignees: [other, localAssignee], assignee: other, status: 'in-progress',
    subtasks: [{ id: 'one', title: 'Первая', done: true }, { id: 'two', title: 'Вторая', done: false }],
  });
  store.tasks.insert({ ...task, id: 'no-due', title: 'Без срока', dueDate: null });
  store.tasks.insert({ ...task, id: 'late', title: 'Пропущенная регулярная', board: 'recurring', dueDate: '2026-12-01' });
  store.tasks.insert({ ...task, id: 'done', title: 'Выполненная', status: 'done' });
  store.tasks.insert({ ...task, id: 'unassigned', title: 'Неназначенная', assignee: null, assignees: [] });
  store.tasks.insert({ ...task, id: 'other', title: 'Чужая', assignee: other, assignees: [other] });
  store.tasks.insert({ ...task, id: 'future', title: 'Будущая', dueDate: '2026-12-03' });
  store.expenses.insert({ id: 'today', title: 'Интернет', rubles: 2500, date });
  store.expenses.insert({ id: 'today-2', title: 'Подписка', rubles: 100, date });
  store.expenses.insert({ id: 'yesterday', title: 'Транспорт', rubles: 500, date: '2026-12-01' });
  store.expenses.insert({ id: 'tomorrow', title: 'Аренда', rubles: 10000, date: '2026-12-03' });

  const { request, messages } = captureMessage();
  const errors: unknown[] = [];
  let delivery: Promise<void> | undefined;
  const stop = startScheduler((day) => {
    delivery = sendDailyDigest(store, settings, day, request);
    return delivery;
  }, (error) => errors.push(error), 8);
  t.after(stop);
  t.mock.timers.tick(99);
  assert.equal(messages.length, 0);
  t.mock.timers.tick(1);
  await delivery;
  await sendDailyDigest(store, settings, date, request);
  assert.deepEqual(errors, []);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].chat_id, '456');
  assert.equal(messages[0].text.replace(/\u00a0/g, ' '), [
    'План на 02.12.2026',
    [
      'Текущие',
      '🔴 Срочная — Блокер · просрочена (01.12.2026) · подзадачи 1 из 2',
      '🔴 Давно просрочена — Минор · просрочена (30.11.2026)',
      '• На сегодня — Мажор · сегодня',
      '• Без срока — Мажор · без срока',
    ].join('\n'),
    'Регулярные\n🔴 Пропущенная регулярная — Мажор · просрочена (01.12.2026)',
    'Запланированные траты\n• Интернет — 2 500 ₽\n• Подписка — 100 ₽\nИтого за день — 2 600 ₽',
  ].join('\n\n'));
});

test('empty sections are included and a failed send uses up the daily attempt', async (t) => {
  const store = openPlannerStore(':memory:');
  t.after(() => store.close());
  const { request, messages } = captureMessage();
  const failed: typeof fetch = async (url) => { throw new Error(String(url)); };
  await assert.rejects(sendDailyDigest(store, settings, date, failed), {
    message: 'Подтверждение доставки Telegram не получено. Повтор пропущен.',
  });
  await sendDailyDigest(store, settings, date, request);
  await sendDailyDigest(store, settings, '2026-12-03', request);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, [
    'План на 03.12.2026', 'Текущие\nНет задач', 'Регулярные\nНет задач',
    'Запланированные траты\nНет задач\nИтого за день — 0\u00a0₽',
  ].join('\n\n'));
});

test('a long digest preserves every section and fits in a single message', async (t) => {
  const store = openPlannerStore(':memory:');
  t.after(() => store.close());
  for (let index = 0; index < 60; index += 1) {
    store.tasks.insert({ ...task, id: String(index), title: '🍎'.repeat(60), dueDate: '2026-12-01' });
    store.expenses.insert({ id: String(index), title: 'Расход '.repeat(17), rubles: 100, date });
  }
  const { request, messages } = captureMessage();
  await sendDailyDigest(store, settings, date, request);
  assert.equal(messages.length, 1);
  const [{ text }] = messages;
  assert.ok(text.length <= telegramTextLimit);
  const [currentSection, recurringSection, expenseSection] = text.split('\n\n').slice(1);
  const included = currentSection.split('\n').filter((line) => line.startsWith('🔴 ')).length;
  assert.ok(included > 0);
  assert.ok(currentSection.includes(`… Ещё ${60 - included} в планере`));
  assert.equal(recurringSection, 'Регулярные\nНет задач');
  assert.match(expenseSection, /^Запланированные траты\n/);
  assert.match(expenseSection, /Ещё \d+ в планере\nИтого за день — 6\u00a0000\u00a0₽$/);
});

test('Telegram settings require a token and a private chat ID together', () => {
  assert.equal(readTelegramSettings({}), undefined);
  assert.throws(() => readTelegramSettings({ TELEGRAM_BOT_TOKEN: settings.token }), /TELEGRAM_CHAT_ID/);
  assert.throws(() => readTelegramSettings({ TELEGRAM_CHAT_ID: settings.chatId }), /TELEGRAM_BOT_TOKEN/);
  assert.throws(() => readTelegramSettings({
    TELEGRAM_BOT_TOKEN: settings.token, TELEGRAM_CHAT_ID: '-456',
  }), /TELEGRAM_CHAT_ID/);
  assert.deepEqual(readTelegramSettings({
    TELEGRAM_BOT_TOKEN: settings.token, TELEGRAM_CHAT_ID: settings.chatId,
  }), { token: settings.token, members: [{ chatId: settings.chatId, assigneeId: localAssignee.id }] });
});
