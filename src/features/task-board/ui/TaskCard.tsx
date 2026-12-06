import { useDraggable } from '@dnd-kit/core';
import clsx from 'clsx';
import { CalendarDays, CircleAlert, ListChecks, UserRound } from 'lucide-react';
import { subtaskProgress } from '@contracts/task';
import type { Task } from '@contracts/task';
import { priorityPresentation, statusPresentation } from '@/entities/task';
import { formatCalendarDate } from '@/shared/lib';
import { isTaskOverdue } from '../model/task-view';
import styles from '../task-card.module.css';

type TaskCardProps = {
  task: Task;
  today: string;
  onOpen: (button: HTMLButtonElement, task: Task) => void;
};

function TaskCardContent({ task, overdue }: { task: Task; overdue: boolean }) {
  const { Icon: PriorityIcon, label: priorityLabel, iconClassName: priorityColor } = priorityPresentation[task.priority];
  const { Icon: StatusIcon, label: statusLabel, iconClassName: statusColor } = statusPresentation[task.status];
  return (
    <>
      <span className={styles.title}>{task.title}</span>
      {task.description && <span className={styles.description}>{task.description}</span>}
      <span className={styles.metadata}>
        {overdue && (
          <span className={styles.overdue}><CircleAlert size={14} aria-hidden="true" /> Просрочена</span>
        )}
        <span className={clsx(styles.status, statusColor)}>
          <StatusIcon size={15} aria-hidden="true" /> {statusLabel}
        </span>
        <span className={clsx(styles.priority, priorityColor)}>
          <PriorityIcon size={15} aria-hidden="true" /> {priorityLabel}
        </span>
        {task.assignees.length > 0 && (
          <span><UserRound size={14} aria-hidden="true" /> {task.assignees.map(({ name }) => name).join(', ')}</span>
        )}
        {task.dueDate && (
          <span>
            <CalendarDays size={14} aria-hidden="true" />
            <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time>
          </span>
        )}
        {task.subtasks.length > 0 && (
          <span><ListChecks size={14} aria-hidden="true" /> {subtaskProgress(task.subtasks)}</span>
        )}
      </span>
    </>
  );
}

export function TaskCard({ task, today, onOpen }: TaskCardProps) {
  const overdue = isTaskOverdue(task, today);
  const { attributes, isDragging, listeners, setNodeRef } = useDraggable({
    id: task.id,
    data: { status: task.status },
  });

  return (
    <li>
      <button
        className={clsx(styles.card, isDragging && styles.dragging, overdue && styles.overdueCard)}
        type="button"
        {...attributes}
        {...listeners}
        ref={setNodeRef}
        data-task-card={task.id}
        onClick={(event) => onOpen(event.currentTarget, task)}
        aria-label={`Открыть задачу «${task.title}», ${statusPresentation[task.status].label}${overdue ? ', просрочена' : ''}`}
      >
        <TaskCardContent task={task} overdue={overdue} />
      </button>
    </li>
  );
}

export function TaskCardPreview({ task, today }: { task: Task; today: string }) {
  const overdue = isTaskOverdue(task, today);
  return (
    <div className={clsx(styles.card, styles.preview, overdue && styles.overdueCard)} aria-hidden="true">
      <TaskCardContent task={task} overdue={overdue} />
    </div>
  );
}
