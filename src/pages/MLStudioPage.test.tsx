// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { MLStudioPage } from './MLStudioPage'
import type { MLStudioService } from '../types/mlStudio'

function renderPage(service: MLStudioService, entry = '/') {
  return render(<MemoryRouter initialEntries={[entry]}><MLStudioPage service={service} /></MemoryRouter>)
}

describe('ML Studio page', () => {
  it('keeps the configuration summary in sync with K and seed controls', async () => {
    const user = userEvent.setup()
    renderPage({ getWorkspace: vi.fn().mockRejectedValue(new Error('not configured')), runExperiment: vi.fn() })
    await screen.findAllByText('Belum tersedia')
    await user.click(screen.getByLabelText('Jumlah cluster (K)'))
    await user.click(screen.getByRole('option', { name: 'K = 5' }))
    await user.clear(screen.getByLabelText('Seed acak'))
    await user.type(screen.getByLabelText('Seed acak'), '123')
    expect(screen.getByLabelText('Jumlah cluster (K)').textContent).toContain('K = 5')
    expect(screen.getByLabelText('Seed acak')).toHaveProperty('value', '123')
  })

  it('does not call the experiment service when the backend is unavailable', async () => {
    const user = userEvent.setup()
    const runExperiment = vi.fn()
    renderPage({ getWorkspace: vi.fn().mockRejectedValue(new Error('resource path not configured')), runExperiment })
    await screen.findAllByText('Belum tersedia')
    await user.click(screen.getByRole('button', { name: 'Jalankan eksperimen K-Means' }))
    expect(await screen.findByText(/Eksperimen belum dapat dijalankan/i)).toBeTruthy()
    expect(runExperiment).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Jumlah cluster (K)').textContent).toContain('K = 3')
  })

  it('blocks invalid integer seeds and marks missing prerequisites', async () => {
    const user = userEvent.setup()
    const runExperiment = vi.fn()
    renderPage({ getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'unavailable', features: { recency: { status: 'unavailable' }, frequency: { status: 'unavailable' }, monetary: { status: 'unavailable' } } }, preprocessing: { status: 'pending' }, history: [] }), runExperiment })
    await screen.findAllByText('Data RFM belum tersedia')
    await user.clear(screen.getByLabelText('Seed acak'))
    await user.type(screen.getByLabelText('Seed acak'), 'bad')
    fireEvent.blur(screen.getByLabelText('Seed acak'))
    expect((await screen.findByRole('alert')).textContent).toMatch(/bilangan bulat/i)
    await user.click(screen.getByRole('button', { name: 'Jalankan eksperimen K-Means' }))
    expect(runExperiment).not.toHaveBeenCalled()
  })

  it('shows experiment results and an evaluation link only when supplied by the service', async () => {
    const service: MLStudioService = {
      getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'available', features: { recency: { status: 'available' }, frequency: { status: 'available' }, monetary: { status: 'available' } } }, preprocessing: { status: 'available', name: 'Scaler', version: 'v2' }, history: [] }),
      runExperiment: vi.fn().mockResolvedValue({ id: 'exp-21', timestamp: '2026-10-24T08:00:00Z', k: 3, randomSeed: 42, preprocessingVersion: 'v2', status: 'succeeded', evaluationAvailable: true }),
    }
    renderPage(service)
    await screen.findAllByText('Data RFM tersedia')
    fireEvent.click(screen.getByRole('button', { name: 'Jalankan eksperimen K-Means' }))
    expect((await screen.findByRole('link', { name: /Lihat evaluasi/i })).getAttribute('href')).toBe('/?step=evaluation&experimentId=exp-21')
    expect(screen.getAllByText('exp-21').length).toBeGreaterThan(0)
  })

  it('adds a completed run to the experiment history immediately', async () => {
    const olderExperiment = { id: 'exp-20', timestamp: '2026-10-24T08:00:00Z', k: 2, randomSeed: 42, status: 'succeeded' as const, evaluationAvailable: true }
    const service: MLStudioService = {
      getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'available', features: { recency: { status: 'available' }, frequency: { status: 'available' }, monetary: { status: 'available' } } }, preprocessing: { status: 'available' }, history: [olderExperiment] }),
      runExperiment: vi.fn().mockResolvedValue({ id: 'exp-21', timestamp: '2026-12-01T08:00:00Z', k: 3, randomSeed: 42, status: 'succeeded', evaluationAvailable: true }),
    }
    renderPage(service)
    await screen.findAllByText('Data RFM tersedia')
    fireEvent.click(screen.getByRole('button', { name: 'Jalankan eksperimen K-Means' }))

    const latestRow = await screen.findByRole('button', { name: 'exp-21' })
    expect(latestRow).toBeTruthy()
    expect(screen.getByRole('button', { name: 'exp-20' })).toBeTruthy()
  })

  it('opens the related history row from an experiment query link without running it again', async () => {
    const experiment = { id: 'exp-21', timestamp: '2026-10-24T08:00:00Z', k: 3, randomSeed: 42, status: 'succeeded' as const, evaluationAvailable: true }
    const runExperiment = vi.fn()
    renderPage({ getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'pending', features: { recency: { status: 'pending' }, frequency: { status: 'pending' }, monetary: { status: 'pending' } } }, preprocessing: { status: 'pending' }, history: [experiment] }), runExperiment }, '/ml-studio?experimentId=exp-21')
    const historyButton = await screen.findByRole('button', { name: 'exp-21' })
    expect(historyButton.getAttribute('aria-expanded')).toBe('true')
    expect(runExperiment).not.toHaveBeenCalled()
  })

  it('keeps history empty when the backend returns no experiments', async () => {
    renderPage({ getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'pending', features: { recency: { status: 'pending' }, frequency: { status: 'pending' }, monetary: { status: 'pending' } } }, preprocessing: { status: 'pending' }, history: [] }), runExperiment: vi.fn() })
    expect(await screen.findByText('Belum ada riwayat eksperimen')).toBeTruthy()
    expect(screen.getAllByText('Belum dijalankan').length).toBeGreaterThan(0)
  })

  it('does not mark an unconfirmed submission as a failed or blocked experiment', async () => {
    const service: MLStudioService = {
      getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'available', features: { recency: { status: 'available' }, frequency: { status: 'available' }, monetary: { status: 'available' } } }, preprocessing: { status: 'available' }, history: [] }),
      runExperiment: vi.fn().mockRejectedValue(new Error('run resource is not configured')),
    }
    const user = userEvent.setup()
    renderPage(service)
    await screen.findAllByText('Data RFM tersedia')
    await user.click(screen.getByRole('button', { name: 'Jalankan eksperimen K-Means' }))
    expect((await screen.findAllByText('Belum tersedia')).length).toBeGreaterThan(0)
    expect(screen.queryByText('Diblokir')).toBeNull()
    expect(screen.queryByText('Gagal')).toBeNull()
  })

  it('filters and sorts actual experiment history and opens selected details without rerunning', async () => {
    const user = userEvent.setup()
    const service: MLStudioService = {
      getWorkspace: vi.fn().mockResolvedValue({
        rfm: { status: 'available', features: { recency: { status: 'available' }, frequency: { status: 'available' }, monetary: { status: 'available' } } },
        preprocessing: { status: 'available', name: 'Scaler', version: 'v1' },
        history: [
          { id: 'exp-a', timestamp: '2026-10-24T08:00:00Z', k: 3, randomSeed: 42, status: 'succeeded', primaryMetric: { label: 'Silhouette', value: 0.85 }, evaluationAvailable: true },
          { id: 'exp-b', timestamp: '2026-10-24T09:00:00Z', k: 4, randomSeed: 15, status: 'failed', primaryMetric: { label: 'Silhouette', value: 0.4 }, message: 'Reported failure' },
        ],
      }),
      runExperiment: vi.fn(),
    }
    renderPage(service)
    await screen.findByRole('button', { name: 'exp-a' })
    await user.click(screen.getByLabelText('Urutkan riwayat eksperimen'))
    await user.click(screen.getByRole('option', { name: 'Metrik utama' }))
    expect(document.querySelector('.ml-history-table tbody tr:first-child .ml-id-button')?.textContent).toBe('exp-a')
    await user.click(screen.getByRole('button', { name: 'exp-a' }))
    expect(screen.getByLabelText('Detail eksperimen exp-a')).toBeTruthy()
    await user.click(screen.getByLabelText('Filter status eksperimen'))
    await user.click(screen.getByRole('option', { name: 'Gagal' }))
    expect(screen.getByRole('button', { name: 'exp-b' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'exp-a' })).toBeNull()
    expect(service.runExperiment).not.toHaveBeenCalled()
  })

  it('paginates experiment history with a default page size of 5 and a styled page-size dropdown', async () => {
    const user = userEvent.setup()
    const history = Array.from({ length: 7 }, (_, index) => ({ id: `exp-${index + 1}`, timestamp: `2026-10-24T0${index}:00:00Z`, k: 3, randomSeed: 42, status: 'succeeded' as const, evaluationAvailable: false }))
    const service: MLStudioService = {
      getWorkspace: vi.fn().mockResolvedValue({ rfm: { status: 'pending', features: { recency: { status: 'pending' }, frequency: { status: 'pending' }, monetary: { status: 'pending' } } }, preprocessing: { status: 'pending' }, history }),
      runExperiment: vi.fn(),
    }
    window.HTMLElement.prototype.scrollIntoView = vi.fn()
    renderPage(service)
    await screen.findByRole('button', { name: 'exp-7' })
    const rowCount = () => document.querySelectorAll('.ml-history-table tbody tr').length
    expect(rowCount()).toBe(5)
    expect(screen.getByText('Menampilkan 1–5 dari 7 eksperimen')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Halaman sebelumnya' })).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('button', { name: 'Halaman berikutnya' }))
    expect(rowCount()).toBe(2)
    expect(screen.getByText('Menampilkan 6–7 dari 7 eksperimen')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Halaman sebelumnya' }))
    expect(rowCount()).toBe(5)
    await user.click(screen.getByLabelText('Jumlah data per halaman'))
    await user.click(screen.getByRole('option', { name: '10' }))
    expect(rowCount()).toBe(7)
    expect(screen.getByText('Menampilkan 1–7 dari 7 eksperimen')).toBeTruthy()
  })

  it('shows an error state and retries metadata loading', async () => {
    const user = userEvent.setup()
    const workspace = { rfm: { status: 'pending' as const, features: { recency: { status: 'pending' as const }, frequency: { status: 'pending' as const }, monetary: { status: 'pending' as const } } }, preprocessing: { status: 'pending' as const }, history: [] }
    const getWorkspace = vi.fn().mockRejectedValueOnce(new Error('Metadata request failed.')).mockResolvedValueOnce(workspace)
    renderPage({ getWorkspace, runExperiment: vi.fn() })
    expect((await screen.findAllByText('Metadata RFM gagal dimuat')).length).toBeGreaterThan(0)
    await user.click(screen.getAllByRole('button', { name: 'Coba lagi' })[0])
    expect(await screen.findByText('Belum ada riwayat eksperimen')).toBeTruthy()
    expect(getWorkspace).toHaveBeenCalledTimes(2)
  })
})
