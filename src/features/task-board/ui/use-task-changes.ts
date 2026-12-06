import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import type { Assignee, Board, Task, TaskCreateDraft } from '@contracts/task';
import { api, assigneesKey } from '@/shared/api';
import { applyTaskEdit, taskEditKey, taskEditPatch } from '../model/task-edit';
import type { TaskEdit } from '../model/task-edit';

type EditChange = { id: string; edit: TaskEdit; optimistic?: true };
type TaskChange = EditChange | { id: string; remove: true } | { draft: TaskCreateDraft };
type FailedEdit = { change: EditChange; error: Error };

function changeKey({ id, edit }: EditChange) {
  return `${id}:${taskEditKey(edit)}`;
}

export function useTaskChanges(board: Board, savedTasks: readonly Task[], assignees: readonly Assignee[]) {
  const client = useQueryClient();
  const tasksKey = ['tasks', board];
  const mutationKey = ['task-changes', board];
  const versions = useRef(new Map<string, number>());
  const [failures, setFailures] = useState<FailedEdit[]>([]);
  const { mutateAsync } = useMutation({
    mutationKey,
    scope: { id: `tasks:${board}` },
    async mutationFn(change: TaskChange) {
      if ('draft' in change) return api.post('boards/current/tasks', { json: change.draft }).json<Task>();
      if ('remove' in change) {
        await api.delete(`tasks/${change.id}`);
        return;
      }

      const task = client.getQueryData<Task[]>(tasksKey)?.find(({ id }) => id === change.id);
      if (!task) throw new Error('Задача уже удалена.');
      if (change.edit.kind === 'subtask-done') {
        const { subtaskId, done } = change.edit;
        const subtask = task.subtasks.find(({ id }) => id === subtaskId);
        if (!subtask) throw new Error('Сначала сохраните название подзадачи.');
        if (subtask.done === done) return;
        await api.patch(`tasks/${task.id}/subtasks/${encodeURIComponent(subtaskId)}`, { json: { done } });
        return task;
      }
      const patch = taskEditPatch(task, change.edit);
      if (!patch) return;
      return api.patch(`tasks/${task.id}`, { json: patch }).json<Task>();
    },
    async onSuccess(task, change) {
      if (task || 'remove' in change) {
        await client.cancelQueries({ queryKey: tasksKey, exact: true });
        client.setQueryData<Task[]>(tasksKey, (current = []) => {
          if ('remove' in change) return current.filter(({ id }) => id !== change.id);
          if (!task) return current;
          if ('draft' in change) return [...current, task];
          if (change.edit.kind === 'subtask-done') {
            return current.map((item) => item.id === task.id ? applyTaskEdit(item, change.edit, assignees) : item);
          }
          return current.map((item) => item.id === task.id ? task : item);
        });
      }
      if (!('edit' in change) || (change.edit.kind === 'field' && change.edit.field === 'assigneeIds')) {
        void client.invalidateQueries({ queryKey: assigneesKey });
      }
    },
  });
  const pending = useMutationState({
    filters: { mutationKey, exact: true, status: 'pending' },
    select: (entry) => entry.state.variables as TaskChange | undefined,
  });
  const tasks = useMemo(() => {
    let items = savedTasks;
    for (const change of pending) {
      if (!change || !('edit' in change) || !change.optimistic) continue;
      items = items.map((task) => task.id === change.id ? applyTaskEdit(task, change.edit, assignees) : task);
    }
    return items;
  }, [assignees, pending, savedTasks]);

  function discardFailures(keys: readonly string[]) {
    for (const key of keys) versions.current.set(key, (versions.current.get(key) ?? 0) + 1);
    setFailures((current) => current.some(({ change }) => keys.includes(changeKey(change)))
      ? current.filter(({ change }) => !keys.includes(changeKey(change))) : current);
  }

  function editTask(id: string, edit: TaskEdit) {
    const change: EditChange = { id, edit, optimistic: true };
    const key = changeKey(change);
    const discarded = [key];
    if (edit.kind === 'subtask-remove') {
      discarded.push(`${id}:subtask-title:${edit.subtaskId}`, `${id}:subtask-done:${edit.subtaskId}`);
    }
    discardFailures(discarded);
    const version = versions.current.get(key);
    void mutateAsync(change).catch((failure) => {
      if (versions.current.get(key) !== version) return;
      const error = failure instanceof Error ? failure : new Error('Не удалось сохранить изменение.');
      setFailures((current) => [...current, { change, error }]);
    });
  }

  async function deleteTask(id: string) {
    await mutateAsync({ id, remove: true });
    discardFailures([...versions.current.keys()].filter((key) => key.startsWith(`${id}:`)));
  }

  function retryEdit({ change }: FailedEdit) {
    editTask(change.id, change.edit);
  }

  return { tasks, failures, editTask, deleteTask, retryEdit, mutateAsync };
}
