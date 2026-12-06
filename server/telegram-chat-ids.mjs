const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!token || !/^\d+:[\w-]+$/.test(token)) {
  throw new Error('Укажите TELEGRAM_BOT_TOKEN в файле настроек.');
}

const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, {
  method: 'POST',
  signal: AbortSignal.timeout(10_000),
  redirect: 'error',
}).catch(() => { throw new Error('Не удалось связаться с Telegram.'); });

const result = await response.json().catch(() => null);
if (!response.ok || !result?.ok || !Array.isArray(result.result)) {
  const reason = response.status === 409
    ? 'У бота уже работает webhook или другой процесс getUpdates.'
    : `Telegram вернул HTTP ${response.status}.`;
  throw new Error(reason);
}

const chats = new Map();
for (const { message } of result.result) {
  const chat = message?.chat;
  if (chat?.type === 'private') chats.set(chat.id, { id: chat.id, username: chat.username, name: chat.first_name });
}

if (chats.size) console.table([...chats.values()]);
else console.log('Личные чаты не найдены. Отправьте боту новое сообщение и повторите команду.');
