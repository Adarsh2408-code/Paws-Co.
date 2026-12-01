import { test, expect } from '@playwright/test';
import { getE2ECredentials, loginAsE2EUser } from './helpers/e2eLogin';

test.describe('Expo web — feed / create post', () => {
  test('creates a text post from the home feed', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    testInfo.skip(!getE2ECredentials(), 'Set E2E_LOGIN_EMAIL and E2E_LOGIN_PASSWORD (e.g. playWright/.env.e2e.local).');

    await loginAsE2EUser(page);

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByText('Create Selection')).toBeVisible();

    await page.getByText('Text post', { exact: true }).click();
    await expect(page.getByText('Compose text post')).toBeVisible();

    const caption = `E2E feed post ${Date.now()}`;
    await page.getByPlaceholder('Write a caption…').fill(caption);
    await page.getByText('Share text post', { exact: true }).click();

    await expect(page.getByText(caption, { exact: true })).toBeVisible({ timeout: 90_000 });
  });
});
