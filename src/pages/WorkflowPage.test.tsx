// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { WorkflowPage } from './WorkflowPage'

function renderWorkflow(initialEntry = '/') {
  return render(<MemoryRouter initialEntries={[initialEntry]}><WorkflowPage /></MemoryRouter>)
}

describe('guided dataset workflow', () => {
  it('removes the manual dataset upload tab and starts directly on Data status', async () => {
    renderWorkflow()

    expect(screen.queryByRole('button', { name: /Step \d+: Dataset/i })).toBeNull()
    expect(screen.queryByLabelText(/Select CSV file/i)).toBeNull()
    expect(screen.getByRole('button', { name: 'Step 1: Data status' }).getAttribute('aria-current')).toBe('step')
    expect(await screen.findByRole('heading', { name: 'Data Status / Quality' })).toBeTruthy()
  })

  it('allows navigating directly to Reports without manual file selection', async () => {
    renderWorkflow('/?step=evaluation')

    fireEvent.click(screen.getByRole('button', { name: 'Step 7: Report' }))

    expect(await screen.findByRole('heading', { name: 'Reports' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 7: Report' }).getAttribute('aria-current')).toBe('step')
  })

  it('renders a requested workflow stage directly from query params', async () => {
    renderWorkflow('/?step=reports')

    expect(screen.getByRole('button', { name: 'Step 7: Report' }).getAttribute('aria-current')).toBe('step')
    expect(await screen.findByRole('heading', { name: 'Reports' })).toBeTruthy()
  })

  it('shows the selected dataset name from query params in the status bar', () => {
    renderWorkflow('/?dataset=customer_rfm.csv')

    expect(screen.getByText('customer_rfm.csv')).toBeTruthy()
  })
})
