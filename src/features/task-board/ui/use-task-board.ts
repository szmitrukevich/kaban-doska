import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import type { Assignee, Board, Task, TaskStatus } from '@contracts/task';
import { api, useAssignees } from '@/shared/api';
import { useReturnFocus } from '@/shared/ui/record-dialog';
import { readTaskCreateDraft } from '../model/read-task-draft';
import { useTaskChanges } from './use-task-changes';
import { useTaskFilters } from './use-task-filters';

const emptyTasks: readonly Task[] = [];
const emptyAssignees: readonly Assignee[] = [];

export function useTaskBoard(board: Board) {
  const tasksKey = ['tasks', board];
  const query = useQuery({
    queryKey: tasksKey,
    queryFn: ({ signal }) => api.get(`boards/${board}/tasks`, { signal }).json<Task[]>(),
    refetchInterval: board === 'recurring' ? 30_000 : false,
  });
  const assigneesQuery = useAssignees();
  const assignees = assigneesQuery.data ?? emptyAssignees;
  const changes = useTaskChanges(board, query.data ?? emptyTasks, assignees);
  const { addButtonRef, rememberOpener, restoreFocus } = useReturnFocus();
  const [editor, setEditor] = useState<{ task?: Task } | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const keyboardMove = useRef<{ id: string; status: TaskStatus } | null>(null);
  const { tasks } = changes;
  const { filters, changeFilter, changeSort, resetFilters, activeSettings, today, groups } = useTaskFilters(tasks);

  useEffect(() => {
    const target = keyboardMove.current;
    if (!target || !tasks.some((task) => task.id === target.id && task.status === target.status)) return;
    keyboardMove.current = null;
    if (document.activeElement !== document.body) return;
    const card = boardRef.current?.querySelector<HTMLButtonElement>(`[data-task-card="${CSS.escape(target.id)}"]`);
    (card ?? boardRef.current?.querySelector<HTMLButtonElement>('[data-task-filters-trigger]'))?.focus();
  }, [tasks]);

  function openEditor(opener: HTMLButtonElement, task?: Task) {
    rememberOpener(opener);
    setEditor({ task });
  }

  function closeEditor() { setEditor(null); }

  async function createTask(form: FormData) {
    await changes.mutateAsync({ draft: readTaskCreateDraft(form) });
    closeEditor();
  }

  async function deleteTask(id: string) {
    await changes.deleteTask(id);
    closeEditor();
  }

  async function moveTask(id: string, status: TaskStatus, keyboard: boolean) {
    if (keyboard) keyboardMove.current = { id, status };
    setMoveError(null);
    try {
      await changes.mutateAsync({ id, edit: { kind: 'field', field: 'status', value: status } });
    } catch (error) {
      keyboardMove.current = null;
      setMoveError(error instanceof Error ? error.message : 'Не удалось перенести задачу.');
    }
  }

  return {
    addButtonRef, restoreFocus, tasks, query, assignees, assigneesQuery,
    moveError, groups, filters, changeFilter, changeSort, resetFilters, activeSettings, today, editor, boardRef,
    openEditor, closeEditor, createTask, deleteTask, moveTask,
    editTask: changes.editTask, failures: changes.failures, retryEdit: changes.retryEdit,
  };
}
