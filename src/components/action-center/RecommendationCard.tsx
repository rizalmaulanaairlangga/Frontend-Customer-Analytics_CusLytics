import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight, X } from 'lucide-react'
import type { ActionCenterSnapshot, ActionEvidenceMetric, ActionRecommendation } from '../../types/actionCenter'
import { categoryLabel, sourceLabel } from './actionCenterLabels'
import { formatNumber } from '../../utils/format'
import { useLanguage } from '../../contexts/useLanguage'
import { LANGUAGE_META, localizedRecommendation, resolveBackendLocalizedText, translateBackendText, type Language, type Translator } from '../../i18n'

function metricText(metric: ActionEvidenceMetric | null | undefined, language: Language, t: Translator): string {
  if (!metric || metric.value == null) return '—'
  const value = formatNumber(metric.value, { maximumFractionDigits: 2 }, LANGUAGE_META[language].locale)
  const unit = metric.unit ? translateBackendText(metric.unit, language) : t('recommendation.unit.unreported')
  return `${value} ${unit}`
}

function evidenceSummary(recommendation: ActionRecommendation, language: Language, t: Translator): string[] {
  const evidence = recommendation.evidence
  if (!evidence) return []
  const lines: string[] = []
  if (evidence.recency?.value != null) lines.push(`${t('metric.recency')}: ${metricText(evidence.recency, language, t)}`)
  if (evidence.frequency?.value != null) lines.push(`${t('metric.frequency')}: ${metricText(evidence.frequency, language, t)}`)
  if (evidence.monetary?.value != null) lines.push(`${t('recommendation.monetary')}: ${metricText(evidence.monetary, language, t)}`)
  if (evidence.cluster) lines.push(`${t('metric.cluster')} ${evidence.cluster.clusterId}${evidence.cluster.experimentId ? ` · ${t('recommendation.experiment')} ${evidence.cluster.experimentId}` : ''}`)
  if (evidence.customersAnalyzed != null) lines.push(`${formatNumber(evidence.customersAnalyzed, {}, LANGUAGE_META[language].locale)} ${t('recommendation.evidence.customers')}`)
  const period = evidence.analysisPeriod
  if (period) lines.push(`${t('recommendation.evidence.period')}: ${period.start} – ${period.end}`)
  return lines
}

export function RecommendationCard({ recommendation, snapshot, onViewEvidence }: { recommendation: ActionRecommendation; snapshot: ActionCenterSnapshot; onViewEvidence: (button: HTMLButtonElement) => void }) {
  const { language, t } = useLanguage()
  const localized = localizedRecommendation(recommendation, language)
  const details = evidenceSummary(localized, language, t)
  const limitations = localized.limitations?.filter(Boolean) ?? []
  const source = localized.evidence?.sourceLabel || ((snapshot.sourceLabelCode || snapshot.sourceLabel)
    ? resolveBackendLocalizedText({ code: snapshot.sourceLabelCode, legacyText: snapshot.sourceLabel, domain: 'source', language })
    : '')
  return <article className={`action-recommendation-card action-category-${localized.category}`}>
    <div className="action-card-heading"><span className="action-category-badge">{categoryLabel(localized.category, language)}</span><span className="action-source-badge">{sourceLabel(localized.source, language)}</span></div>
    <h2>{localized.title}</h2>
    <section><h3>{t('recommendation.finding')}</h3><p>{localized.finding}</p>{localized.interpretation && <p className="action-interpretation"><strong>{t('recommendation.interpretation')}:</strong> {localized.interpretation}</p>}</section>
    <section><h3>{t('recommendation.evidence')}</h3>{details.length ? <ul className="action-evidence-list">{details.slice(0, 4).map((line) => <li key={line}>{line}</li>)}</ul> : <p className="action-unavailable-evidence">{t('recommendation.evidence.unavailable')}</p>}{(localized.evidence?.sourceLabel || snapshot.sourceLabel) && <p className="action-evidence-source">{t('recommendation.evidence.source')}: {source}</p>}</section>
    <section><h3>{t('recommendation.reasoning')}</h3><p>{localized.reasoning}</p></section>
    <section className="action-suggestion"><h3>{t('recommendation.suggestedAction')}</h3><p>{localized.suggestedAction}</p></section>
    <section className="action-limitations"><h3>{t('recommendation.limitations')}</h3><p>{limitations[0] || t('recommendation.limitations.default')}</p></section>
    <footer className="action-card-footer"><span>{localized.segment || t('recommendation.segment')}</span><button className="button button-secondary" type="button" aria-label={t('recommendation.viewEvidence.aria', { title: localized.title })} onClick={(event) => onViewEvidence(event.currentTarget)}>{t('recommendation.viewEvidence')} <ChevronRight size={15} aria-hidden="true"/></button></footer>
  </article>
}

