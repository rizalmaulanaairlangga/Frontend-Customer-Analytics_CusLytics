// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CustomerDirectory } from './CustomerDirectory'
import type { CustomerRfmRecord } from '../../types/customerAnalytics'

const customers: CustomerRfmRecord[] = Array.from({ length: 8 }, (_, index) => ({ customerId: `C-${String(index + 1).padStart(2, '0')}`, recency: index + 1, frequency: 8 - index, monetary: 80 - index, clusterLabel: null, profile: null }))

describe('CustomerDirectory', () => {
  it('searches string IDs, sorts, paginates, and resets presentation filters', () => {
    const onSelect = vi.fn()
    render(<CustomerDirectory customers={customers} currencyCode="USD" onSelect={onSelect} />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari pelanggan' }), { target: { value: 'C-08' } })
    expect(screen.getByText('C-08')).toBeTruthy()
    expect(screen.queryByText('C-01')).toBeNull()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari pelanggan' }), { target: { value: '' } })
    fireEvent.click(screen.getByLabelText('Urutkan pelanggan berdasarkan'))
    fireEvent.click(screen.getByRole('option', { name: 'Recency' }))
    expect(screen.getAllByRole('row')[1].textContent).toContain('C-08')
    fireEvent.click(screen.getByLabelText('Baris per halaman'))
    fireEvent.click(screen.getByRole('option', { name: '5' }))
    expect(screen.getByText('Menampilkan 1–5 dari 8 pelanggan')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Halaman berikutnya' }))
    expect(screen.getByText('Menampilkan 6–8 dari 8 pelanggan')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Atur ulang filter' }))
    expect(screen.getByText('Menampilkan 1–8 dari 8 pelanggan')).toBeTruthy()
  })

  it('opens customer details, labels unavailable clusters, and supports Escape and focus restoration', () => {
    render(<CustomerDirectory customers={customers.slice(0, 1)} onSelect={() => undefined} />)
    const row = screen.getByRole('button', { name: /Lihat detail pelanggan C-01/i })
    row.focus()
    fireEvent.click(row)
    expect(screen.getByRole('dialog', { name: 'Pelanggan C-01' })).toBeTruthy()
    expect(screen.getAllByText('Belum tersedia').length).toBeGreaterThan(0)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tutup detail pelanggan' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(row)
  })

  it('loads customer transaction history when opening the detail drawer', async () => {
    const getCustomerHistory = vi.fn().mockResolvedValue([{ period: '2026-01', label: 'Jan 2026', uniqueInvoices: 2 }])
    render(<CustomerDirectory customers={customers.slice(0, 1)} getCustomerHistory={getCustomerHistory} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lihat detail pelanggan C-01' }))
    expect(await screen.findByText('Jan 2026')).toBeTruthy()
    expect(screen.getByText('2 invoice')).toBeTruthy()
    expect(getCustomerHistory).toHaveBeenCalledWith('C-01', expect.any(AbortSignal))
  })

  it('shows a query empty state without converting unavailable metrics to zero', () => {
    render(<CustomerDirectory customers={[]} onSelect={() => undefined} />)
    expect(screen.getByText(/Data pelanggan belum tersedia/i)).toBeTruthy()
    expect(screen.queryByText('0.00')).toBeNull()
  })
})
