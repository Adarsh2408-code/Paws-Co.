import { test, expect } from '@playwright/test';
import { getSellerCredentials, loginViaApi } from './helpers/marketplaceEnv';

test.describe('Marketplace E2E — Seller Fulfillment', () => {
  test('seller opens Seller Dashboard, views Products, and accesses Order Inbox actions', async ({ page }, testInfo) => {
    const creds = getSellerCredentials();
    testInfo.skip(!creds, 'Set E2E_SELLER_EMAIL and E2E_SELLER_PASSWORD to run seller fulfillment E2E.');

    const { accessToken } = await loginViaApi(creds!);
    await page.goto('/');
    await page.evaluate((token) => localStorage.setItem('auth_token', token), accessToken);
    await page.reload();

    await page.getByRole('tab', { name: /Account/i }).click();
    await expect(page.getByRole('button', { name: 'Open Seller Dashboard' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Open Seller Dashboard' }).click();

    await expect(page.getByText('Seller Dashboard')).toBeVisible();
    await expect(page.getByText('Order Inbox')).toBeVisible();
    await expect(page.getByText('Products')).toBeVisible();

    // Switch to Products tab and verify list/status controls render
    await page.getByText('Products', { exact: true }).click();
    await expect(page.getByText(/Quick Stock \/ Price|No products yet/i).first()).toBeVisible({ timeout: 15_000 });

    // Switch back to Order Inbox to confirm fulfillment workflow UI
    await page.getByText('Order Inbox', { exact: true }).click();
    await expect(page.getByText(/Confirm|Mark Packed|Ship|No orders found/i).first()).toBeVisible({ timeout: 15_000 });
  });
});
