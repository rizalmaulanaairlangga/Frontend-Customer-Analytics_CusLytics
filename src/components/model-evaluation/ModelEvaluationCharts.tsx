import { memo, useCallback, useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import type { EvaluationCluster, EvaluationPoint, ModelEvaluationSnapshot } from '../../types/modelEvaluation'
import { formatNumber } from '../../utils/format'
import { getItemColor } from '../../constants/metricColors'
import { useLanguage } from '../../contexts/useLanguage'

function chartMotionAllowed() {
  return typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function clusterIndex(clusters: EvaluationCluster[], id: string | number): number {
  return clusters.findIndex((cluster) => cluster.clusterId === id)
}

function clusterLabel(id: string | number): string {
  return `Cluster ${id}`
}

function clusterKey(id: string | number): string {
  return String(id)
}

type ClusterHoverProps = {
  hoveredClusterId?: string | number | null
  onHoverCluster?: (clusterId: string | number | null) => void
}

export const ClusterDistributionChart = memo(function ClusterDistributionChart({ snapshot, hoveredClusterId = null, onHoverCluster }: { snapshot: ModelEvaluationSnapshot } & ClusterHoverProps) {
  const { t, locale } = useLanguage()
  const total = snapshot.experiment.customersEvaluated
  const data = useMemo(() => snapshot.clusters.map((cluster) => ({
    ...cluster,
    label: clusterLabel(cluster.clusterId),
    displayPercentage: cluster.percentage ?? (total > 0 ? cluster.customerCount / total * 100 : null),
  })), [snapshot.clusters, total])
  const clusterColors = useMemo(() => data.map((item) => clusterKey(item.clusterId)), [data])
  const activeKey = hoveredClusterId == null ? null : clusterKey(hoveredClusterId)
  const hover = useCallback((clusterId: string | number | null) => onHoverCluster?.(clusterId), [onHoverCluster])
  const leave = useCallback(() => hover(null), [hover])
  const motion = chartMotionAllowed()

  return (
    <div className="evaluation-chart evaluation-distribution-chart" role="img" aria-label={t('eval.distChartAria')}>
      {data.length === 0 ? <p className="evaluation-chart-empty">{t('eval.distChartEmpty')}</p> : <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 12 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={48} />
          <Tooltip cursor={{ fill: 'var(--surface-muted)' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const cluster = payload[0].payload as typeof data[number]
            return <div className="chart-tooltip"><strong>{cluster.label}</strong><span>{t('eval.distTooltipCustomers', { count: formatNumber(cluster.customerCount, undefined, locale) })}</span><span>{cluster.displayPercentage == null ? t('eval.distTooltipNoPct') : t('eval.distTooltipPct', { pct: formatNumber(cluster.displayPercentage, { maximumFractionDigits: 1 }, locale) })}</span></div>
          }} />
          <Bar dataKey="customerCount" name={t('customers.scatterName')} radius={[5, 5, 0, 0]} isAnimationActive={motion} animationDuration={700} animationEasing="ease-out">
            {data.map((cluster) => {
              const key = clusterKey(cluster.clusterId)
              const focused = activeKey != null && activeKey === key
              const dimmed = activeKey != null && !focused
              return <Cell key={key} fill={getItemColor(key, clusterColors)} fillOpacity={dimmed ? 0.3 : 1} stroke={focused ? 'var(--navy-950)' : 'none'} strokeWidth={focused ? 1.5 : 0} onMouseEnter={() => hover(cluster.clusterId)} onMouseLeave={leave} />
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>}
    </div>
  )
})

const axes = {
  recency: { label: 'Recency', unitKey: 'customers.unitDays' },
  frequency: { label: 'Frequency', unitKey: 'sales.invoiceUnit' },
  monetary: { label: 'Monetary', unitKey: 'customers.unitSalesValue' },
} as const

export type ScatterAxis = keyof typeof axes

function hasAxis(point: EvaluationPoint, axis: ScatterAxis): boolean {
  return typeof point[axis] === 'number' && Number.isFinite(point[axis])
}

export const ClusterScatterChart = memo(function ClusterScatterChart({ snapshot, xAxis, yAxis, hoveredClusterId = null, onHoverCluster }: { snapshot: ModelEvaluationSnapshot; xAxis: ScatterAxis; yAxis: ScatterAxis } & ClusterHoverProps) {
  const { t, locale, language } = useLanguage()
  const points = useMemo(() => (snapshot.points ?? []).filter((point) => hasAxis(point, xAxis) && hasAxis(point, yAxis)), [snapshot.points, xAxis, yAxis])
  const unitFor = (axis: ScatterAxis) => axis === 'monetary' && snapshot.monetaryUnit ? snapshot.monetaryUnit : t(axes[axis].unitKey)
  const xLabel = `${axes[xAxis].label} (${unitFor(xAxis)})`
  const yLabel = `${axes[yAxis].label} (${unitFor(yAxis)})`
  const activeKey = hoveredClusterId == null ? null : clusterKey(hoveredClusterId)
  const hover = useCallback((clusterId: string | number | null) => onHoverCluster?.(clusterId), [onHoverCluster])
  const leave = useCallback(() => hover(null), [hover])
  const motion = chartMotionAllowed()
  const clusterKeys = useMemo(() => snapshot.clusters.map((item) => clusterKey(item.clusterId)), [snapshot.clusters])
  const clusterSeries = useMemo(() => snapshot.clusters.map((cluster) => {
    const key = clusterKey(cluster.clusterId)
    return {
      key,
      clusterId: cluster.clusterId,
      name: clusterLabel(cluster.clusterId),
      data: points.filter((point) => clusterKey(point.clusterId) === key),
      fill: getItemColor(key, clusterKeys),
    }
  }), [snapshot.clusters, points, clusterKeys])
  const legend = useMemo(() => snapshot.clusters.map((cluster) => {
    const key = clusterKey(cluster.clusterId)
    return { key, label: clusterLabel(cluster.clusterId), color: getItemColor(key, clusterKeys) }
  }), [snapshot.clusters, clusterKeys])

  const groupAria = language === 'en'
    ? `Scatter plot of ${points.length} customer points by ${xLabel} and ${yLabel}`
    : `Diagram sebaran ${points.length} titik pelanggan menurut ${xLabel} dan ${yLabel}`

  return (
    <div className="evaluation-chart evaluation-scatter-chart" role="group" aria-label={groupAria}>
      {points.length === 0 ? <p className="evaluation-chart-empty">{t('eval.scatterEmpty')}</p> : <>
      <div className="evaluation-scatter-plot"><ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 18, right: 14, bottom: 18, left: 18 }}>
          <CartesianGrid stroke="var(--chart-grid)" />
          <XAxis type="number" dataKey={xAxis} name={axes[xAxis].label} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} label={{ value: xLabel, position: 'insideBottom', offset: -10, fill: 'var(--text-secondary)', fontSize: 12 }} />
          <YAxis type="number" dataKey={yAxis} name={axes[yAxis].label} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={58} label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: 'var(--text-secondary)', fontSize: 12 }} />
          <Tooltip cursor={{ stroke: 'var(--chart-cursor)', strokeDasharray: '4 4' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const point = payload[0].payload as EvaluationPoint
            const cluster = snapshot.clusters[clusterIndex(snapshot.clusters, point.clusterId)]
            return <div className="chart-tooltip"><strong>{point.customerId}</strong><span>{axes[xAxis].label}: {point[xAxis]}</span><span>{axes[yAxis].label}: {point[yAxis]}</span><span>{clusterLabel(point.clusterId)}</span>{cluster && <span>{t('eval.distTooltipCustomers', { count: formatNumber(cluster.customerCount, undefined, locale) })}</span>}</div>
          }} />
          {clusterSeries.map((series) => {
            const focused = activeKey != null && activeKey === series.key
            const dimmed = activeKey != null && !focused
            return <Scatter key={series.key} className={`cluster-scatter${focused ? ' is-focused' : ''}${dimmed ? ' is-dimmed' : ''}`} name={series.name} data={series.data} fill={series.fill} isAnimationActive={motion} animationDuration={700} animationEasing="ease-out" onMouseEnter={() => hover(series.clusterId)} onMouseLeave={leave} />
          })}
        </ScatterChart>
      </ResponsiveContainer></div>
      {legend.length > 1 && <ul className="evaluation-cluster-legend" aria-label={t('eval.scatterLegendAria')}>{legend.map((item) => <li key={item.key}><span aria-hidden="true" style={{ backgroundColor: item.color }}/>{item.label}</li>)}</ul>}
      </>}
    </div>
  )
})

