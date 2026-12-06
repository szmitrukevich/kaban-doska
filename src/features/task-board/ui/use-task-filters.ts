import { useEffect, useState } from 'react';
import { moscowDate } from '@contracts/calendar';
import type { Task } from '@contracts/task';
import { groupTasks, initialFilters } from '../model/task-view';
import type { SortField, TaskFilters } from '../model/task-view';

export function useTaskFilters(tasks: readonly Task[]) {
  const [filters, setFilters] = useState(initialFilters);
  const [today, setToday] = useState(() => moscowDate(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => setToday(moscowDate(new Date())), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  function changeFilter<Key extends keyof TaskFilters>(key: Key, value: TaskFilters[Key]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function resetFilters() { setFilters(initialFilters); }

  function changeSort(sort: SortField) {
    setFilters((current) => ({
      ...current,
      sort,
      direction: current.sort === sort && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }

  const activeSettings = [filters.assignee !== 'all', filters.priority !== 'all', filters.due !== 'all',
    filters.sort !== initialFilters.sort || filters.direction !== initialFilters.direction].filter(Boolean).length;

  return {
    filters, changeFilter, changeSort, resetFilters, activeSettings, today,
    groups: groupTasks(tasks, filters, today),
  };
}
