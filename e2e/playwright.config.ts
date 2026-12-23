import { defineConfig } from '@playwright/test';
const DB = process.env.E2E_DATABASE_URL ?? 'postgres://wirdan:wirdan@localhost:5432/wirdan_e2e_test';
process.env.E2E_DATABASE_URL = DB;
export default defineConfig({
  testDir: '.', timeout: 60_000, workers: 4, fullyParallel: true, retries: 0, reporter: [['list']],
  // GitHub's runners ship Chrome, so nothing has to be downloaded there.
  use: { channel: process.env.CI ? 'chrome' : undefined, baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Africa/Algiers', actionTimeout: 8000 },
  webServer: [
    { command: 'node static.mjs ../apps/mobile/dist-e2e 4173', url: 'http://localhost:4173', reuseExistingServer: false },
    { command: 'node reset.mjs && node ../apps/api/src/create-admin.ts && node ../apps/api/src/server.ts', url: 'http://localhost:8080/health', reuseExistingServer: false, env: { DATABASE_URL: DB, JWT_SECRET: 'end-to-end-tests-only-not-a-real-secret', ADMIN_DIR: new URL('../apps/admin/dist', import.meta.url).pathname, CORS_ORIGINS: 'http://localhost:4173', ADMIN_EMAIL: 'root@example.com', ADMIN_PASSWORD: 'root test password', TRUST_PROXY: 'true' } },
  ],
});
