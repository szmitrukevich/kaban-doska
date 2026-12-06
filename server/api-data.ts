import { isCalendarDate } from '../contracts/calendar.ts';
import type { Assignee, Subtask, TaskAssignments } from '../contracts/task.ts';
import type { PlannerStore } from './db.ts';

export const localAssignee: Assignee = { id: 'local-user', name: 'Локальный пользователь' };
export type AssignmentFields = { assigneeIds?: string[]; assigneeId?: string | null };

export function apiError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode });
}

export function createAssigneeDirectory(store: PlannerStore, members = () => [localAssignee]) {
  function list() {
    const people = new Map<string, Assignee>();
    for (const { assignees } of [...store.tasks.list(), ...store.rules.list()]) {
      for (const assignee of assignees) people.set(assignee.id, assignee);
    }
    for (const assignee of members()) people.set(assignee.id, assignee);
    return Array.from(people.values()).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  function resolve({ assigneeIds, assigneeId }: AssignmentFields, current: Assignee[] = []): TaskAssignments {
    if (assigneeIds !== undefined && assigneeId !== undefined) throw apiError(400, 'Укажите исполнителей одним способом.');
    const ids = assigneeIds ?? (assigneeId === undefined ? undefined : assigneeId === null ? [] : [assigneeId]);
    if (!ids) return { assignees: current, assignee: current[0] ?? null };
    const available = new Map(ids.length ? list().map((person) => [person.id, person]) : []);
    const assignees = ids.map((id) => {
      const person = available.get(id);
      if (!person) throw apiError(400, 'Выберите доступных исполнителей.');
      return person;
    });
    return { assignees, assignee: assignees[0] ?? null };
  }

  return { list, resolve };
}

export type AssigneeDirectory = ReturnType<typeof createAssigneeDirectory>;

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
