import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import type { Task, TaskStatus } from '@contracts/task';
import { IconButton } from '@/shared/ui/button';
import { TaskCard } from './TaskCard';
import styles from '../kanban.module.css';

type KanbanColumnProps = {
  status: TaskStatus;
  label: string;
  tasks: readonly Task[];
  today: string;
  canCreate: boolean;
  onOpen: (button: HTMLButtonElement, task?: Task) => void;
};

export function KanbanColumn({ status, label, tasks, today, canCreate, onOpen }: KanbanColumnProps) {
  const { active, isOver, setNodeRef } = useDroppable({ id: status });

  return (
    <section
      className={styles.column}
      data-status={status}
      data-drop-over={isOver && active?.data.current?.status !== status ? '' : undefined}
      ref={setNodeRef}
    >
      <div className={styles.header}>
        <span className={styles.dot} aria-hidden="true" />
        <h2>{label}</h2>
        <span className={styles.count}>{tasks.length}</span>
        {canCreate && (
          <IconButton
            className={styles.add}
            aria-label={`Добавить задачу в статус «${label}»`}
            onClick={(event) => onOpen(event.currentTarget)}
          >
            <Plus size={18} aria-hidden="true" />
          </IconButton>
        )}
      </div>
      {tasks.length === 0 ? (
        <p className={styles.empty}>Пока нет задач</p>
      ) : (
        <ul className={styles.cards}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} today={today} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </section>
  );
}
