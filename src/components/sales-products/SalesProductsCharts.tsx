import { useRef } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CountryRank, ProductRank, TrendPoint } from '../../types/analytics'
import { formatCurrency, formatNumber } from '../../utils/format'
import { InfoTip } from '../InfoTip'
import { BarFill } from '../ui/BarFill'
import { getItemColor, getMetricColor } from '../../constants/metricColors'
import { Select } from '../ui/Select'
import { useAfterReveal } from '../../hooks/useAfterReveal'
import { useLanguage } from '../../contexts/useLanguage'

export type ProductMetric = 'salesValue' | 'unitsSold'
export type TrendMetric = 'uniqueInvoices' | 'unitsSold'

function formatValue(value: number, locale: string, currencyCode?: string): string {
  return currencyCode
    ? formatCurrency(value, currencyCode, 2, locale)
    : formatNumber(value, { maximumFractionDigits: 0 }, locale)
}

function RankingRows<T extends { id: string; label: string; value: number }>({
  items, accent, selectedId, onSelect, format, replayKey, interactive = true,
}: {
  items: T[]; accent: 'violet' | 'coral'; selectedId?: string; onSelect?: (id: string) => void; format: (value: number) => string; replayKey: string; interactive?: boolean
}) {
  const maxValue = Math.max(1, ...items.map((item) => Math.abs(item.value)))
  if (!items.length) return null

  return (
    <ol className={`intelligence-ranks bar-rank-list rank-${accent}`}>
      {items.map((item, index) => (
        <li className={`bar-rank-item${interactive ? '' : ' is-static'}`} key={item.id} title={`${item.label}: ${format(item.value)}`}>
          {interactive ? <button className={`intelligence-rank${selectedId === item.id ? ' is-selected' : ''}`} type="button" onClick={() => onSelect?.(item.id)} title={`${item.label}: ${format(item.value)}`} aria-pressed={selectedId === item.id}>
            <span className="intelligence-rank-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="intelligence-rank-main"><span className="intelligence-rank-label">{item.label}</span><BarFill key={`${replayKey}-${item.id}`} color={getItemColor(item.id, items.map((entry) => entry.id))} itemId={item.id} metricKey={replayKey} ratio={Math.abs(item.value) / maxValue} index={index} /></span>
            <strong className="intelligence-rank-value">{format(item.value)}</strong>
          </button> : <div className="intelligence-rank" title={`${item.label}: ${format(item.value)}`}>
            <span className="intelligence-rank-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="intelligence-rank-main"><span className="intelligence-rank-label">{item.label}</span><BarFill key={`${replayKey}-${item.id}`} color={getItemColor(item.id, items.map((entry) => entry.id))} itemId={item.id} metricKey={replayKey} ratio={Math.abs(item.value) / maxValue} index={index} /></span>
            <strong className="intelligence-rank-value">{format(item.value)}</strong>
          </div>}
        </li>
      ))}
    </ol>
  )
}

export function ProductRanking({
  products, metric, count, currencyCode, selectedId, onMetricChange, onCountChange, onSelect,
}: {
  products: ProductRank[]; metric: ProductMetric; count: 5 | 10; currencyCode?: string; selectedId?: string
  onMetricChange: (metric: ProductMetric) => void; onCountChange: (count: 5 | 10) => void; onSelect: (id: string) => void
}) {
  const { t, locale } = useLanguage()
  const ranked = [...products].sort((a, b) => b[metric] - a[metric]).slice(0, count)
  return (
    <section className="panel intelligence-panel" aria-labelledby="product-ranking-title">
      <div className="panel-heading intelligence-panel-heading">
        <div className="chart-title-inline"><h2 id="product-ranking-title">{t('sales.productRankingTitle')}</h2><InfoTip label={t('dashboard.salesInfoLabel')}>{t('dashboard.salesNotProfit')}</InfoTip></div>
        <div className="intelligence-controls">
          <div className="segmented-control" role="group" aria-label={t('sales.productRankingAria')}>
            <button type="button" aria-pressed={metric === 'salesValue'} onClick={() => onMetricChange('salesValue')}>{t('sales.kpiSalesValue')}</button>
            <button type="button" aria-pressed={metric === 'unitsSold'} onClick={() => onMetricChange('unitsSold')}>{t('sales.kpiUnits')}</button>
          </div>
          <label className="compact-select"><span className="sr-only">{t('sales.productCountAria')}</span><Select value={String(count)} onChange={(value) => onCountChange(Number(value) as 5 | 10)}><option value={5}>{t('sales.topN', { count: 5 })}</option><option value={10}>{t('sales.topN', { count: 10 })}</option></Select></label>
        </div>
      </div>
      <p className="panel-subtitle">{t('sales.selectProductNote')}</p>
      {ranked.length ? <RankingRows items={ranked.map((product) => ({ id: product.productId, label: `${product.productId} · ${product.description}`, value: product[metric] }))} accent="violet" replayKey={`${metric}-${count}-${ranked.map((product) => `${product.productId}:${product[metric]}`).join('|')}`} selectedId={selectedId} onSelect={onSelect} format={(value) => metric === 'salesValue' ? formatValue(value, locale, currencyCode) : formatValue(value, locale)} /> : <p className="intelligence-empty">{t('sales.noProductRanking')}</p>}
    </section>
  )
}

