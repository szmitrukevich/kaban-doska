import { isCalendarDate } from '../contracts/calendar.ts';
import type { Assignee, Subtask, TaskAssignments } from '../contracts/task.ts';
import type { PlannerStore } from './db.ts';

export const localAssignee: Assignee = { id: 'local-user', name: 'Локальный пользователь' };
export type AssignmentFields = { assigneeIds?: string[]; assigneeId?: string | null };

export function apiError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode });
}

export function listAssignees(store: PlannerStore) {
  const people = new Map<string, Assignee>();
  for (const { assignees } of [...store.tasks.list(), ...store.rules.list()]) {
    for (const assignee of assignees) people.set(assignee.id, assignee);
  }
  people.set(localAssignee.id, localAssignee);
  return Array.from(people.values()).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

export function resolveAssignments(
  store: PlannerStore, { assigneeIds, assigneeId }: AssignmentFields, current: Assignee[] = [],
): TaskAssignments {
  if (assigneeIds !== undefined && assigneeId !== undefined) throw apiError(400, 'Укажите исполнителей одним способом.');
  const ids = assigneeIds ?? (assigneeId === undefined ? undefined : assigneeId === null ? [] : [assigneeId]);
  const available = ids?.length ? new Map(listAssignees(store).map((person) => [person.id, person])) : undefined;
  const assignees = ids?.map((id) => {
    const person = available?.get(id);
    if (!person) throw apiError(400, 'Выберите доступных исполнителей.');
    return person;
  }) ?? current;
  return { assignees, assignee: assignees[0] ?? null };
}

export function normalizeSubtasks(items: Subtask[]) {
  if (new Set(items.map(({ id }) => id)).size !== items.length) {
    throw apiError(400, 'Идентификаторы подзадач должны быть уникальными.');
  }
  return items.map((item) => ({ ...item, title: item.title.trim() }));
}

export function validateDate(date: string) {
  if (!isCalendarDate(date)) throw apiError(400, 'Укажите существующую календарную дату.');
  return date;
}
