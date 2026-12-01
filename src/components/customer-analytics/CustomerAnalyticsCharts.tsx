import { memo, useMemo, useState, useTransition } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { LoaderCircle } from 'lucide-react'
import { rfmMetrics, type CustomerAnalyticsSnapshot, type CustomerRfmRecord, type RfmMetric } from '../../types/customerAnalytics'
import { formatNumber } from '../../utils/format'
import { StateBlock } from '../StateBlock'
import { getMetricColor } from '../../constants/metricColors'
import { Select } from '../ui/Select'

const metricLabels: Record<RfmMetric, string> = { recency: 'Recency', frequency: 'Frequency', monetary: 'Monetary' }
const units: Record<RfmMetric, string> = { recency: 'hari', frequency: 'faktur unik', monetary: 'nilai transaksi' }
const emptyBins: { label: string; count: number; rangeStart?: number; rangeEnd?: number }[] = []
const emptyCustomers: CustomerRfmRecord[] = []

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
  const bin = payload?.[0]?.payload
  if (!active || !bin) return null
  return <div className="chart-tooltip"><strong>{bin.label}</strong><span>{metricLabels[metric]} ({units[metric]}) · {formatNumber(bin.count)} observasi</span></div>
}

function CustomerTooltip({ active, payload, xMetric, yMetric }: { active?: boolean; payload?: Array<{ payload?: RfmPoint }>; xMetric: RfmMetric; yMetric: RfmMetric }) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return <div className="chart-tooltip"><strong>Customer ID: {point.customerId}</strong><span>{metricLabels[xMetric]}: {formatNumber(point.xValue, { maximumFractionDigits: 2 })} {units[xMetric]}</span><span>{metricLabels[yMetric]}: {formatNumber(point.yValue, { maximumFractionDigits: 2 })} {units[yMetric]}</span></div>
}

const DistributionPlot = memo(function DistributionPlot({ bins, metric }: { bins: NonNullable<CustomerAnalyticsSnapshot['distributions']>[RfmMetric]; metric: RfmMetric }) {
  if (!bins?.length) return <StateBlock kind="unavailable" title={`${metricLabels[metric]} distribution unavailable`} detail="Source data does not include distribution bins for this metric." className="customer-chart-empty" />
  return <>
    <div className="customer-chart" role="img" aria-label={`${metricLabels[metric]} distribution, count of observations`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bins} margin={{ top: 14, right: 12, left: -10, bottom: 8 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="label" stroke="var(--text-muted)" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
          <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip content={<DistributionTooltip metric={metric} />} />
          <Bar dataKey="count" name="Observations" fill={getMetricColor(metric)} radius={[5, 5, 0, 0]} maxBarSize={48} isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <ul className="sr-only" aria-label="Distribution bins">{bins.map((bin) => <li key={bin.label}>{bin.label}: {bin.count} observations</li>)}</ul>
  </>
})

const ComparisonPlot = memo(function ComparisonPlot({ points, xMetric, yMetric }: { points: RfmPoint[]; xMetric: RfmMetric; yMetric: RfmMetric }) {
  if (!points.length) return <StateBlock kind="unavailable" title="RFM comparison unavailable" detail="Customer points are not available for these RFM dimensions." className="customer-chart-empty" />
  return <div className="customer-chart" role="img" aria-label={`${metricLabels[xMetric]} compared with ${metricLabels[yMetric]} for each customer`}>
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 14, right: 12, left: 4, bottom: 10 }}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" />
        <XAxis type="number" dataKey="x" name={metricLabels[xMetric]} stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
        <YAxis type="number" dataKey="y" name={metricLabels[yMetric]} stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
        <Tooltip content={<CustomerTooltip xMetric={xMetric} yMetric={yMetric} />} />
        <Scatter name="Customers" data={points} fill={getMetricColor(xMetric)} fillOpacity={0.76} isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" />
      </ScatterChart>
    </ResponsiveContainer>
  </div>
})

function ProcessingButton({ label, pending, disabled, onClick }: { label: string; pending: boolean; disabled: boolean; onClick: () => void }) {
  return <button className="button button-secondary" type="button" aria-label={label} aria-busy={pending} onClick={onClick} disabled={disabled}>
    {pending && <LoaderCircle size={15} className="spin-slow" aria-hidden="true" />}
    {pending ? 'Memproses...' : 'Mulai perbandingan'}
  </button>
}

