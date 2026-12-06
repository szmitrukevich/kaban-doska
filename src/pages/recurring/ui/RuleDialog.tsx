import type { RecurringRule, Schedule } from '@contracts/recurring';
import type { Assignee } from '@contracts/task';
import { SubtasksFields, TaskDetailsFields, useSubtasks } from '@/entities/task';
import { RecordDialog, RecordField } from '@/shared/ui/record-dialog';
import { Select } from '@/shared/ui/select';
import { weekdays } from '../model/recurring-form';
import { useRuleDialog } from './use-rule-dialog';

type RuleDialogProps = {
  rule?: RecurringRule;
  assignees: readonly Assignee[];
  onSave: (form: FormData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
};

const frequencyOptions = [
  { value: 'daily', label: 'Ежедневно' },
  { value: 'weekly', label: 'Еженедельно' },
  { value: 'monthly', label: 'Ежемесячно' },
] satisfies readonly { value: Schedule['frequency']; label: string }[];
const weekdayOptions = weekdays.map((label, index) => ({ value: String(index + 1), label }));

export function RuleDialog({ rule, assignees, onSave, onDelete, onClose, onRestoreFocus }: RuleDialogProps) {
  const { frequency, setFrequency } = useRuleDialog(rule);
  const checklist = useSubtasks(rule?.subtasks.map((title, index) => ({ id: String(index), title, done: false })));

  return (
    <RecordDialog
      title={rule ? 'Редактировать регулярку' : 'Новая регулярка'}
      saveLabel={rule ? 'Сохранить' : 'Создать правило'}
      onSave={onSave}
      onClose={onClose}
      onRestoreFocus={onRestoreFocus}
      deletion={rule ? { title: rule.title, onConfirm: () => onDelete(rule.id) } : undefined}
    >
      <TaskDetailsFields task={rule} assignees={assignees} />
      <RecordField label="Повтор">
        {(field) => (
          <Select {...field} name="frequency" value={frequency} onValueChange={setFrequency} options={frequencyOptions} />
        )}
      </RecordField>
      {frequency === 'weekly' && (
        <RecordField label="День недели">
          {(field) => (
            <Select
              {...field} name="day" options={weekdayOptions}
              defaultValue={String(rule?.schedule.frequency === 'weekly' ? rule.schedule.day : 1)}
            />
          )}
        </RecordField>
      )}
      {frequency === 'monthly' && (
        <RecordField label="Число месяца">
          {(field) => (
            <input
              {...field} name="day" type="number" min="1" max="31" step="1" required
              defaultValue={rule?.schedule.frequency === 'monthly' ? rule.schedule.day : 1}
            />
          )}
        </RecordField>
      )}
      <SubtasksFields {...checklist} />
    </RecordDialog>
  );
}
