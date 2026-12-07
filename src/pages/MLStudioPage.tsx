import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, AlertCircle, ArrowUpRight, CheckCircle2, CircleHelp, Clock3, Database, FlaskConical, Layers3, Play, RotateCw, Settings2, ShieldCheck, Sparkles } from 'lucide-react'
import { mlStudioService, MLStudioConfigurationError } from '../services/mlStudioService'
import type { MLExperimentConfiguration, MLExperimentStatus, MLStudioExperiment, MLStudioService, MLStudioWorkspace } from '../types/mlStudio'
import { getUserFacingError } from '../services/userFacingError'
import { NoticeBanner } from '../components/NoticeBanner'
import { StateBlock } from '../components/StateBlock'
import { Select } from '../components/ui/Select'
import { PageSkeleton } from '../components/PageSkeleton'
import { useLanguage } from '../contexts/useLanguage'
import { translateBackendText, type Translator } from '../i18n'

type LoadState = 'loading' | 'success' | 'unavailable' | 'error'
type StudioStatus = MLExperimentStatus | 'not-run' | 'backend-unavailable'

const featureDefinitions = [
  { key: 'recency', name: 'Recency', descriptionKey: 'ml.feature.recency' },
  { key: 'frequency', name: 'Frequency', descriptionKey: 'ml.feature.frequency' },
  { key: 'monetary', name: 'Monetary', descriptionKey: 'ml.feature.monetary' },
] as const

const statusLabelKeys: Record<StudioStatus, string> = {
  'not-run': 'ml.status.notRun', queued: 'ml.status.queued', running: 'ml.status.running', succeeded: 'ml.status.succeeded', failed: 'ml.status.failed', blocked: 'ml.status.blocked', 'backend-unavailable': 'ml.status.backendUnavailable',
}

function formatTimestamp(value: string | null | undefined, t: Translator, locale: string): string {
  if (!value) return t('common.notReported')
  const timestamp = new Date(value)
  return Number.isNaN(timestamp.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
}

function featureStatusText(status: string | undefined, t: Translator): string {
  if (status === 'available') return t('customers.available')
  if (status === 'unavailable') return t('common.unavailable')
  return t('ml.waitingData')
}

function isConfigurationError(error: unknown): boolean {
  return error instanceof MLStudioConfigurationError || (error instanceof Error && /not configured|VITE_API_BASE_URL|resource path/i.test(error.message))
}

function latestExperiment(history: MLStudioExperiment[]): MLStudioExperiment | undefined {
  return [...history].sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))[0]
}

function readinessText(workspace: MLStudioWorkspace | null, loadState: LoadState, t: Translator): string {
  if (loadState === 'loading') return t('ml.checkingRfm')
  if (loadState === 'unavailable') return t('common.unavailable')
  if (loadState === 'error') return t('ml.rfmLoadFailed')
  if (workspace?.rfm.status === 'available' && featureDefinitions.every(({ key }) => workspace.rfm.features[key].status === 'available')) return t('ml.rfmAvailable')
  if (workspace?.rfm.status === 'unavailable') return t('ml.rfmUnavailable')
  return t('ml.rfmWaiting')
}

function StatusPill({ status }: { status: StudioStatus }) {
  const { t } = useLanguage()
  const Icon = status === 'succeeded' ? CheckCircle2 : status === 'failed' || status === 'blocked' ? AlertCircle : status === 'running' ? Activity : status === 'queued' ? Clock3 : status === 'backend-unavailable' ? Database : CircleHelp
  return <span className={`ml-status ml-status-${status}`}><Icon size={14} aria-hidden="true" />{t(statusLabelKeys[status])}</span>
}

