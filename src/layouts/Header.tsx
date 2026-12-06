import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { RefObject } from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { LanguageIcon } from '../components/icons/LanguageIcon'
import { defaultDatasetId, navigationItems } from './navigation'
import { useTheme } from '../contexts/useTheme'
import { useLanguage } from '../contexts/useLanguage'
import { useGuestAuth } from '../contexts/GuestAuthContext'
import { LANGUAGE_META, SUPPORTED_LANGUAGES } from '../i18n'

interface HeaderProps { onOpenNavigation: () => void; mobileOpen: boolean; menuButtonRef: RefObject<HTMLButtonElement | null> }

export function Header({ onOpenNavigation, mobileOpen, menuButtonRef }: HeaderProps) {
  const { pathname, search } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { language, setLanguage, t } = useLanguage()
  const { logout } = useGuestAuth()
  const [spinKey, setSpinKey] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const requestedDataset = new URLSearchParams(search).get('dataset')
  const activeDataset = navigationItems.find((item) => item.id === requestedDataset)?.label ?? defaultDatasetId
  const current = pathname === '/' ? activeDataset : navigationItems.find((item) => item.to === pathname)?.label ?? activeDataset
  const themeAction = theme === 'dark' ? t('app.theme.light') : t('app.theme.dark')
  const languageMeta = LANGUAGE_META[language]
  const toggleLanguage = () => {
    const index = SUPPORTED_LANGUAGES.indexOf(language)
    setLanguage(SUPPORTED_LANGUAGES[(index + 1) % SUPPORTED_LANGUAGES.length])
  }
  return (
    <header className="topbar">
      <button ref={menuButtonRef} className="mobile-menu-button" type="button" aria-label={t('header.openNavigation')} aria-controls="primary-navigation" aria-expanded={mobileOpen} onClick={onOpenNavigation} hidden={mobileOpen}>
        {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>
      <nav className="breadcrumbs" aria-label={t('header.breadcrumbAria')}><span>{t('header.analysis')}</span><span className="breadcrumb-divider">/</span><strong>{current}</strong></nav>
      <div className="topbar-actions">
        <button className="language-toggle" type="button" onClick={toggleLanguage} aria-label={t('app.language.toggle')} title={`${t('app.language.toggle')}: ${languageMeta.label}`} lang={languageMeta.htmlLang}>
          <LanguageIcon size={19} className="language-toggle__icon" />
          <span className="language-toggle__label">{languageMeta.shortLabel}</span>
        </button>
        <button className="theme-toggle" type="button" onClick={() => { toggleTheme(); setSpinning(!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)); setSpinKey((key) => key + 1) }} aria-label={themeAction} title={themeAction} aria-pressed={theme === 'dark'}>
          <span className="theme-toggle__tilt"><span key={spinKey} className={`theme-toggle__spin${spinning ? ' is-spinning' : ''}`} onAnimationEnd={() => setSpinning(false)}><Moon className="theme-toggle__moon" size={20} aria-hidden="true"/><Sun className="theme-toggle__sun" size={20} aria-hidden="true"/></span></span>
        </button>
        <button className="logout-toggle" type="button" onClick={() => { void logout() }} aria-label="Keluar sesi tamu" title="Keluar sesi tamu">
          <span className="logout-toggle__label">Keluar</span>
        </button>
      </div>
    </header>
  )
}
