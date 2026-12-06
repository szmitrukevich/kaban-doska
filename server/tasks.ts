import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { boards } from '../contracts/task.ts';
import type { Board, TaskCreateDraft, TaskDraft } from '../contracts/task.ts';
import { apiError, listAssignees, normalizeSubtasks, resolveAssignments, validateDate } from './api-data.ts';
import type { AssignmentFields } from './api-data.ts';
import type { PlannerStore } from './db.ts';
import { completedField, objectSchema, taskCreateFields, taskFields } from './schemas.ts';

type IdParams = { id: string };
type NewTask = Partial<TaskCreateDraft> & Pick<TaskCreateDraft, 'title' | 'priority'> & AssignmentFields;

export function registerTaskRoutes(app: FastifyInstance, store: PlannerStore) {
  app.get('/api/assignees', () => listAssignees(store));

  app.get<{ Params: { board: Board } }>('/api/boards/:board/tasks', {
    schema: { params: objectSchema({ board: { type: 'string', enum: boards } }) },
  }, ({ params }) => store.tasks.list().filter((task) => task.board === params.board));

  app.post<{ Body: NewTask }>('/api/boards/current/tasks', {
    schema: { body: objectSchema(taskCreateFields, { required: ['title', 'priority'] }) },
  }, ({ body }, reply) => {
    const { dueDate = null, title, description = '', priority, subtasks = [] } = body;
    const task = {
      title: title.trim(), description: description.trim(), priority, status: 'new' as const,
      board: 'current' as const,
      id: randomUUID(),
      ...resolveAssignments(store, body),
      subtasks: normalizeSubtasks(subtasks),
      dueDate: dueDate === null ? null : validateDate(dueDate),
    };
    store.tasks.insert(task);
    return reply.code(201).send(task);
  });

  app.patch<{ Params: IdParams; Body: Partial<TaskDraft> & AssignmentFields }>('/api/tasks/:id', {
    schema: { body: objectSchema(taskFields, { partial: true }) },
  }, ({ params, body }) => {
    const current = store.tasks.find(params.id);
    if (!current) throw apiError(404, 'Задача уже удалена.');

    const { dueDate, title, description, priority, status, subtasks } = body;
    const task = {
      ...current,
      title: title?.trim() ?? current.title,
      description: description?.trim() ?? current.description,
      priority: priority ?? current.priority,
      status: status ?? current.status,
      ...resolveAssignments(store, body, current.assignees),
      subtasks: subtasks === undefined ? current.subtasks : normalizeSubtasks(subtasks),
      dueDate: typeof dueDate === 'string' ? validateDate(dueDate) : dueDate === null ? null : current.dueDate,
    };
    store.tasks.replace(task);
    return task;
  });

  app.patch<{ Params: IdParams & { subtaskId: string }; Body: { done: boolean } }>('/api/tasks/:id/subtasks/:subtaskId', {
    schema: { body: objectSchema({ done: completedField }) },
  }, ({ params, body }) => {
    const task = store.tasks.find(params.id);
    if (!task) throw apiError(404, 'Задача уже удалена.');
    const subtask = task.subtasks.find(({ id }) => id === params.subtaskId);
    if (!subtask) throw apiError(404, 'Подзадача уже удалена.');
    subtask.done = body.done;
    store.tasks.replace(task);
    return subtask;
  });

  app.delete<{ Params: IdParams }>('/api/tasks/:id', ({ params }, reply) => {
    if (!store.tasks.remove(params.id)) throw apiError(404, 'Задача уже удалена.');
    return reply.code(204).send();
  });
}
