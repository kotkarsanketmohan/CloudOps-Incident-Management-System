import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 600000,

  expect: {
    timeout: 15000
  },

  workers: 1,
  retries: 0,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:5173',
    browserName: 'chromium',
    channel: 'chrome',
    headless: false,

    viewport: {
      width: 1280,
      height: 720
    },

    video: {
      mode: 'on',
      size: {
        width: 1280,
        height: 720
      }
    },

    launchOptions: {
      slowMo: 1000,
      args: ['--start-maximized']
    },

    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  }
});