export function CountryRanking({ countries, currencyCode }: {
  countries?: CountryRank[]; currencyCode?: string
}) {
  const { t, locale } = useLanguage()
  const ranked = [...(countries ?? [])].sort((a, b) => b.transactionValue - a.transactionValue)
  return (
    <section className="panel country-panel" aria-labelledby="country-ranking-title">
      <div className="panel-heading"><div className="chart-title-inline"><h2 id="country-ranking-title">{t('sales.countryRankingTitle')}</h2><InfoTip label={t('dashboard.salesInfoLabel')}>{t('dashboard.salesNotProfit')}</InfoTip></div></div>
      <p className="panel-subtitle">{t('sales.countryRankingNote')}</p>
      {ranked.length ? <RankingRows items={ranked.map((item) => ({ id: item.country, label: `${item.country}${item.uniqueInvoices == null ? '' : ` · ${t('sales.countryInvoices', { count: formatValue(item.uniqueInvoices, locale) })}`}`, value: item.transactionValue }))} accent="coral" replayKey={ranked.map((item) => `${item.country}:${item.transactionValue}`).join('|')} format={(value) => formatValue(value, locale, currencyCode)} interactive={false} /> : <p className="intelligence-empty">{t('sales.noCountryAggregates')}</p>}
    </section>
  )
}

export function InvoiceUnitsTrend({ data, metric, interval, onMetricChange }: {
  data: TrendPoint[]; metric: TrendMetric; interval: string; onMetricChange: (metric: TrendMetric) => void
}) {
  const { t, locale } = useLanguage()
  const chartRef = useRef<HTMLDivElement>(null)
  const ready = useAfterReveal(chartRef)
  const available = data.length > 0 && data.every((point) => typeof point[metric] === 'number' && Number.isFinite(point[metric]))
  const title = metric === 'uniqueInvoices' ? t('sales.invoiceTrendTitle') : t('sales.unitTrendTitle')
  const unitWord = metric === 'uniqueInvoices' ? t('sales.invoiceUnit') : t('sales.unitWord')
  return (
    <section className="panel aux-trend-panel" aria-labelledby="invoice-units-title" aria-label={t('sales.invoiceUnitsAria')}>
      <div className="panel-heading trend-heading">
        <div><h2 id="invoice-units-title">{t('sales.invoiceUnitsTitle')}</h2></div>
        <label className="compact-select"><span className="sr-only">{t('sales.invoiceUnitsToggleAria')}</span><Select value={metric} onChange={(value) => onMetricChange(value as TrendMetric)}><option value="uniqueInvoices">{t('sales.kpiInvoices')}</option><option value="unitsSold">{t('sales.kpiUnits')}</option></Select></label>
      </div>
      <div ref={chartRef} key={`${interval}-${metric}-${data.length}-${JSON.stringify(data[0])}-${JSON.stringify(data[data.length - 1])}`} className={`trend-chart auxiliary-trend-chart chart-reveal${ready ? ' is-ready' : ''}`} data-ready={ready ? 'true' : undefined} aria-label={`${title} chart`}>
        {!available ? <p className="chart-empty">{metric === 'uniqueInvoices' ? t('sales.noInvoiceTrend') : t('sales.noUnitTrend')}</p> : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 12, right: 8, left: 4, bottom: 12 }}>
              <defs><linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={getMetricColor(metric)} stopOpacity={0.28} /><stop offset="100%" stopColor={getMetricColor(metric)} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickMargin={12} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} width={48} />
              <Tooltip cursor={{ stroke: 'var(--chart-cursor)', strokeDasharray: '4 4' }} content={({ active, payload, label }) => active && payload?.length ? <div className="chart-tooltip"><span>{label}</span><strong>{formatNumber(Number(payload[0].value), undefined, locale)} {unitWord}</strong></div> : null} />
              <Area type="monotone" dataKey={metric} name={metric === 'uniqueInvoices' ? t('sales.kpiInvoices') : t('sales.kpiUnits')} stroke={getMetricColor(metric)} strokeWidth={2} fill="url(#volumeFill)" dot={false} activeDot={{ r: 5, stroke: 'var(--bg-surface)', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      {available && <ul className="sr-only" aria-label={`${title} values`}>{data.map((point) => <li key={point.period}>{point.label}: {formatNumber(point[metric] as number, undefined, locale)} {unitWord}</li>)}</ul>}
    </section>
  )
}
