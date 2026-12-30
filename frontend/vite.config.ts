import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser tests have a backend of their own, on another port.
const api = `http://127.0.0.1:${process.env.API_PORT ?? 3001}`;

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': api } },
  build: { rollupOptions: { input: ['index.html', 'art.html', 'privacy.html'] } },
});
