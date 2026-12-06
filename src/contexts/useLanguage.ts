import { useContext } from 'react'
import { DEFAULT_LANGUAGE, LANGUAGE_META, translate, type Language, type MessageKey, type MessageParams } from '../i18n'
import { LanguageContext } from './language-context'

const fallback = {
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: (key: MessageKey | string, params?: MessageParams, fallbackText?: string) => translate(DEFAULT_LANGUAGE, key, params, fallbackText),
  locale: LANGUAGE_META[DEFAULT_LANGUAGE].locale,
  htmlLang: LANGUAGE_META[DEFAULT_LANGUAGE].htmlLang,
}

export function useLanguage() {
  return useContext(LanguageContext) ?? fallback
}

export type LanguageMode = Language
