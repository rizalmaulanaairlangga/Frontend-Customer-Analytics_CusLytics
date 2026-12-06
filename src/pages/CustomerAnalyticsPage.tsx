import { useEffect, useState } from 'react'
import { CalendarDays, Layers3, UsersRound, UserRoundCheck, Sparkles } from 'lucide-react'
import { CustomerAnalyticsCharts } from '../components/customer-analytics/CustomerAnalyticsCharts'
import { getUserFacingError } from '../services/userFacingError'
import { PageSkeleton } from '../components/PageSkeleton'
import { CustomerDirectory } from '../components/customer-analytics/CustomerDirectory'
import { customerAnalyticsService } from '../services/customerAnalyticsService'
import type { CustomerAnalyticsService, CustomerAnalyticsSnapshot } from '../types/customerAnalytics'
import { formatNumber } from '../utils/format'
import { StateBlock } from '../components/StateBlock'
import { InfoTip } from '../components/InfoTip'
import { CountUp } from '../components/ui/CountUp'
import { useLanguage } from '../contexts/useLanguage'
import type { Translator } from '../i18n'

type LoadState = 'loading' | 'success' | 'unavailable' | 'error'
interface RequestState { service: CustomerAnalyticsService; retry: number; state: LoadState; message?: string }

function isConfigurationError(reason: unknown): boolean {
  const message = reason instanceof Error ? reason.message : ''
  return message.includes('VITE_API_BASE_URL') || message.includes('VITE_CUSTOMER_ANALYTICS_RESOURCE_PATH') || message.includes('VITE_DATA_MODE')
}

function isBackendNotReady(reason: unknown): boolean {
  return typeof reason === 'object' && reason !== null && 'status' in reason && (reason as { status?: number }).status === 503
}

function MetricCard({ label, value, definition, icon: Icon, accent, t, locale }: { label: string; value: number | string; definition: string; icon: typeof UsersRound; accent: string; t: Translator; locale: string }) {
  const numericValue = typeof value === 'number' ? value : null
  const displayValue = numericValue !== null ? formatNumber(numericValue, { maximumFractionDigits: 0 }, locale) : value
  return <article className={`customer-kpi ${accent}`} aria-label={`${label}: ${displayValue}`}><div className="customer-kpi-heading"><span className="customer-kpi-icon"><Icon size={18} aria-hidden="true" /></span><span>{label}</span><InfoTip label={t('customers.definitionOf', { label })}>{definition}</InfoTip></div><strong>{numericValue !== null ? <CountUp value={numericValue} format={(current) => formatNumber(current, { maximumFractionDigits: 0 }, locale)} /> : displayValue}</strong></article>
}

function suppliedNumber(value: number | null | undefined): number | string {
  return value == null ? '—' : value
}

function segmentationLabel(status: CustomerAnalyticsSnapshot['summary']['segmentationStatus'] | undefined, t: Translator): string {
  if (!status) return t('customers.dataUnavailable')
  if (status === 'available') return t('customers.available')
  if (status === 'pending') return t('customers.pending')
  return t('common.unavailable')
}

export function CustomerAnalyticsPage({ service = customerAnalyticsService }: { service?: CustomerAnalyticsService }) {
  const { t, locale, language } = useLanguage()
  const [snapshot, setSnapshot] = useState<CustomerAnalyticsSnapshot | null>(null)
  const [retry, setRetry] = useState(0)
  const [request, setRequest] = useState<RequestState | null>(null)
  const matchesRequest = request?.service === service && request.retry === retry
  const loadState = matchesRequest ? request.state : 'loading'
  const message = matchesRequest ? request.message : undefined

  useEffect(() => {
    const controller = new AbortController()
    let retryTimer: number | undefined
    service.getSnapshot(controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setSnapshot(result)
      setRequest({ service, retry, state: result ? 'success' : 'unavailable' })
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      if (isBackendNotReady(reason)) {
        retryTimer = window.setTimeout(() => setRetry((value) => value + 1), 1000)
        return
      }
      setRequest({ service, retry, state: isConfigurationError(reason) ? 'unavailable' : 'error', message: getUserFacingError(reason, language) })
    })
    return () => {
      controller.abort()
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
    }
  }, [service, retry, language])

  const ready = loadState === 'success' ? snapshot : null
  const observationDate = ready?.summary.observationDate ?? '—'
  const segmentation = segmentationLabel(ready?.summary.segmentationStatus, t)

  return (
    <div className="customer-analytics-page" data-loading={loadState === 'loading'}>
      <header className="customer-page-heading reveal reveal-0"><div><h1>{t('customers.title')}</h1><p className="page-description">{t('customers.description')}</p>{ready?.summary.analysisPeriod && <p className="customer-period"><CalendarDays size={14} aria-hidden="true" /><span>{t('customers.analysisPeriod')} <strong>{ready.summary.analysisPeriod.start} — {ready.summary.analysisPeriod.end}</strong></span></p>}</div></header>

      {loadState === 'loading' && (
        <>
          <div className="rfm-loading-banner shimmer-active" role="status" aria-live="polite">
            <div className="rfm-loading-shimmer-track">
              <span className="rfm-loading-shimmer-bar" />
            </div>
            <div className="rfm-loading-text">
              <Sparkles size={15} className="spin-slow" aria-hidden="true" />
              <span>{t('customers.processingRfm')}</span>
            </div>
            <span className="shimmer-sweep" />
          </div>
          <PageSkeleton variant="customers" />
        </>
      )}
      {loadState === 'unavailable' && <StateBlock kind="unavailable" title={t('customers.unavailableTitle')} detail={message ?? t('customers.unavailableDetail')} />}
      {loadState === 'error' && <StateBlock kind="error" title={t('customers.errorTitle')} detail={message ?? t('customers.errorDetail')} action={<button className="button button-secondary" type="button" onClick={() => setRetry((value) => value + 1)}>{t('common.retry')}</button>} />}

      {loadState === 'success' && ready && <>
        <section className="customer-kpi-grid reveal reveal-1" aria-label={t('customers.summaryAria')}>
          <MetricCard t={t} locale={locale} label={t('customers.eligible')} value={suppliedNumber(ready.summary.eligibleCustomers)} definition={t('customers.eligibleDef')} icon={UsersRound} accent="customer-profile" />
          <MetricCard t={t} locale={locale} label={t('customers.withRfm')} value={suppliedNumber(ready.summary.customersWithRfmProfiles)} definition={t('customers.withRfmDef')} icon={UserRoundCheck} accent="customer-rfm" />
          <MetricCard t={t} locale={locale} label={t('customers.observationDate')} value={observationDate} definition={t('customers.observationDateDef')} icon={CalendarDays} accent="rfm-recency" />
          <MetricCard t={t} locale={locale} label={t('customers.segmentationStatus')} value={segmentation} definition={t('customers.segmentationStatusDef')} icon={Layers3} accent="summary-cluster" />
        </section>

        {ready.customers.length === 0 && <StateBlock kind="empty" title={t('customers.emptyTitle')} detail={t('customers.emptyDetail')} />}

        <CustomerAnalyticsCharts snapshot={ready} />
        <CustomerDirectory customers={ready.customers} currencyCode={ready.currencyCode} observationDate={ready.summary.observationDate} analysisPeriod={ready.summary.analysisPeriod} getCustomerHistory={service.getCustomerHistory} />
      </>}
    </div>
  )
}
