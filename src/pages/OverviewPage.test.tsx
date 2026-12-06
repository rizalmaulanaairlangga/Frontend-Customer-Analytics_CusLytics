// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { OverviewPage } from './OverviewPage'
import type { AnalyticsService, DashboardSnapshot } from '../types/analytics'

const snapshot: DashboardSnapshot = {
  source: 'demo', filters: { startDate: '', endDate: '', country: '' }, interval: 'month',
  metrics: {
    salesValue: { value: 100, definition: 'Qualifying transaction value, not profit.' },
    uniqueInvoices: { value: 10, definition: 'Unique qualifying invoices.' },
    unitsSold: { value: 20, definition: 'Qualifying units.' },
    identifiedCustomers: { value: 5, definition: 'Customers with valid identifiers.' },
  },
  trend: [{ period: '2025-01', label: 'Jan', salesValue: 100 }],
  products: [], countryOptions: ['France'],
  customerSummary: { identifiedCustomers: 5, rfmStatus: 'pending', rfmMessage: 'Not available in demo.' }, status: {},
}

function renderPage(service: AnalyticsService) {
  return render(<MemoryRouter><OverviewPage service={service} /></MemoryRouter>)
}

describe('OverviewPage', () => {
  it('shows KPI values and identifies the demo source', async () => {
    const service = { getDashboard: vi.fn().mockResolvedValue(snapshot) }
    renderPage(service)

    expect(await screen.findByText('Data demo:')).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Nilai penjualan: 100' }).textContent).toContain('Nilai penjualan')
    expect(screen.getByRole('article', { name: 'Jumlah invoice: 10' }).textContent).toContain('10')
  })

  it('applies the same date and country filter to the dashboard request', async () => {
    const user = userEvent.setup()
    const service = { getDashboard: vi.fn().mockResolvedValue(snapshot) }
    renderPage(service)
    await screen.findByText('Data demo:')
    await user.click(screen.getByRole('button', { name: /Filter/ }))
    fireEvent.change(screen.getByLabelText('Tanggal mulai'), { target: { value: '2025-01-01' } })
    fireEvent.change(screen.getByLabelText('Tanggal selesai'), { target: { value: '2025-01-31' } })
    await user.click(screen.getByLabelText('Negara'))
    await user.click(screen.getByRole('option', { name: 'France' }))
    expect(screen.getByRole('combobox', { name: 'Negara' }).textContent).toContain('France')
    await user.click(screen.getByRole('button', { name: 'Terapkan filter' }))

    await waitFor(() => expect(service.getDashboard).toHaveBeenLastCalledWith(
      { startDate: '2025-01-01', endDate: '2025-01-31', country: 'France' }, 'month', expect.any(AbortSignal),
    ))
  })

  it('shows a retryable error without replacing it with demo values', async () => {
    const service = { getDashboard: vi.fn().mockRejectedValue(new Error('Service unavailable')) }
    renderPage(service)

    expect(await screen.findByText('Layanan belum tersedia saat ini.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy()
    expect(screen.queryByText('Data demo:')).toBeNull()
  })

  it('shows loading and empty states from the selected service', async () => {
    const loadingService = { getDashboard: vi.fn(() => new Promise<DashboardSnapshot>(() => {})) }
    const loadingView = renderPage(loadingService)
    expect(screen.getByRole('status', { name: 'Memuat konten halaman' })).toBeTruthy()
    loadingView.unmount()

    const emptySnapshot: DashboardSnapshot = {
      ...snapshot,
      metrics: {
        salesValue: { value: null, definition: 'Not available.' },
        uniqueInvoices: { value: null, definition: 'Not available.' },
        unitsSold: { value: null, definition: 'Not available.' },
        identifiedCustomers: { value: null, definition: 'Not available.' },
      },
      trend: [], products: [],
      customerSummary: { identifiedCustomers: null, rfmStatus: 'unavailable' },
    }
    renderPage({ getDashboard: vi.fn().mockResolvedValue(emptySnapshot) })
    expect(await screen.findByText('Tidak ada hasil untuk filter ini')).toBeTruthy()
  })

  it('retries a failed request without changing the source mode', async () => {
    const service = { getDashboard: vi.fn()
      .mockRejectedValueOnce(new Error('Temporary connection error'))
      .mockResolvedValue(snapshot) }
    renderPage(service)
    await screen.findByText('Terjadi kesalahan yang tidak terduga. Silakan coba kembali beberapa saat lagi.')
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))

    expect(await screen.findByText('Data demo:')).toBeTruthy()
    expect(service.getDashboard).toHaveBeenCalledTimes(2)
  })
})