export function MLStudioPage({ service = mlStudioService }: { service?: MLStudioService }) {
  const { t, locale, language } = useLanguage()
  const [searchParams] = useSearchParams()
  const [workspace, setWorkspace] = useState<MLStudioWorkspace | null>(null)
  const [request, setRequest] = useState<{ service: MLStudioService; retry: number; state: LoadState; message?: string } | null>(null)
  const [retry, setRetry] = useState(0)
  const [k, setK] = useState(3)
  const [seed, setSeed] = useState('42')
  const [seedTouched, setSeedTouched] = useState(false)
  const [actionMessage, setActionMessage] = useState('')
  const [runResult, setRunResult] = useState<MLStudioExperiment | null>(null)
  const [successfulRunId, setSuccessfulRunId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('experimentId'))
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'timestamp' | 'metric'>('timestamp')
  const [pageSize, setPageSize] = useState(5)
  const [page, setPage] = useState(1)
  const [blocked, setBlocked] = useState(false)
  const [runUnavailable, setRunUnavailable] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const currentRequest = request?.service === service && request.retry === retry ? request : null
  const loadState = currentRequest?.state ?? 'loading'
  const message = currentRequest?.message

  useEffect(() => {
    const controller = new AbortController()
    service.getWorkspace(controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setWorkspace(result)
      setRequest({ service, retry, state: 'success' })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setRequest({ service, retry, state: isConfigurationError(error) ? 'unavailable' : 'error', message: getUserFacingError(error, language) })
    })
    return () => controller.abort()
  }, [service, retry, language])

  const seedValue = seed.trim() === '' ? Number.NaN : Number(seed)
  const seedIsValid = Number.isSafeInteger(seedValue) && seedValue >= 0
  const seedError = seedTouched && !seedIsValid ? t('ml.seedError') : ''
  const featureReady = workspace?.rfm.status === 'available' && featureDefinitions.every(({ key }) => workspace.rfm.features[key].status === 'available')
  const preprocessingReady = workspace?.preprocessing.status === 'available'
  const experimentReady = loadState === 'success' && featureReady && preprocessingReady
  const displayHistory = useMemo(() => {
    const filtered = (workspace?.history ?? []).filter((item) => statusFilter === 'all' || item.status === statusFilter)
    return filtered.sort((left, right) => sortBy === 'timestamp'
      ? Date.parse(right.timestamp) - Date.parse(left.timestamp)
      : (right.primaryMetric?.value ?? Number.NEGATIVE_INFINITY) - (left.primaryMetric?.value ?? Number.NEGATIVE_INFINITY))
  }, [workspace?.history, statusFilter, sortBy])
  const pageCount = Math.max(1, Math.ceil(displayHistory.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pagedHistory = displayHistory.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const pageStart = displayHistory.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const pageEnd = Math.min(currentPage * pageSize, displayHistory.length)
  const selectedExperiment = displayHistory.find((item) => item.id === selectedId) ?? null
  const activeExperiment = runResult ?? latestExperiment(workspace?.history ?? [])
  const showSuccessGlow = Boolean(
    activeExperiment
    && successfulRunId === activeExperiment.id
    && activeExperiment.status === 'succeeded'
    && activeExperiment.evaluationAvailable
    && activeExperiment.k === k
    && activeExperiment.randomSeed === seedValue,
  )
  const studioStatus: StudioStatus | null = loadState === 'loading' ? null : blocked ? 'blocked' : loadState === 'unavailable' || loadState === 'error' || runUnavailable ? 'backend-unavailable' : activeExperiment?.status ?? 'not-run'

  async function runExperiment() {
    setSeedTouched(true)
    setActionMessage('')
    setBlocked(false)
    setRunUnavailable(false)
    if (!seedIsValid) {
      setActionMessage(t('ml.checkConfig'))
      return
    }
    if (loadState === 'unavailable' || loadState === 'error') {
      setActionMessage(t('ml.cannotRun'))
      return
    }
    if (!experimentReady) {
      setBlocked(true)
      setActionMessage(t('ml.prereqNotMet'))
      return
    }
    const configuration: MLExperimentConfiguration = { k, randomSeed: seedValue }
    setSubmitting(true)
    try {
      const result = await service.runExperiment(configuration)
      setWorkspace((current) => current ? {
        ...current,
        history: [result, ...current.history.filter((experiment) => experiment.id !== result.id)],
      } : current)
      setRunResult(result)
      if (result.status === 'succeeded') setSuccessfulRunId(result.id)
      setSelectedId(result.id)
      setActionMessage(
        result.status === 'succeeded'
          ? t('ml.runSucceeded', { k: result.k, seed: result.randomSeed, metric: result.primaryMetric ? ` · ${result.primaryMetric.label}: ${result.primaryMetric.value}` : '' })
          : result.status === 'failed' || result.status === 'blocked'
          ? (result.message ? translateBackendText(result.message, language) : t('ml.runFailed'))
          : t('ml.runAccepted')
      )
    } catch (error) {
      setActionMessage(`${t('ml.runUnconfirmed')} ${getUserFacingError(error, language)}`)
      setRunUnavailable(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ml-studio-page" data-loading={loadState === 'loading'}>
      <header className="ml-page-heading reveal reveal-0">
        <div className="ml-title-copy"><h1>ML Studio</h1><p className="page-description">{t('ml.description')}</p></div>
        <div className="ml-heading-badges"><span className="ml-algorithm-badge"><FlaskConical size={15} aria-hidden="true" />K-Means</span></div>
      </header>

      {loadState === 'loading' && (
        <>
          <div className="ml-loading-banner shimmer-active" role="status" aria-live="polite">
            <div className="ml-loading-shimmer-track">
              <span className="ml-loading-shimmer-bar" />
            </div>
            <div className="ml-loading-text">
              <Sparkles size={15} className="spin-slow" aria-hidden="true" />
              <span>{t('ml.loadingEnv')}</span>
            </div>
            <span className="shimmer-sweep" />
          </div>
          <PageSkeleton variant="ml" />
        </>
      )}

      {(loadState === 'unavailable' || runUnavailable) && <NoticeBanner severity="warning" className="ml-connection-banner"><span>{loadState === 'unavailable' ? getUserFacingError(new MLStudioConfigurationError('unavailable'), language) : t('ml.runUnconfirmed')}</span></NoticeBanner>}
      {loadState === 'error' && <StateBlock kind="error" title={t('ml.loadFailed')} detail={message ?? t('ml.checkConnection')} action={<button className="button button-secondary" type="button" onClick={() => setRetry((value) => value + 1)}><RotateCw size={14} aria-hidden="true" />{t('common.retry')}</button>} />}

      <section className="ml-overview panel" aria-labelledby="ml-overview-title">
        <div className="ml-overview-mark" aria-hidden="true"><Sparkles size={19} /></div>
        <div className="ml-overview-main"><div className="panel-heading"><div><h2 id="ml-overview-title">{t('ml.overviewTitle')}</h2></div><span className="ml-source-note"><Database size={14} aria-hidden="true" /> {t('ml.featuresReady')}</span></div><p className="panel-subtitle">{t('ml.overviewSubtitle')}</p>
          <div className="ml-overview-facts"><div><span>{t('ml.goal')}</span><strong>{t('ml.goalValue')}</strong></div><div><span>{t('ml.features')}</span><strong>Recency · Frequency · Monetary</strong></div><div><span>{t('ml.algorithm')}</span><strong>K-Means</strong></div><div><span>{t('ml.featureSource')}</span><strong>{t('ml.rfmProfile')}</strong></div></div>
        </div>
      </section>

      <section className="ml-workspace-grid" aria-label={t('ml.workspaceAria')}>
        <div className="ml-configuration panel">
          <div className="panel-heading"><div><h2>{t('ml.configTitle')}</h2><p className="panel-subtitle">{t('ml.configSubtitle')}</p></div><span className="ml-panel-icon ml-panel-icon-indigo"><Settings2 size={17} aria-hidden="true" /></span></div>

          <div className="ml-field-block"><div className="ml-field-heading"><label htmlFor="ml-cluster-count">{t('ml.clusterCount')}</label><span>{k}</span></div><Select id="ml-cluster-count" value={String(k)} onChange={(value) => { setK(Number(value)); setActionMessage('') }}>{Array.from({ length: 7 }, (_, index) => index + 2).map((value) => <option key={value} value={value}>{`K = ${value}`}</option>)}</Select><p>{t('ml.clusterCountHint')}</p></div>

          <div className="ml-field-block"><label htmlFor="ml-random-seed">{t('ml.randomSeed')}</label><input id="ml-random-seed" type="text" inputMode="numeric" value={seed} aria-invalid={Boolean(seedError)} aria-describedby="ml-seed-hint ml-seed-error" onChange={(event) => { setSeed(event.target.value); setActionMessage('') }} onBlur={() => setSeedTouched(true)} /><p id="ml-seed-hint">{t('ml.seedHint')}</p>{seedError && <p className="ml-field-error" id="ml-seed-error" role="alert">{seedError}</p>}</div>

          <div className="ml-field-block ml-preprocessing"><div><span className="ml-field-label">{t('ml.preprocessing')}</span><p>{workspace?.preprocessing.status === 'available' ? workspace.preprocessing.name ?? t('ml.methodReported') : t('ml.waitingData')}</p></div><span className={`ml-config-version ${workspace?.preprocessing.status === 'available' ? 'is-available' : ''}`}>{workspace?.preprocessing.version ? t('ml.version', { version: workspace.preprocessing.version }) : t('common.unavailable')}</span></div>

          <div className="ml-rfm-section"><div className="ml-subsection-heading"><div><h3>{t('ml.rfmSummary')}</h3><p>{t('ml.rfmSummarySub')}</p></div><span className="ml-cyan-tag"><Layers3 size={13} aria-hidden="true" />RFM</span></div><div className="ml-feature-grid">{featureDefinitions.map(({ key, name, descriptionKey }) => {
            const feature = workspace?.rfm.features[key]
            return <article className={`ml-feature-card ml-feature-${key}`} key={key}><div className="ml-feature-title"><span>{name}</span><span className={`ml-feature-status status-${feature?.status ?? 'pending'}`}>{featureStatusText(feature?.status, t)}</span></div><p>{t(descriptionKey)}</p>{feature?.status === 'available' && (feature.sampleCount != null || feature.minimum != null || feature.maximum != null || feature.mean != null || feature.standardDeviation != null) && <dl><div><dt>{t('ml.sampleCount')}</dt><dd>{feature.sampleCount ?? '—'}</dd></div><div><dt>{t('ml.range')}</dt><dd>{feature.minimum ?? '—'} – {feature.maximum ?? '—'}</dd></div><div><dt>{t('ml.meanSd')}</dt><dd>{feature.mean ?? '—'} / {feature.standardDeviation ?? '—'}</dd></div></dl>}</article>
          })}</div></div>

          <div className="ml-config-summary"><div className="ml-subsection-heading"><div><h3>{t('ml.configSummary')}</h3><p>{t('ml.configSummarySub')}</p></div><ShieldCheck size={16} aria-hidden="true" /></div><div className="ml-summary-grid"><span>{t('ml.algorithm')}<strong>K-Means · K = {k}</strong></span><span>{t('ml.randomSeed')}<strong>{seed.trim() || t('ml.invalidSeed')}</strong></span><span>{t('ml.features')}<strong>Recency, Frequency, Monetary</strong></span><span>{t('ml.preprocessing')}<strong>{workspace?.preprocessing.status === 'available' ? `${workspace.preprocessing.name ?? t('ml.confirmed')}${workspace.preprocessing.version ? ` · ${workspace.preprocessing.version}` : ''}` : t('ml.waitingData')}</strong></span><span>{t('ml.dataPrereq')}<strong>{readinessText(workspace, loadState, t)}</strong></span></div></div>

          <div className="ml-run-area">
            <div>
              <p>{experimentReady ? t('ml.ready') : t('ml.notReady')}</p>
              {submitting && (
                <div className="ml-loading-banner shimmer-active" style={{ marginTop: '8px', padding: '8px 12px' }} role="status">
                  <div className="ml-loading-shimmer-track">
                    <span className="ml-loading-shimmer-bar" />
                  </div>
                  <div className="ml-loading-text">
                    <Sparkles size={14} className="spin-slow" aria-hidden="true" />
                    <span>{t('ml.training', { k, seed: seedValue })}</span>
                  </div>
                  <span className="shimmer-sweep" />
                </div>
              )}
              {actionMessage && <p className={`ml-action-message ${blocked ? 'is-blocked' : ''}`} role="status" aria-live="polite">{actionMessage}</p>}
            </div>
            <div className="ml-run-actions">
              <button className="button button-primary ml-run-button" type="button" onClick={() => void runExperiment()} disabled={submitting}>
                {submitting ? <Sparkles size={15} className="spin-slow" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
                {submitting ? t('ml.trainingShort') : t('ml.runExperiment')}
              </button>
            </div>
          </div>
        </div>

        <aside className={`ml-lifecycle panel${showSuccessGlow ? ' is-success-glow' : ''}`} aria-labelledby="ml-lifecycle-title">
          <div className="panel-heading"><div><h2 id="ml-lifecycle-title">{t('ml.statusTitle')}</h2></div><span className="ml-panel-icon ml-panel-icon-violet"><Activity size={17} aria-hidden="true" /></span></div>
          <div className="ml-lifecycle-state">
            {submitting ? (
              <div className="shimmer-active" style={{ display: 'inline-flex', padding: '4px 8px', borderRadius: '6px', background: 'var(--bg-sunken)' }}>
                <StatusPill status="running" />
                <span className="shimmer-sweep" />
              </div>
            ) : studioStatus ? (
              <StatusPill status={studioStatus} />
            ) : (
              <span className="ml-lifecycle-loading">{t('ml.loadingStatus')}</span>
            )}
            <p>
              {submitting
                ? t('ml.trainingNote')
                : loadState === 'loading'
                ? t('ml.waitingBeforeStatus')
                : studioStatus === 'backend-unavailable'
                ? t('ml.noStatus')
                : studioStatus === 'not-run'
                ? t('ml.noExperiment')
                : t('ml.latestStatus')}
            </p>
          </div>
          <dl className="ml-lifecycle-details"><div><dt>{t('ml.configuration')}</dt><dd>K = {activeExperiment?.k ?? k} · Seed {activeExperiment?.randomSeed ?? (seed.trim() || '—')}</dd></div><div><dt>{t('ml.started')}</dt><dd>{formatTimestamp(activeExperiment?.startedAt, t, locale)}</dd></div><div><dt>{t('ml.finished')}</dt><dd>{formatTimestamp(activeExperiment?.completedAt, t, locale)}</dd></div></dl>{activeExperiment?.status === 'succeeded' && activeExperiment.evaluationAvailable && <Link className={`button button-secondary ml-evaluation-link${showSuccessGlow ? ' is-success-glow' : ''}`} to={`/?step=evaluation&experimentId=${encodeURIComponent(activeExperiment.id)}`}>{t('ml.viewEvaluation')} <ArrowUpRight size={14} aria-hidden="true" /></Link>}{!activeExperiment && <p className="ml-evaluation-empty">{t('ml.evaluationAfter')}</p>}</aside>
      </section>

      <section className="ml-history panel reveal reveal-5" aria-labelledby="ml-history-title"><div className="panel-heading ml-history-heading"><div><h2 id="ml-history-title">{t('ml.historyTitle')}</h2><p className="panel-subtitle">{t('ml.historySubtitle')}</p></div><span className="ml-panel-icon ml-panel-icon-violet"><Clock3 size={17} aria-hidden="true" /></span></div>
        {loadState === 'error' && <StateBlock kind="error" title={t('ml.historyLoadFailed')} detail={message ?? t('ml.checkConnection')} action={<button className="button button-secondary" type="button" onClick={() => setRetry((value) => value + 1)}>{t('common.retry')}</button>} />}
        {loadState === 'success' && workspace?.history.length === 0 && !runResult && <StateBlock kind="empty" title={t('ml.noHistory')} detail={t('ml.noHistoryDetail')} />}
        {loadState === 'success' && (workspace?.history.length || runResult) ? <><div className="ml-history-toolbar"><label>{t('ml.status')}<Select aria-label={t('ml.filterStatusAria')} value={statusFilter} onChange={(value) => { setStatusFilter(value); setPage(1) }}><option value="all">{t('ml.allStatuses')}</option>{(['queued', 'running', 'succeeded', 'failed', 'blocked'] as const).map((value) => <option value={value} key={value}>{t(statusLabelKeys[value])}</option>)}</Select></label><label>{t('ml.sort')}<Select aria-label={t('ml.sortAria')} value={sortBy} onChange={(value) => { setSortBy(value as 'timestamp' | 'metric'); setPage(1) }}><option value="timestamp">{t('ml.newest')}</option><option value="metric" disabled={!displayHistory.some((item) => item.primaryMetric)}>{t('ml.mainMetric')}</option></Select></label></div>{displayHistory.length > 0 ? <><div className="ml-history-table-wrap"><table className="ml-history-table"><colgroup><col className="ml-col-id"/><col className="ml-col-time"/><col className="ml-col-k"/><col className="ml-col-seed"/><col className="ml-col-preprocessing"/><col className="ml-col-status"/><col className="ml-col-metric"/><col className="ml-col-actions"/></colgroup><thead><tr><th>{t('ml.colId')}</th><th>{t('ml.colTime')}</th><th>K</th><th>{t('ml.randomSeed')}</th><th>{t('ml.preprocessing')}</th><th>{t('ml.status')}</th><th>{t('ml.mainMetric')}</th><th>{t('ml.colActions')}</th></tr></thead><tbody>{pagedHistory.map((experiment) => <tr key={experiment.id} className={selectedId === experiment.id ? 'is-selected' : ''}><td><button className="ml-id-button" type="button" onClick={() => setSelectedId(selectedId === experiment.id ? null : experiment.id)} aria-expanded={selectedId === experiment.id}>{experiment.id}</button></td><td>{formatTimestamp(experiment.timestamp, t, locale)}</td><td>{experiment.k}</td><td>{experiment.randomSeed}</td><td>{experiment.preprocessingVersion ?? t('common.notReported')}</td><td><StatusPill status={experiment.status} /></td><td>{experiment.primaryMetric ? `${experiment.primaryMetric.label}: ${experiment.primaryMetric.value}` : t('common.unavailable')}</td><td>{experiment.status === 'succeeded' && experiment.evaluationAvailable ? <Link className="ml-table-action" to={`/?step=evaluation&experimentId=${encodeURIComponent(experiment.id)}`}>{t('ml.evaluation')} <ArrowUpRight size={13} aria-hidden="true" /></Link> : <button className="ml-table-action" type="button" onClick={() => setSelectedId(experiment.id)}>{t('ml.viewDetail')}</button>}</td></tr>)}</tbody></table></div><div className="ml-history-pagination"><span className="ml-pagination-summary" aria-live="polite">{t('ml.paginationSummary', { start: pageStart, end: pageEnd, total: displayHistory.length })}</span><div className="ml-pagination-controls"><button className="button button-secondary" type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>{t('ml.prevPage')}</button><span aria-live="polite">{t('ml.pageOf', { current: currentPage, total: pageCount })}</span><button className="button button-secondary" type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>{t('ml.nextPage')}</button></div><label className="ml-page-size">{t('ml.pageSize')}<Select aria-label={t('ml.pageSize')} value={String(pageSize)} onChange={(value) => { setPageSize(Number(value)); setPage(1) }}><option value="5">5</option><option value="10">10</option><option value="20">20</option><option value="50">50</option></Select></label></div></> : <p className="ml-history-no-filter-results">{t('ml.noFilterResults')}</p>}</> : null}
        {selectedExperiment && <aside className="ml-experiment-detail" aria-label={t('ml.experimentDetailAria', { id: selectedExperiment.id })}><div><strong>{selectedExperiment.id}</strong><StatusPill status={selectedExperiment.status} /></div><p>{t('ml.detailNote')}</p><span>{t('ml.started')}: {formatTimestamp(selectedExperiment.startedAt, t, locale)}</span><span>{t('ml.finished')}: {formatTimestamp(selectedExperiment.completedAt, t, locale)}</span></aside>}
      </section>
      {loadState !== 'success' && <p className="ml-contract-note"><CircleHelp size={14} aria-hidden="true" /> {t('ml.contractNote')}</p>}
    </div>
  )
}
