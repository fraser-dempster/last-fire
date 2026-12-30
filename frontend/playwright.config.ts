import { defineConfig, devices } from '@playwright/test';

// Not the ports `npm run dev` uses, so both can run at once.
const API_PORT = 3101;
const PORT = 5274;
const url = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: 'e2e',
  // Vitest picks up .test and .spec files, and these aren't for it.
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: [
    {
      command: 'node ../backend/test/serve.ts',
      env: { PORT: String(API_PORT) },
      url: `http://127.0.0.1:${API_PORT}/api/today`,
    },
    {
      command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
      env: { API_PORT: String(API_PORT) },
      url,
    },
  ],
});
