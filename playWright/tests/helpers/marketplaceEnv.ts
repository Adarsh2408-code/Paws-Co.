export const API_BASE_URL = (process.env.E2E_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export interface E2ECredentials {
  email: string;
  password: string;
}

export function getBuyerCredentials(): E2ECredentials | null {
  const email = process.env.E2E_BUYER_EMAIL || process.env.E2E_LOGIN_EMAIL;
  const password = process.env.E2E_BUYER_PASSWORD || process.env.E2E_LOGIN_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

export function getSellerCredentials(): E2ECredentials | null {
  const email = process.env.E2E_SELLER_EMAIL;
  const password = process.env.E2E_SELLER_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

export async function loginViaApi(creds: E2ECredentials): Promise<{ accessToken: string; refreshToken?: string }> {
  const res = await fetch(`${API_BASE_URL}/Auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: creds.email, password: creds.password }),
  });
  if (!res.ok) {
    throw new Error(`API login failed (${res.status}) for ${creds.email}`);
  }
  const body = (await res.json()) as { accessToken?: string; refreshToken?: string; data?: { accessToken?: string; refreshToken?: string } };
  const payload = body.data ?? body;
  if (!payload.accessToken) {
    throw new Error('API login response did not contain accessToken');
  }
  return { accessToken: payload.accessToken, refreshToken: payload.refreshToken };
}
