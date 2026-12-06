// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SalesProductsPage } from './SalesProductsPage'
import type { AnalyticsService, DashboardFilters, DashboardSnapshot } from '../types/analytics'

const filters: DashboardFilters = { startDate: '', endDate: '', country: '' }
const snapshot: DashboardSnapshot = {
  filters, interval: 'month', currencyCode: 'USD', source: 'api',
  metrics: {
    salesValue: { value: 1200, definition: 'Transaction value for included rows; not profit.' },
    uniqueInvoices: { value: 12, definition: 'Unique invoices under the supplied inclusion rules.' },
    unitsSold: { value: 38, definition: 'Units supplied by the analytics service.' },
    identifiedCustomers: { value: 7, definition: 'Customers with an identifier.' },
  },
  trend: [
    { period: '2026-01', label: 'Jan 2026', salesValue: 500, uniqueInvoices: 5, unitsSold: 15 },
    { period: '2026-02', label: 'Feb 2026', salesValue: 700, uniqueInvoices: 7, unitsSold: 23 },
  ],
  products: Array.from({ length: 12 }, (_, index) => ({
    productId: `ST-${String(index + 1).padStart(2, '0')}`, description: `Product ${index + 1}`,
    salesValue: 1200 - index * 20, unitsSold: 38 - index, uniqueInvoices: 12 - index,
  })),
  countries: [
    { country: 'Indonesia', transactionValue: 700, uniqueInvoices: 7 },
    { country: 'Malaysia', transactionValue: 500, uniqueInvoices: 5 },
  ],
  countryOptions: ['Indonesia', 'Malaysia'],
  customerSummary: { identifiedCustomers: 7, rfmStatus: 'pending' }, status: {},
}

const makeService = (resolve: (filters: DashboardFilters, interval: 'day' | 'week' | 'month') => DashboardSnapshot | Promise<DashboardSnapshot>): AnalyticsService => ({
  getDashboard: vi.fn(async (nextFilters, interval) => resolve(nextFilters, interval)),
})

