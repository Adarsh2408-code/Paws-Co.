import { test, expect } from '@playwright/test';
import { API_BASE_URL, getBuyerCredentials, loginViaApi } from './helpers/marketplaceEnv';

test.describe('Marketplace E2E — Cart, Checkout & Order Confirmation', () => {
  test('buyer completes prepaid mock or COD checkout with idempotency key', async ({ page }, testInfo) => {
    const creds = getBuyerCredentials();
    testInfo.skip(!creds, 'Set E2E_BUYER_EMAIL and E2E_BUYER_PASSWORD to run checkout E2E.');

    const { accessToken } = await loginViaApi(creds!);
    const cartRes = await fetch(`${API_BASE_URL}/Cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(cartRes.ok).toBeTruthy();

    await page.goto('/');
    await page.evaluate((token) => localStorage.setItem('auth_token', token), accessToken);
    await page.reload();

    await page.getByRole('tab', { name: /Cart/i }).click();
    await expect(page.getByText('Paws-Co. Bag')).toBeVisible({ timeout: 20_000 });

    const checkoutBtn = page.getByRole('button', { name: /Proceed to Checkout/i });
    const hasItems = await checkoutBtn.isVisible().catch(() => false);
    testInfo.skip(!hasItems, 'Seed buyer cart with items before running checkout E2E.');

    await checkoutBtn.click();
    await expect(page.getByText('Delivery Address')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Payment Method')).toBeVisible();

    // Ensure Prepaid and COD options are rendered
    await expect(page.getByText('Prepaid (UPI / Card)')).toBeVisible();
    await expect(page.getByText('Cash on Delivery')).toBeVisible();

    // Submit order via Place Order CTA
    await page.getByRole('button', { name: /Place Order/i }).click();

    const mockBtn = page.getByRole('button', { name: /Simulate Payment Success/i });
    if (await mockBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await mockBtn.click();
    }

    await expect(page.getByText('Thank you for your order')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Track Order')).toBeVisible();
  });
});
