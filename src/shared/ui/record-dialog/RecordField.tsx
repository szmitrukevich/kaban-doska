import clsx from 'clsx';
import { CircleAlert } from 'lucide-react';
import { createContext, useContext, useId } from 'react';
import type { ReactNode } from 'react';
import styles from './record-dialog.module.css';

type FieldAttributes = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string };
type RecordFieldProps = { label?: string; className?: string; children: (attributes: FieldAttributes) => ReactNode };

export const RecordFieldErrorContext = createContext<{ id: string; message: string } | null>(null);

export function RecordField({ label, className, children }: RecordFieldProps) {
  const id = useId();
  const feedback = useContext(RecordFieldErrorContext);
  const message = feedback?.id === id ? feedback.message : undefined;
  const errorId = `${id}-error`;

  return (
    <div className={clsx(styles.field, className)} data-record-field>
      {label && <label htmlFor={id}>{label}</label>}
      {children(message ? { id, 'aria-invalid': true, 'aria-describedby': errorId } : { id })}
      {message && (
        <p id={errorId} className={styles.fieldError} role="alert">
          <CircleAlert size={16} aria-hidden="true" />
          <span>{message}</span>
        </p>
      )}
    </div>
  );
}
