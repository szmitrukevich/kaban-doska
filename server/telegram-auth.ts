import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { PlannerStore } from './db.ts';
import type { TelegramSettings } from './telegram.ts';

const maxAgeSeconds = 24 * 60 * 60;
const allowedClockSkewSeconds = 60;

function readTelegramUser(data: string, secret: Buffer, now: Date) {
  const params = new URLSearchParams(data);
  if (new Set(params.keys()).size !== params.size) return null;

  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;

  const authDate = params.get('auth_date');
  if (!authDate || !/^\d+$/.test(authDate)) return null;
  const age = Math.floor(now.getTime() / 1000) - Number(authDate);
  if (age > maxAgeSeconds || age < -allowedClockSkewSeconds) return null;

  params.delete('hash');
  params.sort();
  const checkString = Array.from(params, ([key, value]) => `${key}=${value}`).join('\n');
  const expected = createHmac('sha256', secret).update(checkString).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null;

  try {
    const user = JSON.parse(params.get('user') ?? 'null') as {
      id?: unknown; first_name?: unknown; last_name?: unknown;
    } | null;
    const id = user?.id;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null;
    const name = [user?.first_name, user?.last_name]
      .filter((part): part is string => typeof part === 'string').join(' ').trim();
    return { id: String(id), name };
  } catch {
    return null;
  }
}

export function requireTelegramMember(
  app: FastifyInstance, store: PlannerStore, { token, members }: TelegramSettings, now: () => Date,
) {
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const allowedIds = new Set(members.map(({ chatId }) => chatId));

  app.addHook('onRequest', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const authorization = request.headers.authorization;
    const data = authorization?.match(/^tma (\S+)$/i)?.[1];
    const user = data && readTelegramUser(data, secret, now());

    if (!user) {
      return reply.code(401).send({ message: 'Откройте планер заново из меню вашего Telegram-бота.' });
    }
    if (!allowedIds.has(user.id)) {
      return reply.code(403).send({ message: 'Этот планер доступен только приглашённым участникам.' });
    }
    if (user.name) store.rememberTelegramName(user.id, user.name);
  });
}
