import ky, { isHTTPError } from 'ky';

export const api = ky.create({
  prefix: '/api',
  retry: 0,
  hooks: {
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
