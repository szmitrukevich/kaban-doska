import { useState } from 'react';
import {
  KeyboardCode, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useSensor, useSensors,
} from '@dnd-kit/core';
import type {
  Announcements, CollisionDetection, DragEndEvent, DragStartEvent, KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { isTaskStatus } from '@contracts/task';
import type { Task, TaskStatus } from '@contracts/task';
import { taskStatuses } from '@/entities/task';

export const detectStatus: CollisionDetection = (args) => (
  args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args)
);

const announcements: Announcements = {
  onDragStart: () => 'Перетаскивание начато.',
  onDragOver({ over }) {
    const status = taskStatuses.find(({ value }) => value === over?.id);
    return status ? `Статус «${status.label}».` : 'Вне колонки.';
  },
  onDragEnd: () => 'Перетаскивание завершено.',
  onDragCancel: () => 'Перетаскивание отменено.',
};

export const kanbanDragAccessibility = {
  announcements,
  screenReaderInstructions: {
    draggable: 'Enter открывает задачу. Пробел начинает перенос. Выберите статус стрелками и нажмите пробел ещё раз. Escape отменяет перенос.',
  },
};

const keyboardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  const previous = event.code === KeyboardCode.Left || event.code === KeyboardCode.Up;
  const next = event.code === KeyboardCode.Right || event.code === KeyboardCode.Down;
  if (!previous && !next) return;
  event.preventDefault();

  const { active, over, collisionRect, droppableRects } = context;
  const currentStatus = over?.id ?? active?.data.current?.status;
  const currentIndex = taskStatuses.findIndex(({ value }) => value === currentStatus);
  if (currentIndex < 0 || !collisionRect) return;

  const targetStatus = taskStatuses[currentIndex + (previous ? -1 : 1)];
  const target = targetStatus && droppableRects.get(targetStatus.value);
  if (!target) return;

  return {
    x: target.left + (target.width - collisionRect.width) / 2,
    y: target.top + (target.height - collisionRect.height) / 2,
  };
};

export function useKanbanDrag(
  tasks: readonly Task[], onMove: (id: string, status: TaskStatus, keyboard: boolean) => void,
) {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    // Measure the scrolled section before the next arrow key or drop.
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      scrollBehavior: 'auto',
      keyboardCodes: { start: ['Space'], end: ['Space', 'Enter'], cancel: ['Escape'] },
    }),
  );

  function startDrag({ active }: DragStartEvent) {
    setDraggedTask(tasks.find(({ id }) => id === active.id) ?? null);
  }

  function cancelDrag() {
    setDraggedTask(null);
  }

  function finishDrag({ active, over, activatorEvent }: DragEndEvent) {
    cancelDrag();
    const task = tasks.find(({ id }) => id === active.id);
    if (task && isTaskStatus(over?.id) && over.id !== task.status) {
      onMove(task.id, over.id, activatorEvent instanceof KeyboardEvent);
    }
  }

  return { draggedTask, sensors, startDrag, cancelDrag, finishDrag };
}
