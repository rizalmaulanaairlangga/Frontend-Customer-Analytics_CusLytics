// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DatePicker, isValidIsoDate } from './DatePicker'

function Controlled({ onChange, min, max, initial = '' }: { onChange: (iso: string) => void; min?: string; max?: string; initial?: string }) {
  const [value, setValue] = useState(initial)
  return <DatePicker aria-label="Test date" value={value} min={min} max={max} onChange={(iso) => { setValue(iso); onChange(iso) }} />
}

describe('isValidIsoDate', () => {
  it('accepts real ISO calendar dates', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true)
    expect(isValidIsoDate('2009-12-01')).toBe(true)
  })
  it('rejects malformed or impossible dates', () => {
    expect(isValidIsoDate('')).toBe(false)
    expect(isValidIsoDate('2024-2-9')).toBe(false)
    expect(isValidIsoDate('02/09/2024')).toBe(false)
    expect(isValidIsoDate('2023-02-29')).toBe(false)
    expect(isValidIsoDate('2024-13-01')).toBe(false)
    expect(isValidIsoDate('2024-04-31')).toBe(false)
    expect(isValidIsoDate('not-a-date')).toBe(false)
  })
})

describe('DatePicker valid-only input', () => {
  it('emits valid ISO date for a valid input', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Test date'), { target: { value: '2025-01-15' } })
    expect(onChange).toHaveBeenCalledWith('2025-01-15')
  })

  it('does not emit an impossible calendar date', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Test date'), { target: { value: '2025-02-30' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not emit a date outside min/max', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} min="2009-12-01" max="2011-12-09" />)
    fireEvent.change(screen.getByLabelText('Test date'), { target: { value: '2012-01-01' } })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Test date'), { target: { value: '2009-11-30' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('exposes native min/max and reverts invalid typed input', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} min="2009-12-01" max="2011-12-09" initial="2010-06-15" />)
    const input = screen.getByLabelText('Test date') as HTMLInputElement
    expect(input.getAttribute('min')).toBe('2009-12-01')
    expect(input.getAttribute('max')).toBe('2011-12-09')
    fireEvent.change(input, { target: { value: '99/99/9999' } })
    fireEvent.blur(input)
    expect(onChange).not.toHaveBeenCalledWith('9999-99-99')
    expect(input.value).not.toBe('99/99/9999')
  })

  it('shows a question-mark help tip that input dates must be valid dates from available data', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} min="2009-12-01" max="2011-12-09" />)
    const trigger = screen.getByRole('button', { name: 'Informasi tanggal' })
    expect(trigger).toBeTruthy()
    expect(trigger.querySelector('.lucide-circle-question-mark')).toBeTruthy()
    fireEvent.focus(trigger)
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip.textContent).toContain('Tanggal yang diinputkan hanya tanggal valid dari data yang tersedia')
  })
})
