import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Task } from '../../../../contracts/task.ts';
import { applyTaskEdit, taskEditPatch } from './task-edit.ts';
import type { TaskEdit } from './task-edit.ts';

const task: Task = {
  id: 'task', title: 'Задача', description: '', priority: 'major', status: 'new',
  dueDate: null, assignee: null, assignees: [],
  subtasks: [{ id: 'first', title: 'Первый пункт', done: false }],
};

test('a queued rename composes with the latest saved checklist and never reinstates a rejected check', () => {
  const check: TaskEdit = { kind: 'subtask-done', subtaskId: 'first', done: true };
  const rename: TaskEdit = { kind: 'subtask-title', subtaskId: 'first', title: 'Новое название' };
  const optimistic = applyTaskEdit(task, check, []);
  assert.equal(optimistic.subtasks[0].done, true);
  assert.deepEqual(taskEditPatch(task, rename)?.subtasks, [{ id: 'first', title: 'Новое название', done: false }]);
  assert.deepEqual(taskEditPatch(optimistic, rename)?.subtasks, [{ id: 'first', title: 'Новое название', done: true }]);
  assert.equal(optimistic.status, 'new');
});

test('adding or removing a checklist item does not modify other items or unrelated task fields', () => {
  const add: TaskEdit = { kind: 'subtask-title', subtaskId: 'second', title: 'Второй пункт' };
  const remove: TaskEdit = { kind: 'subtask-remove', subtaskId: 'second' };
  assert.deepEqual(taskEditPatch(task, add), {
    subtasks: [...task.subtasks, { id: 'second', title: 'Второй пункт', done: false }],
  });
  assert.equal(taskEditPatch(task, remove), undefined);
  assert.deepEqual(taskEditPatch(applyTaskEdit(task, add, []), remove), { subtasks: task.subtasks });
});
