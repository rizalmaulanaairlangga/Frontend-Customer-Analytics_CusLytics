import { AlertCircle, Database, FileText } from 'lucide-react'
import { reportTypeOptions } from './reportOptions'
import type { ReportFormat, ReportType } from '../../services/reportsService'
import type { DashboardSnapshot } from '../../types/analytics'
import { formatCurrency, formatNumber } from '../../utils/format'
import { StateBlock } from '../StateBlock'
import type { CustomerAnalyticsSnapshot } from '../../types/customerAnalytics'
import type { MLStudioExperiment, MLStudioWorkspace } from '../../types/mlStudio'
import type { ModelEvaluationSnapshot } from '../../types/modelEvaluation'
import { useLanguage } from '../../contexts/useLanguage'
import { translateBackendText, type Language } from '../../i18n'

type ReportResource<T> = { status: 'idle' | 'loading' | 'success' | 'empty' | 'unavailable' | 'error'; data?: T; message?: string }
type RankingMetric = 'salesValue' | 'unitsSold' | 'uniqueInvoices'

function number(value?: number | null, digits = 2): string {
  return value == null ? '—' : formatNumber(value, { maximumFractionDigits: digits })
}

function money(value?: number | null, currency?: string | null): string {
  if (value == null) return '—'
  if (!currency || !/^[A-Z]{3}$/.test(currency)) return `${number(value)} (unit mata uang belum dilaporkan)`
  return formatCurrency(value, currency, 0)
}

function valueWithUnit(value: number | null | undefined, unit?: string | null): string {
  if (value == null) return '—'
  return unit ? `${number(value)} ${unit}` : number(value)
}

function displayStatus(status: ReportResource<unknown>['status']): string {
  return status === 'loading' ? 'Memuat sumber data' : status === 'success' ? 'Pratinjau tersedia' : status === 'empty' ? 'Data tidak tersedia' : status === 'unavailable' ? 'Belum tersedia' : status === 'error' ? 'Sumber bermasalah' : 'Pilih laporan'
}

function SourceState({ state, reportType }: { state: ReportResource<unknown>; reportType: ReportType }) {
  const reportName = reportTypeOptions.find((item) => item.id === reportType)?.title ?? 'Laporan'
  if (state.status === 'loading') return <StateBlock kind="loading" title={`Memuat pratinjau ${reportName}`} detail="Menunggu sumber data." />
  if (state.status === 'unavailable' || state.status === 'error' || state.status === 'empty') return <div className={`reports-preview-state reports-preview-${state.status}`} role={state.status === 'error' ? 'alert' : 'status'}><AlertCircle size={18} aria-hidden="true"/><div><strong>{state.status === 'empty' ? 'Data tidak tersedia' : state.status === 'unavailable' ? 'Belum tersedia' : 'Sumber bermasalah'}</strong><p>{state.message || (state.status === 'empty' ? 'Sumber tidak mengembalikan data laporan untuk pilihan ini.' : 'Pratinjau laporan belum tersedia.')}</p></div></div>
  return null
}

