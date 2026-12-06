import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CustomerHistoryPoint, CustomerRfmRecord } from '../../types/customerAnalytics'
import { formatCurrency, formatNumber } from '../../utils/format'
import { getMetricColor } from '../../constants/metricColors'
import { useAfterReveal } from '../../hooks/useAfterReveal'
import { CountUp } from '../ui/CountUp'
import { getUserFacingError } from '../../services/userFacingError'
import { useLanguage } from '../../contexts/useLanguage'
import { translateBackendText } from '../../i18n'

function formatValue(value: number | null | undefined, locale: string, currencyCode?: string): string {
  if (value == null) return '—'
  try {
    return currencyCode ? formatCurrency(value, currencyCode, 2, locale) : formatNumber(value, { maximumFractionDigits: 2 }, locale)
  } catch {
    return formatNumber(value, { maximumFractionDigits: 2 }, locale)
  }
}

function chartMotionAllowed() {
  return typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function CustomerDetailDrawer({ customer, currencyCode, observationDate, analysisPeriod, getCustomerHistory, onClose }: { customer: CustomerRfmRecord; currencyCode?: string; observationDate?: string; analysisPeriod?: { start: string; end: string }; getCustomerHistory?: (customerId: string, signal?: AbortSignal) => Promise<CustomerHistoryPoint[]>; onClose: () => void }) {
  const { t, locale, language } = useLanguage()
  const historyColor = getMetricColor('transactionValue')
  const chartRef = useRef<HTMLDivElement>(null)
  const chartReady = useAfterReveal(chartRef)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [history, setHistory] = useState(customer.history)
  const [historyLoading, setHistoryLoading] = useState(customer.history === undefined && Boolean(getCustomerHistory))
  const [historyError, setHistoryError] = useState('')
  const [historyRetry, setHistoryRetry] = useState(0)
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  useEffect(() => {
    if (customer.history !== undefined || !getCustomerHistory) {
      setHistory(customer.history)
      setHistoryLoading(false)
      setHistoryError('')
      return
    }

    const controller = new AbortController()
    setHistoryLoading(true)
    setHistoryError('')
    getCustomerHistory(customer.customerId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setHistory(result)
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setHistoryError(getUserFacingError(error, language))
    }).finally(() => {
      if (!controller.signal.aborted) setHistoryLoading(false)
    })
    return () => controller.abort()
  }, [customer.customerId, customer.history, getCustomerHistory, historyRetry, language])

  const hasTrend = history?.some((point) => typeof point.transactionValue === 'number' || typeof point.uniqueInvoices === 'number') ?? false
  const points = (history ?? []).filter((point) => typeof point.transactionValue === 'number')
  const invoiceColor = getMetricColor('uniqueInvoices')
  const seriesPoints = points
    .map((point) => ({ label: point.label, transactionValue: point.transactionValue as number, uniqueInvoices: typeof point.uniqueInvoices === 'number' ? point.uniqueInvoices : null }))
  const hasInvoices = seriesPoints.some((point) => typeof point.uniqueInvoices === 'number')

  return (
    <div className="customer-drawer-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="customer-drawer" role="dialog" aria-modal="true" aria-labelledby="customer-drawer-title" onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose() }
        if (event.key === 'Tab') {
          const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href], input, select, [tabindex]:not([tabindex="-1"])')
          const first = controls[0]
          const last = controls[controls.length - 1]
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
        }
      }}>
        <header className="customer-drawer-header"><div><h2 id="customer-drawer-title">{t('customers.drawerTitle', { id: customer.customerId })}</h2></div><button className="icon-button" type="button" aria-label={t('customers.drawerClose')} ref={closeRef} onClick={onClose}><X size={19} aria-hidden="true" /></button></header>
        <p className="customer-drawer-note">{t('customers.drawerNote')}</p>
        <div className="customer-detail-metrics">
          <div className="customer-detail-metric rfm-recency"><span>Recency</span><strong>{customer.recency == null ? '—' : <><CountUp value={customer.recency} format={(current) => formatValue(current, locale)} /> {t('customers.unitDays')}</>}</strong></div>
          <div className="customer-detail-metric rfm-frequency"><span>Frequency</span><strong>{customer.frequency == null ? `${formatValue(customer.frequency, locale)} ${t('sales.invoiceUnit')}` : <><CountUp value={customer.frequency} format={(current) => formatValue(current, locale)} /> {t('sales.invoiceUnit')}</>}</strong></div>
          <div className="customer-detail-metric rfm-monetary"><span>Monetary</span><strong>{customer.monetary == null ? formatValue(customer.monetary, locale, currencyCode) : <CountUp value={customer.monetary} format={(current) => formatValue(current, locale, currencyCode)} />}</strong></div>
        </div>
        <dl className="customer-detail-list"><div><dt>{t('customers.colCluster')}</dt><dd>{customer.clusterLabel ? translateBackendText(customer.clusterLabel, language) : t('common.unavailable')}</dd></div><div><dt>{t('customers.colProfile')}</dt><dd>{customer.profile ? translateBackendText(customer.profile, language) : t('common.unavailable')}</dd></div><div><dt>{t('customers.drawerObsDate')}</dt><dd>{observationDate || t('common.unavailable')}</dd></div><div><dt>{t('customers.drawerCalcPeriod')}</dt><dd>{analysisPeriod ? `${analysisPeriod.start} — ${analysisPeriod.end}` : t('common.unavailable')}</dd></div></dl>
        <section className="customer-history-panel" aria-labelledby="customer-history-title"><div className="panel-heading"><div><h3 id="customer-history-title">{t('customers.drawerHistoryTitle')}</h3></div></div>
          {historyLoading ? <p className="customer-history-empty" role="status">{t('customers.drawerHistoryLoading')}</p>
            : historyError ? <div role="alert"><p className="customer-history-empty">{historyError}</p><button className="button button-secondary" type="button" onClick={() => setHistoryRetry((value) => value + 1)}>{t('common.retry')}</button></div>
              : points.length ? <div ref={chartRef} key={`${customer.customerId}-${points.length}-${JSON.stringify(points[0])}-${JSON.stringify(points[points.length - 1])}`} className={`customer-history-chart chart-reveal${chartReady ? ' is-ready' : ''}`} data-ready={chartReady ? 'true' : undefined} role="img" aria-label={t('customers.drawerHistoryChartAria', { id: customer.customerId })}><ResponsiveContainer width="100%" height="100%"><AreaChart data={seriesPoints}><defs><linearGradient id="customerHistoryFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={historyColor} stopOpacity={0.28}/><stop offset="100%" stopColor={historyColor} stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="label" stroke="var(--text-muted)" tick={{ fontSize: 12 }} /><YAxis yAxisId="value" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />{hasInvoices && <YAxis yAxisId="invoices" orientation="right" stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />}<Tooltip contentStyle={{ background: 'var(--bg-raised)', borderColor: 'var(--border)', color: 'var(--text)' }} formatter={(value, name) => name === t('sales.kpiInvoices') ? [formatNumber(Number(value), { maximumFractionDigits: 0 }, locale), name] : [formatValue(Number(value), locale, currencyCode), name]} /><Area type="monotone" dataKey="transactionValue" name={t('sales.kpiSalesValue')} yAxisId="value" stroke={historyColor} strokeWidth={2} fill="url(#customerHistoryFill)" dot={false} activeDot={{ r: 5, stroke: 'var(--bg-surface)', strokeWidth: 2 }} isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" />{hasInvoices && <Area type="monotone" dataKey="uniqueInvoices" name={t('sales.kpiInvoices')} yAxisId="invoices" stroke={invoiceColor} strokeWidth={2} fill="none" dot={false} activeDot={{ r: 5, stroke: 'var(--bg-surface)', strokeWidth: 2 }} isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" />}</AreaChart></ResponsiveContainer></div> : hasTrend ? <ul className="customer-history-list">{history?.map((point) => <li key={point.period}><span>{point.label}</span><span>{point.uniqueInvoices == null ? '—' : `${formatValue(point.uniqueInvoices, locale)} ${t('sales.invoiceUnit')}`}</span></li>)}</ul> : <p className="customer-history-empty">{t('customers.drawerHistoryEmpty')}</p>}
        </section>
      </section>
    </div>
  )
}
