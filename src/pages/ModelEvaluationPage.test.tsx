// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ModelEvaluationPage } from './ModelEvaluationPage'
import type { ModelEvaluationService } from '../types/modelEvaluation'
import type { ModelEvaluationSnapshot } from '../types/modelEvaluation'
import type { MLStudioExperiment } from '../types/mlStudio'

const experiments: MLStudioExperiment[] = [
  { id: 'exp-1', timestamp: '2026-10-24T08:00:00Z', k: 2, randomSeed: 42, preprocessingVersion: 'v1', status: 'succeeded', evaluationAvailable: true },
  { id: 'exp-2', timestamp: '2026-10-24T09:00:00Z', k: 3, randomSeed: 23, preprocessingVersion: 'v2', status: 'succeeded', evaluationAvailable: true },
]

const evaluation = {
  experiment: { id: 'exp-1', timestamp: '2026-10-24T08:00:00Z', k: 2, randomSeed: 42, preprocessingVersion: 'v1', customersEvaluated: 5, clusterCount: 2, status: 'succeeded' as const },
  metrics: { inertia: 18.5, silhouette: { status: 'valid' as const, value: 0.42 } },
  clusters: [
    { clusterId: 'c0', customerCount: 2, profile: { statistic: 'median' as const, recency: 4, frequency: 7, monetary: 240 } },
    { clusterId: 'c1', customerCount: 3, profile: { statistic: 'median' as const, recency: 20, frequency: 2, monetary: 80 } },
  ],
  points: [
    { customerId: 'customer-a', clusterId: 'c0', recency: 4, frequency: 7, monetary: 240 },
    { customerId: 'customer-b', clusterId: 'c1', recency: 20, frequency: 2, monetary: 80 },
  ],
}

function renderPage(service: ModelEvaluationService, entry = '/model-evaluation') {
  return render(<MemoryRouter initialEntries={[entry]}><Routes><Route path="/model-evaluation" element={<ModelEvaluationPage service={service} />} /></Routes></MemoryRouter>)
}

function NavigateToSecondExperiment() {
  const [, setSearchParams] = useSearchParams()
  return <button onClick={() => setSearchParams({ experimentId: 'exp-2' })}>Navigate to second experiment</button>
}

function EvaluationWorkflowRoute({ service }: { service: ModelEvaluationService }) {
  const [searchParams] = useSearchParams()
  return searchParams.get('step') === 'evaluation'
    ? <ModelEvaluationPage service={service} />
    : <p>Dataset selection is active.</p>
}

