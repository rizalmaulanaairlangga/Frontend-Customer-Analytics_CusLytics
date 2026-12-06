import { memo, useMemo, useState, useTransition } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { LoaderCircle } from 'lucide-react'
import { rfmMetrics, type CustomerAnalyticsSnapshot, type CustomerRfmRecord, type RfmMetric } from '../../types/customerAnalytics'
import { formatNumber } from '../../utils/format'
import { StateBlock } from '../StateBlock'
import { getMetricColor } from '../../constants/metricColors'
import { Select } from '../ui/Select'
import { useLanguage } from '../../contexts/useLanguage'

const metricLabels: Record<RfmMetric, string> = { recency: 'Recency', frequency: 'Frequency', monetary: 'Monetary' }
const emptyBins: { label: string; count: number; rangeStart?: number; rangeEnd?: number }[] = []
const emptyCustomers: CustomerRfmRecord[] = []
const MAX_SCATTER_POINTS = 600

function sampleScatterPoints(points: RfmPoint[], maxPoints: number): RfmPoint[] {
  if (points.length <= maxPoints) return points
  const step = points.length / maxPoints
  return Array.from({ length: maxPoints }, (_, index) => points[Math.floor(index * step)])
}

interface RfmPoint {
  customerId: string
  x: number
  y: number
  xValue: number
  yValue: number
}

