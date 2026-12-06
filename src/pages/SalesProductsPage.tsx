import { useEffect, useState } from 'react'
import { BarChart3, Clock3, Database, Package, Receipt, UsersRound } from 'lucide-react'
import { FilterBar } from '../components/dashboard/FilterBar'
import { KpiCard } from '../components/dashboard/KpiCard'
import { SalesTrendChart } from '../components/dashboard/SalesTrendChart'
import { CountryRanking, InvoiceUnitsTrend, ProductRanking, type ProductMetric, type TrendMetric } from '../components/sales-products/SalesProductsCharts'
import { ProductTable } from '../components/sales-products/ProductTable'
import { StateMessage } from '../components/StateMessage'
import { analyticsService } from '../services/analyticsService'
import type { AnalyticsService, DashboardFilters, DashboardSnapshot, DateInterval } from '../types/analytics'
import { getUserFacingError } from '../services/userFacingError'
import { NoticeBanner } from '../components/NoticeBanner'
import { PageSkeleton } from '../components/PageSkeleton'
import { useLanguage } from '../contexts/useLanguage'

const initialFilters: DashboardFilters = { startDate: '', endDate: '', country: '' }
type LoadState = 'loading' | 'success' | 'unavailable' | 'error'
interface RequestState { key: string; state: LoadState; error?: string }

function isConfigurationError(reason: unknown): boolean {
  const message = reason instanceof Error ? reason.message : ''
  return message.includes('VITE_API_BASE_URL') || message.includes('VITE_ANALYTICS_RESOURCE_PATH') || message.includes('VITE_DATA_MODE')
}

