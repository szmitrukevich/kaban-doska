import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { ExpenseDraft } from '../contracts/expense.ts';
import { apiError, validateDate } from './api-data.ts';
import type { PlannerStore } from './db.ts';
import { expenseFields, objectSchema } from './schemas.ts';

type IdParams = { id: string };

function expenseRecord(body: ExpenseDraft, id: string) {
  return { ...body, id, title: body.title.trim(), date: validateDate(body.date) };
}

export function registerExpenseRoutes(app: FastifyInstance, store: PlannerStore) {
  app.get('/api/expenses', () => store.expenses.list());

  app.post<{ Body: ExpenseDraft }>('/api/expenses', {
    schema: { body: objectSchema(expenseFields) },
  }, ({ body }, reply) => {
    const expense = expenseRecord(body, randomUUID());
    store.expenses.insert(expense);
    return reply.code(201).send(expense);
  });

  app.put<{ Params: IdParams; Body: ExpenseDraft }>('/api/expenses/:id', {
    schema: { body: objectSchema(expenseFields) },
  }, ({ params, body }) => {
    const expense = expenseRecord(body, params.id);
    if (!store.expenses.replace(expense).changes) throw apiError(404, 'Эта трата уже удалена.');
    return expense;
  });

  app.delete<{ Params: IdParams }>('/api/expenses/:id', ({ params }, reply) => {
    if (!store.expenses.remove(params.id)) throw apiError(404, 'Эта трата уже удалена.');
    return reply.code(204).send();
  });
}
