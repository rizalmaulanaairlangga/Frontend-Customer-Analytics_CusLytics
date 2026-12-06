import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleQuestionMark } from 'lucide-react'
import { useAnchoredPopup } from './useAnchoredPopup'
import { InfoTip } from '../InfoTip'
import { useLanguage } from '../../contexts/useLanguage'

const parseIso = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return year && month && day ? new Date(year, month - 1, day) : null
}
const toIso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const displayDate = (date: Date | null) => date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}` : ''
const monthName = (date: Date, locale: string, style: 'long' | 'short' = 'long') => new Intl.DateTimeFormat(locale, { month: style }).format(date)
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export const isValidIsoDate = (value: string): boolean => {
  if (!value || !ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const draftToIso = (draft: string, min?: string, max?: string): string | null => {
  const trimmed = draft.trim()
  if (ISO_DATE.test(trimmed)) {
    return isValidIsoDate(trimmed) && clampIso(trimmed, min, max) ? trimmed : null
  }
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!match) return null
  const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]))
  if (date.getFullYear() !== Number(match[3]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[1])) return null
  const iso = toIso(date)
  return clampIso(iso, min, max) ? iso : null
}
const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
const clampIso = (iso: string, min?: string, max?: string) => Boolean((!min || iso >= min) && (!max || iso <= max))
const clampDate = (date: Date, min?: string, max?: string) => {
  const iso = toIso(date)
  if (min && iso < min) return parseIso(min) ?? date
  if (max && iso > max) return parseIso(max) ?? date
  return date
}

interface DatePickerProps { value: string; onChange: (iso: string) => void; min?: string; max?: string; id?: string; 'aria-label'?: string; disabled?: boolean }

export function DatePicker({ value, onChange, min, max, id, 'aria-label': ariaLabel, disabled }: DatePickerProps) {
  const { t, locale, language } = useLanguage()
  const weekdays = language === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const [open, setOpen] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [draft, setDraft] = useState(displayDate(parseIso(value)))
  const initialFocus = clampDate(parseIso(value) ?? new Date(), min, max)
  const [view, setView] = useState(monthStart(initialFocus))
  const [monthPicker, setMonthPicker] = useState(false)
  const [focusDate, setFocusDate] = useState(initialFocus)
  const inputRef = useRef<HTMLInputElement>(null)
  const focusGridOnOpen = useRef(false)
  const yearListRef = useRef<HTMLDivElement>(null)
  const close = () => setOpen(false)
  const { triggerRef, popupRef, popupStyle } = useAnchoredPopup(open, close)
  const setTriggerRef = (node: HTMLDivElement | null) => { triggerRef.current = node }
  useEffect(() => { setDraft(displayDate(parseIso(value))) }, [value])
  useEffect(() => {
    if (!open) return
    const match = draft.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    const typed = match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])) : null
    const draftDate = typed && typed.getFullYear() === Number(match?.[3]) && typed.getMonth() === Number(match?.[2]) - 1 && typed.getDate() === Number(match?.[1]) && clampIso(toIso(typed), min, max) ? typed : null
    const selectedDate = clampDate(draftDate ?? parseIso(value) ?? new Date(), min, max)
    setView(monthStart(selectedDate))
    setFocusDate(selectedDate)
  }, [open, value, draft, min, max])
  useEffect(() => { if (monthPicker) yearListRef.current?.querySelector('.is-current-year')?.scrollIntoView({ block: 'center' }) }, [monthPicker])
  useEffect(() => { if (!open || monthPicker || !focusGridOnOpen.current) return; focusGridOnOpen.current = false; popupRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toIso(focusDate)}"]`)?.focus() }, [focusDate, monthPicker, open])

  const days = useMemo(() => {
    const first = monthStart(view)
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay())
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  }, [view])
  const todayIso = toIso(new Date())
  const yearMin = min ? Number(min.slice(0, 4)) : view.getFullYear() - 100
  const yearMax = max ? Number(max.slice(0, 4)) : view.getFullYear() + 20
  const years = Array.from({ length: Math.max(1, yearMax - yearMin + 1) }, (_, index) => yearMin + index)

  const minMonth = min ? min.slice(0, 7) : ''
  const maxMonth = max ? max.slice(0, 7) : ''
  const viewMonth = `${view.getFullYear()}-${String(view.getMonth() + 1).padStart(2, '0')}`
  const canPrevMonth = !minMonth || viewMonth > minMonth
  const canNextMonth = !maxMonth || viewMonth < maxMonth

  const commitTyped = () => {
    if (draft.trim() === '') { setInvalid(false); if (value) onChange(''); return }
    const iso = draftToIso(draft, min, max)
    if (iso) { onChange(iso); setView(monthStart(parseIso(iso)!)); setFocusDate(parseIso(iso)!); setInvalid(false) }
    else { setInvalid(true); setDraft(displayDate(parseIso(value))) }
  }
  const choose = (date: Date) => {
    const iso = toIso(date)
    if (!clampIso(iso, min, max)) return
    onChange(iso)
    setDraft(displayDate(date))
    close()
    inputRef.current?.focus()
  }
  const moveFocus = (delta: number, month = false) => {
    setFocusDate((current) => {
      const raw = month ? new Date(current.getFullYear(), current.getMonth() + delta, current.getDate()) : new Date(current.getFullYear(), current.getMonth(), current.getDate() + delta)
      const next = clampDate(raw, min, max)
      setView(monthStart(next))
      return next
    })
  }

  return <div className="ui-date-picker">
    <div className="ui-date-field-row">
      <div ref={setTriggerRef} className="ui-date-field">
        <input ref={inputRef} id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy" value={draft} min={min} max={max} aria-label={ariaLabel} aria-invalid={invalid || undefined} disabled={disabled} onClick={() => setOpen(true)} onChange={(event) => { const raw = event.target.value; if (ISO_DATE.test(raw)) { const iso = draftToIso(raw, min, max); if (iso) { const parsed = parseIso(iso)!; setDraft(displayDate(parsed)); setView(monthStart(parsed)); setFocusDate(parsed); setInvalid(false); onChange(iso) } setDraft(raw); return } const digits = raw.replace(/\D/g, '').slice(0, 8); const nextDraft = digits.length > 4 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}` : digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits; setDraft(nextDraft); const match = nextDraft.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (match) { const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])); if (date.getFullYear() === Number(match[3]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[1]) && clampIso(toIso(date), min, max)) { setView(monthStart(date)); setFocusDate(date); setInvalid(false); onChange(toIso(date)); setDraft(displayDate(date)) } } }} onBlur={commitTyped} onKeyDown={(event) => { if (event.key === 'Enter') { commitTyped(); inputRef.current?.blur() } else if (event.key === 'ArrowDown' || (event.key === 'ArrowDown' && event.altKey)) { event.preventDefault(); if (open) { focusGridOnOpen.current = true; popupRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toIso(focusDate)}"]`)?.focus() } else setOpen(true) } else if (event.key === 'Escape') close() }} />
        <button type="button" className="ui-date-trigger" aria-label={t('datePicker.openCalendar')} aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={() => setOpen((current) => !current)}><CalendarDays size={16} aria-hidden="true" /></button>
      </div>
      <InfoTip label={t('datePicker.helpAria')} icon={CircleQuestionMark}>{t('datePicker.help')}</InfoTip>
    </div>
    {open && createPortal(<div ref={popupRef} data-modal-portal="true" className="ui-date-popup" role="dialog" aria-label={t('datePicker.chooseDate')} style={popupStyle} onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); close(); inputRef.current?.focus() } }}>
      {!monthPicker ? <>
        <div className="ui-date-header"><button type="button" className="ui-date-month-toggle" onClick={() => setMonthPicker(true)}>{monthName(view, locale)} {view.getFullYear()} <ChevronDown size={15} aria-hidden="true" /></button><div><button type="button" aria-label={t('datePicker.prevMonth')} disabled={!canPrevMonth} onClick={() => moveFocus(-1, true)}><ChevronLeft size={16}/></button><button type="button" aria-label={t('datePicker.nextMonth')} disabled={!canNextMonth} onClick={() => moveFocus(1, true)}><ChevronRight size={16}/></button></div></div>
        <div className="ui-date-weekdays" aria-hidden="true">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="ui-date-grid" role="grid" aria-label={`${monthName(view, locale)} ${view.getFullYear()}`} onKeyDown={(event) => { if (event.key === 'ArrowRight') { event.preventDefault(); moveFocus(1) } else if (event.key === 'ArrowLeft') { event.preventDefault(); moveFocus(-1) } else if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(7) } else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(-7) } else if (event.key === 'PageDown') { event.preventDefault(); moveFocus(1, true) } else if (event.key === 'PageUp') { event.preventDefault(); moveFocus(-1, true) } else if (event.key === 'Enter') choose(focusDate) }}>
          {days.map((day) => { const iso = toIso(day); return <button key={iso} data-date={iso} type="button" role="gridcell" aria-selected={iso === value} aria-label={new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(day)} disabled={!clampIso(iso, min, max)} tabIndex={toIso(focusDate) === iso ? 0 : -1} className={`ui-date-day${day.getMonth() !== view.getMonth() ? ' is-outside' : ''}${iso === todayIso ? ' is-today' : ''}${iso === value ? ' is-selected' : ''}`} onFocus={() => setFocusDate(day)} onClick={() => choose(day)}>{day.getDate()}</button> })}
        </div>
      </> : <div ref={yearListRef} className="ui-date-year-list" role="listbox" aria-label={t('datePicker.chooseDate')}>{years.map((year) => <div key={year} className="ui-date-year-row"><button type="button" className={year === view.getFullYear() ? 'is-selected is-current-year' : ''} onClick={() => setView(monthStart(clampDate(new Date(year, view.getMonth(), 1), min, max)))}>{year}</button>{year === view.getFullYear() && <div className="ui-date-month-grid">{Array.from({ length: 12 }, (_, month) => { const ym = `${year}-${String(month + 1).padStart(2, '0')}`; const monthDisabled = Boolean((minMonth && ym < minMonth) || (maxMonth && ym > maxMonth)); return <button type="button" key={month} disabled={monthDisabled} className={month === view.getMonth() ? 'is-selected' : ''} onClick={() => { setView(new Date(year, month, 1)); setFocusDate(clampDate(new Date(year, month, 1), min, max)); setMonthPicker(false) }}>{monthName(new Date(year, month, 1), locale, 'short')}</button> })}</div>}</div>)}</div>}
      <div className="ui-date-footer"><button type="button" onClick={() => { onChange(''); setDraft(''); close(); inputRef.current?.focus() }}>{t('datePicker.clear')}</button><button type="button" disabled={!clampIso(todayIso, min, max)} onClick={() => choose(new Date())}>{t('datePicker.today')}</button></div>
    </div>, document.body)}
  </div>
}
