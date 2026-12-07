import { useState, type FormEvent } from 'react'
import { MobileFilterPopup } from '../ui/MobileFilterPopup'
import type { DashboardFilters } from '../../types/analytics'
import { validateDashboardFilters } from './filterValidation'
import { Select } from '../ui/Select'
import { DatePicker } from '../ui/DatePicker'
import { useLanguage } from '../../contexts/useLanguage'

interface FilterBarProps {
  value: DashboardFilters
  countries: string[]
  minDate?: string
  maxDate?: string
  onChange: (filters: DashboardFilters) => void
  onApply: (filters: DashboardFilters) => void
}

function shortDateRange(start: string, end: string, locale: string): string {
  const startDate = new Date(`${start}T00:00:00`)
  const endDate = new Date(`${end}T00:00:00`)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return `${start} – ${end}`
  if (startDate.getFullYear() === endDate.getFullYear() && startDate.getMonth() === endDate.getMonth()) {
    const monthYear = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' }).format(endDate)
    return `${startDate.getDate()}–${endDate.getDate()} ${monthYear}`
  }
  const format = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: '2-digit' })
  return `${format.format(startDate)} – ${format.format(endDate)}`
}

export function FilterBar({ value, countries, minDate, maxDate, onChange, onApply }: FilterBarProps) {
  const { t, locale } = useLanguage()
  const [validationMessage, setValidationMessage] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateDashboardFilters(value, minDate, maxDate)
    if (!validation.valid) {
      setValidationMessage(validation.message)
      return
    }
    setValidationMessage('')
    onApply(value)
    setMobileOpen(false)
  }

  function reset() {
    const emptyFilters = { startDate: '', endDate: '', country: '' }
    setValidationMessage('')
    onChange(emptyFilters)
    onApply(emptyFilters)
    setMobileOpen(false)
  }

  const startMax = value.endDate && maxDate ? (value.endDate < maxDate ? value.endDate : maxDate) : value.endDate || maxDate || undefined
  const endMin = value.startDate && minDate ? (value.startDate > minDate ? value.startDate : minDate) : value.startDate || minDate || undefined

  const summaryParts = [
    value.country || null,
    value.startDate && value.endDate ? shortDateRange(value.startDate, value.endDate, locale) : value.startDate || value.endDate || null,
  ].filter(Boolean)
  const summary = summaryParts.length ? summaryParts.join(' · ') : t('filter.allData')

  return (
    <div className="filter-bar-wrap">
      <MobileFilterPopup
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        summary={summary}
        title={t('filter.formAria')}
        closeLabel={t('filter.close')}
        toggleLabel={t('filter.formAria')}
      >
        <form className="filter-bar" onSubmit={submit} aria-label={t('filter.formAria')}>
      <div className="filter-fields">
        <label className="field-label">
          <span>{t('filter.startDate')}</span>
          <DatePicker aria-label={t('filter.startDate')} value={value.startDate} onChange={(startDate) => onChange({ ...value, startDate })} min={minDate || undefined} max={startMax} />
        </label>
        <label className="field-label">
          <span>{t('filter.endDate')}</span>
          <DatePicker aria-label={t('filter.endDate')} value={value.endDate} onChange={(endDate) => onChange({ ...value, endDate })} min={endMin} max={maxDate || undefined} />
        </label>
        <label className="field-label field-country">
          <span>{t('filter.country')}</span>
          <Select aria-label={t('filter.country')} value={value.country} onChange={(country) => onChange({ ...value, country })}>
            <option value="">{t('filter.allCountries')}</option>
            {countries.map((country) => <option key={country} value={country}>{country}</option>)}
          </Select>
        </label>
      </div>
      <div className="filter-actions">
        <button className="button button-primary" type="submit">{t('filter.apply')}</button>
        <button className="button button-quiet" type="button" onClick={reset}>{t('filter.reset')}</button>
      </div>
      {validationMessage && <p className="form-error" role="alert">{validationMessage}</p>}
        </form>
      </MobileFilterPopup>
    </div>
  )
}
