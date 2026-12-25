import { test, expect } from '@playwright/test';
import { API_BASE_URL, getBuyerCredentials, loginViaApi } from './helpers/marketplaceEnv';

test.describe('Marketplace E2E — Verified Reviews Guard', () => {
  test('API blocks reviews from non-delivered buyers (403) and exposes review listing', async ({ request }, testInfo) => {
    const creds = getBuyerCredentials();
    testInfo.skip(!creds, 'Set E2E_BUYER_EMAIL and E2E_BUYER_PASSWORD to run reviews E2E.');

    const { accessToken } = await loginViaApi(creds!);
    const undeliveredProductId = Number(process.env.E2E_UNDELIVERED_PRODUCT_ID || 0);
    testInfo.skip(
      !undeliveredProductId,
      'Set E2E_UNDELIVERED_PRODUCT_ID to verify 403 review guard against an undelivered product.'
    );

    // Public listing endpoint succeeds
    const listRes = await request.get(`${API_BASE_URL}/products/${undeliveredProductId}/reviews`);
    expect(listRes.ok()).toBeTruthy();

    // Buyer without delivered SubOrder cannot post a review
    const createRes = await request.post(`${API_BASE_URL}/products/${undeliveredProductId}/reviews`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { rating: 5, title: 'Unauthorized Review', body: 'Should be blocked' },
    });
    expect([403, 409]).toContain(createRes.status());

    // Optional delivered product verification
    const deliveredProductId = Number(process.env.E2E_DELIVERED_PRODUCT_ID || 0);
    if (deliveredProductId > 0) {
      const okRes = await request.post(`${API_BASE_URL}/products/${deliveredProductId}/reviews`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: { rating: 5, title: 'Great quality', body: 'My pet loved this!' },
      });
      expect([201, 409]).toContain(okRes.status());
    }
  });
});
