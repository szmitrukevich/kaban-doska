import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { apiPort } from './server/config.ts';

const proxy = { '/api': `http://127.0.0.1:${apiPort}` };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@contracts': fileURLToPath(new URL('./contracts', import.meta.url)),
    },
  },
});
