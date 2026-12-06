export type TelegramSettings = { token: string; chatId: string };
export const telegramTextLimit = 4096;
const defaultRetrySeconds = 300;

export class TelegramDeliveryError extends Error {
  readonly retryInSeconds?: number;

  constructor(message: string, retryInSeconds?: number) {
    super(message);
    this.retryInSeconds = retryInSeconds;
  }
}

export function readTelegramSettings(env: NodeJS.ProcessEnv): TelegramSettings | undefined {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!token && !chatId) return undefined;
  if (!token || !/^\d+:[\w-]+$/.test(token)) {
    throw new Error('Укажите действительный TELEGRAM_BOT_TOKEN.');
  }
  if (!chatId || !/^[1-9]\d*$/.test(chatId) || !Number.isSafeInteger(Number(chatId))) {
    throw new Error('Укажите числовой TELEGRAM_CHAT_ID личного чата с ботом.');
  }
  return { token, chatId };
}

export async function sendTelegramMessage(
  { token, chatId }: TelegramSettings, text: string, request = fetch,
) {
  const response = await request(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
    signal: AbortSignal.timeout(10_000),
    redirect: 'error',
  }).catch(() => {
    throw new TelegramDeliveryError('Подтверждение доставки Telegram не получено. Повтор пропущен.');
  });

  const result = await response.json().catch(() => null) as {
    ok?: boolean; error_code?: number; parameters?: { retry_after?: number };
  } | null;
  if (response.ok && result?.ok === true) return;

  const reportedCode = result?.error_code;
  const code = typeof reportedCode === 'number' && Number.isInteger(reportedCode) ? reportedCode : response.status;
  if (code === 429 || response.status === 503 || (result?.ok === false && code >= 500 && code < 600)) {
    const seconds = result?.parameters?.retry_after ?? defaultRetrySeconds;
    const retry = Number.isSafeInteger(seconds) && seconds >= 0 ? seconds : defaultRetrySeconds;
    throw new TelegramDeliveryError(`Telegram отклонил запрос (код ${code}).`, retry);
  }
  if (result?.ok === false || (response.status >= 400 && response.status < 500 && response.status !== 408)) {
    throw new TelegramDeliveryError(`Telegram отклонил запрос (код ${code}).`);
  }
  throw new TelegramDeliveryError('Подтверждение доставки Telegram не получено. Повтор пропущен.');
}