export function SalesProductsPage({ service = analyticsService }: { service?: AnalyticsService }) {
  const { t, language } = useLanguage()
  const [draftFilters, setDraftFilters] = useState<DashboardFilters>(initialFilters)
  const [appliedFilters, setAppliedFilters] = useState<DashboardFilters>(initialFilters)
  const [interval, setInterval] = useState<DateInterval>('month')
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null)
  const [datasetRange, setDatasetRange] = useState<{ min: string; max: string }>({ min: '', max: '' })
  const [request, setRequest] = useState<RequestState>({ key: '', state: 'loading' })
  const [retry, setRetry] = useState(0)
  const [productMetric, setProductMetric] = useState<ProductMetric>('salesValue')
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('uniqueInvoices')
  const [rankCount, setRankCount] = useState<5 | 10>(5)
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null)
  const requestKey = `${JSON.stringify(appliedFilters)}:${interval}:${retry}`
  const loadState = request.key === requestKey ? request.state : 'loading'
  const error = request.key === requestKey ? request.error : undefined

  useEffect(() => {
    const controller = new AbortController()
    service.getDashboard(appliedFilters, interval, controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setSnapshot(result)
      if (!appliedFilters.startDate && !appliedFilters.endDate && result.filters.startDate && result.filters.endDate) {
        setDatasetRange({ min: result.filters.startDate, max: result.filters.endDate })
      }
      setRequest({ key: requestKey, state: 'success' })
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setRequest({ key: requestKey, state: isConfigurationError(reason) ? 'unavailable' : 'error', error: getUserFacingError(reason, language) })
    })
    return () => controller.abort()
  }, [service, appliedFilters, interval, retry, requestKey, language])

  const ready = loadState === 'success' ? snapshot : null
  const hasNoResults = ready !== null && ready.metrics.salesValue.value === null && ready.metrics.uniqueInvoices.value === null &&
    ready.metrics.unitsSold.value === null && ready.metrics.identifiedCustomers.value === null && ready.trend.length === 0 && ready.products.length === 0 && (ready.countries?.length ?? 0) === 0

  function applyFilters(nextFilters: DashboardFilters) {
    setDraftFilters(nextFilters)
    setAppliedFilters(nextFilters)
    setSelectedProduct(null)
  }

  return (
    <div className="sales-products-page">
      <header className="sales-products-heading reveal reveal-0">
        <div><h1>{t('sales.title')}</h1><p className="page-description">{t('sales.description')}</p></div>
      </header>

      <section className="filter-section sales-filter-section reveal reveal-1" aria-labelledby="sales-filters-title">
        <div className="filter-section-heading"><div><h2 id="sales-filters-title">{t('sales.filterTitle')}</h2><p>{t('sales.filterNote')}</p></div><span className="historical-note"><Clock3 size={14} aria-hidden="true" /> {t('sales.historicalNote')}</span></div>
        <FilterBar value={draftFilters} countries={snapshot?.countryOptions ?? []} minDate={datasetRange.min || undefined} maxDate={datasetRange.max || undefined} onChange={setDraftFilters} onApply={applyFilters} />
        <div className="interval-toolbar"><span className="interval-label">{t('sales.timeDetail')}</span><div className="segmented-control" role="group" aria-label={t('sales.intervalAria')}>{(['day', 'week', 'month'] as const).map((value) => <button type="button" key={value} aria-pressed={interval === value} onClick={() => setInterval(value)}>{value === 'day' ? t('sales.intervalDay') : value === 'week' ? t('sales.intervalWeek') : t('sales.intervalMonth')}</button>)}</div></div>
      </section>

      {(loadState !== 'success' || ready?.source !== 'demo') && <div className={`sales-source-state sales-source-${loadState}`} role="status" aria-live="polite">
        <span className="sales-source-icon" aria-hidden="true">{loadState === 'loading' ? <Clock3 size={16} /> : <Database size={16} />}</span>
        <span>{loadState === 'loading' ? t('sales.loading') : loadState === 'unavailable' ? t('sales.unavailable') : loadState === 'error' ? t('sales.loadError') : ready?.source === 'demo' ? t('sales.demoData') : t('sales.dataReceived')}</span>
      </div>}
      {loadState === 'unavailable' && <p className="sales-unavailable-detail">{error}</p>}
      {loadState === 'success' && ready?.source === 'demo' && <NoticeBanner severity="info" className="demo-notice reveal reveal-2"><span><strong>{t('sales.demoLabel')}</strong> {t('sales.demoNote')}</span></NoticeBanner>}
      {loadState === 'loading' ? <PageSkeleton variant="sales" /> : <div className="sales-analytics-content reveal reveal-3">
      {hasNoResults && <p className="sales-no-results" role="status">{t('sales.noResults')}</p>}

      <section className="sales-kpi-grid" aria-label={t('sales.kpiAria')}>
        <KpiCard label={t('sales.kpiSalesValue')} metricKey="transactionValue" value={ready?.metrics.salesValue.value ?? null} definition={ready?.metrics.salesValue.definition ?? t('sales.kpiSalesValueDef')} icon={<BarChart3 size={19} aria-hidden="true" />} currencyCode={ready?.currencyCode} />
        <KpiCard label={t('sales.kpiInvoices')} metricKey="uniqueInvoices" value={ready?.metrics.uniqueInvoices.value ?? null} definition={ready?.metrics.uniqueInvoices.definition ?? t('sales.kpiInvoicesDef')} icon={<Receipt size={19} aria-hidden="true" />} />
        <KpiCard label={t('sales.kpiUnits')} metricKey="unitsSold" value={ready?.metrics.unitsSold.value ?? null} definition={ready?.metrics.unitsSold.definition ?? t('sales.kpiUnitsDef')} icon={<Package size={19} aria-hidden="true" />} />
        <KpiCard label={t('sales.kpiCustomers')} metricKey="identifiedCustomers" value={ready?.metrics.identifiedCustomers.value ?? null} definition={ready?.metrics.identifiedCustomers.definition ?? t('sales.kpiCustomersDef')} icon={<UsersRound size={19} aria-hidden="true" />} />
      </section>

      {(appliedFilters.startDate || appliedFilters.endDate || appliedFilters.country) && <div className="applied-sales-filters" aria-label={t('sales.appliedFilters')}>{(appliedFilters.startDate || appliedFilters.endDate) && <span className="filter-chip">{appliedFilters.startDate || t('sales.allDates')} – {appliedFilters.endDate || t('sales.allDates')}</span>}{appliedFilters.country && <span className="filter-chip">{appliedFilters.country}</span>}<span className="applied-interval">{t('sales.viewLabel')} {interval === 'day' ? t('sales.intervalDayLower') : interval === 'week' ? t('sales.intervalWeekLower') : t('sales.intervalMonthLower')}</span>{ready && !ready.currencyCode && <span className="currency-note">{t('sales.currencyNote')}</span>}</div>}

      <SalesTrendChart data={ready?.trend ?? []} interval={interval} onIntervalChange={setInterval} currencyCode={ready?.currencyCode} showIntervalControls={false} />
      <InvoiceUnitsTrend data={ready?.trend ?? []} metric={trendMetric} interval={interval} onMetricChange={setTrendMetric} />

      <ProductRanking products={ready?.products ?? []} metric={productMetric} count={rankCount} currencyCode={ready?.currencyCode} selectedId={selectedProduct ?? undefined} onMetricChange={setProductMetric} onCountChange={setRankCount} onSelect={setSelectedProduct} />
      <ProductTable products={ready?.products ?? []} currencyCode={ready?.currencyCode} selectedId={selectedProduct} onClearSelection={() => setSelectedProduct(null)} />

      <CountryRanking countries={ready?.countries} currencyCode={ready?.currencyCode} />
      {loadState === 'error' && <StateMessage kind="error" title={t('sales.loadErrorTitle')} detail={error ?? t('sales.retryHint')} action={{ label: t('common.retry'), onClick: () => setRetry((count) => count + 1) }} />}
      </div>}
    </div>
  )
}
