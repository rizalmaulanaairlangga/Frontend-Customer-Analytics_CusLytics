import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, AlertTriangle, CheckCircle2, Download } from 'lucide-react'
import { ReportTypeSelector } from '../components/reports/ReportTypeSelector'
import { reportTypeOptions } from '../components/reports/reportOptions'
import { ReportPreview } from '../components/reports/ReportPreview'
import { reportSources, type ReportSources } from '../services/reportSources'
import { reportsExportService, type ReportFormat, type ReportType, type ReportsExportService } from '../services/reportsService'
import type { DashboardSnapshot } from '../types/analytics'
import type { CustomerAnalyticsSnapshot } from '../types/customerAnalytics'
import type { MLStudioWorkspace } from '../types/mlStudio'
import type { ModelEvaluationSnapshot } from '../types/modelEvaluation'
import { getUserFacingError } from '../services/userFacingError'
import { NoticeBanner } from '../components/NoticeBanner'
import { Select } from '../components/ui/Select'
import { DatePicker, isValidIsoDate } from '../components/ui/DatePicker'
import { PageSkeleton } from '../components/PageSkeleton'
import { useLanguage } from '../contexts/useLanguage'
import type { Translator } from '../i18n'

type Status = 'idle' | 'loading' | 'success' | 'empty' | 'unavailable' | 'error'
type Resource<T> = { key: string; status: Status; data?: T; message?: string }
const noSource = <T,>(): Resource<T> => ({ key: '', status: 'idle' })

function isUnavailable(error: unknown): boolean {
  return error instanceof Error && /not configured|VITE_|backend.*not connected|resource path|belum terhubung/i.test(error.message)
}

function messageFrom(error: unknown, language?: Parameters<typeof getUserFacingError>[1]): string {
  return getUserFacingError(error, language)
}

function dateRangeError(startDate: string, endDate: string, minDate: string | undefined, maxDate: string | undefined, t: Translator): string {
  if (Boolean(startDate) !== Boolean(endDate)) return t('reports.dateBoth')
  if (startDate && !isValidIsoDate(startDate)) return t('reports.dateStartInvalid')
  if (endDate && !isValidIsoDate(endDate)) return t('reports.dateEndInvalid')
  if (startDate && endDate && endDate < startDate) return t('reports.dateOrder')
  if (minDate && ((startDate && startDate < minDate) || (endDate && endDate < minDate))) return t('reports.dateMin', { date: minDate })
  if (maxDate && ((startDate && startDate > maxDate) || (endDate && endDate > maxDate))) return t('reports.dateMax', { date: maxDate })
  return ''
}

function statusText(status: Status, t: Translator): string {
  return status === 'loading' ? t('reports.statusLoading') : status === 'success' ? t('reports.statusReady') : status === 'empty' ? t('reports.statusEmpty') : status === 'unavailable' ? t('common.unavailable') : status === 'error' ? t('reports.statusError') : t('reports.statusIdle')
}

