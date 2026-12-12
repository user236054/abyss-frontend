import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const laravel = { target: 'http://127.0.0.1:8000' };

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/login': laravel,
      '/passkeys': laravel,
      '/user': laravel,
      '/sanctum': laravel,
    },
  },
});