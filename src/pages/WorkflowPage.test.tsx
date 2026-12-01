// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { WorkflowPage } from './WorkflowPage'

function renderWorkflow(initialEntry = '/') {
  return render(<MemoryRouter initialEntries={[initialEntry]}><WorkflowPage /></MemoryRouter>)
}

describe('guided dataset workflow', () => {
  it('rejects every filename except the supported CSV', () => {
    renderWorkflow()
    const file = new File(['not the supported dataset'], 'other-retail.csv', { type: 'text/csv' })

    fireEvent.change(screen.getByLabelText('Select CSV file'), { target: { files: [file] } })

    expect(screen.getByRole('alert').textContent).toContain('Only Year 2009-2010.csv is supported')
    expect(screen.getByRole('button', { name: /Continue to data status/i }).hasAttribute('disabled')).toBe(true)
    expect(screen.queryByText('other-retail.csv')).toBeNull()
  })

  it('allows the exact filename but clearly distinguishes local selection from processing', () => {
    renderWorkflow()
    const file = new File(['Invoice,StockCode,Quantity'], 'Year 2009-2010.csv', { type: 'text/csv' })

    fireEvent.change(screen.getByLabelText('Select CSV file'), { target: { files: [file] } })

    expect(screen.getByRole('status').textContent).toContain('Selected in this browser session; not uploaded or processed.')
    expect(screen.getByText(/There is no upload or analysis backend connected/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Continue to data status/i }).hasAttribute('disabled')).toBe(false)
  })

  it('keeps analytics within the workflow and shows backend-unavailable states instead of invented RFM results', async () => {
    renderWorkflow()
    const file = new File(['Invoice,StockCode,Quantity'], 'Year 2009-2010.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('Select CSV file'), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: /Continue to data status/i }))

    expect(await screen.findByRole('heading', { name: 'Data Status / Quality' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 2: Data status' }).getAttribute('aria-current')).toBe('step')
    fireEvent.click(screen.getByRole('button', { name: 'Step 4: Customer RFM' }))

    expect(await screen.findByRole('heading', { name: 'Customer Analytics' })).toBeTruthy()
    expect(screen.getByText(/selected locally\. It has not been uploaded or processed/i)).toBeTruthy()
    expect(await screen.findByText(/Belum terhubung ke backend/i)).toBeTruthy()
    expect(screen.getByLabelText(/Eligible Customers: —/i)).toBeTruthy()
  })

  it('requires a selected dataset before rendering a requested workflow stage', () => {
    renderWorkflow('/?step=reports')

    expect(screen.getByRole('heading', { name: 'Choose the dataset first' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 8: Report' }).getAttribute('aria-current')).toBe('step')
    expect(screen.queryByRole('heading', { name: 'Reports' })).toBeNull()
  })
})
