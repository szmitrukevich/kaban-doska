import { defaultPriority, taskDescriptionLimit, taskTitleLimit } from '@contracts/task';
import type { Assignee, Task } from '@contracts/task';
import { RecordField } from '@/shared/ui/record-dialog';
import { Select } from '@/shared/ui/select';
import { priorityOptions } from './task-presentation';
import styles from '../task-fields.module.css';

type TaskDetailsFieldsProps = {
  task?: Pick<Task, 'title' | 'description' | 'priority' | 'assignees'>;
  assignees: readonly Assignee[];
};

export function TaskDetailsFields({ task, assignees }: TaskDetailsFieldsProps) {
  const selectedIds = new Set(task?.assignees.map(({ id }) => id));
  const choices = new Map([...(task?.assignees ?? []), ...assignees].map((person) => [person.id, person.name]));

  return (
    <>
      <RecordField label="Название">
        {(field) => <input {...field} name="title" defaultValue={task?.title} maxLength={taskTitleLimit} required />}
      </RecordField>
      <RecordField label="Описание">
        {(field) => (
          <textarea {...field} name="description" defaultValue={task?.description} maxLength={taskDescriptionLimit} />
        )}
      </RecordField>
      <RecordField label="Приоритет">
        {(field) => (
          <Select {...field} name="priority" defaultValue={task?.priority ?? defaultPriority} options={priorityOptions} required />
        )}
      </RecordField>
      <fieldset className={styles.fields}>
        <legend>Исполнители</legend>
        {Array.from(choices, ([id, name]) => (
          <label key={id} className={styles.choice}>
            <input type="checkbox" name="assigneeId" value={id} defaultChecked={selectedIds.has(id)} />
            {name}
          </label>
        ))}
      </fieldset>
    </>
  );
}
