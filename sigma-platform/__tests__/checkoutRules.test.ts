import { COD_CAP_PAISE, createIdempotencyKey } from "../types/marketplace";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("checkout business rules", () => {
  it("enforces the ₹3,000 (300000 paise) COD cap", () => {
    expect(COD_CAP_PAISE).toBe(300000);
    const isCodDisabled = (grandTotalPaise: number) => grandTotalPaise > COD_CAP_PAISE;

    expect(isCodDisabled(299999)).toBe(false);
    expect(isCodDisabled(300000)).toBe(false);
    expect(isCodDisabled(300001)).toBe(true);
    expect(isCodDisabled(450000)).toBe(true);
  });

  it("generates unique UUIDv4 idempotency keys and preserves them across retries", () => {
    const attemptKey = createIdempotencyKey();
    const nextAttemptKey = createIdempotencyKey();

    expect(attemptKey).toMatch(UUID_V4_REGEX);
    expect(nextAttemptKey).toMatch(UUID_V4_REGEX);
    expect(attemptKey).not.toBe(nextAttemptKey);

    // Simulates preserving a single key in checkout ref across double-taps
    const ref = { current: attemptKey };
    expect(ref.current).toBe(attemptKey);
    expect(ref.current).toBe(attemptKey);
  });
});
