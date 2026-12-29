import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch: '**/*.spec.js',
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8765',
    channel: process.env.CHROME_CHANNEL,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'npm start', url: 'http://127.0.0.1:8765' },
})
