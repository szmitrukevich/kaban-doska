import type { RecurringRuleDraft, Schedule } from '@contracts/recurring';
import { readSubtaskTitles, readTaskDetails } from '@/entities/task';
import { FieldValidationError } from '@/shared/lib';

export const weekdays = [
  'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье',
] as const;

function readSchedule(form: FormData): Schedule {
  const frequency = form.get('frequency');
  if (frequency === 'daily') return { frequency };

  if (frequency === 'weekly' || frequency === 'monthly') {
    const day = Number(form.get('day'));
    if (Number.isInteger(day) && day >= 1 && day <= (frequency === 'weekly' ? 7 : 31)) {
      return { frequency, day };
    }
    throw new FieldValidationError('day', 'Укажите день запуска.');
  }
  throw new FieldValidationError('frequency', 'Выберите периодичность.');
}

export function readRecurringRule(form: FormData): RecurringRuleDraft {
  return { ...readTaskDetails(form), schedule: readSchedule(form), subtasks: readSubtaskTitles(form) };
}

export function formatSchedule(schedule: Schedule) {
  if (schedule.frequency === 'daily') return 'Ежедневно';
  if (schedule.frequency === 'weekly') return `Еженедельно · ${weekdays[schedule.day - 1]}`;
  return `Ежемесячно · ${schedule.day}-е число`;
}
