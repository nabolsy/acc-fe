import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import i18n, { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n';

type Direction = 'rtl' | 'ltr';

interface LanguageContextValue {
  language: SupportedLanguage;
  direction: Direction;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const rtlLanguages: readonly SupportedLanguage[] = ['ar'];

const resolveInitialLanguage = (): SupportedLanguage => {
  const stored = i18n.language as SupportedLanguage | undefined;
  if (stored && SUPPORTED_LANGUAGES.includes(stored)) {
    return stored;
  }
  return 'ar';
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(resolveInitialLanguage);

  const direction: Direction = rtlLanguages.includes(language) ? 'rtl' : 'ltr';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = direction;
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
  }, [language, direction]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    if (!SUPPORTED_LANGUAGES.includes(lang)) return;
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const value = useMemo(
    () => ({ language, direction, setLanguage, toggleLanguage }),
    [language, direction, setLanguage, toggleLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
};
