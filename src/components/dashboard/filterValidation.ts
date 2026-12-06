import type { DashboardFilters } from '../../types/analytics'

export type FilterValidationResult = { valid: true } | { valid: false; message: string }

export function isIsoDate(value: string): boolean {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function validateDashboardFilters(filters: DashboardFilters, minDate?: string, maxDate?: string): FilterValidationResult {
  if (!isIsoDate(filters.startDate) || !isIsoDate(filters.endDate)) {
    return { valid: false, message: 'Masukkan tanggal mulai dan tanggal selesai yang valid.' }
  }
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    return { valid: false, message: 'Tanggal mulai harus pada atau sebelum tanggal selesai.' }
  }
  if (minDate && ((filters.startDate && filters.startDate < minDate) || (filters.endDate && filters.endDate < minDate))) {
    return { valid: false, message: `Tanggal harus pada atau setelah ${minDate}.` }
  }
  if (maxDate && ((filters.startDate && filters.startDate > maxDate) || (filters.endDate && filters.endDate > maxDate))) {
    return { valid: false, message: `Tanggal harus pada atau sebelum ${maxDate}.` }
  }
  return { valid: true }
}
