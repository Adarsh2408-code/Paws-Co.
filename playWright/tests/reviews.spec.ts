import { expect, test } from '@playwright/test';

const API_BASE_URL = process.env.E2E_API_BASE_URL ?? 'http://localhost:5000';

test.describe('Verified Buyer Reviews', () => {
  test('unauthenticated or non-delivered review submission is blocked', async ({ request }) => {
    const res = await request.post(`${API_BASE_URL}/api/products/seed-product-1/reviews`, {
      data: { rating: 5, comment: 'Great product' },
    });
    expect([401, 403, 404]).toContain(res.status());
  });
});
