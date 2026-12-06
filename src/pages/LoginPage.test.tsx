// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'

const loginAsGuest = vi.fn().mockResolvedValue(undefined)

vi.mock('../contexts/GuestAuthContext', () => ({
  useGuestAuth: () => ({
    isReady: true,
    isAuthenticated: false,
    expiresAt: '',
    loginAsGuest,
    logout: vi.fn(),
  }),
}))

describe('LoginPage', () => {
  it('shows the split-screen welcome copy and starts a guest session from the CTA', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <LoginPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /Understand Your Customers/i })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Selamat Datang di CusLytics' })).toBeTruthy()
    expect(screen.getByText(/dihapus otomatis setelah 12 jam/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Mulai Jelajahi Dashboard' }))

    expect(loginAsGuest).toHaveBeenCalledOnce()
  })

  it('cleans legacy query params so the login URL stays plain', async () => {
    render(
      <MemoryRouter initialEntries={['/?experimentId=exp_20261205224625_1743&dataset=cleaned_transactions.csv']}>
        <LoginPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('button', { name: 'Mulai Jelajahi Dashboard' })).toBeTruthy()
  })
})
