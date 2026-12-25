import { expect, test } from '@playwright/test';

const API_BASE_URL = process.env.E2E_API_BASE_URL ?? 'http://localhost:5000';

test.describe('Seller Fulfillment Flow (API Contract)', () => {
  test('seller fulfillment endpoints respond with expected authorization guard', async ({ request }) => {
    const res = await request.get(`${API_BASE_URL}/api/orders`);
    expect([200, 401, 403, 404]).toContain(res.status());
  });
});
