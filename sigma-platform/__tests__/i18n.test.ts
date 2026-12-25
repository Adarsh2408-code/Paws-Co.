const storageMap = new Map<string, string>();

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => storageMap.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      storageMap.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      storageMap.delete(key);
    }),
  },
}));

const mockPatchPrefs = jest.fn();
jest.mock("../services/RestAuthService", () => ({
  __esModule: true,
  default: {
    patchUserPreferencesMe: (...args: unknown[]) => mockPatchPrefs(...args),
  },
}));

import i18n, { hydrateStoredLanguage, LANGUAGE_STORAGE_KEY, setAppLanguage } from "../i18n";
import en from "../i18n/locales/en.json";
import hi from "../i18n/locales/hi.json";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe("i18n en/hi localization", () => {
  beforeEach(() => {
    storageMap.clear();
    jest.clearAllMocks();
  });

  it("maintains full key parity between English and Hindi locales", () => {
    expect(collectKeys(hi)).toEqual(collectKeys(en));
  });

  it("persists language locally and syncs to user profile when authenticated", async () => {
    mockPatchPrefs.mockResolvedValue({});

    await setAppLanguage("hi", { syncProfile: true });
    expect(i18n.language).toBe("hi");
    expect(storageMap.get(LANGUAGE_STORAGE_KEY)).toBe("hi");
    expect(mockPatchPrefs).toHaveBeenCalledWith({ language: "hi" });
    expect(i18n.t("tabs.home")).toBe("होम");

    // Guest switch does not call backend
    mockPatchPrefs.mockClear();
    await setAppLanguage("en", { syncProfile: false });
    expect(i18n.language).toBe("en");
    expect(mockPatchPrefs).not.toHaveBeenCalled();
  });

  it("hydrates stored language on app startup", async () => {
    storageMap.set(LANGUAGE_STORAGE_KEY, "hi");
    const loaded = await hydrateStoredLanguage();
    expect(loaded).toBe("hi");
    expect(i18n.language).toBe("hi");
  });
});
