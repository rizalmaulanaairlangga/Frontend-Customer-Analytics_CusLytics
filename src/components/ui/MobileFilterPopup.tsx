import { useEffect, type ReactNode } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useLanguage } from '../../contexts/useLanguage'

interface MobileFilterPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  summary?: string
  title: string
  closeLabel: string
  toggleLabel: string
  children: ReactNode
}

export function MobileFilterPopup({ open, onOpenChange, summary, title, closeLabel, toggleLabel, children }: MobileFilterPopupProps) {
  const { t } = useLanguage()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  return (
    <>
      <button
        className="mobile-filter-toggle"
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-label={toggleLabel}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>{t('filter.toggle')}</span>
        {summary && <span className="mobile-filter-toggle__summary">{summary}</span>}
      </button>
      <div className={`mobile-filter-panel${open ? ' is-open' : ''}`}>
        <div className="mobile-filter-panel__head">
          <span>{title}</span>
          <button type="button" className="mobile-filter-close" onClick={() => onOpenChange(false)} aria-label={closeLabel}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </>
  )
}