export function InertiaComparisonChart({ evaluations }: { evaluations: ModelEvaluationSnapshot[] }) {
  const { t } = useLanguage()
  const data = evaluations.flatMap((evaluation) => evaluation.metrics.inertia == null ? [] : [{ id: evaluation.experiment.id, k: evaluation.experiment.k, inertia: evaluation.metrics.inertia }])
  if (data.length < 2) return null
  return (
    <div className="evaluation-chart evaluation-inertia-chart" role="img" aria-label={t('eval.inertiaChartAria')}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 16, right: 14, bottom: 18, left: 12 }}>
          <CartesianGrid stroke="var(--chart-grid)" />
          <XAxis type="number" dataKey="k" name="K" allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} label={{ value: t('ml.clusterCount'), position: 'insideBottom', offset: -10, fill: 'var(--text-secondary)', fontSize: 12 }} />
          <YAxis type="number" dataKey="inertia" name="Inertia" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={58} />
          <Tooltip cursor={{ stroke: 'var(--chart-cursor)', strokeDasharray: '4 4' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const item = payload[0].payload as typeof data[number]
            return <div className="chart-tooltip"><strong>{item.id}</strong><span>K = {item.k}</span><span>Inertia: {item.inertia}</span></div>
          }} />
          <Scatter name="Inertia" data={data} fill="var(--series-2)" isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}
