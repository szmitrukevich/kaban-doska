import { useEffect, useRef, useState } from 'react';
import type { Task } from '@contracts/task';
import { newSubtaskId } from '@/entities/task';
import { readTaskField } from '../model/read-task-draft';
import { taskEditKey } from '../model/task-edit';
import type { TaskEdit } from '../model/task-edit';

const textDelay = 400;
type Write = { timer: ReturnType<typeof setTimeout>; send: () => void };
type DraftTitle = { title: string; added: boolean };

function flushWrites(writes: Map<string, Write>) {
  for (const [key, { timer, send }] of writes) {
    clearTimeout(timer);
    writes.delete(key);
    send();
  }
}

export function useTaskAutosave(task: Task | undefined, onEdit: (id: string, edit: TaskEdit) => void) {
  const pendingWrites = useRef(new Map<string, Write>());
  const [draftTitles, setDraftTitles] = useState(new Map<string, DraftTitle>());

  useEffect(() => {
    const writes = pendingWrites.current;
    return () => flushWrites(writes);
  }, []);

  function cancel(key: string) {
    const write = pendingWrites.current.get(key);
    if (!write) return;
    clearTimeout(write.timer);
    pendingWrites.current.delete(key);
  }

  function send(edit: TaskEdit, delayed = false) {
    if (!task) return;
    const key = taskEditKey(edit);
    cancel(key);
    if (!delayed) {
      onEdit(task.id, edit);
      return;
    }

    const write = () => onEdit(task.id, edit);
    const timer = setTimeout(() => {
      pendingWrites.current.delete(key);
      write();
    }, textDelay);
    pendingWrites.current.set(key, { timer, send: write });
  }

  function changeField(data: FormData | null, name: string) {
    cancel(name === 'assigneeId' ? 'assigneeIds' : name);
    if (!data) return;
    const edit = readTaskField(data, name);
    if (edit) send(edit, name === 'title' || name === 'description');
  }

  function add() {
    const id = newSubtaskId();
    setDraftTitles((current) => new Map(current).set(id, { title: '', added: true }));
  }

  function rename(id: string, title: string) {
    setDraftTitles((current) => new Map(current).set(id, { title, added: current.get(id)?.added ?? false }));
    cancel(`subtask-title:${id}`);
    const cleaned = title.trim();
    if (cleaned) send({ kind: 'subtask-title', subtaskId: id, title: cleaned }, true);
  }

  function remove(id: string) {
    cancel(`subtask-title:${id}`);
    setDraftTitles((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
    send({ kind: 'subtask-remove', subtaskId: id });
  }

  function toggle(id: string, done: boolean) {
    if (!task?.subtasks.some((item) => item.id === id)) {
      const title = draftTitles.get(id)?.title.trim();
      if (!title) return;
      send({ kind: 'subtask-title', subtaskId: id, title });
    }
    send({ kind: 'subtask-done', subtaskId: id, done });
  }

  const saved = new Map(task?.subtasks.map((item) => [item.id, item]));
  const items = (task?.subtasks ?? []).filter(({ id }) => !draftTitles.get(id)?.added)
    .map((item) => ({ ...item, title: draftTitles.get(item.id)?.title ?? item.title }));
  for (const [id, { title, added }] of draftTitles) {
    if (added) items.push({ id, title, done: saved.get(id)?.done ?? false });
  }

  return { changeField, flush: () => flushWrites(pendingWrites.current), checklist: { items, add, remove, rename, toggle } };
}
