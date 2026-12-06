import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Database, FileSearch, Rows3, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DataQualitySections } from '../components/data-quality/DataQualitySections'
import { dataQualityService, DataQualityConfigurationError, type DataQualityService } from '../services/dataQualityService'
import type { DataQualitySnapshot } from '../types/dataQuality'
import { formatNumber } from '../utils/format'
import { getUserFacingError } from '../services/userFacingError'
import { PageSkeleton } from '../components/PageSkeleton'
import { CountUp } from '../components/ui/CountUp'
import { useLanguage } from '../contexts/useLanguage'
import type { Translator } from '../i18n'

type LoadState = 'loading' | 'connected' | 'unconnected' | 'error'

interface DataQualityPageProps {
  service?: DataQualityService
  dataset?: string
}

function formatCount(value?: number): number | string {
  return value === undefined ? String.fromCharCode(0x2014) : value
}

function formatDateRange(snapshot: DataQualitySnapshot | null | undefined, t: Translator): string {
  const range = snapshot?.dataset.transactionDateRange
  return range ? t('dataQuality.dateRange', { start: range.start, end: range.end }) : t('common.unavailable')
}

function formatTimestamp(value: string | undefined, t: Translator, locale: string): string {
  if (!value) return t('common.notReported')
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function statusText(snapshot: DataQualitySnapshot | undefined, t: Translator): string {
  if (!snapshot) return t('dataQuality.waitingData')
  if (snapshot.dataset.readStatus === 'pending') return t('dataQuality.waitingData')
  if (snapshot.dataset.readStatus === 'failed') return t('dataQuality.readFailed')
  if (snapshot.dataset.validationStatus === 'pending') return t('dataQuality.waitingValidation')
  if (snapshot.dataset.validationStatus === 'passed') return t('dataQuality.validationPassed')
  if (snapshot.dataset.validationStatus === 'warning') return t('dataQuality.needsReview')
  return t('dataQuality.validationProblem')
}

function SummaryCard({ icon: Icon, label, value, accent, locale }: { icon: LucideIcon; label: string; value: number | string; accent: string; locale: string }) {
  return (
    <article className={`quality-summary-card quality-accent-${accent}`}>
      <div className="quality-summary-icon"><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></div>
      <div className="quality-summary-copy"><span>{label}</span><strong>{typeof value === 'number' ? <CountUp value={value} format={(number) => formatNumber(number, undefined, locale)} /> : value}</strong></div>
    </article>
  )
}

export function DataQualityPage({ service = dataQualityService, dataset }: DataQualityPageProps) {
  const { t, locale, language } = useLanguage()
  const [request, setRequest] = useState<{ service: DataQualityService; dataset?: string; state: LoadState; snapshot?: DataQualitySnapshot | null; error?: string } | null>(null)
  const currentRequest = request?.service === service && request?.dataset === dataset ? request : null
  const loadState = currentRequest?.state ?? 'loading'
  const snapshot = currentRequest?.snapshot ?? null
  const error = currentRequest?.error ?? ''

  useEffect(() => {
    const controller = new AbortController()
    service.getSnapshot(controller.signal, dataset).then((result) => {
      if (controller.signal.aborted) return
      setRequest({ service, dataset, snapshot: result, state: result ? 'connected' : 'unconnected' })
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setRequest({ service, dataset, error: getUserFacingError(reason, language), state: reason instanceof DataQualityConfigurationError ? 'unconnected' : 'error' })
    })
    return () => controller.abort()
  }, [service, dataset, language])

  const readFailed = loadState === 'error' || snapshot?.dataset.readStatus === 'failed'
  const validationLabel = snapshot ? statusText(snapshot, t) : t('dataQuality.waitingData')

  return (
    <div className="data-quality-page" data-loading={loadState === 'loading'}>
      <header className="quality-page-heading reveal reveal-0">
        <div>

          <h1>{t('dataQuality.title')}</h1>
          <p className="quality-page-description">{t('dataQuality.description')}</p>
        </div>
        <a className="source-link" href="https://archive.ics.uci.edu/dataset/502/online+retail+ii" target="_blank" rel="noreferrer">
          <span>{t('dataQuality.sourceLink')}</span><ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>

      <section className={`connection-banner connection-${readFailed ? 'error' : loadState}`} role={readFailed ? 'alert' : 'status'} aria-live="polite">
        <span className="connection-icon" aria-hidden="true">
          {readFailed ? <AlertTriangle size={18} /> : loadState === 'connected' ? <CheckCircle2 size={18} /> : loadState === 'loading' ? <Clock3 size={18} /> : <Database size={18} />}
        </span>
        <div className="connection-copy">
          <strong>{loadState === 'loading' ? t('dataQuality.loadingProfile') : loadState === 'connected' ? snapshot?.dataset.readStatus === 'failed' ? t('dataQuality.readFailed') : t('dataQuality.profileLoaded') : loadState === 'error' ? t('dataQuality.profileReadFailed') : t('common.unavailable')}</strong>
          <span>{error || (snapshot?.dataset.readStatus === 'failed' ? t('dataQuality.datasetUnreadable') : loadState === 'connected' ? t('dataQuality.lastCheck', { time: formatTimestamp(snapshot?.dataset.lastCheckedAt, t, locale) }) : t('dataQuality.waitingDataNote'))}</span>
        </div>
        {loadState === 'connected' && snapshot?.source === 'api' && <span className="quality-source-badge">{t('dataQuality.liveData')}</span>}
      </section>

      {loadState === 'loading' && <PageSkeleton variant="quality" />}
      <div className="quality-loaded-content" hidden={loadState === 'loading'}>
      <section className="dataset-identity panel reveal reveal-1" aria-labelledby="dataset-name">
        <div className="dataset-identity-icon"><Database size={20} aria-hidden="true" /></div>
        <div className="dataset-identity-copy">

          <h2 id="dataset-name">UCI Online Retail II</h2>
          <p>{t('dataQuality.fileIdentity', { value: snapshot?.dataset.fileIdentity || t('common.notReported') })}</p>
        </div>
        <div className="dataset-read-status"><span>{t('dataQuality.readStatus')}</span><strong>{snapshot?.dataset.readStatus === 'available' ? t('dataQuality.available') : snapshot?.dataset.readStatus === 'failed' ? t('dataQuality.readFailedShort') : t('common.unavailable')}</strong></div>
      </section>

      <section className="quality-summary-grid reveal reveal-2" aria-label={t('dataQuality.summaryAria')}>
        <SummaryCard icon={Rows3} label={t('dataQuality.rowCount')} value={formatCount(snapshot?.dataset.rowCount)} accent="blue" locale={locale} />
        <SummaryCard icon={Database} label={t('dataQuality.columnCount')} value={formatCount(snapshot?.dataset.columnCount)} accent="teal" locale={locale} />
        <SummaryCard icon={CalendarDays} label={t('dataQuality.dateRangeLabel')} value={formatDateRange(snapshot, t)} accent="indigo" locale={locale} />
        <SummaryCard icon={ShieldCheck} label={t('dataQuality.validationStatus')} value={validationLabel} accent={snapshot?.dataset.validationStatus === 'failed' ? 'red' : snapshot?.dataset.validationStatus === 'warning' ? 'amber' : 'violet'} locale={locale} />
      </section>

      <DataQualitySections snapshot={snapshot} />
      </div>

      {readFailed && !error && snapshot?.dataset.readStatus === 'failed' && <p className="quality-error-note">{t('dataQuality.readErrorNote')}</p>}
      <p className="quality-last-checked"><FileSearch size={14} aria-hidden="true" /> {t('dataQuality.lastChecked', { time: formatTimestamp(snapshot?.dataset.lastCheckedAt, t, locale) })}</p>
    </div>
  )
}
