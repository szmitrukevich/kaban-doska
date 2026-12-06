import Fastify from 'fastify';
import type { FastifyError } from 'fastify';
import type { PlannerStore } from './db.ts';
import { registerExpenseRoutes } from './expenses.ts';
import { registerRecurringRoutes } from './recurring.ts';
import { registerTaskRoutes } from './tasks.ts';

export function createApp(store: PlannerStore, now = () => new Date()) {
  const app = Fastify({ ajv: { customOptions: { coerceTypes: false, removeAdditional: false } } });
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    const message = status >= 500 ? 'Ошибка сервера.'
      : error.validation ? 'Проверьте поля и формат данных.' : error.message;
    return reply.code(status).send({ message });
  });
  app.addHook('onClose', async () => { store.close(); });
  registerTaskRoutes(app, store);
  registerExpenseRoutes(app, store);
  registerRecurringRoutes(app, store, now);
  return app;
}
