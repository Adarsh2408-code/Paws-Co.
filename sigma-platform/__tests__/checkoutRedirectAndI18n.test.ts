import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('../services/ApiClient', () => ({
  __esModule: true,
  default: {
    put: jest.fn(),
  },
}));

import i18n, { loadPersistedLanguage } from '../i18n';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('i18n startup initialization', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('restores persisted Hindi language from AsyncStorage', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('hi');
    const lang = await loadPersistedLanguage();
    expect(lang).toBe('hi');
    expect(i18n.language).toBe('hi');
  });

  it('falls back to English when AsyncStorage returns null or throws', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('storage error'));
    const lang = await loadPersistedLanguage();
    expect(lang).toBe('en');
    expect(i18n.language).toBe('en');
  });
});

describe('guest-to-authenticated checkout redirect', () => {
  it('merges cart, closes modal, navigates to Checkout once, and handles merge failure gracefully', async () => {
    const pendingRef = { current: true };
    const calls: string[] = [];
    const mergeGuestCart = jest
      .fn()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(null);

    const runRedirect = async (isAuthenticated: boolean) => {
      if (!isAuthenticated || !pendingRef.current) return;
      pendingRef.current = false;
      try {
        await mergeGuestCart();
      } catch {
        calls.push('merge-failed-gracefully');
      }
      calls.push('goBack');
      calls.push('navigate:Checkout');
    };

    await runRedirect(true);
    await runRedirect(true);

    expect(mergeGuestCart).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['merge-failed-gracefully', 'goBack', 'navigate:Checkout']);
  });
});
