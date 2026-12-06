import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LANGUAGE, isLanguage, LANGUAGE_META, LANGUAGE_STORAGE_KEY, translate, type Language, type MessageKey, type MessageParams } from '../i18n'
import { LanguageContext } from './language-context'

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Browser storage can be unavailable; fall back to the default language.
  }
  if (typeof document !== 'undefined' && isLanguage(document.documentElement.lang)) return document.documentElement.lang
  return DEFAULT_LANGUAGE
}

function persistLanguage(next: Language) {
  try { localStorage.setItem(LANGUAGE_STORAGE_KEY, next) } catch { /* Language remains active for this session. */ }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage)

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next)
    persistLanguage(next)
  }, [])

  useLayoutEffect(() => {
    const meta = LANGUAGE_META[language] ?? LANGUAGE_META[DEFAULT_LANGUAGE]
    document.documentElement.lang = meta.htmlLang
    document.documentElement.dataset.language = meta.code
    persistLanguage(language)
  }, [language])

  const t = useCallback((key: MessageKey | string, params?: MessageParams, fallback?: string) => translate(language, key, params, fallback), [language])

  const value = useMemo(() => {
    const meta = LANGUAGE_META[language] ?? LANGUAGE_META[DEFAULT_LANGUAGE]
    return { language, setLanguage, t, locale: meta.locale, htmlLang: meta.htmlLang }
  }, [language, setLanguage, t])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
