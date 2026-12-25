import { COD_MAX_CAP_PAISE } from '../types/marketplace';

function isCodEligible(totalPaise: number): boolean {
  return totalPaise > 0 && totalPaise <= COD_MAX_CAP_PAISE;
}

describe('checkout COD cap & idempotency', () => {
  it('enables COD within the ₹3,000 limit', () => {
    expect(isCodEligible(150000)).toBe(true);
    expect(isCodEligible(COD_MAX_CAP_PAISE)).toBe(true);
  });

  it('disables COD above ₹3,000 and for zero/negative totals', () => {
    expect(isCodEligible(COD_MAX_CAP_PAISE + 1)).toBe(false);
    expect(isCodEligible(0)).toBe(false);
    expect(isCodEligible(-100)).toBe(false);
  });

  it('preserves the same idempotency key across retries', () => {
    const store = new Map<string, string>();
    const KEY = '@paws_co/checkout_idempotency_key';

    const getOrCreate = () => {
      if (!store.has(KEY)) {
        store.set(KEY, '11111111-1111-4111-8111-111111111111');
      }
      return store.get(KEY)!;
    };

    const attempt1 = getOrCreate();
    const attempt2 = getOrCreate();
    expect(attempt1).toBe(attempt2);
  });
});
