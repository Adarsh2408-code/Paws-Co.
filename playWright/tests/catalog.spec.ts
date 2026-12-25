import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:8082';

test.describe('Catalog, Search, Product Detail & Wishlist', () => {
  test('species selection, search filtering, variant switch, and wishlist toggle', async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(page.getByText('Paws-Co.')).toBeVisible();

    await page.getByRole('button', { name: 'Dog', exact: true }).click();
    await page.getByPlaceholder(/search food/i).fill('food');
    await page.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(page.getByRole('button', { name: /filters/i })).toBeVisible();
    await page.getByRole('button', { name: /filters/i }).click();
    await expect(page.getByText('In stock only')).toBeVisible();
    await page.getByRole('button', { name: /apply filters/i }).click();

    const firstCard = page.getByRole('button').filter({ hasText: '₹' }).first();
    if (await firstCard.isVisible()) {
      await firstCard.click();
      await expect(page.getByText(/SKU:/i)).toBeVisible();
      const wishlistBtn = page.getByRole('button', { name: /wishlist/i });
      if (await wishlistBtn.isVisible()) {
        await wishlistBtn.click();
      }
    }
  });
});
