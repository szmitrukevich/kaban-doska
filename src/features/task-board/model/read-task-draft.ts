import { isCalendarDate } from '@contracts/calendar';
import { isTaskStatus } from '@contracts/task';
import type { TaskCreateDraft } from '@contracts/task';
import { readSubtasks, readTaskDetails, taskDetailReaders } from '@/entities/task';
import { FieldValidationError } from '@/shared/lib';
import type { TaskDetailsEdit } from './task-edit.ts';

function readDueDate(form: FormData) {
  const dueDate = form.get('dueDate') || null;

  if (dueDate !== null && !isCalendarDate(dueDate)) throw new FieldValidationError('dueDate', 'Укажите корректный срок.');

  return dueDate;
}

function readStatus(form: FormData) {
  const status = form.get('status');
  if (!isTaskStatus(status)) throw new FieldValidationError('status', 'Выберите статус задачи.');
  return status;
}

export function readTaskCreateDraft(form: FormData): TaskCreateDraft {
  return { ...readTaskDetails(form), dueDate: readDueDate(form), subtasks: readSubtasks(form) };
}

export function readTaskField(form: FormData, name: string): TaskDetailsEdit | undefined {
  switch (name) {
    case 'title': return { kind: 'field', field: 'title', value: taskDetailReaders.title(form) };
    case 'description': return { kind: 'field', field: 'description', value: taskDetailReaders.description(form) };
    case 'priority': return { kind: 'field', field: 'priority', value: taskDetailReaders.priority(form) };
    case 'assigneeId': return { kind: 'field', field: 'assigneeIds', value: taskDetailReaders.assigneeIds(form) };
    case 'dueDate': return { kind: 'field', field: 'dueDate', value: readDueDate(form) };
    case 'status': return { kind: 'field', field: 'status', value: readStatus(form) };
  }
}
