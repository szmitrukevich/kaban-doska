import { addDays } from '../../../../contracts/calendar.ts';
import { priorityValues } from '../../../../contracts/task.ts';
import type { Priority, Task, TaskStatus } from '../../../../contracts/task.ts';

export type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'none';
export type SortField = 'createdAt' | 'assignee' | 'priority' | 'dueDate';
export type TaskFilters = {
  assignee: string;
  priority: 'all' | Priority;
  due: DueFilter;
  sort: SortField;
  direction: 'asc' | 'desc';
};

export const initialFilters: TaskFilters = {
  assignee: 'all', priority: 'all', due: 'all', sort: 'createdAt', direction: 'asc',
};

export function isTaskOverdue(task: Task, today: string) {
  return task.status !== 'done' && task.dueDate !== null && task.dueDate < today;
}

function matchesDue(task: Task, filter: DueFilter, today: string, lastDay: string) {
  if (filter === 'all') return true;
  if (filter === 'none') return task.dueDate === null;
  if (filter === 'overdue') return isTaskOverdue(task, today);
  if (!task.dueDate) return false;
  if (filter === 'today') return task.dueDate === today;
  return task.dueDate >= today && task.dueDate <= lastDay;
}

function compareNullable(a: string | null, b: string | null, compare: (a: string, b: string) => number) {
  if (a === null) return b === null ? 0 : 1;
  return b === null ? -1 : compare(a, b);
}

function firstAssigneeName(task: Task) {
  const [name] = task.assignees.map((person) => person.name).sort((a, b) => a.localeCompare(b, 'ru'));
  return name ?? null;
}

export function groupTasks(tasks: readonly Task[], filters: TaskFilters, today: string) {
  const lastDay = addDays(today, 6);
  const groups: Record<TaskStatus, Task[]> = { new: [], 'in-progress': [], done: [] };

  for (const task of tasks) {
    if (filters.assignee === 'none' && task.assignees.length) continue;
    if (filters.assignee !== 'all' && filters.assignee !== 'none'
      && !task.assignees.some(({ id }) => id === filters.assignee)) continue;
    if (filters.priority !== 'all' && filters.priority !== task.priority) continue;
    if (!matchesDue(task, filters.due, today, lastDay)) continue;
    groups[task.status].push(task);
  }

  const direction = filters.direction === 'asc' ? 1 : -1;
  for (const group of Object.values(groups)) {
    if (filters.sort === 'createdAt' && direction === -1) group.reverse();
    if (filters.sort === 'priority') {
      group.sort((a, b) => direction * (priorityValues.indexOf(a.priority) - priorityValues.indexOf(b.priority)));
    }
    if (filters.sort === 'assignee') {
      group.sort((a, b) => compareNullable(firstAssigneeName(a), firstAssigneeName(b),
        (left, right) => direction * left.localeCompare(right, 'ru')));
    }
    if (filters.sort === 'dueDate') {
      group.sort((a, b) => compareNullable(a.dueDate, b.dueDate,
        (left, right) => direction * left.localeCompare(right)));
    }
  }
  return groups;
}
