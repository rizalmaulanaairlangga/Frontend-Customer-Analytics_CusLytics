import { useState, type FormEvent } from 'react'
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

export function FilterBar({ value, countries, minDate, maxDate, onChange, onApply }: FilterBarProps) {
  const { t } = useLanguage()
  const [validationMessage, setValidationMessage] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateDashboardFilters(value, minDate, maxDate)
    if (!validation.valid) {
      setValidationMessage(validation.message)
      return
    }
    setValidationMessage('')
    onApply(value)
  }

  function reset() {
    const emptyFilters = { startDate: '', endDate: '', country: '' }
    setValidationMessage('')
    onChange(emptyFilters)
    onApply(emptyFilters)
  }

  const startMax = value.endDate && maxDate ? (value.endDate < maxDate ? value.endDate : maxDate) : value.endDate || maxDate || undefined
  const endMin = value.startDate && minDate ? (value.startDate > minDate ? value.startDate : minDate) : value.startDate || minDate || undefined

  return (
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
  )
}
