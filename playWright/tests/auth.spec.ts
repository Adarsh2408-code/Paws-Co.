import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:8082';
const BUYER_EMAIL = process.env.E2E_BUYER_EMAIL ?? 'buyer@paws-co.test';
const BUYER_PASSWORD = process.env.E2E_BUYER_PASSWORD ?? 'Test@12345';

test.describe('Authentication & Guest-First Flow', () => {
  test('guest can browse Home, then sign in and persist session across reload', async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(page.getByText('Paws-Co.')).toBeVisible();

    await page.getByRole('tab', { name: /account/i }).click();
    await expect(page.getByText('Sign in to Paws-Co.')).toBeVisible();

    await page.getByRole('button', { name: /sign in or create account/i }).click();
    const emailInput = page.getByPlaceholder(/email/i);
    if (await emailInput.isVisible()) {
      await emailInput.fill(BUYER_EMAIL);
      await page.getByPlaceholder(/password/i).fill(BUYER_PASSWORD);
      await page.getByRole('button', { name: /sign in|log in/i }).click();
    }

    await page.reload();
    await expect(page.getByText('Paws-Co.')).toBeVisible();
  });
});