function FilterSummary({ reportType, filters, format, rankingMetric }: { reportType: ReportType; filters: Record<string, string>; format: ReportFormat; rankingMetric: RankingMetric }) {
  const isSales = reportType === 'sales-summary' || reportType === 'product-performance'
  const items = [
    { label: 'Format keluaran', value: format === 'csv' ? 'CSV' : 'Buku kerja Excel (.xlsx)' },
    ...(isSales ? [
      { label: 'Rentang tanggal', value: filters.startDate || filters.endDate ? `${filters.startDate || 'Mulai belum diatur'} – ${filters.endDate || 'Selesai belum diatur'}` : 'Belum ada rentang tanggal dipilih' },
      { label: 'Negara', value: filters.country || 'Semua negara tersedia' },
    ] : []),
    ...(reportType === 'product-performance' ? [{ label: 'Peringkat', value: rankingMetric === 'salesValue' ? 'Nilai penjualan' : rankingMetric === 'unitsSold' ? 'Unit terjual' : 'Jumlah invoice' }] : []),
    ...(filters.experimentId ? [{ label: 'Eksperimen', value: filters.experimentId }] : []),
  ]
  return <dl className="reports-config-summary">{items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
}

function SalesSummary({ snapshot }: { snapshot: DashboardSnapshot }) {
  const metrics = [
    { label: 'Nilai penjualan', value: money(snapshot.metrics.salesValue.value, snapshot.currencyCode) },
    { label: 'Jumlah invoice', value: number(snapshot.metrics.uniqueInvoices.value, 0) },
    { label: 'Unit terjual', value: number(snapshot.metrics.unitsSold.value, 0) },
    { label: 'Pelanggan teridentifikasi', value: number(snapshot.metrics.identifiedCustomers.value, 0) },
  ]
  return <>
    <div className="reports-metric-preview">{metrics.map((metric) => <article key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></article>)}</div>
    <div className="reports-table-heading"><div><h3>Pratinjau tren penjualan</h3></div><span>{snapshot.trend.length} titik tren</span></div>
    {snapshot.trend.length ? <div className="reports-table-wrap" role="region" aria-label="Pratinjau tren penjualan; geser horizontal jika perlu" tabIndex={0}><table aria-label="Pratinjau tren penjualan"><colgroup><col className="reports-col-period"/><col className="reports-col-sales"/><col className="reports-col-invoices"/><col className="reports-col-units"/></colgroup><thead><tr><th>Periode</th><th>Nilai penjualan</th><th>Jumlah invoice</th><th>Unit terjual</th></tr></thead><tbody>{snapshot.trend.slice(0, 8).map((point) => <tr key={point.period}><th scope="row">{point.label}</th><td>{money(point.salesValue, snapshot.currencyCode)}</td><td>{number(point.uniqueInvoices, 0)}</td><td>{number(point.unitsSold, 0)}</td></tr>)}</tbody></table></div> : <p className="reports-inline-empty">Tidak ada baris tren yang disediakan.</p>}
  </>
}

function ProductSummary({ snapshot, rankingMetric }: { snapshot: DashboardSnapshot; rankingMetric: RankingMetric }) {
  const valueFor = (product: DashboardSnapshot['products'][number]) => product[rankingMetric]
  const products = [...snapshot.products].sort((a, b) => (valueFor(b) ?? -Infinity) - (valueFor(a) ?? -Infinity))
  return <>
    <div className="reports-preview reveal reveal-3-context"><strong>Metrik peringkat</strong><span>{rankingMetric === 'salesValue' ? 'Nilai penjualan' : rankingMetric === 'unitsSold' ? 'Unit terjual' : 'Jumlah invoice'}</span><small>Nilai produk dari sumber data.</small></div>
    <div className="reports-table-heading"><div><h3>Pratinjau produk</h3><p>Entri produk dari sumber dalam urutan peringkat terpilih.</p></div><span>{products.length} entri produk</span></div>
    {products.length ? <div className="reports-table-wrap" role="region" aria-label="Pratinjau produk; geser horizontal jika perlu" tabIndex={0}><table className="reports-table-products" aria-label="Pratinjau produk"><colgroup><col className="reports-prod-col-rank"/><col className="reports-prod-col-code"/><col className="reports-prod-col-desc"/><col className="reports-prod-col-units"/><col className="reports-prod-col-sales"/><col className="reports-prod-col-invoices"/></colgroup><thead><tr><th>Peringkat</th><th>StockCode</th><th>Deskripsi</th><th>Unit terjual</th><th>Nilai penjualan</th><th>Jumlah invoice</th></tr></thead><tbody>{products.slice(0, 8).map((product, index) => <tr key={product.productId}><td>{index + 1}</td><th scope="row">{product.productId}</th><td>{product.description}</td><td>{number(product.unitsSold, 0)}</td><td>{money(product.salesValue, snapshot.currencyCode)}</td><td>{number(product.uniqueInvoices, 0)}</td></tr>)}</tbody></table></div> : <p className="reports-inline-empty">Tidak ada baris produk yang disediakan.</p>}
  </>
}

function CustomerSummary({ snapshot, language }: { snapshot: CustomerAnalyticsSnapshot; language: Language }) {
  const { summary } = snapshot
  return <>
    <dl className="reports-metadata-preview">
      <div><dt>Pelanggan yang memenuhi syarat</dt><dd>{number(summary.eligibleCustomers, 0)}</dd></div><div><dt>Pelanggan dengan profil RFM</dt><dd>{number(summary.customersWithRfmProfiles, 0)}</dd></div>
      <div><dt>Tanggal observasi</dt><dd>{summary.observationDate || 'Belum dilaporkan'}</dd></div><div><dt>Periode analisis</dt><dd>{summary.analysisPeriod ? `${summary.analysisPeriod.start} – ${summary.analysisPeriod.end}` : 'Belum dilaporkan'}</dd></div>
    </dl>
    <div className="reports-table-heading"><div><h3>Pratinjau RFM pelanggan</h3><p>Monetary adalah nilai penjualan, bukan laba.</p></div><span>{snapshot.customers.length} baris pelanggan</span></div>
    {snapshot.customers.length ? <div className="reports-table-wrap" role="region" aria-label="Pratinjau RFM pelanggan; geser horizontal jika perlu" tabIndex={0}><table className="reports-table-customers" aria-label="Pratinjau RFM pelanggan"><colgroup><col className="reports-cust-col-id"/><col className="reports-cust-col-recency"/><col className="reports-cust-col-frequency"/><col className="reports-cust-col-monetary"/><col className="reports-cust-col-profile"/><col className="reports-cust-col-cluster"/></colgroup><thead><tr><th>ID pelanggan</th><th>Recency (hari)</th><th>Frequency (invoice)</th><th>Monetary (nilai penjualan)</th><th>Profil</th><th>Profil cluster</th></tr></thead><tbody>{snapshot.customers.slice(0, 8).map((customer) => <tr key={customer.customerId}><th scope="row">{customer.customerId}</th><td>{number(customer.recency, 0)}</td><td>{number(customer.frequency, 0)}</td><td>{money(customer.monetary, snapshot.currencyCode)}</td><td>{customer.profile ? translateBackendText(customer.profile, language) : 'Belum dilaporkan'}</td><td>{customer.clusterLabel ? translateBackendText(customer.clusterLabel, language) : 'Belum dilaporkan'}</td></tr>)}</tbody></table></div> : <p className="reports-inline-empty">Sumber tidak mengembalikan data pelanggan untuk pratinjau ini.</p>}
  </>
}

function ExperimentSummary({ experiment, snapshot, evaluationType, language }: { experiment: MLStudioExperiment; snapshot: ModelEvaluationSnapshot; evaluationType: boolean; language: Language }) {
  const { experiment: metadata, metrics, clusters } = snapshot
  return <>
    <dl className="reports-metadata-preview reports-experiment-metadata">
      <div><dt>ID eksperimen</dt><dd>{experiment.id}</dd></div><div><dt>Waktu eksperimen</dt><dd>{experiment.timestamp}</dd></div><div><dt>K</dt><dd>{number(experiment.k, 0)}</dd></div><div><dt>Seed acak</dt><dd>{number(experiment.randomSeed, 0)}</dd></div>
      <div><dt>Versi preprocessing</dt><dd>{experiment.preprocessingVersion || 'Belum dilaporkan'}</dd></div><div><dt>Pelanggan dievaluasi</dt><dd>{number(metadata.customersEvaluated, 0)}</dd></div>
      {evaluationType && <><div><dt>Inertia</dt><dd>{number(metrics.inertia)}</dd></div><div><dt>Silhouette</dt><dd>{metrics.silhouette?.status === 'valid' ? number(metrics.silhouette.value) : metrics.silhouette?.reason ? translateBackendText(metrics.silhouette.reason, language) : 'Skor valid belum tersedia'}</dd></div></>}
    </dl>
    <div className="reports-table-heading"><div><h3>Pratinjau profil cluster</h3><p>ID cluster hanya berlaku untuk eksperimen ini. Monetary adalah nilai penjualan.</p></div><span>{clusters.length} cluster</span></div>
    {clusters.length ? <div className="reports-table-wrap" role="region" aria-label="Pratinjau profil cluster; geser horizontal jika perlu" tabIndex={0}><table className="reports-table-clusters" aria-label="Pratinjau profil cluster"><colgroup><col className="reports-clus-col-id"/><col className="reports-clus-col-cust"/><col className="reports-clus-col-prop"/><col className="reports-clus-col-stat"/><col className="reports-clus-col-recency"/><col className="reports-clus-col-frequency"/><col className="reports-clus-col-monetary"/></colgroup><thead><tr><th>Cluster</th><th>Pelanggan</th><th>Proporsi</th><th>Statistik</th><th>Recency</th><th>Frequency</th><th>Monetary</th></tr></thead><tbody>{clusters.map((cluster) => <tr key={String(cluster.clusterId)}><th scope="row">{String(cluster.clusterId)}</th><td>{number(cluster.customerCount, 0)}</td><td>{cluster.percentage == null ? 'Belum dilaporkan' : `${number(cluster.percentage, 1)}%`}</td><td>{cluster.profile?.statistic ? translateBackendText(cluster.profile.statistic, language) : 'Belum dilaporkan'}</td><td>{number(cluster.profile?.recency, 1)}</td><td>{number(cluster.profile?.frequency, 1)}</td><td>{valueWithUnit(cluster.profile?.monetary, snapshot.monetaryUnit)}</td></tr>)}</tbody></table></div> : <p className="reports-inline-empty">Tidak ada baris cluster untuk eksperimen ini.</p>}
  </>
}

export function ReportPreview({ reportType, format, filters, rankingMetric, analytics, customers, workspace, evaluation, experiment }: {
  reportType: ReportType
  format: ReportFormat
  filters: Record<string, string>
  rankingMetric: RankingMetric
  analytics: ReportResource<DashboardSnapshot>
  customers: ReportResource<CustomerAnalyticsSnapshot>
  workspace: ReportResource<MLStudioWorkspace>
  evaluation: ReportResource<ModelEvaluationSnapshot>
  experiment?: MLStudioExperiment
}) {
  const { language } = useLanguage()
  const reportName = reportTypeOptions.find((item) => item.id === reportType)?.title ?? 'Laporan'
  const resource = reportType === 'sales-summary' || reportType === 'product-performance' ? analytics : reportType === 'customer-rfm' ? customers : experiment ? evaluation : workspace
  const source = reportType === 'sales-summary' || reportType === 'product-performance' ? analytics.data?.source === 'demo' ? 'Data demo' : analytics.data ? 'Analitik' : 'Sumber analitik' : reportType === 'customer-rfm' ? customers.data ? 'Analitik pelanggan' : 'Sumber analitik pelanggan' : 'ML Studio dan Evaluasi Model'
  const payloadReady = reportType === 'sales-summary' || reportType === 'product-performance' ? Boolean(analytics.data) : reportType === 'customer-rfm' ? Boolean(customers.data) : Boolean(experiment && evaluation.data)

  return <section className="panel reports-preview-panel" aria-label="Pratinjau laporan">
    <header className="reports-preview reveal reveal-3-header"><div><h2>Pratinjau laporan</h2><p>Tinjau data dan format keluaran sebelum mengekspor.</p></div><span className={`reports-preview-status reports-preview-status-${resource.status}`}><span className="reports-status-dot"/>{displayStatus(resource.status)}</span></header>
    <div className="reports-preview reveal reveal-3-report-heading"><span className="reports-preview reveal reveal-3-report-icon"><FileText size={17} aria-hidden="true"/></span><div><h3>{reportName}</h3><span>Sumber: {source}</span></div></div>
    <FilterSummary reportType={reportType} filters={filters} format={format} rankingMetric={rankingMetric}/>
    {resource.status !== 'success' && resource.status !== 'empty' && <SourceState state={resource} reportType={reportType}/>}
    {resource.status === 'empty' && <SourceState state={resource} reportType={reportType}/>}
    {resource.status === 'success' && payloadReady && <>
      {source === 'Data demo' && <div className="reports-demo-notice" role="note"><Database size={15} aria-hidden="true"/><span>Data demo · nilai ilustratif. Nilai ini bukan hasil dataset sebenarnya dan tidak berubah saat filter dipilih.</span></div>}
      {reportType === 'sales-summary' && analytics.data && <SalesSummary snapshot={analytics.data}/>}
      {reportType === 'product-performance' && analytics.data && <ProductSummary snapshot={analytics.data} rankingMetric={rankingMetric}/>}
      {reportType === 'customer-rfm' && customers.data && <CustomerSummary snapshot={customers.data} language={language}/>}
      {(reportType === 'kmeans-segmentation' || reportType === 'model-evaluation') && experiment && evaluation.data && <ExperimentSummary experiment={experiment} snapshot={evaluation.data} evaluationType={reportType === 'model-evaluation'} language={language}/>}
    </>}
    {resource.status === 'success' && !payloadReady && <div className="reports-preview reveal reveal-3-state" role="status"><AlertCircle size={17}/><div><strong>Pilih eksperimen yang berhasil</strong><p>Pratinjau evaluasi memerlukan eksperimen dari ML Studio.</p></div></div>}
    <div className="reports-preview reveal reveal-3-footer"><span>{payloadReady ? source === 'Data demo' ? 'Pratinjau demo saja · ekspor tidak tersedia' : 'Pratinjau memakai data yang tersedia · ekspor memerlukan data lengkap' : 'Jumlah baris dan isi laporan belum tersedia.'}</span><strong>{format.toUpperCase()}</strong></div>
  </section>
}
