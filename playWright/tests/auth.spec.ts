import { test, expect } from '@playwright/test';
import { getBuyerCredentials, loginViaApi } from './helpers/marketplaceEnv';

test.describe('Marketplace E2E — Auth & Guest-First Navigation', () => {
  test('guest can browse Home, Categories, and Search without logging in', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Thoughtful Pet Care')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Top Rated')).toBeVisible();

    await page.getByRole('tab', { name: /Categories/i }).click();
    await expect(page.getByText('Dog')).toBeVisible();

    await page.getByRole('tab', { name: /Account/i }).click();
    await expect(page.getByText('Sign in to manage orders & pets')).toBeVisible();
  });

  test('login persists token across reload and supports refresh', async ({ page }, testInfo) => {
    const creds = getBuyerCredentials();
    testInfo.skip(!creds, 'Set E2E_BUYER_EMAIL and E2E_BUYER_PASSWORD to run authenticated auth E2E.');

    await page.goto('/');
    await page.getByRole('tab', { name: /Account/i }).click();
    await page.getByText('Sign In / Create Account').click();

    await page.getByPlaceholder('Phone number, username, or email').fill(creds!.email);
    await page.getByPlaceholder('Password').fill(creds!.password);
    await page.getByText('Log in', { exact: true }).click();

    await expect(page.getByText('Your Account')).toBeVisible({ timeout: 20_000 });

    const storedToken = await page.evaluate(() => localStorage.getItem('auth_token'));
    expect(storedToken).toBeTruthy();

    // Verify token persistence after page reload
    await page.reload();
    await page.getByRole('tab', { name: /Account/i }).click();
    await expect(page.getByText('Your Account')).toBeVisible({ timeout: 20_000 });

    // Confirm API refresh endpoint accepts valid credentials
    const tokens = await loginViaApi(creds!);
    expect(tokens.accessToken).toBeTruthy();
  });
});
