import { useRef } from 'react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { DateInterval, TrendPoint } from '../../types/analytics'
import { formatCurrency, formatNumber } from '../../utils/format'
import { InfoTip } from '../InfoTip'
import { getMetricColor } from '../../constants/metricColors'
import { useAfterReveal } from '../../hooks/useAfterReveal'
import { useLanguage } from '../../contexts/useLanguage'

interface SalesTrendChartProps {
  data: TrendPoint[]
  interval: DateInterval
  onIntervalChange: (interval: DateInterval) => void
  currencyCode?: string
  showIntervalControls?: boolean
}

const formatValue = (value: number, locale: string, currencyCode?: string) => currencyCode
  ? formatCurrency(value, currencyCode, 2, locale)
  : formatNumber(value, { maximumFractionDigits: 0 }, locale)

export function SalesTrendChart({ data, interval, onIntervalChange, currencyCode, showIntervalControls = true }: SalesTrendChartProps) {
  const { t, locale } = useLanguage()
  const salesColor = getMetricColor('salesValue')
  const chartRef = useRef<HTMLDivElement>(null)
  const ready = useAfterReveal(chartRef)
  const revealKey = `${interval}-salesValue-${data.length}-${JSON.stringify(data[0])}-${JSON.stringify(data[data.length - 1])}`
  return (
    <section className="panel trend-panel" aria-labelledby="trend-title">
      <div className="panel-heading trend-heading">
        <div className="chart-title-inline"><h2 id="trend-title">{t('dashboard.salesTrendTitle')}</h2><InfoTip label={t('dashboard.salesInfoLabel')}>{t('dashboard.salesNotProfit')}</InfoTip></div>
        {showIntervalControls && <div className="segmented-control" role="group" aria-label={t('sales.intervalAria')}>
          {(['day', 'week', 'month'] as const).map((item) => (
            <button key={item} type="button" aria-pressed={interval === item} onClick={() => onIntervalChange(item)}>
              {item === 'day' ? t('sales.intervalDay') : item === 'week' ? t('sales.intervalWeek') : t('sales.intervalMonth')}
            </button>
          ))}
        </div>}
      </div>
      <div ref={chartRef} key={revealKey} className={`trend-chart chart-reveal${ready ? ' is-ready' : ''}`} data-ready={ready ? 'true' : undefined} aria-label={t('dashboard.salesTrendChartAria')}>
        {data.length === 0 ? <p className="chart-empty">{t('dashboard.noTrendData')}</p> : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 12, right: 8, left: 4, bottom: 12 }}>
              <defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={salesColor} stopOpacity={0.28} /><stop offset="100%" stopColor={salesColor} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickMargin={12} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickFormatter={(value) => formatValue(Number(value), locale, currencyCode)} width={currencyCode ? 68 : 48} />
              <Tooltip
                cursor={{ stroke: 'var(--chart-cursor)', strokeDasharray: '4 4' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return <div className="chart-tooltip"><span>{label}</span><strong>{formatValue(Number(payload[0].value ?? 0), locale, currencyCode)}</strong></div>
                }}
              />
              <Area type="monotone" dataKey="salesValue" name={t('sales.kpiSalesValue')} stroke={salesColor} strokeWidth={2} fill="url(#salesFill)" dot={false} activeDot={{ r: 5, fill: salesColor, stroke: 'var(--bg-surface)', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <ul className="sr-only" aria-label={t('dashboard.salesTrendValuesAria')}>
        {data.map((point) => <li key={point.period}>{point.label}: {formatValue(point.salesValue, locale, currencyCode)}</li>)}
      </ul>
    </section>
  )
}
