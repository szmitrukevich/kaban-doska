import type { Assignee, Task } from '@contracts/task';
import { SubtasksFields, TaskDetailsFields, taskStatuses, useSubtasks } from '@/entities/task';
import { RecordDialog, RecordField } from '@/shared/ui/record-dialog';
import { Select } from '@/shared/ui/select';
import type { TaskEdit } from '../model/task-edit';
import { useTaskAutosave } from './use-task-autosave';

type TaskDialogProps = {
  task?: Task;
  assignees: readonly Assignee[];
  onSave: (form: FormData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onEdit: (id: string, edit: TaskEdit) => void;
  saveFailure?: { error: Error; onRetry: () => void };
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
};

export function TaskDialog({
  task, assignees, onSave, onDelete, onEdit, saveFailure, onClose, onRestoreFocus,
}: TaskDialogProps) {
  const draftChecklist = useSubtasks();
  const autosave = useTaskAutosave(task, onEdit);

  return (
    <RecordDialog
      title={task ? 'Редактировать задачу' : 'Новая задача'}
      saveLabel="Добавить задачу"
      onSave={task ? undefined : onSave}
      onFieldChange={task ? autosave.changeField : undefined}
      saveFailure={saveFailure}
      onClose={() => {
        autosave.flush();
        onClose();
      }}
      onRestoreFocus={onRestoreFocus}
      deletion={task ? {
        title: task.title,
        onConfirm: () => {
          autosave.flush();
          return onDelete(task.id);
        },
      } : undefined}
    >
      <TaskDetailsFields task={task} assignees={assignees} />
      <RecordField label="Выполнить до">
        {(field) => <input {...field} name="dueDate" type="date" defaultValue={task?.dueDate ?? ''} max="9999-12-31" />}
      </RecordField>
      {task && (
        <RecordField label="Статус">
          {(field) => <Select {...field} name="status" defaultValue={task.status} options={taskStatuses} />}
        </RecordField>
      )}
      <SubtasksFields {...(task ? autosave.checklist : draftChecklist)} />
    </RecordDialog>
  );
}
