import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Preferences } from '@capacitor/preferences';
import { AppError, detectLocale, formatError, isLocale, translate, type Locale, type Translate } from './i18n';

const LANGUAGE_KEY = 'bbx-language';

export async function loadLanguage(languages: readonly string[]): Promise<Locale> {
  const { value } = await Preferences.get({ key: LANGUAGE_KEY });
  if (value === null) return detectLocale(languages);
  if (!isLocale(value)) throw new AppError('Unsupported saved language setting.');
  return value;
}

export async function saveLanguage(locale: Locale): Promise<void> {
  await Preferences.set({ key: LANGUAGE_KEY, value: locale });
}

interface LanguageContextValue {
  locale: Locale;
  t: Translate;
  changeLanguage: (locale: Locale) => Promise<void>;
  languageBusy: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => detectLocale(navigator.languages));
  const [languageBusy, setLanguageBusy] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const saving = useRef(false);
  const t: Translate = (key, values) => translate(locale, key, values);
  useEffect(() => {
    let active = true;
    loadLanguage(navigator.languages).then(value => {
      if (active) setLocale(value);
    }).catch(error => {
      if (active) setLoadError(error);
    }).finally(() => { if (active) setLanguageBusy(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  async function changeLanguage(next: Locale) {
    if (languageBusy || saving.current) throw new AppError('A save is already in progress. Please wait.');
    saving.current = true; setLanguageBusy(true);
    try {
      await saveLanguage(next);
      setLocale(next);
      setLoadError(null);
    } catch {
      throw new AppError('Could not save the language setting. Your previous language is unchanged.');
    } finally {
      saving.current = false; setLanguageBusy(false);
    }
  }
  return <LanguageContext.Provider value={{ locale, t, changeLanguage, languageBusy }}>
    {loadError !== null && <div className="error language-error" role="alert">
      {t('Could not load the language setting. Your device language is being used.')} {formatError(loadError, locale)}
      <button className="text-button" onClick={() => setLoadError(null)}>{t('Dismiss error')}</button>
    </div>}
    {children}
  </LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage requires LanguageProvider.');
  return context;
}
