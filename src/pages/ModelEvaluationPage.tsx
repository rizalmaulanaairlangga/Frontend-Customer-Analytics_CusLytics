import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CircleHelp, Info, RotateCw } from 'lucide-react'
import { ClusterDistributionChart, ClusterScatterChart, InertiaComparisonChart, type ScatterAxis } from '../components/model-evaluation/ModelEvaluationCharts'
import { modelEvaluationService } from '../services/modelEvaluationService'
import type { ModelEvaluationService, ModelEvaluationSnapshot } from '../types/modelEvaluation'
import type { MLStudioExperiment } from '../types/mlStudio'
import { getUserFacingError } from '../services/userFacingError'
import { formatNumber } from '../utils/format'
import { StateBlock } from '../components/StateBlock'
import { Select } from '../components/ui/Select'
import { PageSkeleton } from '../components/PageSkeleton'
import { CountUp } from '../components/ui/CountUp'
import { useLanguage } from '../contexts/useLanguage'
import { translateBackendText, type Translator } from '../i18n'

type LoadState = 'loading' | 'success' | 'unavailable' | 'error'
const axisOptions: { value: ScatterAxis; label: string }[] = [{ value: 'recency', label: 'Recency' }, { value: 'frequency', label: 'Frequency' }, { value: 'monetary', label: 'Monetary' }]
const profileMetrics = [{ key: 'recency', label: 'Recency' }, { key: 'frequency', label: 'Frequency' }, { key: 'monetary', label: 'Monetary' }] as const

function formatDate(value: string, locale = 'id-ID') {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(parsed)
}
function number(value: number | null | undefined, digits = 2, locale = 'id-ID') { return value == null ? '—' : formatNumber(value, { maximumFractionDigits: digits }, locale) }
function AnimatedNumber({ value, digits = 2, locale = 'id-ID' }: { value?: number | null; digits?: number; locale?: string }) {
  if (value == null || !Number.isFinite(value)) return <>{number(value, digits, locale)}</>
  return <CountUp value={value} format={(current) => formatNumber(current, { maximumFractionDigits: digits }, locale)} />
}
function configError(error: unknown) { return error instanceof Error && /not configured|VITE_|resource path/i.test(error.message) }
function profileObservations(snapshot: ModelEvaluationSnapshot, t: Translator): string[] {
  const clusters = snapshot.clusters.filter((cluster) => cluster.profile)
  const statistics = new Set(clusters.map((cluster) => cluster.profile?.statistic))
  if (statistics.size !== 1) return []
  return profileMetrics.flatMap(({ key, label }) => {
    const values = clusters.filter((cluster) => typeof cluster.profile?.[key] === 'number')
    if (values.length < 2) return []
    const lowest = values.reduce((left, right) => (right.profile?.[key] ?? Infinity) < (left.profile?.[key] ?? Infinity) ? right : left)
    const highest = values.reduce((left, right) => (right.profile?.[key] ?? -Infinity) > (left.profile?.[key] ?? -Infinity) ? right : left)
    if (lowest.clusterId === highest.clusterId) return []
    const statistic = [...statistics][0] ?? ''
    return [t('eval.observation', { label, statistic, lowest: lowest.clusterId ?? '', lowestValue: number(lowest.profile?.[key], 1), highest: highest.clusterId ?? '', highestValue: number(highest.profile?.[key], 1) })]
  })
}
function ErrorPanel({ message, retry, unavailable = false }: { message: string; retry: () => void; unavailable?: boolean }) { const { t } = useLanguage(); return <StateBlock kind={unavailable ? 'unavailable' : 'error'} title={unavailable ? t('common.unavailable') : t('eval.loadFailed')} detail={message} action={<button className="button button-secondary" onClick={retry}><RotateCw size={15}/>{t('common.retry')}</button>} /> }

