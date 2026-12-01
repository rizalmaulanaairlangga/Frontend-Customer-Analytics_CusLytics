// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('application routes', () => {
  it('starts on the dataset step and shows the supported dataset in the sidebar', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Choose your dataset' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Year 2009-2010.csv' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Dataset analysis steps' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Model Evaluation/i })).toBeNull()
  })

  it('redirects legacy section routes into their workflow stage without skipping dataset selection', async () => {
    render(<MemoryRouter initialEntries={['/model-evaluation?experimentId=exp-1']}><App /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Choose the dataset first' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 6: Evaluation' }).getAttribute('aria-current')).toBe('step')
    expect(screen.queryByRole('heading', { name: /Model Evaluation/i })).toBeNull()
  })

  it('keeps the mobile navigation drawer keyboard-dismissible', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Choose your dataset' })

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(screen.getByRole('dialog', { name: 'Navigation drawer' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Navigation drawer' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Open navigation' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('closes the mobile drawer from its scrim', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Choose your dataset' })
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss navigation drawer' }))
    expect(screen.queryByRole('dialog', { name: 'Navigation drawer' })).toBeNull()
  })

  it('keeps the shared theme control available on the workflow', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Choose your dataset' })

    fireEvent.click(screen.getByRole('button', { name: /mode gelap/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('heading', { name: 'Choose your dataset' })).toBeTruthy()
  })
})
