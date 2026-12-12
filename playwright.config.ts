import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4273', reducedMotion: 'reduce' },
  timeout: 45000,
  expect: { timeout: 5000 },
  workers: 3,
  projects: [
    {
      name: 'chrome',
      use: { browserName: 'chromium', channel: 'chrome', viewport: { width: 1280, height: 900 } },
    },
    {
      name: 'phone',
      testIgnore: '**/accessibility.spec.ts',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4273 --strictPort',
    url: 'http://127.0.0.1:4273/',
    reuseExistingServer: true,
  },
})
