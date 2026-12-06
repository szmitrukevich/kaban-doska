import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moscowDate } from '../../../../contracts/calendar.ts';
import type { Task } from '../../../../contracts/task.ts';
import { groupTasks, initialFilters, isTaskOverdue } from './task-view.ts';

const base: Task = {
  id: 'base', title: 'Задача', description: '', status: 'new', priority: 'major', dueDate: null,
  assignee: null, assignees: [], subtasks: [],
};
const me = { id: 'me', name: 'Текущий' };
const other = { id: 'other', name: 'Яна' };
const today = '2026-12-02';
const tasks: Task[] = [
  { ...base, id: 'no-date' },
  { ...base, id: 'mine', assignee: other, assignees: [other, me], priority: 'blocker', dueDate: '2026-12-01' },
  { ...base, id: 'done', status: 'done', dueDate: '2026-12-01' },
  { ...base, id: 'today', dueDate: today },
  { ...base, id: 'next-week', dueDate: '2026-12-09' },
];

test('task filters combine and use Moscow calendar dates passed by the board', () => {
  const result = groupTasks(tasks, { ...initialFilters, assignee: 'me', priority: 'blocker', due: 'overdue' }, today);
  assert.deepEqual(result.new.map(({ id }) => id), ['mine']);
  assert.deepEqual(groupTasks(tasks, { ...initialFilters, due: 'overdue' }, today).done, []);
  assert.deepEqual(groupTasks(tasks, { ...initialFilters, due: 'week' }, today).new.map(({ id }) => id), ['today']);
});

test('sort direction leaves tasks without an assignee or a date at the end of a column', () => {
  const sorted = groupTasks(tasks, { ...initialFilters, sort: 'dueDate', direction: 'desc' }, today);
  assert.deepEqual(sorted.new.map(({ id }) => id), ['next-week', 'today', 'mine', 'no-date']);
  assert.equal(groupTasks(tasks, { ...initialFilters, sort: 'assignee', direction: 'desc' }, today).new[0]?.id, 'mine');
  assert.equal(groupTasks(tasks, { ...initialFilters, sort: 'priority' }, today).new[0]?.id, 'mine');
  const second = { id: 'second', name: 'Фёдор' };
  const withOther = [...tasks, { ...base, id: 'second', assignee: second, assignees: [second] }];
  const byName = groupTasks(withOther, { ...initialFilters, sort: 'assignee' }, today).new;
  assert.deepEqual(byName.slice(0, 2).map(({ id }) => id), ['mine', 'second']);
});

test('creation date can be sorted in both directions inside each column', () => {
  const ascending = groupTasks(tasks, initialFilters, today);
  const descending = groupTasks(tasks, { ...initialFilters, direction: 'desc' }, today);
  assert.deepEqual(ascending.new.map(({ id }) => id), ['no-date', 'mine', 'today', 'next-week']);
  assert.deepEqual(descending.new.map(({ id }) => id), ['next-week', 'today', 'mine', 'no-date']);
  assert.deepEqual(descending.done.map(({ id }) => id), ['done']);
});

test('an unfinished task becomes overdue at Moscow midnight after its due date', () => {
  const task: Task = { ...base, status: 'in-progress', dueDate: today };
  const before = moscowDate(new Date('2026-12-02T20:59:59Z'));
  const after = moscowDate(new Date('2026-12-02T21:00:00Z'));
  assert.equal(isTaskOverdue(task, before), false);
  assert.equal(isTaskOverdue(task, after), true);
  assert.equal(isTaskOverdue({ ...task, status: 'done' }, after), false);
  assert.equal(isTaskOverdue({ ...task, dueDate: null }, after), false);
});
