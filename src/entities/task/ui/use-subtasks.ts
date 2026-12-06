import { useState } from 'react';
import type { Subtask } from '@contracts/task';

export function newSubtaskId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function useSubtasks(initial: Subtask[] = []) {
  const [items, setItems] = useState(initial);

  function add() {
    const id = newSubtaskId();
    setItems((current) => [...current, { id, title: '', done: false }]);
  }

  function remove(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function rename(id: string, title: string) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, title } : item));
  }

  return { items, add, remove, rename };
}
