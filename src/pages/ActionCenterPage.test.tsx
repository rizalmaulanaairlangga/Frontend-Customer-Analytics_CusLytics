// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ActionCenterPage } from './ActionCenterPage'
import type { ActionCenterService } from '../types/actionCenter'

const records = [
  { id: 'rec-a', title: 'Win-back review', category: 'win-back' as const, source: 'cluster' as const, finding: 'The supplied cluster has higher historical Monetary and a longer Recency.', reasoning: 'This pattern may warrant reviewing a low-cost win-back test.', ruleReference: 'Rule reference supplied by the service', suggestedAction: 'Consider a small win-back test.', limitations: ['Past transaction value does not prove an incentive will be profitable.'], segment: 'Cluster 3', createdAt: '2026-04-03T09:00:00Z', evidence: { cluster: { clusterId: 3, experimentId: 'exp-7' }, customersAnalyzed: 20, analysisPeriod: { start: '2026-01-01', end: '2026-03-31' } } },
  { id: 'rec-b', title: 'Repeat-purchase review', category: 'repeat-purchase' as const, source: 'rfm' as const, finding: 'The supplied RFM profile reports low Frequency.', reasoning: 'This may be worth reviewing alongside the purchase period.', suggestedAction: 'Consider testing a relevant second-purchase reminder.', limitations: ['The profile does not establish why customers have not returned.'], segment: 'Segment B', customerIds: ['CUS-22'], createdAt: '2026-04-02T09:00:00Z', evidence: { recency: { value: 11, unit: 'days', source: 'RFM profile' }, frequency: { value: 1, unit: 'invoices', source: 'RFM profile' }, monetary: { value: 82, unit: 'transaction value', source: 'RFM profile' }, customersAnalyzed: 8, analysisPeriod: { start: '2026-01-01', end: '2026-03-31' } } },
]

function renderPage(service: ActionCenterService) {
  return render(<MemoryRouter initialEntries={['/action-center']}><Routes><Route path="/action-center" element={<ActionCenterPage service={service} />} /></Routes></MemoryRouter>)
}

