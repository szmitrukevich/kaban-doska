import type { Assignee, Subtask, Task, TaskDraft } from '../../../../contracts/task.ts';

type EditableFields = Omit<TaskDraft, 'subtasks'>;
export type TaskDetailsEdit = {
  [Field in keyof EditableFields]: { kind: 'field'; field: Field; value: EditableFields[Field] };
}[keyof EditableFields];

type SubtaskEdit =
  | { kind: 'subtask-title'; subtaskId: string; title: string }
  | { kind: 'subtask-done'; subtaskId: string; done: boolean }
  | { kind: 'subtask-remove'; subtaskId: string };

export type TaskEdit = TaskDetailsEdit | SubtaskEdit;

export function taskEditKey(edit: TaskEdit) {
  return edit.kind === 'field' ? edit.field : `${edit.kind}:${edit.subtaskId}`;
}

function editSubtasks(subtasks: Subtask[], edit: SubtaskEdit) {
  const index = subtasks.findIndex(({ id }) => id === edit.subtaskId);
  if (index === -1) {
    return edit.kind === 'subtask-title'
      ? [...subtasks, { id: edit.subtaskId, title: edit.title, done: false }]
      : subtasks;
  }
  if (edit.kind === 'subtask-remove') return subtasks.filter(({ id }) => id !== edit.subtaskId);

  const current = subtasks[index];
  if (edit.kind === 'subtask-done') {
    return current.done === edit.done ? subtasks : subtasks.with(index, { ...current, done: edit.done });
  }
  return current.title === edit.title ? subtasks : subtasks.with(index, { ...current, title: edit.title });
}

export function applyTaskEdit(task: Task, edit: TaskEdit, available: readonly Assignee[]) {
  if (edit.kind !== 'field') {
    const subtasks = editSubtasks(task.subtasks, edit);
    return subtasks === task.subtasks ? task : { ...task, subtasks };
  }
  if (edit.field === 'assigneeIds') {
    const people = new Map([...task.assignees, ...available].map((person) => [person.id, person]));
    const assignees = edit.value.flatMap((id) => {
      const person = people.get(id);
      return person ? [person] : [];
    });
    return { ...task, assignees, assignee: assignees[0] ?? null };
  }
  return task[edit.field] === edit.value ? task : { ...task, [edit.field]: edit.value };
}

export function taskEditPatch(task: Task, edit: TaskEdit): Partial<TaskDraft> | undefined {
  if (edit.kind === 'field') {
    if (edit.field === 'assigneeIds') {
      const unchanged = task.assignees.length === edit.value.length
        && task.assignees.every(({ id }, index) => id === edit.value[index]);
      return unchanged ? undefined : { assigneeIds: edit.value };
    }
    return task[edit.field] === edit.value ? undefined : { [edit.field]: edit.value };
  }
  const subtasks = editSubtasks(task.subtasks, edit);
  return subtasks === task.subtasks ? undefined : { subtasks };
}
