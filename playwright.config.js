// Browser smoke tests: npm test (CI runs them on every push).
const { defineConfig, devices } = require('@playwright/test');

const port = 8099;
module.exports = defineConfig({
  testDir: 'tests',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    command: `node tools/serve.js . ${port}`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: !process.env.CI
  }
});
