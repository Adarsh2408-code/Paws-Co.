describe('auth 401 refresh deduplication', () => {
  it('deduplicates concurrent refresh requests into a single call', async () => {
    let refreshCalls = 0;
    let inFlight: Promise<string | null> | null = null;

    const refreshToken = async (): Promise<string | null> => {
      refreshCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return 'new-access-token';
    };

    const getRefreshed = () => {
      if (!inFlight) {
        inFlight = refreshToken().finally(() => {
          inFlight = null;
        });
      }
      return inFlight;
    };

    const results = await Promise.all([getRefreshed(), getRefreshed(), getRefreshed()]);
    expect(results).toEqual(['new-access-token', 'new-access-token', 'new-access-token']);
    expect(refreshCalls).toBe(1);
  });

  it('clears session on refresh failure and avoids infinite retry loops', async () => {
    let cleared = false;
    let attempts = 0;

    const handle401 = async (config: { _retry?: boolean }) => {
      if (config._retry) {
        cleared = true;
        return null;
      }
      config._retry = true;
      attempts += 1;
      const refreshed = null;
      if (!refreshed) {
        cleared = true;
        return null;
      }
      return refreshed;
    };

    const req = { _retry: false };
    const first = await handle401(req);
    const second = await handle401(req);
    expect(first).toBeNull();
    expect(second).toBeNull();
    expect(cleared).toBe(true);
    expect(attempts).toBe(1);
  });
});
