type TelegramWebApp = { initData: string; ready: () => void };

export function getTelegramWebApp() {
  const host = window as Window & { Telegram?: { WebApp?: TelegramWebApp } };
  return host.Telegram?.WebApp;
}
