import { defineConfig, ReporterDescription } from '@playwright/test';
import { config } from './src/config/env.config.js';

const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { open: 'never' }],
];

if (config.isCi) {
  reporters.push(['junit', { outputFile: 'test-results/junit.xml' }]);
}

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
  reporter: reporters,
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
});
