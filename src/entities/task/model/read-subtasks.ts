import { taskTitleLimit } from '@contracts/task';
import type { Subtask } from '@contracts/task';
import { FieldValidationError } from '@/shared/lib';

export function readSubtaskTitles(form: FormData) {
  const titles = form.getAll('subtaskTitle').map((value) => String(value).trim());
  const invalidIndex = titles.findIndex((title) => !title || title.length > taskTitleLimit);
  if (invalidIndex !== -1) {
    throw new FieldValidationError(
      'subtaskTitle', `Введите название подзадачи длиной до ${taskTitleLimit} символов.`, invalidIndex,
    );
  }
  return titles;
}

export function readSubtasks(form: FormData): Subtask[] {
  const ids = form.getAll('subtaskId');
  const completed = form.getAll('subtaskDone');
  return readSubtaskTitles(form).map((title, index) => ({
    id: String(ids[index]), title, done: completed[index] === 'true',
  }));
}
