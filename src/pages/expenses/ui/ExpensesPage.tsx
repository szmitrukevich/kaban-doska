import { Pencil, Plus, Wallet } from 'lucide-react';
import { formatCalendarDate, formatRubles } from '@/shared/lib';
import { Button } from '@/shared/ui/button';
import { RequestStatus } from '@/shared/ui/request-status';
import { SectionHeading } from '@/shared/ui/section-heading';
import { ExpenseDialog } from './ExpenseDialog';
import { useExpensesPage } from './use-expenses-page';
import styles from '../expenses.module.css';

export function ExpensesPage() {
  const {
    addButtonRef, restoreFocus, expenses, totalRubles, query, editor,
    openEditor, closeEditor, saveExpense, deleteExpense,
  } = useExpensesPage();

  return (
    <>
      <SectionHeading
        title="Запланированные траты"
        summary={`Всего запланировано ${formatRubles(totalRubles)}`}
        action={(
          <Button
            variant="primary"
            onClick={(event) => openEditor(event.currentTarget)}
            ref={addButtonRef}
          >
            <Plus size={18} aria-hidden="true" /> Новая трата
          </Button>
        )}
      />
      <RequestStatus pending={query.isPending} error={query.error} onRetry={() => void query.refetch()} />
      {query.data && <div className={styles.list}>
        {expenses.length > 0 ? (
          <>
            <div className={styles.header} aria-hidden="true">
              <span>Название</span><span>Плановая дата</span><span>Сумма</span>
            </div>
            <ul>
              {expenses.map((expense) => (
                <li key={expense.id}>
                  <button
                    className={styles.row}
                    onClick={(event) => openEditor(event.currentTarget, expense)}
                  >
                    <span className={styles.title}>
                      <span className={styles.icon}><Wallet size={17} aria-hidden="true" /></span>
                      <span>{expense.title}</span>
                    </span>
                    <time className={styles.date} dateTime={expense.date}>
                      {formatCalendarDate(expense.date)}
                    </time>
                    <strong className={styles.amount}>{formatRubles(expense.rubles)}</strong>
                    <Pencil size={16} className={styles.edit} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className={styles.empty}>Пока нет запланированных трат</p>
        )}
      </div>}
      {editor && (
        <ExpenseDialog
          {...editor}
          onSave={saveExpense}
          onDelete={deleteExpense}
          onClose={closeEditor}
          onRestoreFocus={restoreFocus}
        />
      )}
    </>
  );
}
