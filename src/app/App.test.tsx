// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('application routes', () => {
  it('starts on Data status and shows all 4 backend datasets in the sidebar', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Data Status / Quality' }, { timeout: 5000 })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'cleaned_transactions.csv' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'sales_transactions.csv' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'customer_rfm_transactions.csv' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'customer_rfm.csv' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Dataset analysis steps' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Step \d+: Dataset/i })).toBeNull()
  })

  it('switches the active dataset when clicking a dataset in the sidebar', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Data Status / Quality' })

    fireEvent.click(screen.getByRole('link', { name: 'sales_transactions.csv' }))

    expect(screen.getByRole('link', { name: 'sales_transactions.csv' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'cleaned_transactions.csv' }).getAttribute('aria-current')).toBeNull()
  })

  it('redirects legacy section routes directly into their workflow stage', async () => {
    render(<MemoryRouter initialEntries={['/model-evaluation?experimentId=exp-1']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Model Evaluation' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 5: Evaluation' }).getAttribute('aria-current')).toBe('step')
  })

  it('keeps the mobile navigation drawer keyboard-dismissible', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Data Status / Quality' })

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(screen.getByRole('dialog', { name: 'Navigation drawer' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Navigation drawer' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Open navigation' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('closes the mobile drawer from its scrim', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Data Status / Quality' })
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss navigation drawer' }))
    expect(screen.queryByRole('dialog', { name: 'Navigation drawer' })).toBeNull()
  })

  it('keeps the shared theme control available on the workflow', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Data Status / Quality' })

    fireEvent.click(screen.getByRole('button', { name: /mode gelap/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('heading', { name: 'Data Status / Quality' })).toBeTruthy()
  })
})
