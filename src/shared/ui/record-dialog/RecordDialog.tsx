import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button, IconButton } from '@/shared/ui/button';
import { FeedbackError, RequestStatus } from '@/shared/ui/request-status';
import { DeleteRecordButton } from './DeleteRecordButton';
import { RecordFieldErrorContext } from './RecordField';
import { useRecordDialog } from './use-record-dialog';
import type { RecordFieldChange } from './use-record-dialog';
import styles from './record-dialog.module.css';

type RecordDialogProps = {
  title: string;
  saveLabel?: string;
  children: ReactNode;
  onSave?: (form: FormData) => void | Promise<void>;
  onFieldChange?: RecordFieldChange;
  saveFailure?: { error: Error; onRetry: () => void };
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
  deletion?: { title: string; onConfirm: () => void | Promise<void> };
};

export function RecordDialog({
  title, saveLabel, children, onSave, onFieldChange, saveFailure, onClose, onRestoreFocus, deletion,
}: RecordDialogProps) {
  const { error, fieldIssue, input, pending, submit, change, apply, focusFirstField } =
    useRecordDialog(onSave, onFieldChange);

  return (
    <Dialog.Root open onOpenChange={() => { if (!pending) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.dialog}
          aria-describedby={undefined}
          onOpenAutoFocus={focusFirstField}
          onCloseAutoFocus={onRestoreFocus}
        >
          <div className={styles.header}>
            <Dialog.Title className={styles.title}>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton aria-label="Закрыть" disabled={pending}>
                <X size={20} aria-hidden="true" />
              </IconButton>
            </Dialog.Close>
          </div>
          <form noValidate onSubmit={submit} onInput={input} onChange={change} aria-busy={pending}>
            <RecordFieldErrorContext.Provider value={fieldIssue}>
              <div className={styles.fields}>{children}</div>
            </RecordFieldErrorContext.Provider>
            {error && <FeedbackError>{error}</FeedbackError>}
            {saveFailure && <RequestStatus pending={false} {...saveFailure} />}
            <div className={styles.footer}>
              {deletion && (
                <DeleteRecordButton
                  title={deletion.title} disabled={pending} onConfirm={() => void apply(deletion.onConfirm)}
                />
              )}
              {onSave && (
                <div className={styles.actions}>
                  <Dialog.Close asChild>
                    <Button variant="secondary" disabled={pending}>Отмена</Button>
                  </Dialog.Close>
                  <Button variant="primary" type="submit" disabled={pending}>
                    {pending ? 'Подождите…' : saveLabel}
                  </Button>
                </div>
              )}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
