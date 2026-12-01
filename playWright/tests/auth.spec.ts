import { test, expect } from '@playwright/test';
import { getE2ECredentials, loginAsE2EUser } from './helpers/e2eLogin';

/** Splash screen navigates to Login after ~2s (see `SplashScreen`). */
const loginVisibleTimeout = 20_000;

test.describe('Expo web — auth', () => {
  test('shows login after splash (Welcome Back)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: loginVisibleTimeout });
    await expect(page.getByText('Log in', { exact: true })).toBeVisible();
  });

  test('stays on login when submitting with empty fields', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: loginVisibleTimeout });
    // RN web does not use `window.alert` for `Alert.alert`; the screen should remain.
    await page.getByText('Log in', { exact: true }).click();
    await expect(page.getByText('Welcome Back')).toBeVisible();
  });

  test('navigates to sign up from login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: loginVisibleTimeout });

    await page.getByText('Sign up', { exact: true }).click();
    await expect(page.getByText('Create Account')).toBeVisible();
    await expect(page.getByText(/Join our community/i)).toBeVisible();
  });

  test('forgot password screen and return via Back to Login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Welcome Back')).toBeVisible({ timeout: loginVisibleTimeout });

    await page.getByText('Forgot password?').click();
    // Unique to forgot flow (avoids clashing with login link "Forgot password?")
    await expect(page.getByText('Send code')).toBeVisible();
    await expect(
      page.getByText(/we.*send a verification code to reset your password/i)
    ).toBeVisible();

    await page.getByText('Back to Login').click();
    // React Navigation on web keeps prior screens mounted; the active login is the last matching input.
    await expect(page.getByPlaceholder('Phone number, username, or email').last()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Expo web — login with email and password', () => {
  test('fills email and password, submits, and reaches main app', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    testInfo.skip(
      !getE2ECredentials(),
      'Set E2E_LOGIN_EMAIL and E2E_LOGIN_PASSWORD (e.g. playWright/.env.e2e.local).'
    );

    await loginAsE2EUser(page);
  });
});
