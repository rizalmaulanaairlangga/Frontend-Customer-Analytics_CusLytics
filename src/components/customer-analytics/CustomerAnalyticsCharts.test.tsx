// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CustomerAnalyticsCharts } from './CustomerAnalyticsCharts'
import type { CustomerAnalyticsSnapshot } from '../../types/customerAnalytics'

const snapshot: CustomerAnalyticsSnapshot = {
  summary: { eligibleCustomers: 2, customersWithRfmProfiles: 2, segmentationStatus: 'unavailable' },
  distributions: { recency: [{ label: '0–30 days', count: 2, rangeStart: 0, rangeEnd: 30 }], frequency: [], monetary: [] },
  customers: [{ customerId: '0008', recency: 5, frequency: 3, monetary: 20 }, { customerId: 'C-9', recency: 20, frequency: 1, monetary: 10 }],
}

describe('CustomerAnalyticsCharts', () => {
  it('applies selected RFM axes only after starting the comparison', async () => {
    const user = userEvent.setup()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    try {
      render(<CustomerAnalyticsCharts snapshot={snapshot} />)
      await user.click(screen.getByRole('combobox', { name: 'Sumbu X' }))
      await user.click(screen.getByRole('option', { name: 'Frequency' }))

      expect(screen.getByRole('img', { name: 'Perbandingan Recency dengan Monetary untuk setiap pelanggan' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Mulai perbandingan sumbu RFM' }).hasAttribute('disabled')).toBe(false)

      await user.click(screen.getByRole('button', { name: 'Mulai perbandingan sumbu RFM' }))
      expect(screen.getByRole('img', { name: 'Perbandingan Frequency dengan Monetary untuk setiap pelanggan' })).toBeTruthy()
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('applies the distribution metric only after starting its comparison', async () => {
    const user = userEvent.setup()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    try {
      render(<CustomerAnalyticsCharts snapshot={snapshot} />)
      await user.click(screen.getByRole('combobox', { name: 'Metrik sebaran' }))
      await user.click(screen.getByRole('option', { name: 'Frequency' }))

      expect(screen.getByRole('img', { name: 'Sebaran Recency, jumlah data' })).toBeTruthy()
      expect(screen.queryByText(/Sebaran Frequency belum tersedia/i)).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Mulai perbandingan distribusi RFM' }))

      expect(screen.getByText(/Sebaran Frequency belum tersedia/i)).toBeTruthy()
      expect(screen.getByRole('img', { name: 'Perbandingan Recency dengan Monetary untuk setiap pelanggan' })).toBeTruthy()
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('shows definitions and source-provided bins after applying the selected distribution', async () => {
    const user = userEvent.setup()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    try {
      render(<CustomerAnalyticsCharts snapshot={{ ...snapshot, customers: [], distributions: { ...snapshot.distributions, frequency: [{ label: '1–2 invoices', count: 4 }] } }} />)
      expect(screen.getByText(/Monetary bukan laba/i)).toBeTruthy()
      expect(screen.getByText('0–30 days: 2 data')).toBeTruthy()
      expect(screen.getByText(/Data pelanggan tidak tersedia untuk dimensi RFM ini/i)).toBeTruthy()
      await user.click(screen.getByRole('combobox', { name: 'Metrik sebaran' }))
      await user.click(screen.getByRole('option', { name: 'Frequency' }))
      expect(screen.queryByText('1–2 invoices: 4 data')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Mulai perbandingan distribusi RFM' }))
      expect(screen.getByText('1–2 invoices: 4 data')).toBeTruthy()
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView
    }
  })
})
