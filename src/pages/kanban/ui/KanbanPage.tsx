import { TaskBoard } from '@/features/task-board';

export function KanbanPage() {
  return <TaskBoard board="current" title="Текущие" />;
}
