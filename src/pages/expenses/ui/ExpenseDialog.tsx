import { expenseTitleLimit } from '@contracts/expense';
import type { Expense } from '@contracts/expense';
import { RecordDialog, RecordField } from '@/shared/ui/record-dialog';

type ExpenseDialogProps = {
  expense?: Expense;
  onSave: (form: FormData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
};

export function ExpenseDialog({ expense, onSave, onDelete, onClose, onRestoreFocus }: ExpenseDialogProps) {
  return (
    <RecordDialog
      title={expense ? 'Редактировать трату' : 'Новая трата'}
      saveLabel={expense ? 'Сохранить' : 'Добавить трату'}
      onSave={onSave}
      onClose={onClose}
      onRestoreFocus={onRestoreFocus}
      deletion={expense ? { title: expense.title, onConfirm: () => onDelete(expense.id) } : undefined}
    >
      <RecordField label="Название">
        {(field) => <input {...field} name="title" defaultValue={expense?.title} maxLength={expenseTitleLimit} required />}
      </RecordField>
      <RecordField label="Сумма, ₽">
        {(field) => <input {...field} name="amount" inputMode="numeric" maxLength={24} defaultValue={expense?.rubles} required />}
      </RecordField>
      <RecordField label="Плановая дата">
        {(field) => <input {...field} name="date" type="date" defaultValue={expense?.date} max="9999-12-31" required />}
      </RecordField>
    </RecordDialog>
  );
}
