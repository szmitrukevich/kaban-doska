import timers from 'node:timers/promises';
import { formatRubles } from '../contracts/expense.ts';
import { priorityLabels, priorityValues, subtaskProgress } from '../contracts/task.ts';
import type { Board, Task } from '../contracts/task.ts';
import { localAssignee } from './api-data.ts';
import type { PlannerStore } from './db.ts';
import { sendTelegramMessage, TelegramDeliveryError, telegramTextLimit } from './telegram.ts';
import type { TelegramRecipient, TelegramSettings } from './telegram.ts';

function displayDate(date: string) {
  return date.split('-').reverse().join('.');
}

function singleLineTitle(title: string) {
  return title.replace(/\s+/gu, ' ');
}

function formatTask({ title, priority, dueDate, subtasks }: Task, date: string) {
  const marker = dueDate && dueDate < date ? '🔴' : '•';
  const due = !dueDate ? 'без срока' : dueDate === date ? 'сегодня' : `просрочена (${displayDate(dueDate)})`;
  const progress = subtasks.length ? ` · подзадачи ${subtaskProgress(subtasks)}` : '';
  return `${marker} ${singleLineTitle(title)} — ${priorityLabels[priority]} · ${due}${progress}`;
}

function dueGroup(task: Task, date: string) {
  if (!task.dueDate) return 2;
  return task.dueDate < date ? 0 : 1;
}

type DigestSection = { title: string; items: readonly string[]; footer?: string };

function formatSection({ title, items, footer }: DigestSection, maxLength = Infinity) {
  const lines = [title];
  if (!items.length) lines.push('Нет задач');
  let length = title.length;
  const footerLength = footer ? footer.length + 1 : 0;
  for (const [index, line] of items.entries()) {
    const remaining = items.length - index;
    const overflow = `… Ещё ${remaining} в планере`;
    const reserved = remaining > 1 ? overflow.length + 1 : 0;
    if (length + 1 + line.length + reserved + footerLength > maxLength) {
      lines.push(overflow);
      break;
    }
    lines.push(line);
    length += 1 + line.length;
  }
  if (footer) lines.push(footer);
  return lines.join('\n');
}

function buildDigest(store: PlannerStore, date: string, assigneeId: string) {
  const tasks: Record<Board, Task[]> = { current: [], recurring: [] };
  for (const task of store.tasks.list()) {
    if ((task.status !== 'new' && task.status !== 'in-progress') || (task.dueDate && task.dueDate > date)
      || !task.assignees.some(({ id }) => id === assigneeId)) {
      continue;
    }
    tasks[task.board].push(task);
  }

  const taskLines = (board: Board) => tasks[board]
    .sort((a, b) => dueGroup(a, date) - dueGroup(b, date)
      || priorityValues.indexOf(a.priority) - priorityValues.indexOf(b.priority))
    .map((task) => formatTask(task, date));
  const expenses = store.expenses.list().filter((expense) => expense.date === date);
  const total = expenses.reduce((sum, { rubles }) => sum + rubles, 0);
  const sections: DigestSection[] = [
    { title: 'Текущие', items: taskLines('current') },
    { title: 'Регулярные', items: taskLines('recurring') },
    {
      title: 'Запланированные траты',
      items: expenses.map(({ title, rubles }) => `• ${singleLineTitle(title)} — ${formatRubles(rubles)}`),
      footer: `Итого за день — ${formatRubles(total)}`,
    },
  ];
  const header = `План на ${displayDate(date)}`;
  const full = [header, ...sections.map((section) => formatSection(section))].join('\n\n');
  if (full.length <= telegramTextLimit) return full;

  const sectionLimit = Math.floor((telegramTextLimit - header.length - 2 * sections.length) / sections.length);
  return [header, ...sections.map((section) => formatSection(section, sectionLimit))].join('\n\n');
}

export async function sendDailyDigest(
  store: PlannerStore, settings: TelegramRecipient & { assigneeId?: string }, date: string,
  request = fetch, signal?: AbortSignal,
) {
  const text = buildDigest(store, date, settings.assigneeId ?? localAssignee.id);
  if (!store.claimDigestAttempt(settings.chatId, date)) return;
  try {
    await sendTelegramMessage(settings, text, request);
  } catch (error) {
    if (!(error instanceof TelegramDeliveryError) || error.retryInSeconds === undefined) throw error;
    const delay = error.retryInSeconds * 1000;
    // Node would run an overflowing timer immediately, before Telegram allows another request.
    if (delay > 2_147_483_647) throw error;
    await timers.setTimeout(delay, undefined, { signal, ref: false }).catch((failure) => {
      if (!signal?.aborted) throw failure;
    });
    if (!signal?.aborted) await sendTelegramMessage(settings, text, request);
  }
}

export async function sendDailyDigests(
  store: PlannerStore, { token, members }: TelegramSettings, date: string,
  onError: (error: unknown, chatId: string) => void, request = fetch, signal?: AbortSignal,
) {
  await Promise.all(members.map(({ chatId, assigneeId }) =>
    sendDailyDigest(store, { token, chatId, assigneeId }, date, request, signal)
      .catch((error) => onError(error, chatId))));
}