export function RecommendationEvidenceDrawer({ recommendation, snapshot, onClose }: { recommendation: ActionRecommendation; snapshot: ActionCenterSnapshot; onClose: () => void }) {
  const { language, t } = useLanguage()
  const localized = localizedRecommendation(recommendation, language)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  const closeTimer = useRef<number | null>(null)
  const requestClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    setClosing(true)
    closeTimer.current = window.setTimeout(onClose, 180)
  }, [onClose])
  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
  }, [])
  useEffect(() => {
    const returnTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    closeButton.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose()
      if (event.key === 'Tab') {
        const focusable = Array.from(document.querySelectorAll<HTMLElement>('.action-evidence-drawer button, .action-evidence-drawer a[href], .action-evidence-drawer input, .action-evidence-drawer select, .action-evidence-drawer [tabindex]:not([tabindex="-1"])'))
        if (focusable.length === 0) { event.preventDefault(); return }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = previousOverflow; returnTarget?.focus() }
  }, [requestClose])

  const evidence = localized.evidence
  const metricRows = [
    { label: t('metric.recency'), value: metricText(evidence?.recency, language, t), source: evidence?.recency?.source },
    { label: t('metric.frequency'), value: metricText(evidence?.frequency, language, t), source: evidence?.frequency?.source },
    { label: t('recommendation.monetary'), value: metricText(evidence?.monetary, language, t), source: evidence?.monetary?.source },
  ]
  const period = evidence?.analysisPeriod ?? snapshot.analysisPeriod
  const source = evidence?.sourceLabel || ((snapshot.sourceLabelCode || snapshot.sourceLabel)
    ? resolveBackendLocalizedText({ code: snapshot.sourceLabelCode, legacyText: snapshot.sourceLabel, domain: 'source', language })
    : '')
  const clusterEvaluationLink = localized.source === 'cluster' && evidence?.cluster?.experimentId
    ? `/model-evaluation?experimentId=${encodeURIComponent(evidence.cluster.experimentId)}` : null
  const reportHref = localized.source === 'rfm'
    ? '/reports?type=customer-rfm'
    : localized.source === 'cluster'
      ? `/reports?type=kmeans-segmentation${evidence?.cluster?.experimentId ? `&experimentId=${encodeURIComponent(evidence.cluster.experimentId)}` : ''}`
      : localized.source === 'product'
        ? '/reports?type=product-performance'
        : '/reports'

  return createPortal(<div className={`action-drawer-backdrop${closing ? ' is-closing' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose() }}>
    <section className={`action-evidence-drawer action-category-${localized.category}${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="action-evidence-title">
      <header className="action-drawer-header"><div><h2 id="action-evidence-title">{localized.title}</h2></div><button ref={closeButton} className="action-drawer-close" type="button" aria-label={t('recommendation.drawer.close')} onClick={requestClose}><X size={18}/></button></header>
      <div className="action-drawer-body">
        <section><h3>{t('recommendation.finding')}</h3><p>{localized.finding}</p>{localized.interpretation && <p><strong>{t('recommendation.interpretation')}:</strong> {localized.interpretation}</p>}</section>
        <section><h3>{t('recommendation.evidence')}</h3>{evidence ? <dl className="action-evidence-metrics">{metricRows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd>{row.source && <small>{t('metric.source')}: {translateBackendText(row.source, language)}</small>}</div>)}<div><dt>{t('metric.cluster')}</dt><dd>{evidence.cluster ? `${t('metric.cluster')} ${evidence.cluster.clusterId}` : t('recommendation.unavailable')}</dd>{evidence.cluster?.experimentId && <small>{t('recommendation.drawer.experiment')}: {evidence.cluster.experimentId}</small>}</div><div><dt>{t('recommendation.drawer.customers')}</dt><dd>{evidence.customersAnalyzed == null ? t('recommendation.unavailable') : `${formatNumber(evidence.customersAnalyzed, {}, LANGUAGE_META[language].locale)} ${t('recommendation.evidence.customers')}`}</dd></div><div><dt>{t('recommendation.drawer.observationPeriod')}</dt><dd>{period ? `${period.start} – ${period.end}` : t('recommendation.unavailable')}</dd></div></dl> : <p className="action-unavailable-evidence">{t('recommendation.evidence.missing')}</p>}{(evidence?.sourceLabel || snapshot.sourceLabel) && <p className="action-evidence-source">{t('recommendation.evidence.source')}: {source}</p>}</section>
        <section><h3>{t('recommendation.reasoning')}</h3><p>{localized.reasoning}</p></section>
        <section><h3>{t('recommendation.ruleReference')}</h3><p>{localized.ruleReference || t('recommendation.ruleReference.missing')}</p></section>
        <section className="action-suggestion"><h3>{t('recommendation.suggestedAction')}</h3><p>{localized.suggestedAction}</p></section>
        <section className="action-limitations"><h3>{t('recommendation.limitations')}</h3>{localized.limitations?.length ? <ul>{localized.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul> : <p>{t('recommendation.limitations.fallback')}</p>}</section>
        <section className="action-context-links"><h3>{t('recommendation.related')}</h3>{localized.source === 'rfm' && <Link to="/customers">{t('recommendation.related.customers')} <ArrowUpRight size={14}/></Link>}{localized.source === 'cluster' && (clusterEvaluationLink ? <Link to={clusterEvaluationLink}>{t('recommendation.related.evaluation')} <ArrowUpRight size={14}/></Link> : <p>{t('recommendation.related.experiment.missing')}</p>)}{localized.source === 'product' && <Link to="/sales-products">{t('recommendation.related.sales')} <ArrowUpRight size={14}/></Link>}<Link to={reportHref}>{t('recommendation.related.reports')} <ArrowUpRight size={14}/></Link></section>
      </div>
    </section>
  </div>, document.body)
}
