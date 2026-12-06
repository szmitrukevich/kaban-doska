import clsx from 'clsx';
import { Trash2 } from 'lucide-react';
import { AlertDialog } from 'radix-ui';
import { Button } from '@/shared/ui/button';
import styles from './record-dialog.module.css';

type DeleteRecordButtonProps = {
  title: string;
  onConfirm: () => void;
  disabled?: boolean;
};

export function DeleteRecordButton({ title, onConfirm, disabled }: DeleteRecordButtonProps) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button variant="danger" disabled={disabled}>
          <Trash2 size={16} aria-hidden="true" /> Удалить
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={clsx(styles.overlay, styles.alertOverlay)} />
        <AlertDialog.Content className={clsx(styles.dialog, styles.alertDialog)}>
          <AlertDialog.Title className={styles.title}>Удалить запись?</AlertDialog.Title>
          <AlertDialog.Description className={styles.description}>
            «{title}» будет удалена из планера.
          </AlertDialog.Description>
          <div className={styles.actions}>
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Отмена</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant="dangerSolid" onClick={onConfirm}>
                Удалить
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
