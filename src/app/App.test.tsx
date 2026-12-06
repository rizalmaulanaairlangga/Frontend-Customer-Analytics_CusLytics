// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'

vi.mock('../contexts/GuestAuthContext', () => ({
  GuestAuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useGuestAuth: () => ({
    isReady: true,
    isAuthenticated: true,
    expiresAt: '',
    loginAsGuest: vi.fn(),
    logout: vi.fn(),
  }),
}))

describe('application routes', () => {
  it('starts on Data status and shows all 4 backend datasets in the sidebar', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Status & Kualitas Data' }, { timeout: 5000 })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'cleaned_transactions.csv' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'sales_transactions.csv' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'customer_rfm_transactions.csv' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'customer_rfm.csv' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Langkah analisis dataset' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Langkah \d+: Dataset/i })).toBeNull()
  })

  it('switches the active dataset when clicking a dataset in the sidebar', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Status & Kualitas Data' })

    fireEvent.click(screen.getByRole('link', { name: 'sales_transactions.csv' }))

    expect(screen.getByRole('link', { name: 'sales_transactions.csv' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'cleaned_transactions.csv' }).getAttribute('aria-current')).toBeNull()
  })

  it('redirects legacy section routes directly into their workflow stage', async () => {
    render(<MemoryRouter initialEntries={['/model-evaluation?experimentId=exp-1']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Evaluasi Model' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Langkah 5: Evaluasi' }).getAttribute('aria-current')).toBe('step')
  })

  it('keeps the mobile navigation drawer keyboard-dismissible', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Status & Kualitas Data' })

    fireEvent.click(screen.getByRole('button', { name: 'Buka navigasi' }))
    expect(screen.getByRole('dialog', { name: 'Panel navigasi' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Panel navigasi' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Buka navigasi' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('closes the mobile drawer from its scrim', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Status & Kualitas Data' })
    fireEvent.click(screen.getByRole('button', { name: 'Buka navigasi' }))

    fireEvent.click(screen.getByRole('button', { name: 'Tutup panel navigasi' }))
    expect(screen.queryByRole('dialog', { name: 'Panel navigasi' })).toBeNull()
  })

  it('keeps the shared theme control available on the workflow', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Status & Kualitas Data' })

    fireEvent.click(screen.getByRole('button', { name: /mode gelap/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('heading', { name: 'Status & Kualitas Data' })).toBeTruthy()
  })
})
