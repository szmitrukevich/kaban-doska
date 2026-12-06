import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Expense, ExpenseDraft } from '@contracts/expense';
import { api } from '@/shared/api';
import { useReturnFocus } from '@/shared/ui/record-dialog';
import { readExpenseForm } from '../model/expense';

const expensesKey = ['expenses'] as const;
type ExpenseChange = { draft: ExpenseDraft; id?: string } | { id: string; remove: true };

function sendExpenseChange(change: ExpenseChange) {
  if ('remove' in change) return api.delete(`expenses/${change.id}`);
  if (change.id) return api.put(`expenses/${change.id}`, { json: change.draft });
  return api.post('expenses', { json: change.draft });
}

export function useExpensesPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: expensesKey,
    queryFn: ({ signal }) => api.get('expenses', { signal }).json<Expense[]>(),
  });
  const change = useMutation({
    mutationFn: sendExpenseChange,
    onSuccess: () => client.invalidateQueries({ queryKey: expensesKey }),
  });
  const { addButtonRef, rememberOpener, restoreFocus } = useReturnFocus();
  const [editor, setEditor] = useState<{ expense?: Expense } | null>(null);

  const expenses = (query.data ?? []).toSorted((a, b) => a.date.localeCompare(b.date));
  const totalRubles = expenses.reduce((total, { rubles }) => total + rubles, 0);

  function openEditor(opener: HTMLButtonElement, expense?: Expense) {
    rememberOpener(opener);
    setEditor({ expense });
  }

  function closeEditor() { setEditor(null); }

  async function saveExpense(form: FormData) {
    const draft = readExpenseForm(form);
    await change.mutateAsync({ id: editor?.expense?.id, draft });
    closeEditor();
  }

  async function deleteExpense(id: string) {
    await change.mutateAsync({ id, remove: true });
    closeEditor();
  }

  return {
    addButtonRef, restoreFocus, expenses, totalRubles, query, editor,
    openEditor, closeEditor, saveExpense, deleteExpense,
  };
}
