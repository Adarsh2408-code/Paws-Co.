import AsyncStorage from "@react-native-async-storage/async-storage";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import RestAuthService from "../services/RestAuthService";
import en from "./locales/en.json";
import hi from "./locales/hi.json";

export type SupportedLanguage = "en" | "hi";

export const LANGUAGE_STORAGE_KEY = "pawsco_preferred_language_v1";

const resources = {
  en: { translation: en },
  hi: { translation: hi },
} as const;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });
}

export async function hydrateStoredLanguage(): Promise<SupportedLanguage> {
  try {
    const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === "hi" || stored === "en") {
      if (i18n.language !== stored) {
        await i18n.changeLanguage(stored);
      }
      return stored;
    }
  } catch {
    // Fallback to English if local storage is unavailable
  }
  return "en";
}

export async function setAppLanguage(
  language: SupportedLanguage,
  options: { syncProfile?: boolean } = {}
): Promise<void> {
  await i18n.changeLanguage(language);
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);

  if (options.syncProfile) {
    await RestAuthService.patchUserPreferencesMe({ language });
  }
}

export default i18n;
