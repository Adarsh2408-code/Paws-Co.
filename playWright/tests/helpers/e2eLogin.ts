import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

const loginVisibleTimeout = 20_000;
const afterApiLoginTimeout = 90_000;

function normalizeE2EValue(s: string | undefined): string {
  if (s == null) return '';
  // Windows newlines in .env; avoid stray CR breaking login
  return s.replace(/\r$/, '').trim();
}

export function getE2ECredentials(): { email: string; password: string } | null {
  const email = normalizeE2EValue(process.env.E2E_LOGIN_EMAIL);
  const passwordStr = normalizeE2EValue(
    process.env.E2E_LOGIN_PASSWORD == null ? undefined : String(process.env.E2E_LOGIN_PASSWORD)
  );
  if (!email || passwordStr.length === 0) return null;
  return { email, password: passwordStr };
}

/** Log in on web; requires API reachable at sigma-platform `API_BASE_URL`. */
export async function loginAsE2EUser(page: Page): Promise<void> {
  const creds = getE2ECredentials();
  if (!creds) {
    throw new Error('Set E2E_LOGIN_EMAIL and E2E_LOGIN_PASSWORD');
  }
  await page.goto('/');
  await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: loginVisibleTimeout });
  await page.getByPlaceholder('Phone number, username, or email').last().fill(creds.email);
  await page.getByPlaceholder('Password', { exact: true }).last().fill(creds.password);
  await page.getByText('Log in', { exact: true }).last().click();
  await expect(page.getByText('Explore', { exact: true }).last()).toBeVisible({
    timeout: afterApiLoginTimeout,
  });
}
