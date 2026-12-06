// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { CustomerAnalyticsPage } from './CustomerAnalyticsPage'
import type { CustomerAnalyticsService, CustomerAnalyticsSnapshot } from '../types/customerAnalytics'

const snapshot: CustomerAnalyticsSnapshot = {
  summary: { eligibleCustomers: 2, customersWithRfmProfiles: 1, observationDate: '2026-08-31', analysisPeriod: { start: '2026-01-01', end: '2026-08-31' }, segmentationStatus: 'unavailable' },
  distributions: { recency: [{ label: '0–30 hari', count: 1, rangeStart: 0, rangeEnd: 30 }], frequency: [], monetary: [] },
  customers: [{ customerId: '0003', recency: 12, frequency: 4, monetary: 72, clusterLabel: null, profile: null }], currencyCode: 'USD', source: 'api',
}

describe('CustomerAnalyticsPage', () => {
  it('animates loaded numeric RFM counts with a count-up number animation', async () => {
    const service: CustomerAnalyticsService = { getSnapshot: vi.fn().mockResolvedValue(snapshot) }
    render(<MemoryRouter><CustomerAnalyticsPage service={service} /></MemoryRouter>)

    const eligibleCustomers = await screen.findByLabelText(/Pelanggan yang memenuhi syarat: 2/)
    const customersWithRfm = screen.getByLabelText(/Pelanggan dengan profil RFM: 1/)
    const eligibleCount = eligibleCustomers.querySelector('strong .count-up')
    const rfmCount = customersWithRfm.querySelector('strong .count-up')
    expect(eligibleCount).toBeTruthy()
    expect(rfmCount).toBeTruthy()
    expect(eligibleCount?.querySelector('.sr-only')?.textContent).toBe('2')
    expect(rfmCount?.querySelector('.sr-only')?.textContent).toBe('1')
  })

  it('shows a same-layout shimmer instead of zero values while the RFM request is pending', () => {
    const service: CustomerAnalyticsService = { getSnapshot: vi.fn(() => new Promise<CustomerAnalyticsSnapshot | null>(() => {})) }
    const { container } = render(<MemoryRouter><CustomerAnalyticsPage service={service} /></MemoryRouter>)
    const skeleton = container.querySelector('.page-skeleton-customers')
    expect(skeleton?.getAttribute('aria-busy')).toBe('true')
    expect(skeleton?.querySelectorAll('.customer-kpi')).toHaveLength(4)
    expect(skeleton?.querySelectorAll('.customer-chart-panel')).toHaveLength(2)
    expect(skeleton?.querySelectorAll('.customer-directory tbody tr')).toHaveLength(6)
    expect(screen.queryByText(/^0$/)).toBeNull()
  })

  it('keeps empty data cards, charts, and directory hidden while the backend is still loading', () => {
    const service: CustomerAnalyticsService = { getSnapshot: vi.fn(() => new Promise<CustomerAnalyticsSnapshot | null>(() => {})) }
    const { container } = render(<MemoryRouter><CustomerAnalyticsPage service={service} /></MemoryRouter>)
    const page = container.querySelector('.customer-analytics-page')
    expect(page?.querySelector('.page-skeleton-customers')).toBeTruthy()
    expect(page?.querySelector('.customer-explorer:not([aria-hidden="true"])')).toBeNull()
    expect(page?.querySelector('.customer-directory:not([aria-hidden="true"])')).toBeNull()
    expect(screen.queryByLabelText('Ringkasan pelanggan dan segmentasi')).toBeNull()
    expect(screen.queryByRole('img', { name: /Sebaran.*jumlah data/i })).toBeNull()
  })

  it('shows four source-backed summary cards and keeps RFM distinct from clustering', async () => {
    const service: CustomerAnalyticsService = { getSnapshot: vi.fn().mockResolvedValue(snapshot) }
    render(<MemoryRouter><CustomerAnalyticsPage service={service} /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Analitik Pelanggan' })).toBeTruthy()
    expect(screen.getByText(/Periode analisis:/).textContent).toContain('2026-01-01')
    expect(screen.getByText(/Periode analisis:/).textContent).toContain('2026-08-31')
    expect(screen.getByLabelText(/Pelanggan yang memenuhi syarat: 2/)).toBeTruthy()
    expect(screen.getByLabelText(/Pelanggan dengan profil RFM: 1/)).toBeTruthy()
    expect(screen.getByLabelText(/Pelanggan yang memenuhi syarat: 2/).querySelector('strong .count-up .sr-only')?.textContent).toBe('2')
    expect(screen.getByLabelText(/Pelanggan dengan profil RFM: 1/).querySelector('strong .count-up .sr-only')?.textContent).toBe('1')
    expect(screen.getByText('0003')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Lihat detail pelanggan 0003' }))
    expect(screen.getByRole('dialog', { name: 'Pelanggan 0003' })).toBeTruthy()
    expect(screen.getAllByText('2026-08-31').length).toBeGreaterThan(0)
    expect(screen.getByText('Periode perhitungan').parentElement?.textContent).toContain('2026-01-01')
    expect(screen.getByText('Periode perhitungan').parentElement?.textContent).toContain('2026-08-31')
  })

  it('keeps the loading state while the backend reports it is not ready, then shows data when processing completes', async () => {
    const service: CustomerAnalyticsService = { getSnapshot: vi.fn().mockRejectedValueOnce({ status: 503 }).mockResolvedValueOnce(snapshot) }
    render(<MemoryRouter><CustomerAnalyticsPage service={service} /></MemoryRouter>)
    expect(screen.getByRole('status', { name: 'Memuat konten halaman' })).toBeTruthy()
    expect(screen.queryByText(/Analitik pelanggan gagal dimuat/i)).toBeNull()
    const eligibleCustomers = await screen.findByLabelText(/Pelanggan yang memenuhi syarat: 2/, {}, { timeout: 3000 })
    expect(eligibleCustomers.querySelector('strong .count-up .sr-only')?.textContent).toBe('2')
    expect(service.getSnapshot).toHaveBeenCalledTimes(2)
  })

  it('shows unavailable, loading, and retryable error states without treating missing data as zero', async () => {
    const unavailable: CustomerAnalyticsService = { getSnapshot: vi.fn().mockResolvedValue(null) }
    const { rerender } = render(<MemoryRouter><CustomerAnalyticsPage service={unavailable} /></MemoryRouter>)
    expect(await screen.findByText(/Layanan belum tersedia saat ini/i)).toBeTruthy()
    expect(screen.queryByText(/^0$/)).toBeNull()

    let rejectRequest!: (reason: Error) => void
    const rejected = new Promise<CustomerAnalyticsSnapshot | null>((_, reject) => { rejectRequest = reject })
    const failed: CustomerAnalyticsService = { getSnapshot: vi.fn().mockReturnValue(rejected) }
    rerender(<MemoryRouter><CustomerAnalyticsPage service={failed} /></MemoryRouter>)
    expect(screen.getByRole('status', { name: 'Memuat konten halaman' })).toBeTruthy()
    rejectRequest(new Error('Backend not reachable.'))
    expect(await screen.findByText('Tidak dapat terhubung ke layanan. Periksa koneksi internet Anda.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    await waitFor(() => expect(failed.getSnapshot).toHaveBeenCalledTimes(2))
  })
})
