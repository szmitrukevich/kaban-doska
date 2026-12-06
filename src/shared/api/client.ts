import ky, { isHTTPError } from 'ky';
import { getTelegramWebApp } from '@/shared/lib/telegram-web-app';

export const api = ky.create({
  prefix: '/api',
  retry: 0,
  hooks: {
    beforeRequest: [({ request }) => {
      const initData = getTelegramWebApp()?.initData;
      if (initData) request.headers.set('Authorization', `tma ${initData}`);
    }],
    beforeError: [({ error }) => {
      if (isHTTPError(error)) {
        const data = error.data;
        if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string') {
          return new Error(data.message, { cause: error });
        }
      }
      return new Error('Не удалось связаться с сервером.', { cause: error });
    }],
  },
});