export function CustomerAnalyticsCharts({ snapshot }: { snapshot: CustomerAnalyticsSnapshot | null }) {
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
  const points = useMemo(() => customers.flatMap((customer) => {
    const x = customer[xMetric]
    const y = customer[yMetric]
    return typeof x === 'number' && typeof y === 'number' ? [{ customerId: customer.customerId, x, y, xValue: x, yValue: y }] : []
  }), [customers, xMetric, yMetric])
  const distributionChanged = selectedMetric !== metric
  const axesChanged = selectedXMetric !== xMetric || selectedYMetric !== yMetric

  const chooseX = (next: RfmMetric) => { setSelectedXMetric(next); if (next === selectedYMetric) setSelectedYMetric(selectedXMetric) }
  const chooseY = (next: RfmMetric) => { setSelectedYMetric(next); if (next === selectedXMetric) setSelectedXMetric(selectedYMetric) }
  const applyDistribution = () => startDistributionTransition(() => setMetric(selectedMetric))
  const applyAxes = () => startComparisonTransition(() => { setXMetric(selectedXMetric); setYMetric(selectedYMetric) })

  return (
    <section className="customer-explorer" aria-labelledby="rfm-explorer-title">
      <div className="customer-section-heading"><div><h2 id="rfm-explorer-title">RFM Explorer</h2><p>Profil RFM merangkum riwayat transaksi. Ini bukan hasil segmentasi K-Means.</p></div></div>
      <div className="rfm-definition-grid">
        <article className="rfm-definition rfm-recency"><span className="rfm-definition-label">Recency</span><p>Jumlah hari antara tanggal observasi yang ditetapkan dan pembelian terakhir pelanggan yang memenuhi syarat. Nilai lebih rendah berarti pembelian lebih baru.</p><small>Tanggal observasi berasal dari sumber data.</small></article>
        <article className="rfm-definition rfm-frequency"><span className="rfm-definition-label">Frequency</span><p>Jumlah faktur unik yang memenuhi syarat untuk pelanggan dalam periode yang ditentukan, bukan jumlah baris transaksi.</p><small>Periode hanya ditampilkan jika sumber menyediakannya.</small></article>
        <article className="rfm-definition rfm-monetary"><span className="rfm-definition-label">Monetary</span><p>Jumlah nilai transaksi yang memenuhi syarat untuk pelanggan dalam periode yang ditentukan. Monetary bukan laba atau profit.</p><small>Nilai transaksi historis tidak selalu berarti laba lebih besar.</small></article>
      </div>
      <div className="customer-chart-grid">
        <section className="panel customer-chart-panel" aria-labelledby="rfm-distribution-title" aria-busy={distributionPending}>
          <div className="panel-heading"><div><h3 id="rfm-distribution-title">RFM Distribution</h3></div></div>
          <div className="customer-distribution-controls">
            <label className="compact-select"><span className="sr-only">Distribution metric</span><Select aria-label="Distribution metric" value={selectedMetric} onChange={(value) => setSelectedMetric(value as RfmMetric)} disabled={distributionPending}>{rfmMetrics.map((name) => <option value={name} key={name}>{metricLabels[name]}</option>)}</Select></label>
            <ProcessingButton label="Mulai perbandingan distribusi RFM" pending={distributionPending} disabled={!distributionChanged || distributionPending || !snapshot} onClick={applyDistribution} />
          </div>
          {distributionPending && <p className="customer-chart-progress" role="status">Memproses distribusi RFM...</p>}
          <p className="panel-subtitle">Jumlah observasi per rentang sesuai bin yang dikirim sumber.</p>
          <DistributionPlot bins={bins} metric={metric} />
        </section>
        <section className="panel customer-chart-panel" aria-labelledby="rfm-scatter-title" aria-busy={comparisonPending}>
          <div className="panel-heading"><div><h3 id="rfm-scatter-title">RFM Comparison</h3></div></div>
          <div className="customer-axis-controls">
            <label className="compact-select"><span>Sumbu X</span><Select aria-label="Scatter X axis" value={selectedXMetric} onChange={(value) => chooseX(value as RfmMetric)} disabled={comparisonPending}>{rfmMetrics.map((name) => <option value={name} key={name} disabled={name === selectedYMetric}>{metricLabels[name]}</option>)}</Select></label>
            <label className="compact-select"><span>Sumbu Y</span><Select aria-label="Scatter Y axis" value={selectedYMetric} onChange={(value) => chooseY(value as RfmMetric)} disabled={comparisonPending}>{rfmMetrics.map((name) => <option value={name} key={name} disabled={name === selectedXMetric}>{metricLabels[name]}</option>)}</Select></label>
            <ProcessingButton label="Mulai perbandingan sumbu RFM" pending={comparisonPending} disabled={!axesChanged || comparisonPending || !snapshot} onClick={applyAxes} />
          </div>
          {comparisonPending && <p className="customer-chart-progress" role="status">Memproses perbandingan RFM...</p>}
          <ComparisonPlot points={points} xMetric={xMetric} yMetric={yMetric} />
        </section>
      </div>
    </section>
  )
}