export function ModelEvaluationPage({ service = modelEvaluationService }: { service?: ModelEvaluationService }) {
  const { t, locale, language } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedId = searchParams.get('experimentId') ?? ''
  const [retry, setRetry] = useState(0)
  const [experimentState, setExperimentState] = useState<LoadState>('loading')
  const [experiments, setExperiments] = useState<MLStudioExperiment[]>([])
  const [experimentError, setExperimentError] = useState('')
  const [snapshot, setSnapshot] = useState<ModelEvaluationSnapshot | null>(null)
  const [evaluationRequestId, setEvaluationRequestId] = useState('')
  const [evaluationState, setEvaluationState] = useState<LoadState>('loading')
  const [evaluationError, setEvaluationError] = useState('')
  const [xAxis, setXAxis] = useState<ScatterAxis>('recency')
  const [yAxis, setYAxis] = useState<ScatterAxis>('frequency')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [comparisons, setComparisons] = useState<ModelEvaluationSnapshot[]>([])
  const [renderedComparisons, setRenderedComparisons] = useState<ModelEvaluationSnapshot[]>([])
  const [compareExpanded, setCompareExpanded] = useState(false)
  const [compareError, setCompareError] = useState('')
  const [compareLoading, setCompareLoading] = useState(false)
  const [hoveredClusterId, setHoveredClusterId] = useState<string | number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    service.getExperiments(controller.signal).then((items) => {
      const successful = items.filter((item) => item.status === 'succeeded')
      setExperiments(successful); setExperimentState('success')
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setExperimentError(getUserFacingError(error, language))
      setExperimentState(configError(error) ? 'unavailable' : 'error')
    })
    return () => controller.abort()
  }, [service, retry, language])

  const selectedId = requestedId || experiments[0]?.id || ''
  const selectedExists = experiments.some((item) => item.id === selectedId)
  useEffect(() => {
    if (experimentState !== 'success' || requestedId || !experiments[0]) return
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('experimentId', experiments[0].id)
    setSearchParams(nextParams, { replace: true })
  }, [experimentState, experiments, requestedId, searchParams, setSearchParams])

  useEffect(() => {
    if (experimentState !== 'success' || !selectedExists) return
    const controller = new AbortController()
    service.getEvaluation(selectedId, controller.signal).then((value) => { setSnapshot(value); setEvaluationRequestId(selectedId); setEvaluationState('success') }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setEvaluationRequestId(selectedId)
      setEvaluationError(getUserFacingError(error, language))
      setEvaluationState(configError(error) ? 'unavailable' : 'error')
    })
    return () => controller.abort()
  }, [service, selectedId, selectedExists, experimentState, retry, language])

  const displaySnapshot = snapshot?.experiment.id === selectedId ? snapshot : null
  const visibleEvaluationState = evaluationRequestId === selectedId ? evaluationState : 'loading'
  useEffect(() => {
    if (!compareIds.length) { setCompareLoading(false); return }
    const controller = new AbortController()
    setCompareLoading(compareIds.length >= 2)
    Promise.all(compareIds.map((id) => service.getEvaluation(id, controller.signal).catch((error: unknown) => ({ id, error })))).then((results) => {
      if (controller.signal.aborted) return
      const loaded = results.filter((result): result is ModelEvaluationSnapshot => 'experiment' in result)
      const failed = results.filter((result): result is { id: string; error: unknown } => 'error' in result)
      setComparisons(loaded)
      setCompareError(failed.length ? t('eval.compareUnavailableFor', { ids: failed.map((item) => item.id).join(', ') }) : '')
      setCompareLoading(false)
    })
    return () => controller.abort()
  }, [service, compareIds, t])

  useEffect(() => {
    if (comparisons.length >= 2) {
      setRenderedComparisons(comparisons)
      let cancelled = false
      const frame = requestAnimationFrame(() => {
        if (!cancelled) setCompareExpanded(true)
      })
      return () => {
        cancelled = true
        cancelAnimationFrame(frame)
      }
    }
    setCompareExpanded(false)
    if (renderedComparisons.length === 0) return
    const timer = window.setTimeout(() => setRenderedComparisons([]), 280)
    return () => window.clearTimeout(timer)
  }, [comparisons, renderedComparisons.length])

  const activeComparisons = comparisons.length >= 2 ? comparisons : renderedComparisons
  const inconsistency = useMemo(() => {
    const versions = new Set(activeComparisons.map((item) => item.experiment.preprocessingVersion).filter(Boolean))
    const statistics = new Set(activeComparisons.flatMap((item) => item.clusters.map((cluster) => cluster.profile?.statistic).filter(Boolean)))
    return versions.size > 1 || statistics.size > 1
  }, [activeComparisons])
  const comparisonIncomplete = activeComparisons.some((item) => item.metrics.inertia == null || item.metrics.silhouette?.status !== 'valid' || item.clusters.length === 0 || item.clusters.some((cluster) => !cluster.profile || ['recency', 'frequency', 'monetary'].some((metric) => cluster.profile?.[metric as 'recency' | 'frequency' | 'monetary'] == null)))

  function chooseExperiment(id: string) {
    setEvaluationState('loading'); setEvaluationRequestId(''); setEvaluationError(''); setSnapshot(null); setComparisons([]); setCompareError(''); setCompareIds([]); setHoveredClusterId(null)
    const nextParams = new URLSearchParams(searchParams)
    if (id) nextParams.set('experimentId', id)
    else nextParams.delete('experimentId')
    setSearchParams(nextParams, { replace: false })
  }
  function toggleCompare(id: string) { setComparisons([]); setCompareError(''); setCompareIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]) }
  function changeXAxis(value: ScatterAxis) { if (value === yAxis) setYAxis(xAxis); setXAxis(value) }
  function changeYAxis(value: ScatterAxis) { if (value === xAxis) setXAxis(yAxis); setYAxis(value) }
  function retryAll() { setExperimentState('loading'); setExperimentError(''); setExperiments([]); setEvaluationState('loading'); setEvaluationRequestId(''); setEvaluationError(''); setSnapshot(null); setRetry((value) => value + 1) }

  return <main className="page-content model-evaluation-page">
    <header className="page-heading evaluation-heading reveal reveal-0">
      <div><h1>{t('eval.title')}</h1><p>{t('eval.description')}</p></div>
      <Link className="button button-secondary" to={selectedExists ? `/ml-studio?experimentId=${encodeURIComponent(selectedId)}` : '/ml-studio'}><ArrowLeft size={16}/>{selectedExists ? t('eval.openSelected') : t('eval.backToMl')}</Link>
    </header>

    {experimentState === 'loading' && <PageSkeleton variant="evaluation" />}
    {(experimentState === 'error' || experimentState === 'unavailable') && <ErrorPanel message={experimentError || t('eval.experimentsLoadFailed')} retry={retryAll} unavailable={experimentState === 'unavailable'} />}
    {experimentState === 'success' && experiments.length === 0 && <section className="panel evaluation-empty"><CircleHelp aria-hidden="true"/><div><h2>{t('eval.noSuccessTitle')}</h2><p>{t('eval.noSuccessDetail')}</p><Link to="/?step=segmentation">{t('eval.openMlStudio')}</Link></div></section>}
    {experimentState === 'success' && experiments.length > 0 && <>
      <section className="panel evaluation-toolbar reveal reveal-1">
        <label htmlFor="evaluation-experiment">{t('eval.experimentLabel')}</label>
        <Select id="evaluation-experiment" value={selectedExists ? selectedId : ''} onChange={(value) => chooseExperiment(value)}>
          <option value="" disabled>{t('eval.selectExperiment')}</option>
          {experiments.map((experiment) => <option key={experiment.id} value={experiment.id}>{experiment.id} · {formatDate(experiment.timestamp, locale)} · K={experiment.k} · {t('eval.statusSucceeded')}</option>)}
        </Select>
        <span className={`evaluation-source evaluation-source-${displaySnapshot ? 'success' : visibleEvaluationState}`} aria-live="polite"><span className="status-dot"/>{displaySnapshot ? t('eval.statusLoaded') : visibleEvaluationState === 'loading' ? t('eval.statusLoading') : visibleEvaluationState === 'unavailable' ? t('common.unavailable') : t('eval.statusError')}</span>
      </section>
      {!selectedExists && <section className="panel evaluation-empty" role="status"><CircleHelp aria-hidden="true"/><div><h2>{t('eval.notAvailableTitle')}</h2><p>{t('eval.notAvailableDetail')}</p><button className="text-button" onClick={() => chooseExperiment(experiments[0].id)}>{t('eval.showLatest')}</button></div></section>}
      {selectedExists && (visibleEvaluationState === 'loading' ? <PageSkeleton variant="evaluation" /> : null)}
      {selectedExists && (visibleEvaluationState === 'error' || visibleEvaluationState === 'unavailable') && <ErrorPanel message={evaluationError || t('eval.sourceUnavailable')} retry={retryAll} unavailable={visibleEvaluationState === 'unavailable'} />}
      {selectedExists && displaySnapshot && <>
        <section className="panel evaluation-experiment-card">
          <div className="evaluation-section-title"><div><h2>{t('eval.summaryTitle')}</h2></div><span className="evaluation-run-status">{t('eval.statusSucceeded')}</span></div>
          <dl className="evaluation-metadata">
            <div><dt>{t('eval.experimentId')}</dt><dd>{displaySnapshot.experiment.id}</dd></div><div><dt>{t('eval.time')}</dt><dd>{formatDate(displaySnapshot.experiment.timestamp, locale)}</dd></div><div><dt>K</dt><dd><AnimatedNumber value={displaySnapshot.experiment.k} locale={locale} /></dd></div><div><dt>{t('ml.randomSeed')}</dt><dd><AnimatedNumber value={displaySnapshot.experiment.randomSeed} digits={0} locale={locale} /></dd></div><div><dt>{t('ml.preprocessing')}</dt><dd>{displaySnapshot.experiment.preprocessingVersion || t('common.notReported')}</dd></div><div><dt>{t('eval.customersEvaluated')}</dt><dd><AnimatedNumber value={displaySnapshot.experiment.customersEvaluated} digits={0} locale={locale} /></dd></div>
          </dl>
        </section>
        <section className="evaluation-metric-grid" aria-label={t('eval.metricsAria')}>
          <article className="panel evaluation-metric"><div className="evaluation-metric-label">Inertia <span title={t('eval.inertiaTooltip')}><Info size={14}/></span></div><strong><AnimatedNumber value={displaySnapshot.metrics.inertia} locale={locale} /></strong><p>{t('eval.inertiaDesc')}</p></article>
          <article className="panel evaluation-metric"><div className="evaluation-metric-label">Silhouette <span title={t('eval.silhouetteTooltip')}><Info size={14}/></span></div><strong>{displaySnapshot.metrics.silhouette?.status === 'valid' ? <AnimatedNumber value={displaySnapshot.metrics.silhouette.value} locale={locale} /> : t('common.unavailable')}</strong><p>{displaySnapshot.metrics.silhouette?.status === 'valid' ? t('eval.silhouetteValidDesc') : displaySnapshot.metrics.silhouette?.reason ? translateBackendText(displaySnapshot.metrics.silhouette.reason, language) : (displaySnapshot.metrics.silhouette?.status === 'invalid' ? t('eval.silhouetteInvalidDesc') : t('eval.silhouetteMissingDesc'))}</p></article>
          <article className="panel evaluation-metric"><div className="evaluation-metric-label">{t('customers.colCluster')}</div><strong><AnimatedNumber value={displaySnapshot.experiment.clusterCount} digits={0} locale={locale} /></strong><p>{t('eval.clusterDesc')}</p></article>
          <article className="panel evaluation-metric"><div className="evaluation-metric-label">{t('eval.customersEvaluated')}</div><strong><AnimatedNumber value={displaySnapshot.experiment.customersEvaluated} digits={0} locale={locale} /></strong><p>{t('eval.customersEvaluatedDesc')}</p></article>
        </section>
        <section className="evaluation-two-column">
          <article className="panel evaluation-panel"><div className="evaluation-section-title"><div><h2>{t('eval.clusterDistTitle')}</h2><p>{t('eval.clusterDistSubtitle')}</p></div></div><ClusterDistributionChart snapshot={displaySnapshot} hoveredClusterId={hoveredClusterId} onHoverCluster={setHoveredClusterId}/><p className="evaluation-note">{t('eval.clusterDistNote', { count: displaySnapshot.clusters.length, sizeNote: displaySnapshot.clusters.length ? t('eval.clusterSizeRange', { min: Math.min(...displaySnapshot.clusters.map((cluster) => cluster.customerCount)), max: Math.max(...displaySnapshot.clusters.map((cluster) => cluster.customerCount)) }) : t('eval.clusterSizeUnavailable') })}</p></article>
          <article className="panel evaluation-panel"><div className="evaluation-section-title"><div><h2>{t('eval.clusterProfileTitle')}</h2><p>{t('eval.clusterProfileSubtitle')}</p></div></div><div className="evaluation-table-wrap" role="region" aria-label={t('eval.clusterProfileTableAria')} tabIndex={0}><table className="evaluation-table"><colgroup><col className="eval-col-cluster"/><col className="eval-col-customers"/><col className="eval-col-proportion"/><col className="eval-col-statistic"/><col className="eval-col-recency"/><col className="eval-col-frequency"/><col className="eval-col-monetary"/></colgroup><thead><tr><th>{t('customers.colCluster')}</th><th>{t('customers.scatterName')}</th><th>{t('eval.colProportion')}</th><th>{t('eval.colStatistic')}</th><th>Recency</th><th>Frequency</th><th>Monetary</th></tr></thead><tbody>{displaySnapshot.clusters.map((cluster) => <tr key={String(cluster.clusterId)}><th scope="row">{String(cluster.clusterId)}</th><td>{number(cluster.customerCount, 0, locale)}</td><td>{cluster.percentage == null ? number(displaySnapshot.experiment.customersEvaluated ? cluster.customerCount / displaySnapshot.experiment.customersEvaluated * 100 : null, 1, locale) + (displaySnapshot.experiment.customersEvaluated ? '%' : '') : `${number(cluster.percentage, 1, locale)}%`}</td><td><span className="evaluation-statistic">{cluster.profile?.statistic ? translateBackendText(cluster.profile.statistic, language) : t('common.notReported')}</span></td><td>{number(cluster.profile?.recency, 1, locale)}</td><td>{number(cluster.profile?.frequency, 1, locale)}</td><td>{number(cluster.profile?.monetary, 1, locale)}{cluster.profile?.monetary != null && displaySnapshot.monetaryUnit ? ` ${displaySnapshot.monetaryUnit}` : ''}</td></tr>)}</tbody></table></div><p className="evaluation-note">{t('eval.clusterProfileNote', { stat: (() => { const s = displaySnapshot.clusters.find((cluster) => cluster.profile)?.profile?.statistic; return s ? translateBackendText(s, language) : t('eval.reportedStatistic') })() })}</p></article>
        </section>
        <section className="panel evaluation-panel"><div className="evaluation-section-title evaluation-scatter-title"><div><h2>{t('eval.scatterTitle')}</h2><p>{t('eval.scatterSubtitle')}</p></div><div className="evaluation-axis-controls"><label>{t('customers.axisX')}<Select aria-label={t('customers.axisX')} value={xAxis} onChange={(value) => changeXAxis(value as ScatterAxis)}>{axisOptions.map((axis) => <option value={axis.value} key={axis.value}>{axis.label}</option>)}</Select></label><label>{t('customers.axisY')}<Select aria-label={t('customers.axisY')} value={yAxis} onChange={(value) => changeYAxis(value as ScatterAxis)}>{axisOptions.map((axis) => <option value={axis.value} key={axis.value}>{axis.label}</option>)}</Select></label></div></div><ClusterScatterChart snapshot={displaySnapshot} xAxis={xAxis} yAxis={yAxis} hoveredClusterId={hoveredClusterId} onHoverCluster={setHoveredClusterId}/></section>
        <section className="panel evaluation-panel evaluation-interpretation"><div className="evaluation-section-title"><div><h2>{t('eval.interpretationTitle')}</h2><p>{t('eval.interpretationSubtitle')}</p></div></div><div className="evaluation-observations">{profileObservations(displaySnapshot, t).length ? <><h3>{t('eval.visibleDiffTitle')}</h3><ul>{profileObservations(displaySnapshot, t).map((observation) => <li key={observation}>{observation}</li>)}</ul></> : <p>{t('eval.incomparableProfiles')}</p>}</div><ul><li>{t('eval.limitation1')}</li><li>{t('eval.limitation2')}</li><li>{t('eval.limitation3')}</li><li>{t('eval.limitation4')}</li><li>{t('eval.limitation5')}</li></ul></section>
        <section className="panel evaluation-panel evaluation-comparison"><div className="evaluation-section-title"><div><h2>{t('eval.compareTitle')}</h2><p>{t('eval.compareSubtitle')}</p></div></div><div className="evaluation-compare-options">{experiments.map((experiment) => <label key={experiment.id}><input type="checkbox" aria-label={t('eval.compareCheckboxAria', { id: experiment.id })} checked={compareIds.includes(experiment.id)} onChange={() => toggleCompare(experiment.id)}/><span>{experiment.id} · K={experiment.k}</span></label>)}</div>{compareIds.length >= 2 && compareLoading && <div className="evaluation-compare-loading" role="status"><span className="evaluation-compare-spinner" aria-hidden="true"/><span>{t('eval.compareLoading', { count: compareIds.length })}</span></div>}{compareError && <p className="evaluation-warning" role="status">{compareError}</p>}{inconsistency && activeComparisons.length >= 2 && <p className="evaluation-warning" role="status">{t('eval.compareInconsistency')}</p>}{activeComparisons.length >= 2 && <div className={`evaluation-compare-expand${compareExpanded ? ' is-open' : ''}`} aria-hidden={!compareExpanded}><div className="evaluation-compare-expand-body"><p className="evaluation-warning">{t('eval.compareClusterIdWarning')}</p>{comparisonIncomplete && <p className="evaluation-warning" role="status">{t('eval.compareIncomplete')}</p>}<div className="evaluation-table-wrap" role="region" aria-label={t('eval.compareTableAria')} tabIndex={0}><table className="evaluation-table evaluation-table-compare"><colgroup><col className="eval-cmp-col-id"/><col className="eval-cmp-col-time"/><col className="eval-cmp-col-k"/><col className="eval-cmp-col-seed"/><col className="eval-cmp-col-prep"/><col className="eval-cmp-col-inertia"/><col className="eval-cmp-col-sil"/><col className="eval-cmp-col-cust"/><col className="eval-cmp-col-summary"/></colgroup><thead><tr><th>{t('eval.experimentLabel')}</th><th>{t('eval.time')}</th><th>K</th><th>Seed</th><th>Preprocessing</th><th>Inertia</th><th>Silhouette</th><th>{t('customers.scatterName')}</th><th>{t('eval.compareColClusterSummary')}</th></tr></thead><tbody>{activeComparisons.map((item) => <tr key={item.experiment.id}><th scope="row">{item.experiment.id}</th><td>{formatDate(item.experiment.timestamp, locale)}</td><td>{item.experiment.k}</td><td>{number(item.experiment.randomSeed, 0, locale)}</td><td>{item.experiment.preprocessingVersion || t('common.notReported')}</td><td>{number(item.metrics.inertia, 2, locale)}</td><td>{item.metrics.silhouette?.status === 'valid' ? number(item.metrics.silhouette.value, 2, locale) : item.metrics.silhouette?.status === 'invalid' ? t('eval.statusInvalid') : t('common.unavailable')}</td><td>{number(item.experiment.customersEvaluated, 0, locale)}</td><td>{item.clusters.length ? <ul className="evaluation-cluster-summary-list">{item.clusters.map((cluster) => <li key={String(cluster.clusterId)}>{`${cluster.clusterId}: ${cluster.customerCount} (${cluster.profile?.statistic ? translateBackendText(cluster.profile.statistic, language) : t('eval.rfmUnavailable')}${cluster.profile ? ` R ${number(cluster.profile.recency, 1, locale)} · F ${number(cluster.profile.frequency, 1, locale)} · M ${number(cluster.profile.monetary, 1, locale)}` : ''})`}</li>)}</ul> : t('common.unavailable')}</td></tr>)}</tbody></table></div><div className="evaluation-compare-chart-title"><h3>{t('eval.compareInertiaTitle')}</h3><p>{t('eval.compareInertiaSubtitle')}</p></div><InertiaComparisonChart evaluations={activeComparisons}/></div></div>}{compareIds.length > 0 && comparisons.length < 2 && !compareError && <p className="evaluation-note">{t('eval.compareMinTwo')}</p>}</section>
      </>}
    </>}
  </main>
}
