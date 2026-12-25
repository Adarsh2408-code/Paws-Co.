import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ApiClient from '../services/ApiClient';
import en from './en.json';
import hi from './hi.json';

export type SupportedLanguage = 'en' | 'hi';

const LANGUAGE_STORAGE_KEY = '@paws_co/preferred_language';

void i18n.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  resources: {
    en: { translation: en },
    hi: { translation: hi },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export async function loadPersistedLanguage(): Promise<SupportedLanguage> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    const lang: SupportedLanguage = saved === 'hi' ? 'hi' : 'en';
    await i18n.changeLanguage(lang);
    return lang;
  } catch {
    await i18n.changeLanguage('en');
    return 'en';
  }
}

export async function changeAppLanguage(
  lang: SupportedLanguage,
  isAuthenticated: boolean,
): Promise<void> {
  await i18n.changeLanguage(lang);
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);

  if (isAuthenticated) {
    try {
      await ApiClient.put('/api/user-preferences', { preferredLanguage: lang });
    } catch {
      // Backend preference endpoint is optional / may not yet be deployed on this branch.
    }
  }
}

export default i18n;
