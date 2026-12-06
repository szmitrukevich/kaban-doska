import type { TaskAssignments, TaskDetails } from './task.ts';

export type Schedule = { frequency: 'daily' }
  | { frequency: 'weekly' | 'monthly'; day: number };

export type RecurringRuleDraft = TaskDetails & { schedule: Schedule; subtasks: string[] };

export type RecurringRule = Omit<RecurringRuleDraft, 'assigneeIds'> & TaskAssignments & {
  id: string;
  active: boolean;
  nextDate: string | null;
};