export function ReportsPage({ sources = reportSources, exportService = reportsExportService }: { sources?: ReportSources; exportService?: ReportsExportService }) {
  const { t, language } = useLanguage()
  const [searchParams] = useSearchParams()
  const reportFormRef = useRef<HTMLElement>(null)
  const [reportType, setReportType] = useState<ReportType | null>(() => {
    const requested = searchParams.get('type')
    return reportTypeOptions.some((option) => option.id === requested) ? (requested as ReportType) : null
  })
  const [format, setFormat] = useState<ReportFormat>('csv')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [country, setCountry] = useState('')
  const [rankingMetric, setRankingMetric] = useState<'salesValue' | 'unitsSold' | 'uniqueInvoices'>('salesValue')
  const [experimentId, setExperimentId] = useState(() => searchParams.get('experimentId') ?? '')
  const [exportState, setExportState] = useState<'idle' | 'preparing' | 'succeeded' | 'failed'>('idle')
  const [exportMessage, setExportMessage] = useState('')
  const [analytics, setAnalytics] = useState<Resource<DashboardSnapshot>>(noSource())
  const [datasetRange, setDatasetRange] = useState<{ min: string; max: string }>({ min: '', max: '' })
  const [customers, setCustomers] = useState<Resource<CustomerAnalyticsSnapshot>>(noSource())
  const [workspace, setWorkspace] = useState<Resource<MLStudioWorkspace>>(noSource())
  const [evaluation, setEvaluation] = useState<Resource<ModelEvaluationSnapshot>>(noSource())

  useEffect(() => {
    if (!reportType || !(window.matchMedia?.('(max-width: 850px)').matches ?? false)) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    reportFormRef.current?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }, [reportType])

  const rangeError = dateRangeError(startDate, endDate, datasetRange.min || undefined, datasetRange.max || undefined, t)
  const isSalesReport = reportType === 'sales-summary' || reportType === 'product-performance'
  const isMlReport = reportType === 'kmeans-segmentation' || reportType === 'model-evaluation'
  const analyticsKey = `${reportType ?? ''}|${startDate}|${endDate}|${country}`
  const analyticsView: Resource<DashboardSnapshot> = rangeError && isSalesReport ? { key: analyticsKey, status: 'idle', message: rangeError } : isSalesReport && analytics.key === analyticsKey ? analytics : isSalesReport ? { key: analyticsKey, status: 'loading' } : noSource()
  const customerView = reportType === 'customer-rfm' && customers.key === reportType ? customers : reportType === 'customer-rfm' ? { key: reportType, status: 'loading' as const } : noSource<CustomerAnalyticsSnapshot>()
  const workspaceView = isMlReport && workspace.key === 'ml' ? workspace : isMlReport ? { key: 'ml', status: 'loading' as const } : noSource<MLStudioWorkspace>()
  const evaluationView = isMlReport && experimentId && evaluation.key === experimentId ? evaluation : isMlReport && experimentId ? { key: experimentId, status: 'loading' as const } : noSource<ModelEvaluationSnapshot>()

  useEffect(() => {
    if (!isSalesReport || !reportType) return
    if (rangeError) return
    const controller = new AbortController()
    sources.analytics.getDashboard({ startDate, endDate, country }, 'month', controller.signal).then((data) => {
      if (controller.signal.aborted) return
      if (!startDate && !endDate && data.filters.startDate && data.filters.endDate) {
        setDatasetRange({ min: data.filters.startDate, max: data.filters.endDate })
      }
      setAnalytics({ key: analyticsKey, status: 'success', data })
      setRankingMetric((current) => current === 'uniqueInvoices' && !data.products.some((product) => product.uniqueInvoices != null) ? 'salesValue' : current)
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setAnalytics({ key: analyticsKey, status: isUnavailable(error) ? 'unavailable' : 'error', message: messageFrom(error, language) })
    })
    return () => controller.abort()
  }, [sources, isSalesReport, reportType, analyticsKey, startDate, endDate, country, rangeError, language])

  useEffect(() => {
    if (reportType !== 'customer-rfm') return
    const controller = new AbortController()
    sources.customers.getSnapshot(controller.signal).then((data) => {
      if (controller.signal.aborted) return
        if (!data) setCustomers({ key: reportType, status: 'unavailable', message: 'Pratinjau RFM pelanggan menunggu data yang memenuhi syarat.' })
      else setCustomers({ key: reportType, status: 'success', data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setCustomers({ key: reportType, status: isUnavailable(error) ? 'unavailable' : 'error', message: messageFrom(error, language) })
    })
    return () => controller.abort()
  }, [sources, reportType, language])

  useEffect(() => {
    if (!isMlReport) return
    const controller = new AbortController()
    sources.mlStudio.getWorkspace(controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setWorkspace({ key: 'ml', status: data.history.some((item) => item.status === 'succeeded') ? 'success' : 'empty', data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setWorkspace({ key: 'ml', status: isUnavailable(error) ? 'unavailable' : 'error', message: messageFrom(error, language) })
    })
    return () => controller.abort()
  }, [sources, isMlReport, language])

  useEffect(() => {
    if (!isMlReport || !experimentId) return
    const controller = new AbortController()
    sources.evaluation.getEvaluation(experimentId, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      if (data.experiment.id !== experimentId) throw new Error('Evaluation response does not match the selected experiment.')
      setEvaluation({ key: experimentId, status: 'success', data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setEvaluation({ key: experimentId, status: isUnavailable(error) ? 'unavailable' : 'error', message: messageFrom(error, language) })
    })
    return () => controller.abort()
  }, [sources, isMlReport, experimentId, language])

  const successfulExperiments = useMemo(() => workspaceView.data?.history.filter((item) => item.status === 'succeeded') ?? [], [workspaceView.data])
  const activeState = isSalesReport ? analyticsView : reportType === 'customer-rfm' ? customerView : isMlReport ? !workspaceView.data ? workspaceView : experimentId ? evaluationView : workspaceView : noSource<never>()
  const selectedOption = reportType ? reportTypeOptions.find((option) => option.id === reportType) : null
  const reportFilters: Record<string, string> = {}
  if (isSalesReport) {
    if (startDate) reportFilters.startDate = startDate
    if (endDate) reportFilters.endDate = endDate
    if (country) reportFilters.country = country
  }
  if (reportType === 'product-performance') reportFilters.rankingMetric = rankingMetric
  if (isMlReport && experimentId) reportFilters.experimentId = experimentId
  const experimentError = isMlReport && !experimentId && workspaceView.status === 'success' ? 'Pilih eksperimen yang berhasil sebelum mengekspor.' : ''
  const configurationError = rangeError || experimentError

  function selectReport(next: ReportType) {
    const keepSalesFilters = isSalesReport && (next === 'sales-summary' || next === 'product-performance')
    const keepExperiment = isMlReport && (next === 'kmeans-segmentation' || next === 'model-evaluation')
    setReportType(next)
    if (!keepSalesFilters) { setStartDate(''); setEndDate(''); setCountry(''); setRankingMetric('salesValue') }
    if (!keepExperiment) setExperimentId('')
    setExportState('idle'); setExportMessage('')
  }

  function resetConfiguration() {
    setStartDate(''); setEndDate(''); setCountry(''); setRankingMetric('salesValue'); setFormat('csv'); setExperimentId(''); setExportState('idle'); setExportMessage('')
  }

  async function exportReport() {
    if (!reportType || configurationError || exportState === 'preparing') return
    setExportState('preparing'); setExportMessage('')
    try {
      const result = await exportService.exportReport({ reportType, format, filters: reportFilters, ...(isMlReport && experimentId ? { experimentId } : {}) })
      if (!(result.blob instanceof Blob) || !result.filename.trim()) throw new Error('Export service did not return a valid file.')
      const objectUrl = URL.createObjectURL(result.blob)
      const anchor = document.createElement('a')
      anchor.href = objectUrl; anchor.download = result.filename; anchor.hidden = true
      document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
      setExportState('succeeded'); setExportMessage('Unduhan berhasil disiapkan.')
    } catch (error) {
      setExportState('failed'); setExportMessage(messageFrom(error, language))
    }
  }

  const analyticsStatus = analyticsView.status
  const status = reportType ? activeState.status : 'idle'
  const hasBackendConfig = import.meta.env.VITE_DATA_MODE === 'api' && Boolean(import.meta.env.VITE_API_BASE_URL?.trim())
  const showBackendWarning = !hasBackendConfig || status === 'unavailable' || status === 'error'
  const sourceLabel = reportType === 'sales-summary' || reportType === 'product-performance'
    ? analyticsView.data?.source === 'demo' ? 'Data demo' : analyticsView.data?.source === 'api' ? 'Analitik' : 'Sumber analitik'
    : reportType === 'customer-rfm' ? 'Analitik pelanggan' : isMlReport ? 'ML Studio dan Evaluasi Model' : 'Belum dipilih'
  const activeFilterCount = (isSalesReport ? Number(Boolean(startDate || endDate)) + Number(Boolean(country)) + Number(Boolean(reportType === 'product-performance' && rankingMetric !== 'salesValue')) : 0) + Number(Boolean(isMlReport && experimentId))
  const needsTypeSelection = exportState === 'idle' && !reportType

  return <div className="page-content reports-page">
    <header className="page-heading reports-heading reveal reveal-0">      <div><h1>{t('reports.title')}</h1><p>{t('reports.description')}</p></div></header>

    {showBackendWarning && <NoticeBanner severity="warning">{t('reports.needsData')}</NoticeBanner>}

    <ReportTypeSelector reportType={reportType} onSelect={selectReport} options={reportTypeOptions} selectedStatus={statusText(status, t)} selectedSource={sourceLabel}/>

    {reportType && <div className="reports-builder-grid">
      <section ref={reportFormRef} className="panel reports-configuration reveal reveal-2" aria-label="Konfigurasi laporan">
        <div className="reports-section-heading"><div><h2>{selectedOption?.title}</h2><p>{selectedOption?.description}</p></div>{activeFilterCount > 0 && <span className="reports-filter-count">{activeFilterCount} aktif</span>}</div>
        <div className="reports-form-grid">
          <fieldset className="reports-format-field"><legend>Format keluaran</legend><label htmlFor="report-format">Format berkas</label><Select id="report-format" aria-label="Format keluaran" value={format} onChange={(value) => { setFormat(value as ReportFormat); setExportState('idle'); setExportMessage('') }}><option value="csv">CSV · nilai dipisah koma</option><option value="xlsx">Buku kerja Excel (.xlsx)</option></Select><p>{format === 'csv' ? 'CSV adalah format tabel teks biasa.' : 'Format buku kerja Excel dipilih.'}</p></fieldset>
          {isSalesReport && <>
            <div className="reports-date-fields"><label htmlFor="report-start-date">Tanggal mulai</label><DatePicker id="report-start-date" aria-label="Tanggal mulai" value={startDate} min={datasetRange.min || undefined} max={endDate && datasetRange.max ? (endDate < datasetRange.max ? endDate : datasetRange.max) : endDate || datasetRange.max || undefined} onChange={(date) => { setStartDate(date); setExportState('idle') }}/><label htmlFor="report-end-date">Tanggal selesai</label><DatePicker id="report-end-date" aria-label="Tanggal selesai" value={endDate} min={startDate && datasetRange.min ? (startDate > datasetRange.min ? startDate : datasetRange.min) : startDate || datasetRange.min || undefined} max={datasetRange.max || undefined} onChange={(date) => { setEndDate(date); setExportState('idle') }}/>{rangeError && <p className="reports-validation" role="alert">{rangeError}</p>}</div>
            <div className="reports-select-field"><label htmlFor="report-country">Negara</label><Select id="report-country" aria-label="Negara" value={country} disabled={analyticsStatus !== 'success' || !analyticsView.data?.countryOptions.length} onChange={(value) => { setCountry(value); setExportState('idle') }}><option value="">Semua negara</option>{analyticsView.data?.countryOptions.map((item) => <option value={item} key={item}>{item}</option>)}</Select><p>{analyticsView.data?.countryOptions.length ? 'Daftar negara dari sumber data.' : 'Pilihan negara akan muncul jika tersedia.'}</p></div>
          </>}
          {reportType === 'product-performance' && <div className="reports-select-field"><label htmlFor="report-ranking">Metrik peringkat</label><Select id="report-ranking" aria-label="Metrik peringkat" value={rankingMetric} onChange={(value) => setRankingMetric(value as typeof rankingMetric)}><option value="salesValue">Nilai penjualan</option><option value="unitsSold">Unit terjual</option><option value="uniqueInvoices" disabled={!analyticsView.data?.products.some((product) => product.uniqueInvoices != null)}>Jumlah invoice (jika tersedia)</option></Select><p>Mengurutkan produk dari sumber berdasarkan metrik yang dipilih.</p></div>}
          {isMlReport && <div className="reports-select-field reports-experiment-field"><label htmlFor="report-experiment">Eksperimen</label><Select id="report-experiment" aria-label="Eksperimen" value={experimentId} disabled={workspaceView.status !== 'success' || successfulExperiments.length === 0} onChange={(value) => { setExperimentId(value); setExportState('idle') }}><option value="">{workspaceView.status === 'loading' ? 'Memuat eksperimen…' : workspaceView.status === 'error' || workspaceView.status === 'unavailable' ? 'Eksperimen tidak tersedia' : successfulExperiments.length ? 'Pilih eksperimen yang berhasil' : 'Belum ada eksperimen yang berhasil'}</option>{successfulExperiments.map((item) => <option key={item.id} value={item.id}>{item.id} · K={item.k} · {item.timestamp}</option>)}</Select><p>Hanya eksperimen yang berhasil dari ML Studio yang ditampilkan.</p></div>}
        </div>
        <div className="reports-configuration-footer"><span>{activeFilterCount ? `${activeFilterCount} pengaturan laporan dikonfigurasi.` : 'Tidak ada filter tambahan yang dipilih.'}</span><button type="button" className="text-button" onClick={resetConfiguration}>Atur ulang konfigurasi</button></div>
        {experimentError && <p className="reports-validation" role="status">{experimentError}</p>}
      </section>

      {((isSalesReport && analyticsView.status === 'loading') || (reportType === 'customer-rfm' && customerView.status === 'loading') || (isMlReport && workspaceView.status === 'loading')) ? <PageSkeleton variant="reports" /> : <ReportPreview reportType={reportType} format={format} filters={reportFilters} rankingMetric={rankingMetric} analytics={analyticsView} customers={customerView} workspace={workspaceView} evaluation={evaluationView} experiment={successfulExperiments.find((item) => item.id === experimentId)}/>}
    </div>}

    <section className={`reports-export-panel reveal reveal-5${exportState === 'failed' ? ' reports-export-error' : exportState === 'succeeded' ? ' reports-export-success' : ''}${needsTypeSelection ? ' reports-export-warning' : ''}`} aria-label="Ekspor laporan">
      <div className="reports-export-copy" aria-live="polite"><span className="reports-export-icon">{needsTypeSelection ? <AlertTriangle size={17} aria-hidden="true"/> : <Download size={17} aria-hidden="true"/>}</span><div><strong>{needsTypeSelection ? 'Pilih jenis data untuk diekspor' : exportState === 'preparing' ? 'Menyiapkan ekspor…' : exportState === 'succeeded' ? 'Ekspor siap' : exportState === 'failed' ? 'Ekspor tidak tersedia' : 'Siap mengekspor'}</strong><p>{exportMessage || (needsTypeSelection ? 'Belum ada jenis data yang dipilih. Pilih salah satu jenis laporan di atas sebelum mengekspor.' : reportType ? `Tinjau ${selectedOption?.title} dalam format ${format.toUpperCase()} sebelum mengekspor.` : 'Pilih jenis laporan dan tinjau data sumber yang tersedia sebelum mengekspor.')}</p></div></div>
      <button type="button" className="button button-primary reports-export-button" onClick={exportReport} disabled={!reportType || Boolean(configurationError) || exportState === 'preparing'}><Download size={16} aria-hidden="true"/>{exportState === 'preparing' ? 'Memeriksa…' : 'Ekspor laporan'}</button>
    </section>
    {exportState === 'failed' && <div className="reports-export-feedback" role="alert"><AlertCircle size={16} aria-hidden="true"/><span>{exportMessage} Pengaturan tetap tersimpan.</span></div>}
    {exportState === 'succeeded' && <div className="reports-export-feedback reports-export-feedback-success" role="status"><CheckCircle2 size={16} aria-hidden="true"/><span>{exportMessage}</span></div>}
    <footer className="reports-integrity-note">Pratinjau memakai data atau metadata yang tersedia. Nilai demo diberi label; ekspor hanya dinyatakan berhasil setelah file nyata diterima.</footer>
  </div>
}
