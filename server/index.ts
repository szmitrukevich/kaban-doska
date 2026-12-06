import { createApp } from './app.ts';
import { apiPort } from './config.ts';
import { sendDailyDigests } from './daily-digest.ts';
import { openPlannerStore } from './db.ts';
import { runScheduledTasks, startScheduler } from './schedule.ts';
import { readTelegramSettings } from './telegram.ts';

const telegram = readTelegramSettings(process.env);
const production = process.env.NODE_ENV === 'production';
const store = openPlannerStore(process.env.PLANNER_DB_PATH ?? '.data/planner.sqlite');
const app = createApp(store, undefined, { telegram, requireTelegram: production });

try {
  const address = await app.listen({ host: '127.0.0.1', port: apiPort });
  console.log(`Planner API: ${address}`);

  const stopScheduler = startScheduler(
    (date) => { runScheduledTasks(store, date); },
    (error) => console.error('Ошибка расписания:', error),
  );
  const digestController = new AbortController();
  const logDigestError = (error: unknown, chatId?: string) =>
    console.error(`Не удалось отправить сводку в Telegram${chatId ? ` (${chatId})` : ''}:`, error);
  const stopDigest = telegram && startScheduler(
    (date) => sendDailyDigests(store, telegram, date, logDigestError, fetch, digestController.signal),
    logDigestError,
    8,
  );
  if (telegram) console.log('Сводка Telegram запланирована на 08:00 МСК.');

  function stop() {
    stopScheduler();
    stopDigest?.();
    digestController.abort();
    void app.close();
  }

  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  await app.close();
  console.error(error);
  process.exitCode = 1;
}