describe('Model Evaluation page', () => {
  it('shows the honest empty state when no successful experiments are available', async () => {
    renderPage({ getExperiments: vi.fn().mockResolvedValue([]), getEvaluation: vi.fn() })
    expect(await screen.findByText(/Hasil evaluasi akan tersedia setelah eksperimen K-Means berhasil dijalankan/i)).toBeTruthy()
    expect(screen.queryByText('Excellent')).toBeNull()
  })

  it('loads the experiment named in the URL and displays its supplied metrics and cluster profiles', async () => {
    const getEvaluation = vi.fn().mockResolvedValue(evaluation)
    renderPage({ getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation }, '/model-evaluation?experimentId=exp-1')
    expect(await screen.findByText('18,5')).toBeTruthy()
    expect(screen.getByText('0,42')).toBeTruthy()
    expect(screen.getAllByText('median').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pelanggan dievaluasi').length).toBeGreaterThan(0)
    expect(getEvaluation).toHaveBeenCalledWith('exp-1', expect.any(AbortSignal))
  })

  it('keeps the Evaluation workflow step when auto-selecting and changing experiments', async () => {
    const user = userEvent.setup()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    const getEvaluation = vi.fn().mockImplementation(async (id: string) => ({
      ...evaluation,
      experiment: { ...evaluation.experiment, id },
    }))
    const service = { getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation }
    try {
      render(
        <MemoryRouter initialEntries={['/?step=evaluation']}>
          <Routes><Route path="/" element={<EvaluationWorkflowRoute service={service} />} /></Routes>
        </MemoryRouter>,
      )

      await screen.findByText('18,5')
      expect(screen.queryByText('Dataset selection is active.')).toBeNull()
      await user.click(screen.getByRole('combobox', { name: 'Eksperimen' }))
      await user.click(screen.getByRole('option', { name: /exp-2/ }))
      await waitFor(() => expect(getEvaluation).toHaveBeenCalledWith('exp-2', expect.any(AbortSignal)))
      expect(screen.queryByText('Dataset selection is active.')).toBeNull()
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('loads evaluation for an older successful experiment', async () => {
    const user = userEvent.setup()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    const getEvaluation = vi.fn().mockImplementation(async (id: string) => ({
      ...evaluation,
      experiment: { ...evaluation.experiment, id },
    }))
    const service = { getExperiments: vi.fn().mockResolvedValue([experiments[1], experiments[0]]), getEvaluation }
    try {
      renderPage(service, '/model-evaluation?experimentId=exp-2')
      await screen.findByText('18,5')
      await user.click(screen.getByRole('combobox', { name: 'Eksperimen' }))
      await user.click(screen.getByRole('option', { name: /exp-1/ }))
      await waitFor(() => expect(getEvaluation).toHaveBeenLastCalledWith('exp-1', expect.any(AbortSignal)))
      expect(await screen.findByText('exp-1')).toBeTruthy()
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('uses distinct scatter axes when one axis changes to the currently selected value', async () => {
    const user = userEvent.setup()
    renderPage({ getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation: vi.fn().mockResolvedValue(evaluation) })
    await screen.findByText('18,5')
    await user.click(screen.getByLabelText('Sumbu X'))
    await user.click(screen.getByRole('option', { name: 'Frequency' }))
    expect(screen.getByRole('combobox', { name: 'Sumbu X' }).textContent).toContain('Frequency')
    expect(screen.getByRole('combobox', { name: 'Sumbu Y' }).textContent).toContain('Recency')
    expect(screen.getByRole('group', { name: /Diagram sebaran 2 titik pelanggan/ })).toBeTruthy()
  })

  it('does not show the previous experiment snapshot after browser URL navigation', async () => {
    const user = userEvent.setup()
    const getEvaluation = vi.fn().mockResolvedValueOnce(evaluation).mockImplementationOnce(() => new Promise(() => {}))
    const service = { getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation }
    render(<MemoryRouter initialEntries={['/model-evaluation?experimentId=exp-1']}><NavigateToSecondExperiment/><Routes><Route path="/model-evaluation" element={<ModelEvaluationPage service={service} />} /></Routes></MemoryRouter>)
    await screen.findByText('18,5')
    await user.click(screen.getByText('Navigate to second experiment'))
    expect(await screen.findByText('Memuat hasil evaluasi')).toBeTruthy()
    expect(screen.getByLabelText('Memuat konten halaman')).toBeTruthy()
    expect(screen.queryByText('18,5')).toBeNull()
  })

  it('loads and removes actual experiment comparisons without retraining', async () => {
    const user = userEvent.setup()
    const getEvaluation = vi.fn().mockImplementation(async (id: string) => ({ ...evaluation, experiment: { ...evaluation.experiment, id, k: id === 'exp-1' ? 2 : 3 } }))
    renderPage({ getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation })
    await screen.findByText('18,5')
    await user.click(screen.getByLabelText('Bandingkan exp-1'))
    await user.click(screen.getByLabelText('Bandingkan exp-2'))
    expect(await screen.findByText('Bandingkan eksperimen')).toBeTruthy()
    expect(await screen.findByText('exp-2')).toBeTruthy()
    expect(getEvaluation).toHaveBeenCalledWith('exp-2', expect.any(AbortSignal))
    await user.click(screen.getByLabelText('Bandingkan exp-2'))
    await waitFor(() => expect(screen.queryByText('Versi preprocessing atau statistik profil berbeda')).toBeNull())
  })

  it('shows a loading indicator while two selected experiments are compared', async () => {
    const user = userEvent.setup()
    const getEvaluation = vi.fn((id: string): Promise<ModelEvaluationSnapshot> => id === 'exp-2' ? new Promise<ModelEvaluationSnapshot>(() => {}) : Promise.resolve({ ...evaluation, experiment: { ...evaluation.experiment, id } }))
    renderPage({ getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation })
    await screen.findByText('18,5')
    await user.click(screen.getByLabelText('Bandingkan exp-1'))
    await user.click(screen.getByLabelText('Bandingkan exp-2'))
    expect(await screen.findByText(/Memuat perbandingan 2 eksperimen/)).toBeTruthy()
  })

  it('ignores a canceled comparison request after a newer comparison succeeds', async () => {
    const user = userEvent.setup()
    let exp1Calls = 0
    let rejectCanceledRequest: (() => void) | undefined
    const getEvaluation = vi.fn((id: string, signal: AbortSignal): Promise<ModelEvaluationSnapshot> => {
      if (id === 'exp-1') {
        exp1Calls += 1
        if (exp1Calls === 2) {
          return new Promise<ModelEvaluationSnapshot>((_resolve, reject) => {
            signal.addEventListener('abort', () => {
              rejectCanceledRequest = () => reject(new DOMException('Request aborted', 'AbortError'))
            }, { once: true })
          })
        }
      }
      return Promise.resolve({ ...evaluation, experiment: { ...evaluation.experiment, id } })
    })
    const service = { getExperiments: vi.fn().mockResolvedValue(experiments), getEvaluation }
    renderPage(service)

    await screen.findByText('18,5')
    await user.click(screen.getByLabelText('Bandingkan exp-1'))
    await user.click(screen.getByLabelText('Bandingkan exp-2'))
    expect(await screen.findByText('Inertia teramati menurut K')).toBeTruthy()
    expect(rejectCanceledRequest).toBeDefined()

    await act(async () => {
      rejectCanceledRequest?.()
      await Promise.resolve()
    })
    expect(screen.queryByText('Evaluasi tidak tersedia untuk exp-1.')).toBeNull()
  })

  it('shows backend unavailable and retryable error states without sample results', async () => {
    const getExperiments = vi.fn().mockRejectedValueOnce(new Error('Metadata request failed.')).mockResolvedValueOnce([])
    renderPage({ getExperiments, getEvaluation: vi.fn() })
    expect(await screen.findByText('Terjadi kesalahan yang tidak terduga. Silakan coba kembali beberapa saat lagi.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(await screen.findByText(/Hasil evaluasi akan tersedia/i)).toBeTruthy()
  })
})