function chartMotionAllowed() {
  return typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function DistributionTooltip({ active, payload, metric }: { active?: boolean; payload?: Array<{ payload?: { label: string; count: number } }>; metric: RfmMetric }) {
  const { t, locale } = useLanguage()
  const bin = payload?.[0]?.payload
  if (!active || !bin) return null
  const unit = metric === 'recency' ? t('customers.unitDays') : metric === 'frequency' ? t('customers.unitInvoices') : t('customers.unitSalesValue')
  return <div className="chart-tooltip"><strong>{bin.label}</strong><span>{metricLabels[metric]} ({unit}) · {t('customers.dataCountSuffix', { count: formatNumber(bin.count, undefined, locale) })}</span></div>
}

function CustomerTooltip({ active, payload, xMetric, yMetric }: { active?: boolean; payload?: Array<{ payload?: RfmPoint }>; xMetric: RfmMetric; yMetric: RfmMetric }) {
  const { t, locale } = useLanguage()
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  const unitFor = (m: RfmMetric) => m === 'recency' ? t('customers.unitDays') : m === 'frequency' ? t('customers.unitInvoices') : t('customers.unitSalesValue')
  return <div className="chart-tooltip"><strong>{t('customers.colId')}: {point.customerId}</strong><span>{metricLabels[xMetric]}: {formatNumber(point.xValue, { maximumFractionDigits: 2 }, locale)} {unitFor(xMetric)}</span><span>{metricLabels[yMetric]}: {formatNumber(point.yValue, { maximumFractionDigits: 2 }, locale)} {unitFor(yMetric)}</span></div>
}

const DistributionPlot = memo(function DistributionPlot({ bins, metric }: { bins: NonNullable<CustomerAnalyticsSnapshot['distributions']>[RfmMetric]; metric: RfmMetric }) {
  const { t } = useLanguage()
  if (!bins?.length) return <StateBlock kind="unavailable" title={t('customers.distUnavailableTitle', { metric: metricLabels[metric] })} detail={t('customers.distUnavailableDetail')} className="customer-chart-empty" />
  return <>
    <div className="customer-chart" role="img" aria-label={t('customers.distChartAria', { metric: metricLabels[metric] })}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart key={`${metric}-${bins.length}`} data={bins} margin={{ top: 14, right: 12, left: -10, bottom: 8 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="label" stroke="var(--text-muted)" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
          <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip content={<DistributionTooltip metric={metric} />} />
          <Bar dataKey="count" name={t('customers.dataCountName')} fill={getMetricColor(metric)} radius={[5, 5, 0, 0]} maxBarSize={48} isAnimationActive={chartMotionAllowed()} animationBegin={280} animationDuration={750} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <ul className="sr-only" aria-label={t('customers.rangeGroupAria')}>{bins.map((bin) => <li key={bin.label}>{bin.label}: {t('customers.dataCountSuffix', { count: bin.count })}</li>)}</ul>
  </>
})

const ComparisonPlot = memo(function ComparisonPlot({ points, xMetric, yMetric }: { points: RfmPoint[]; xMetric: RfmMetric; yMetric: RfmMetric }) {
  const { t } = useLanguage()
  if (!points.length) return <StateBlock kind="unavailable" title={t('customers.compUnavailableTitle')} detail={t('customers.compUnavailableDetail')} className="customer-chart-empty" />
  return <div className="customer-chart" role="img" aria-label={t('customers.compChartAria', { x: metricLabels[xMetric], y: metricLabels[yMetric] })}>
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart key={`${xMetric}-${yMetric}-${points.length}`} margin={{ top: 14, right: 12, left: 4, bottom: 10 }}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" />
        <XAxis type="number" dataKey="x" name={metricLabels[xMetric]} stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
        <YAxis type="number" dataKey="y" name={metricLabels[yMetric]} stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
        <Tooltip content={<CustomerTooltip xMetric={xMetric} yMetric={yMetric} />} />
        <Scatter name={t('customers.scatterName')} data={points} fill={getMetricColor(xMetric)} fillOpacity={0.76} isAnimationActive={chartMotionAllowed()} animationBegin={320} animationDuration={650} animationEasing="ease-out" />
      </ScatterChart>
    </ResponsiveContainer>
  </div>
})

function ProcessingButton({ label, pending, disabled, onClick }: { label: string; pending: boolean; disabled: boolean; onClick: () => void }) {
  const { t } = useLanguage()
  return <button className="button button-secondary" type="button" aria-label={label} aria-busy={pending} onClick={onClick} disabled={disabled}>
    {pending && <LoaderCircle size={15} className="spin-slow" aria-hidden="true" />}
    {pending ? t('customers.processingBtn') : t('customers.startComparisonBtn')}
  </button>
}

export function CustomerAnalyticsCharts({ snapshot }: { snapshot: CustomerAnalyticsSnapshot | null }) {
  const { t, language } = useLanguage()
  const [metric, setMetric] = useState<RfmMetric>('recency')
  const [selectedMetric, setSelectedMetric] = useState<RfmMetric>('recency')
  const [distributionPending, startDistributionTransition] = useTransition()
  const [xMetric, setXMetric] = useState<RfmMetric>('recency')
  const [yMetric, setYMetric] = useState<RfmMetric>('monetary')
  const [selectedXMetric, setSelectedXMetric] = useState<RfmMetric>('recency')
  const [selectedYMetric, setSelectedYMetric] = useState<RfmMetric>('monetary')
  const [comparisonPending, startComparisonTransition] = useTransition()
  const customers = snapshot?.customers ?? emptyCustomers
  const bins = snapshot?.distributions?.[metric] ?? emptyBins
  const points = useMemo(() => {
    const allPoints = customers.flatMap((customer) => {
      const x = customer[xMetric]
      const y = customer[yMetric]
      return typeof x === 'number' && typeof y === 'number' ? [{ customerId: customer.customerId, x, y, xValue: x, yValue: y }] : []
    })
    return sampleScatterPoints(allPoints, MAX_SCATTER_POINTS)
  }, [customers, xMetric, yMetric])
  const distributionChanged = selectedMetric !== metric
  const axesChanged = selectedXMetric !== xMetric || selectedYMetric !== yMetric

  const chooseX = (next: RfmMetric) => { setSelectedXMetric(next); if (next === selectedYMetric) setSelectedYMetric(selectedXMetric) }
  const chooseY = (next: RfmMetric) => { setSelectedYMetric(next); if (next === selectedXMetric) setSelectedXMetric(selectedYMetric) }
  const applyDistribution = () => startDistributionTransition(() => setMetric(selectedMetric))
  const applyAxes = () => startComparisonTransition(() => { setXMetric(selectedXMetric); setYMetric(selectedYMetric) })

  const isEn = language === 'en'

  return (
    <section className="customer-explorer" aria-labelledby="rfm-explorer-title">
      <div className="customer-section-heading"><div><h2 id="rfm-explorer-title">RFM Explorer</h2><p>{isEn ? 'RFM profiles summarize transaction history. This is not a K-Means segmentation result.' : 'Profil RFM merangkum riwayat transaksi. Ini bukan hasil segmentasi K-Means.'}</p></div></div>
      <div className="rfm-definition-grid">
        <article className="rfm-definition rfm-recency"><span className="rfm-definition-label">Recency</span><p>{isEn ? 'Number of days between the set observation date and the customer’s last eligible purchase. Lower values mean more recent purchases.' : 'Jumlah hari antara tanggal observasi yang ditetapkan dan pembelian terakhir pelanggan yang memenuhi syarat. Nilai lebih rendah berarti pembelian lebih baru.'}</p><small>{isEn ? 'Observation date comes from the data source.' : 'Tanggal observasi berasal dari sumber data.'}</small></article>
        <article className="rfm-definition rfm-frequency"><span className="rfm-definition-label">Frequency</span><p>{isEn ? 'Number of unique eligible invoices for the customer in the specified period, not the transaction row count.' : 'Jumlah invoice unik yang memenuhi syarat untuk pelanggan dalam periode yang ditentukan, bukan jumlah baris transaksi.'}</p><small>{isEn ? 'Period is only shown when provided by the source.' : 'Periode hanya ditampilkan jika sumber menyediakannya.'}</small></article>
        <article className="rfm-definition rfm-monetary"><span className="rfm-definition-label">Monetary</span><p>{isEn ? 'Total eligible sales value for the customer in the specified period. Monetary is not profit.' : 'Jumlah nilai penjualan yang memenuhi syarat untuk pelanggan dalam periode yang ditentukan. Monetary bukan laba.'}</p><small>{isEn ? 'Historical sales value does not necessarily mean higher profit.' : 'Nilai penjualan historis tidak selalu berarti laba lebih besar.'}</small></article>
      </div>
      <div className="customer-chart-grid">
        <section className="panel customer-chart-panel" aria-labelledby="rfm-distribution-title" aria-busy={distributionPending}>
          <div className="panel-heading"><div><h3 id="rfm-distribution-title">{t('customers.distSectionTitle')}</h3></div></div>
          <div className="customer-distribution-controls">
            <label className="compact-select"><span className="sr-only">{t('customers.selectDistMetricAria')}</span><Select aria-label={t('customers.selectDistMetricAria')} value={selectedMetric} onChange={(value) => setSelectedMetric(value as RfmMetric)} disabled={distributionPending}>{rfmMetrics.map((name) => <option value={name} key={name}>{metricLabels[name]}</option>)}</Select></label>
            <ProcessingButton label={t('customers.compareDistAria', { metric: metricLabels[selectedMetric] })} pending={distributionPending} disabled={!distributionChanged || distributionPending || !snapshot} onClick={applyDistribution} />
          </div>
          {distributionPending && <p className="customer-chart-progress" role="status">{t('customers.processingBtn')}</p>}
          <p className="panel-subtitle">{t('customers.distSectionSubtitle')}</p>
          <DistributionPlot bins={bins} metric={metric} />
        </section>
        <section className="panel customer-chart-panel" aria-labelledby="rfm-scatter-title" aria-busy={comparisonPending}>
          <div className="panel-heading"><div><h3 id="rfm-scatter-title">{t('customers.compSectionTitle')}</h3></div></div>
          <div className="customer-axis-controls">
            <label className="compact-select"><span>{t('customers.axisX')}</span><Select aria-label={t('customers.axisX')} value={selectedXMetric} onChange={(value) => chooseX(value as RfmMetric)} disabled={comparisonPending}>{rfmMetrics.map((name) => <option value={name} key={name} disabled={name === selectedYMetric}>{metricLabels[name]}</option>)}</Select></label>
            <label className="compact-select"><span>{t('customers.axisY')}</span><Select aria-label={t('customers.axisY')} value={selectedYMetric} onChange={(value) => chooseY(value as RfmMetric)} disabled={comparisonPending}>{rfmMetrics.map((name) => <option value={name} key={name} disabled={name === selectedXMetric}>{metricLabels[name]}</option>)}</Select></label>
            <ProcessingButton label={t('customers.compareRfmAria')} pending={comparisonPending} disabled={!axesChanged || comparisonPending || !snapshot} onClick={applyAxes} />
          </div>
          {comparisonPending && <p className="customer-chart-progress" role="status">{t('customers.processingBtn')}</p>}
          <ComparisonPlot points={points} xMetric={xMetric} yMetric={yMetric} />
        </section>
      </div>
    </section>
  )
}
