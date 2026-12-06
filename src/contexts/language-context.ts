import { createContext } from 'react'
import type { Language } from '../i18n'
import type { Translator } from '../i18n'

export interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: Translator
  locale: string
  htmlLang: string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)
