import { DndContext, DragOverlay } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Board } from '@contracts/task';
import { taskStatuses } from '@/entities/task';
import { Button } from '@/shared/ui/button';
import { FeedbackError, RequestStatus } from '@/shared/ui/request-status';
import { SectionHeading } from '@/shared/ui/section-heading';
import { KanbanColumn } from './KanbanColumn';
import { TaskCardPreview } from './TaskCard';
import { TaskDialog } from './TaskDialog';
import { TaskFiltersDialog } from './TaskFiltersDialog';
import { detectStatus, kanbanDragAccessibility, useKanbanDrag } from './use-kanban-drag';
import { useTaskBoard } from './use-task-board';
import styles from '../kanban.module.css';

type TaskBoardProps = { board: Board; title: string; actions?: ReactNode };

export function TaskBoard({ board, title, actions }: TaskBoardProps) {
  const {
    addButtonRef, restoreFocus, tasks, query, assignees, assigneesQuery, moveError, groups, filters,
    changeFilter, changeSort, resetFilters, activeSettings, today, editor, boardRef,
    openEditor, closeEditor, createTask, deleteTask, moveTask, editTask, failures, retryEdit,
  } = useTaskBoard(board);
  const { draggedTask, sensors, startDrag, cancelDrag, finishDrag } = useKanbanDrag(tasks, moveTask);
  const canCreate = board === 'current';
  const shown = Object.values(groups).reduce((total, group) => total + group.length, 0);
  const count = shown === tasks.length ? `Всего задач ${tasks.length}` : `Показано ${shown} из ${tasks.length}`;
  const editedId = editor?.task?.id;
  const editedTask = tasks.find(({ id }) => id === editedId) ?? editor?.task;
  const editorFailure = failures.find(({ change }) => change.id === editedId);
  const boardFailure = failures.find(({ change }) => change.id !== editedId);

  return (
    <div ref={boardRef}>
      <SectionHeading
        title={title}
        summary={`${count} · Выполнено ${tasks.filter(({ status }) => status === 'done').length}`}
        action={(
          <div className={styles.actions}>
            <TaskFiltersDialog
              values={filters} assignees={assignees} activeSettings={activeSettings}
              onChange={changeFilter} onSort={changeSort} onReset={resetFilters}
            />
            {canCreate ? (
              <Button
                variant="primary"
                onClick={(event) => openEditor(event.currentTarget)}
                ref={addButtonRef}
              >
                <Plus size={18} aria-hidden="true" /> Новая задача
              </Button>
            ) : actions}
          </div>
        )}
      />
      <RequestStatus pending={query.isPending} error={query.error} onRetry={() => void query.refetch()} />
      {assigneesQuery.error && !query.error && (
        <RequestStatus pending={false} error={assigneesQuery.error} onRetry={() => void assigneesQuery.refetch()} />
      )}
      {moveError && <FeedbackError>{moveError}</FeedbackError>}
      {boardFailure && <RequestStatus pending={false} error={boardFailure.error} onRetry={() => retryEdit(boardFailure)} />}
      <DndContext
        id={`planner-kanban-${board}`}
        sensors={sensors}
        accessibility={kanbanDragAccessibility}
        collisionDetection={detectStatus}
        onDragStart={startDrag}
        onDragCancel={cancelDrag}
        onDragEnd={finishDrag}
      >
        <div className={styles.board}>
          {taskStatuses.map(({ value, label }) => (
            <KanbanColumn
              key={value} status={value} label={label} tasks={groups[value]} today={today}
              canCreate={canCreate && value === 'new'} onOpen={openEditor}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null} className={styles.dragLayer}>
          {draggedTask && <TaskCardPreview task={draggedTask} today={today} />}
        </DragOverlay>
      </DndContext>
      {editor && (
        <TaskDialog
          key={editedId ?? 'new'}
          task={editedTask}
          assignees={assignees}
          onSave={createTask}
          onDelete={deleteTask}
          onEdit={editTask}
          saveFailure={editorFailure && { error: editorFailure.error, onRetry: () => retryEdit(editorFailure) }}
          onClose={closeEditor}
          onRestoreFocus={restoreFocus}
        />
      )}
    </div>
  );
}
