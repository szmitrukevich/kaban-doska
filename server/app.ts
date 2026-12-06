import Fastify from 'fastify';
import type { FastifyError } from 'fastify';
import { createAssigneeDirectory, localAssignee } from './api-data.ts';
import type { PlannerStore } from './db.ts';
import { registerExpenseRoutes } from './expenses.ts';
import { registerRecurringRoutes } from './recurring.ts';
import { registerTaskRoutes } from './tasks.ts';
import { requireTelegramMember } from './telegram-auth.ts';
import type { TelegramSettings } from './telegram.ts';

type AppOptions = { telegram?: TelegramSettings; requireTelegram?: boolean };

export function createApp(store: PlannerStore, now = () => new Date(), options: AppOptions = {}) {
  const { telegram, requireTelegram = Boolean(telegram) } = options;
  if (requireTelegram && !telegram) {
    throw new Error('В production необходим TELEGRAM_BOT_TOKEN и список TELEGRAM_CHAT_IDS либо один TELEGRAM_CHAT_ID.');
  }
  const app = Fastify({ ajv: { customOptions: { coerceTypes: false, removeAdditional: false } } });
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    const message = status >= 500 ? 'Ошибка сервера.'
      : error.validation ? 'Проверьте поля и формат данных.' : error.message;
    return reply.code(status).send({ message });
  });
  app.addHook('onClose', async () => { store.close(); });
  if (requireTelegram && telegram) requireTelegramMember(app, store, telegram, now);
  const assignees = createAssigneeDirectory(store, () => {
    if (!telegram) return [localAssignee];
    return telegram.members.map(({ chatId, assigneeId }, index) => ({
      id: assigneeId,
      name: store.telegramName(chatId) ?? (assigneeId === localAssignee.id ? localAssignee.name : `Участник ${index + 1}`),
    }));
  });
  registerTaskRoutes(app, store, assignees);
  registerExpenseRoutes(app, store);
  registerRecurringRoutes(app, store, now, assignees);
  return app;
}
