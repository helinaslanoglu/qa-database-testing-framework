import { defineConfig } from '@playwright/test';
import { config } from './src/config/env.config.js';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: false,
  workers: config.workers,
  forbidOnly: config.isCi,
  retries: config.isCi ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
});
