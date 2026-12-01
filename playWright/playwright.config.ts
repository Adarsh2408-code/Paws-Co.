import { defineConfig, devices } from '@playwright/test';
import { config as loadEnv } from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load from the `playWright` folder (not `process.cwd()` — breaks when the command is run from the repo root).
const configDir = __dirname;
const e2eEnvFiles = [path.join(configDir, '.env.e2e.local'), path.join(configDir, 'env.e2e')];
for (const p of e2eEnvFiles) {
  if (fs.existsSync(p)) {
    loadEnv({ path: p });
  }
}

// Run e2e from the `playWright` directory so `.. /sigma-platform` resolves correctly.
const frontendDir = path.resolve(process.cwd(), '../sigma-platform');

const webPort = Number(process.env.FRONTEND_E2E_PORT || 8082);
const baseURL = `http://localhost:${webPort}`;

const isCi = !!process.env.CI;

/**
 * E2E against the Sigma Expo web app (`sigma-platform` / `expo start --web`).
 * From `playWright/`: pnpm test:e2e
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 2 : 0,
  workers: isCi ? 1 : undefined,
  reporter: isCi ? 'github' : 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: {
    command: `pnpm exec expo start --web --localhost -p ${webPort}`,
    cwd: frontendDir,
    url: baseURL,
    reuseExistingServer: !isCi,
    timeout: 180_000,
    env: { ...process.env, CI: '1' },
  },
  projects: isCi
    ? [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
    : [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
      ],
});
