export const boards = ['current', 'recurring'] as const;
export const taskStatusValues = ['new', 'in-progress', 'done'] as const;
export const priorityValues = ['blocker', 'critical', 'major', 'minor'] as const;
export const priorityLabels = {
  blocker: 'Блокер', critical: 'Критический', major: 'Мажор', minor: 'Минор',
} as const;
export const defaultPriority = 'major';
export const taskTitleLimit = 120;
export const taskDescriptionLimit = 700;

export type Board = (typeof boards)[number];
export type TaskStatus = (typeof taskStatusValues)[number];
export type Priority = (typeof priorityValues)[number];
export type Assignee = { id: string; name: string };
export type Subtask = { id: string; title: string; done: boolean };
export type TaskAssignments = { assignees: Assignee[]; assignee: Assignee | null };

export type TaskDetails = {
  title: string;
  description: string;
  priority: Priority;
  assigneeIds: string[];
};

export type TaskCreateDraft = TaskDetails & { dueDate: string | null; subtasks: Subtask[] };
export type TaskDraft = TaskCreateDraft & { status: TaskStatus };
export type Task = Omit<TaskDraft, 'assigneeIds'> & TaskAssignments & { id: string };

export function subtaskProgress(items: readonly Subtask[]) {
  return `${items.filter(({ done }) => done).length} из ${items.length}`;
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return taskStatusValues.some((status) => status === value);
}