describe('Sales & Products page', () => {
  it('shows an explicit loading state and recovers from a request error', async () => {
    let rejectRequest!: (error: Error) => void
    const pending = new Promise<DashboardSnapshot>((_resolve, reject) => { rejectRequest = reject })
    const service: AnalyticsService = { getDashboard: vi.fn(() => pending) }
    render(<SalesProductsPage service={service} />)
    expect(screen.getByLabelText('Memuat konten halaman')).toBeTruthy()
    rejectRequest(new Error('Backend unavailable.'))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText('Layanan belum tersedia saat ini.')).toBeTruthy()
  })

  it('shows only supplied figures, source state, and separate trend series', async () => {
    render(<SalesProductsPage service={makeService(() => snapshot)} />)
    expect(await screen.findByRole('heading', { name: 'Penjualan & Produk' })).toBeTruthy()
    const salesCard = screen.getByRole('article', { name: /Nilai penjualan/ })
    expect(salesCard.textContent).toContain('1.200')
    fireEvent.focus(within(salesCard).getByRole('button', { name: /Nilai penjualan/i }))
    expect(screen.getByRole('tooltip').textContent).toContain('not profit')
    expect(screen.getByRole('region', { name: /Tren penjualan/i })).toBeTruthy()
    expect(screen.getByRole('region', { name: /Tren invoice & unit/i })).toBeTruthy()
    expect(screen.getByLabelText('Tampilkan tren invoice atau unit')).toBeTruthy()
  })

  it('applies and resets one shared filter set and changes aggregation on the service', async () => {
    const service = makeService((nextFilters) => ({ ...snapshot, filters: nextFilters }))
    render(<SalesProductsPage service={service} />)
    await screen.findByRole('heading', { name: 'Penjualan & Produk' })
    fireEvent.change(screen.getByLabelText('Tanggal mulai'), { target: { value: '2026-01-01' } })
    fireEvent.click(screen.getByLabelText('Negara'))
    fireEvent.click(screen.getByRole('option', { name: 'Indonesia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan filter' }))
    await waitFor(() => expect(service.getDashboard).toHaveBeenLastCalledWith({ startDate: '2026-01-01', endDate: '', country: 'Indonesia' }, 'month', expect.any(AbortSignal)))
    expect(document.querySelector('.applied-sales-filters')?.textContent).toContain('2026-01-01')
    expect(document.querySelector('.applied-sales-filters')?.textContent).toContain('Indonesia')

    fireEvent.click(screen.getByRole('button', { name: 'Mingguan' }))
    await waitFor(() => expect(service.getDashboard).toHaveBeenLastCalledWith({ startDate: '2026-01-01', endDate: '', country: 'Indonesia' }, 'week', expect.any(AbortSignal)))
    fireEvent.click(screen.getByRole('button', { name: 'Atur ulang filter' }))
    await waitFor(() => expect(service.getDashboard).toHaveBeenLastCalledWith(filters, 'week', expect.any(AbortSignal)))
  })

  it('supports ranking metric, chart selection, search, sorting, and pagination', async () => {
    render(<SalesProductsPage service={makeService(() => snapshot)} />)
    await screen.findByRole('heading', { name: 'Penjualan & Produk' })
    fireEvent.click(screen.getByRole('button', { name: 'Unit terjual' }))
    expect(screen.getByRole('button', { name: 'Unit terjual' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByLabelText('Jumlah produk ditampilkan'))
    fireEvent.click(screen.getByRole('option', { name: '10 teratas' }))
    expect(screen.getAllByRole('button', { name: /ST-/ }).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /ST-01.*Product 1/i }))
    expect(screen.getByRole('button', { name: /Tampilkan semua produk/i })).toBeTruthy()
    expect(screen.getByText('Produk terpilih: ST-01')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Tampilkan semua produk/i }))

    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari produk' }), { target: { value: 'ST-12' } })
    expect(screen.getByText('ST-12')).toBeTruthy()
    expect(screen.queryByText('ST-01')).toBeNull()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari produk' }), { target: { value: '' } })
    fireEvent.click(screen.getByLabelText('Urutkan produk berdasarkan'))
    fireEvent.click(screen.getByRole('option', { name: 'Total unit' }))
    fireEvent.click(screen.getByLabelText('Baris per halaman'))
    fireEvent.click(screen.getByRole('option', { name: '5' }))
    expect(screen.getByText('Menampilkan 1–5 dari 12 produk')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Halaman berikutnya' }))
    expect(screen.getByText('Menampilkan 6–10 dari 12 produk')).toBeTruthy()
  })

  it('applies a country selection through the shared page filters and handles absent aggregates', async () => {
    const service = makeService((nextFilters) => ({ ...snapshot, filters: nextFilters }))
    render(<SalesProductsPage service={service} />)
    await screen.findByRole('heading', { name: 'Penjualan & Produk' })
    fireEvent.click(screen.getByLabelText('Negara'))
    fireEvent.click(screen.getByRole('option', { name: 'Indonesia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan filter' }))
    await waitFor(() => expect(service.getDashboard).toHaveBeenLastCalledWith({ ...filters, country: 'Indonesia' }, 'month', expect.any(AbortSignal)))

    const noAggregates = { ...snapshot, trend: snapshot.trend.map(({ period, label, salesValue }) => ({ period, label, salesValue })), countries: [], products: [] }
    cleanup()
    render(<SalesProductsPage service={makeService(() => noAggregates)} />)
    expect(await screen.findByText(/Agregat per negara tidak tersedia/i)).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Tampilkan tren invoice atau unit'))
    fireEvent.click(screen.getByRole('option', { name: 'Jumlah invoice' }))
    expect(screen.getByText(/Tren invoice belum tersedia/i)).toBeTruthy()
  })

  it('distinguishes missing backend configuration from a read failure', async () => {
    const service: AnalyticsService = { getDashboard: vi.fn().mockRejectedValue(new Error('Set VITE_API_BASE_URL before using API mode.')) }
    render(<SalesProductsPage service={service} />)
    expect(await screen.findByText(/Analitik penjualan belum tersedia/i)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('combobox', { name: 'Negara' }))
    expect(screen.getAllByRole('option').length).toBe(1)
  })

  it('keeps a successful empty result distinct from unavailable data and never substitutes zero', async () => {
    const emptySnapshot: DashboardSnapshot = {
      ...snapshot,
      metrics: {
        salesValue: { value: null, definition: 'No value reported.' },
        uniqueInvoices: { value: null, definition: 'No invoice count reported.' },
        unitsSold: { value: null, definition: 'No unit count reported.' },
        identifiedCustomers: { value: null, definition: 'No customer count reported.' },
      },
      trend: [], products: [], countries: [], countryOptions: [],
    }
    cleanup()
    render(<SalesProductsPage service={makeService(() => emptySnapshot)} />)
    expect(await screen.findByText(/Tidak ada hasil analitik untuk filter ini/i)).toBeTruthy()
    expect(screen.queryByText('0')).toBeNull()
    expect(screen.getByText(/Data produk belum tersedia/i)).toBeTruthy()
  })
})
