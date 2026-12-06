import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import styles from './request-status.module.css';

type RequestStatusProps = { pending: boolean; error: Error | null; onRetry: () => void };

export function FeedbackError({ children }: { children: ReactNode }) {
  return <p className={styles.error} role="alert">{children}</p>;
}

export function RequestStatus({ pending, error, onRetry }: RequestStatusProps) {
  if (pending) return <p className={styles.pending} role="status">Загрузка…</p>;
  if (!error) return null;

  return (
    <div className={styles.requestError}>
      <FeedbackError>{error.message}</FeedbackError>
      <Button variant="secondary" onClick={onRetry}>Повторить</Button>
    </div>
  );
}