describe('Action Center page', () => {
  it('shows an honest empty state and keeps filters disabled when the backend returns no records', async () => {
    const { container } = renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: [] }) })
    expect(await screen.findByRole('heading', { name: 'Belum ada rekomendasi' })).toBeTruthy()
    expect((screen.getByLabelText('Filter berdasarkan kategori') as HTMLSelectElement).disabled).toBe(true)
    expect(screen.queryByText(/0 recommendations/i)).toBeNull()
    expect(container.querySelector('.action-recommendation-card')).toBeNull()
  })

  it('filters by category and updates the visible summary counts', async () => {
    const user = userEvent.setup()
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: records }) })
    await screen.findByText('Win-back review')
    await user.click(screen.getByLabelText('Filter berdasarkan kategori'))
    await user.click(screen.getByRole('option', { name: 'Pembelian ulang' }))
    expect(screen.getByText('Repeat-purchase review')).toBeTruthy()
    expect(screen.queryByText('Win-back review')).toBeNull()
    expect(screen.getByText('Menampilkan 1 dari 2 rekomendasi')).toBeTruthy()
  })

  it('searches supplied customer IDs and segments and supports reset', async () => {
    const user = userEvent.setup()
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: records }) })
    await screen.findByText('Win-back review')
    await user.type(screen.getByLabelText('Cari rekomendasi'), 'CUS-22')
    expect(screen.getByText('Repeat-purchase review')).toBeTruthy()
    expect(screen.queryByText('Win-back review')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Atur ulang filter' }))
    expect(screen.getByText('Win-back review')).toBeTruthy()
    expect(screen.getByLabelText('Cari rekomendasi')).toHaveProperty('value', '')
  })

  it('sorts by title or supplied timestamp and does not invent a priority score', async () => {
    const user = userEvent.setup()
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: records }) })
    await screen.findByText('Win-back review')
    const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(titles.indexOf('Repeat-purchase review')).toBeLessThan(titles.indexOf('Win-back review'))
    await user.click(screen.getByLabelText('Urutkan rekomendasi'))
    await user.click(screen.getByRole('option', { name: 'Terbaru' }))
    const newestTitles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(newestTitles.indexOf('Win-back review')).toBeLessThan(newestTitles.indexOf('Repeat-purchase review'))
    expect(screen.queryByText(/priority score/i)).toBeNull()
  })

  it('opens supplied evidence and contextual links, then closes the drawer with Escape', async () => {
    const user = userEvent.setup()
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: records }) })
    await screen.findByText('Win-back review')
    await user.click(screen.getByRole('button', { name: 'Lihat bukti untuk Win-back review' }))
    const drawer = screen.getByRole('dialog', { name: 'Win-back review' })
    expect(within(drawer).getByText('The supplied cluster has higher historical Monetary and a longer Recency.')).toBeTruthy()
    expect(within(drawer).getByText('Rule reference supplied by the service')).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: 'Buka Evaluasi Model' }).getAttribute('href')).toBe('/model-evaluation?experimentId=exp-7')
    expect(within(drawer).getByRole('link', { name: 'Buka Laporan' }).getAttribute('href')).toBe('/reports?type=kmeans-segmentation&experimentId=exp-7')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('reports missing evidence without inventing cluster evaluation links', async () => {
    const user = userEvent.setup()
    const recommendation = { ...records[0], evidence: null }
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: [recommendation] }) })
    await screen.findByText('Win-back review')
    await user.click(screen.getByRole('button', { name: 'Lihat bukti untuk Win-back review' }))
    const drawer = screen.getByRole('dialog', { name: 'Win-back review' })
    expect(within(drawer).getByText('Bukti belum disediakan oleh sumber rekomendasi.')).toBeTruthy()
    expect(within(drawer).getByText(/ID eksperimen belum disediakan/i)).toBeTruthy()
    expect(within(drawer).queryByRole('link', { name: 'Buka Evaluasi Model' })).toBeNull()
    expect(document.body.style.overflow).toBe('hidden')
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement).toBe(within(drawer).getByRole('link', { name: 'Buka Laporan' }))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.body.style.overflow).toBe('')
  })

  it('links RFM evidence to Customer Analytics and Reports', async () => {
    const user = userEvent.setup()
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: [records[1]] }) })
    await screen.findByText('Repeat-purchase review')
    await user.click(screen.getByRole('button', { name: 'Lihat bukti untuk Repeat-purchase review' }))
    const drawer = screen.getByRole('dialog', { name: 'Repeat-purchase review' })
    expect(within(drawer).getByRole('link', { name: 'Buka Analitik Pelanggan' }).getAttribute('href')).toBe('/customers')
    expect(within(drawer).getByRole('link', { name: 'Buka Laporan' }).getAttribute('href')).toBe('/reports?type=customer-rfm')
  })

  it('shows unavailable configuration separately from request errors and retries errors', async () => {
    const getSnapshot = vi.fn().mockRejectedValueOnce(new Error('Request failed (503).')).mockResolvedValueOnce({ recommendations: [] })
    renderPage({ getSnapshot })
    expect(await screen.findByText('Terjadi kesalahan yang tidak terduga. Silakan coba kembali beberapa saat lagi.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(await screen.findByRole('heading', { name: 'Belum ada rekomendasi' })).toBeTruthy()
  })

  it('applies category classes to summary tags, recommendation cards, and the evidence drawer', async () => {
    const user = userEvent.setup()
    const { container } = renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: records }) })
    await screen.findByText('Win-back review')
    expect(container.querySelector('.action-summary-tags .action-category-tag.action-category-win-back')).toBeTruthy()
    expect(container.querySelector('.action-summary-tags .action-category-tag.action-category-repeat-purchase')).toBeTruthy()
    expect(container.querySelector('.action-recommendation-card.action-category-win-back .action-suggestion')).toBeTruthy()
    expect(container.querySelector('.action-recommendation-card.action-category-repeat-purchase .action-suggestion')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Lihat bukti untuk Win-back review' }))
    const drawer = screen.getByRole('dialog', { name: 'Win-back review' })
    expect(drawer.classList.contains('action-category-win-back')).toBe(true)
    expect(drawer.querySelector('.action-suggestion')).toBeTruthy()
  })

  it('prioritizes stable localization codes with parameter interpolation and uses safe fallbacks for unknown or technical messages', async () => {
    const codeRecommendations = [
      {
        id: 'rec-repeat-cluster-1',
        category: 'repeat-purchase' as const,
        source: 'cluster' as const,
        title: 'Legacy English Title That Should Not Be Shown',
        titleCode: 'timely_second_purchase',
        findingCode: 'recent_low_frequency',
        findingParams: { clusterId: 1, recency: 12, frequency: 1.5 },
        reasoningCode: 'timely_followup_conversion',
        suggestedActionCode: 'cross_sell_replenishment',
        limitationCodes: ['limited_transaction_history'],
      },
      {
        id: 'rec-unknown-code',
        category: 'retention' as const,
        source: 'rfm' as const,
        titleCode: 'unrecognized_title_code_v99',
        finding: 'Traceback (most recent call last): KeyError: "cluster_id"',
        reasoningCode: 'unknown_reasoning_code',
        suggestedActionCode: 'unknown_action_code',
      },
    ]
    renderPage({ getSnapshot: vi.fn().mockResolvedValue({ recommendations: codeRecommendations }) })
    expect(await screen.findByText('Aktivasi Pembelian Kedua Tepat Waktu')).toBeTruthy()
    expect(screen.queryByText('Legacy English Title That Should Not Be Shown')).toBeNull()
    expect(screen.getByText('Cluster 1 menunjukkan pembelian yang relatif baru (12 hari), tetapi frekuensi transaksinya masih rendah (1.5 invoice).')).toBeTruthy()
    expect(screen.getByText('Kirim rekomendasi produk pelengkap (cross-sell) dan pengingat isi ulang dalam 14–21 hari pasca pembelian.')).toBeTruthy()
    expect(screen.getByText('Riwayat transaksi masih terbatas, sehingga preferensi kategori produk mungkin belum sepenuhnya terbentuk.')).toBeTruthy()
    expect(screen.queryByText(/Traceback/i)).toBeNull()
    expect(screen.queryByText('unrecognized_title_code_v99')).toBeNull()
    expect(screen.getByText('Rekomendasi tindakan')).toBeTruthy()
  })
})
