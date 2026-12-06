import { isCalendarDate } from '@contracts/calendar';
import { expenseTitleLimit, maxRubles } from '@contracts/expense';
import type { ExpenseDraft } from '@contracts/expense';
import { FieldValidationError, formatRubles, parseRubles } from '@/shared/lib';

export function readExpenseForm(form: FormData): ExpenseDraft {
  const title = String(form.get('title') ?? '').trim();
  const rubles = parseRubles(String(form.get('amount') ?? ''));
  const date = form.get('date');

  if (!title || title.length > expenseTitleLimit) {
    throw new FieldValidationError('title', `Введите название длиной до ${expenseTitleLimit} символов.`);
  }
  if (rubles === null) {
    throw new FieldValidationError('amount', `Введите сумму целыми рублями от 1 до ${formatRubles(maxRubles)}.`);
  }
  if (!isCalendarDate(date)) throw new FieldValidationError('date', 'Укажите плановую дату.');

  return { title, rubles, date };
}
