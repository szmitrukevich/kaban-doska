import clsx from 'clsx';
import { CalendarDays, Pause, Pencil, Play, X } from 'lucide-react';
import type { Ref } from 'react';
import { Dialog } from 'radix-ui';
import type { RecurringRule } from '@contracts/recurring';
import { formatCalendarDate } from '@/shared/lib';
import { IconButton } from '@/shared/ui/button';
import { recordDialogStyles } from '@/shared/ui/record-dialog';
import { FeedbackError, RequestStatus } from '@/shared/ui/request-status';
import { formatSchedule } from '../model/recurring-form';
import styles from '../recurring.module.css';

type ScheduleDialogProps = {
  rules?: readonly RecurringRule[];
  error: Error | null;
  actionError: string | null;
  pending: boolean;
  updating: boolean;
  closeRef: Ref<HTMLButtonElement>;
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
  onRetry: () => void;
  onEdit: (button: HTMLButtonElement, rule: RecurringRule) => void;
  onToggle: (rule: RecurringRule) => Promise<void>;
};

export function ScheduleDialog({
  rules, error, actionError, pending, updating, closeRef, onClose, onRestoreFocus, onRetry, onEdit, onToggle,
}: ScheduleDialogProps) {
  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={clsx(recordDialogStyles.overlay, styles.overlay)} />
        <Dialog.Content className={clsx(recordDialogStyles.dialog, styles.schedule)} onCloseAutoFocus={onRestoreFocus}>
          <div className={recordDialogStyles.header}>
            <Dialog.Title className={recordDialogStyles.title}>Расписание</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton aria-label="Закрыть расписание" ref={closeRef}>
                <X size={20} aria-hidden="true" />
              </IconButton>
            </Dialog.Close>
          </div>
          <Dialog.Description className={recordDialogStyles.description}>Запуск в полночь по Москве.</Dialog.Description>
          <RequestStatus pending={pending} error={error} onRetry={onRetry} />
          {actionError && <FeedbackError>{actionError}</FeedbackError>}
          {rules?.length === 0 && <p className={styles.empty}>Пока нет правил</p>}
          {Boolean(rules?.length) && (
            <ul className={styles.list}>
              {rules?.map((rule) => (
                <li className={styles.rule} key={rule.id}>
                  <div className={styles.details}>
                    <p className={styles.title}>{rule.title}</p>
                    <p>{formatSchedule(rule.schedule)}</p>
                    {rule.nextDate ? (
                      <p className={styles.date}>
                        <CalendarDays size={15} aria-hidden="true" />
                        <time dateTime={rule.nextDate}>{formatCalendarDate(rule.nextDate)}</time>
                      </p>
                    ) : <p>На паузе</p>}
                  </div>
                  <div className={styles.actions}>
                    <IconButton aria-label={`Изменить «${rule.title}»`}
                      onClick={(event) => onEdit(event.currentTarget, rule)} disabled={updating}>
                      <Pencil size={17} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      aria-label={`${rule.active ? 'Приостановить' : 'Возобновить'} «${rule.title}»`}
                      onClick={() => void onToggle(rule)} disabled={updating}>
                      {rule.active ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
