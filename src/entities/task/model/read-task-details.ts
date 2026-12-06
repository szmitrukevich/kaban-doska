import { priorityValues, taskDescriptionLimit, taskTitleLimit } from '@contracts/task';
import type { TaskDetails } from '@contracts/task';
import { FieldValidationError } from '@/shared/lib';

export const taskDetailReaders = {
  title(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title || title.length > taskTitleLimit) {
      throw new FieldValidationError('title', `Введите название длиной до ${taskTitleLimit} символов.`);
    }
    return title;
  },
  description(form: FormData) {
    const description = String(form.get('description') ?? '').trim();
    if (description.length > taskDescriptionLimit) {
      throw new FieldValidationError('description', `Сократите описание до ${taskDescriptionLimit} символов.`);
    }
    return description;
  },
  priority(form: FormData) {
    const priority = priorityValues.find((value) => value === form.get('priority'));
    if (!priority) throw new FieldValidationError('priority', 'Выберите приоритет.');
    return priority;
  },
  assigneeIds(form: FormData) {
    return form.getAll('assigneeId').map(String).filter(Boolean);
  },
};

export function readTaskDetails(form: FormData): TaskDetails {
  return {
    title: taskDetailReaders.title(form),
    description: taskDetailReaders.description(form),
    priority: taskDetailReaders.priority(form),
    assigneeIds: taskDetailReaders.assigneeIds(form),
  };
}
