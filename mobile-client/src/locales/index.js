import en from './en';
import ta from './ta';
import useAppStore from '../store/useAppStore';

export const translations = { en, ta };

/**
 * Resolves a nested key string like 'nav.home' from a translations dictionary.
 */
export function getTranslation(language = 'ta', key = '', params = {}) {
  const dict = translations[language] || translations.en;
  const keys = key.split('.');
  let result = dict;

  for (const k of keys) {
    if (result && typeof result === 'object' && k in result) {
      result = result[k];
    } else {
      // Fallback to English dictionary if key not found in chosen language
      let fallback = translations.en;
      for (const fk of keys) {
        if (fallback && typeof fallback === 'object' && fk in fallback) {
          fallback = fallback[fk];
        } else {
          fallback = null;
          break;
        }
      }
      result = fallback !== null ? fallback : key;
      break;
    }
  }

  if (typeof result === 'string' && params && typeof params === 'object') {
    Object.keys(params).forEach((paramKey) => {
      result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), params[paramKey]);
    });
  }

  return typeof result === 'string' ? result : key;
}

/**
 * React hook for dynamic localization inside components.
 * Automatically triggers re-render when language state changes in useAppStore.
 */
export function useTranslation() {
  const language = useAppStore((state) => state.language) || 'ta';
  const setLanguage = useAppStore((state) => state.setLanguage);

  const t = (key, params) => getTranslation(language, key, params);

  return {
    t,
    language,
    setLanguage,
    isTamil: language === 'ta',
    isEnglish: language === 'en',
    toggleLanguage: () => setLanguage(language === 'ta' ? 'en' : 'ta'),
  };
}

export default useTranslation;
