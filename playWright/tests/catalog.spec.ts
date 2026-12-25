import { test, expect } from '@playwright/test';
import { getBuyerCredentials } from './helpers/marketplaceEnv';

test.describe('Marketplace E2E — Catalog, Filters, PDP & Wishlist', () => {
  test('filters by species, searches catalog, opens PDP, switches variant, and toggles wishlist', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(page.getByText('Thoughtful Pet Care')).toBeVisible({ timeout: 20_000 });

    // Filter by Dog species pill
    await page.getByRole('button', { name: 'Dog' }).first().click();
    await expect(page.getByText(/items/i)).toBeVisible({ timeout: 15_000 });

    // Open filter sheet and toggle In Stock Only
    await page.getByRole('button', { name: /Filters/i }).click();
    await expect(page.getByText('Filter Catalog')).toBeVisible();
    await page.getByRole('button', { name: 'In Stock Only' }).click();
    await page.getByRole('button', { name: 'Apply Filters' }).click();

    // Open first product card when seeded catalog has items
    const productCards = page.locator('[role="button"]').filter({ hasText: '₹' });
    const count = await productCards.count();
    testInfo.skip(count === 0, 'No seeded products available from API.');

    await productCards.first().click();
    await expect(page.getByText('Delivery & COD Eligibility')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Return Policy')).toBeVisible();

    // Switch variant chip if multiple variants exist
    const variantSection = page.getByText('Select Variant');
    if (await variantSection.isVisible()) {
      const chips = page.locator('button, [role="button"]').filter({ hasText: /kg|g|ml|pack|small|medium|large/i });
      if ((await chips.count()) > 1) {
        await chips.nth(1).click();
      }
    }

    // Check wishlist button behavior (opens Auth for guests, toggles for authenticated buyer)
    const creds = getBuyerCredentials();
    if (!creds) {
      await page.getByRole('button', { name: /Save/i }).click();
      await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: 10_000 });
    }
  });
});
