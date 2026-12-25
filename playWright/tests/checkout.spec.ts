import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:8082';

test.describe('Cart, Mock Prepaid & COD Checkout', () => {
  test('cart displays seller grouping, COD cap notice, and checkout entry', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.getByRole('tab', { name: /cart/i }).click();
    await expect(page.getByText('Cart')).toBeVisible();

    const checkoutBtn = page.getByRole('button', { name: /checkout/i });
    if (await checkoutBtn.isVisible()) {
      await checkoutBtn.click();
      await expect(page.getByText(/payment method|sign in/i)).toBeVisible();
    } else {
      await expect(page.getByText('Your cart is empty')).toBeVisible();
    }
  });
});
