import { useCallback, useEffect, useMemo, useState } from 'react'
import { RotateCw, SlidersHorizontal, X } from 'lucide-react'
import { RecommendationCard, RecommendationEvidenceDrawer } from '../components/action-center/RecommendationCard'
import { categoryLabelsFor } from '../components/action-center/actionCenterLabels'
import { actionCenterService, ActionCenterConfigurationError } from '../services/actionCenterService'
import type { ActionCenterService, ActionCenterSnapshot, ActionRecommendation, ActionRecommendationCategory, ActionRecommendationSource } from '../types/actionCenter'
import { getUserFacingError } from '../services/userFacingError'
import { StateBlock } from '../components/StateBlock'
import { Select } from '../components/ui/Select'
import { PageSkeleton } from '../components/PageSkeleton'
import { CountUp } from '../components/ui/CountUp'
import { useLanguage } from '../contexts/useLanguage'
import { LANGUAGE_META, localizedRecommendation, resolveBackendLocalizedText, type Language, type Translator } from '../i18n'

const noRecommendations: ActionRecommendation[] = []

type LoadState = 'loading' | 'success' | 'unavailable' | 'error'
type CategoryFilter = 'all' | ActionRecommendationCategory
type SourceFilter = 'all' | ActionRecommendationSource

function isConfigurationError(error: unknown): boolean {
  return error instanceof ActionCenterConfigurationError || (error instanceof Error && /VITE_API_BASE_URL|VITE_ACTION_CENTER_RESOURCE_PATH|resource path.*not configured/i.test(error.message))
}

function sourceName(source: ActionRecommendationSource, t: Translator): string {
  return t(`actionCenter.filters.source.${source}`)
}

function hasEvidence(recommendation: ActionRecommendation): boolean {
  const evidence = recommendation.evidence
  return Boolean(evidence && (evidence.recency?.value != null || evidence.frequency?.value != null || evidence.monetary?.value != null || evidence.cluster || evidence.customersAnalyzed != null || evidence.analysisPeriod || evidence.sourceLabel))
}

function matchesSearch(recommendation: ActionRecommendation, query: string, language: Language): boolean {
  if (!query.trim()) return true
  const evidence = recommendation.evidence
  const localized = localizedRecommendation(recommendation, language)
  const terms = [recommendation.title, localized.title, recommendation.segment, localized.segment, recommendation.finding, localized.finding, ...recommendation.customerIds ?? [], String(evidence?.cluster?.clusterId ?? ''), evidence?.cluster?.experimentId]
  return terms.some((term) => term?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
}

function retryableMessage(error: unknown, language: Language): string {
  return getUserFacingError(error, language)
}

export function ActionCenterPage({ service = actionCenterService }: { service?: ActionCenterService }) {
  const { language, t } = useLanguage()
  const [retry, setRetry] = useState(0)
  const [request, setRequest] = useState<{ service: ActionCenterService; retry: number; state: LoadState; snapshot?: ActionCenterSnapshot; message?: string } | null>(null)
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [source, setSource] = useState<SourceFilter>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'title' | 'newest'>('title')
  const [selected, setSelected] = useState<ActionRecommendation | null>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useEffect(() => {
    if (!mobileFiltersOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileFiltersOpen])

  const requestMatches = request?.service === service && request.retry === retry
  const loadState: LoadState = requestMatches ? request.state : 'loading'
  const snapshot = requestMatches && request.state === 'success' ? request.snapshot : undefined

  useEffect(() => {
    const controller = new AbortController()
    service.getSnapshot(controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setRequest({ service, retry, state: 'success', snapshot: data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setRequest({ service, retry, state: isConfigurationError(error) ? 'unavailable' : 'error', message: retryableMessage(error, language) })
    })
    return () => controller.abort()
  }, [service, retry, language])

  const allRecommendations = snapshot?.recommendations ?? noRecommendations
  const newestAvailable = allRecommendations.length > 0 && allRecommendations.every((item) => item.createdAt && Number.isFinite(Date.parse(item.createdAt)))
  const filteredRecommendations = useMemo(() => {
    const filtered = allRecommendations.filter((item) => (category === 'all' || item.category === category) && (source === 'all' || item.source === source) && matchesSearch(item, query, language))
    return filtered.sort((left, right) => sort === 'newest'
      ? Date.parse(right.createdAt ?? '') - Date.parse(left.createdAt ?? '')
      : localizedRecommendation(left, language).title.localeCompare(localizedRecommendation(right, language).title, LANGUAGE_META[language].locale))
  }, [allRecommendations, category, source, query, sort, language])
  const hasRecommendations = allRecommendations.length > 0
  const filtersActive = category !== 'all' || source !== 'all' || Boolean(query.trim())
  const visibleCategoryCounts = useMemo(() => filteredRecommendations.reduce<Partial<Record<ActionRecommendationCategory, number>>>((counts, recommendation) => {
    counts[recommendation.category] = (counts[recommendation.category] ?? 0) + 1
    return counts
  }, {}), [filteredRecommendations])
  const visibleSources = [...new Set(filteredRecommendations.map((item) => item.source))]
  const evidenceCount = filteredRecommendations.filter(hasEvidence).length
  const categoryLabels = categoryLabelsFor(language)
  const filterSummaryParts = [
    category !== 'all' ? categoryLabels[category] : null,
    source !== 'all' ? sourceName(source, t) : null,
    query.trim() ? `"${query.trim().length > 16 ? `${query.trim().slice(0, 16)}…` : query.trim()}"` : null,
  ].filter(Boolean)

  function resetFilters() { setCategory('all'); setSource('all'); setQuery('') }
  function retryRequest() { setRequest(null); setRetry((value) => value + 1) }
  const closeDrawer = useCallback(() => { setSelected(null) }, [])
  function openEvidence(recommendation: ActionRecommendation) { setSelected(recommendation) }

  return <div className="page-content action-center-page" data-loading={loadState === 'loading'}>
    <header className="page-heading action-page-heading reveal reveal-0"><div><h1>{t('actionCenter.title')}</h1><p>{t('actionCenter.description')}</p></div></header>

    {loadState === 'loading' && <PageSkeleton variant="actions" />}
    {loadState === 'unavailable' && <StateBlock kind="unavailable" title={t('actionCenter.unavailable')} detail={request?.message || t('actionCenter.unavailable.detail')} />}
    {loadState === 'error' && <StateBlock kind="error" title={t('actionCenter.error')} detail={request?.message || t('actionCenter.error.detail')} action={<button className="button button-secondary" type="button" onClick={retryRequest}><RotateCw size={15}/>{t('actionCenter.retry')}</button>} />}
    <section className="action-summary-grid" aria-label={t('actionCenter.summary')}>
      <article className="action-summary-card action-summary-total"><span>{t('actionCenter.total')}</span><strong>{hasRecommendations ? <CountUp value={filteredRecommendations.length} /> : '—'}</strong><small>{hasRecommendations ? t('actionCenter.total.small', { count: filteredRecommendations.length, total: allRecommendations.length }) : t('actionCenter.total.empty')}</small></article>
      <article className="action-summary-card action-summary-categories"><span>{t('actionCenter.categories')}</span>{Object.entries(visibleCategoryCounts).length ? <div className="action-summary-tags">{Object.entries(visibleCategoryCounts).map(([key, count]) => <span className={`action-category-tag action-category-${key}`} key={key}>{categoryLabels[key as ActionRecommendationCategory]} <b>{count}</b></span>)}</div> : <strong>{loadState === 'success' ? t('actionCenter.categories.empty') : t('actionCenter.categories.waiting')}</strong>}<small>{t('actionCenter.categories.small')}</small></article>
      <article className="action-summary-card action-summary-sources"><span>{t('actionCenter.sources')}</span><strong>{visibleSources.length ? visibleSources.map((source) => sourceName(source, t)).join(' · ') : loadState === 'success' ? t('actionCenter.sources.unavailable') : t('actionCenter.sources.waiting')}</strong><small>{(snapshot?.sourceLabelCode || snapshot?.sourceLabel) ? resolveBackendLocalizedText({ code: snapshot?.sourceLabelCode, legacyText: snapshot?.sourceLabel, domain: 'source', language }) : t('actionCenter.sources.small')}</small></article>
      <article className="action-summary-card action-summary-evidence"><span>{t('actionCenter.evidence')}</span><strong>{hasRecommendations ? t('actionCenter.evidence.count', { count: evidenceCount, total: filteredRecommendations.length }) : loadState === 'success' ? t('actionCenter.sources.unavailable') : t('actionCenter.evidence.waiting')}</strong><small>{snapshot?.dataStatus === 'partial' ? t('actionCenter.evidence.partial') : snapshot?.dataStatus === 'unavailable' ? t('actionCenter.evidence.unavailable') : t('actionCenter.evidence.small')}</small></article>
    </section>

    <section className="action-controls panel reveal reveal-1" aria-label={t('actionCenter.filters')}>
      <div className="action-controls-heading"><div><SlidersHorizontal size={16} aria-hidden="true"/><h2>{t('actionCenter.filters.heading')}</h2></div><button className="mobile-filter-toggle action-filter-toggle" type="button" onClick={() => setMobileFiltersOpen((open) => !open)} aria-expanded={mobileFiltersOpen} aria-label={t('actionCenter.filters')}><SlidersHorizontal size={16} aria-hidden="true" /><span>{t('filter.toggle')}</span>{filterSummaryParts.length > 0 && <span className="mobile-filter-toggle__summary">{filterSummaryParts.join(' · ')}</span>}</button>{filtersActive && <span className="action-filter-active">{t('actionCenter.filters.active')}</span>}</div>
      <div className={`action-filter-body${mobileFiltersOpen ? ' is-open' : ''}`}>
      <div className="action-filter-panel-head"><span>{t('actionCenter.filters.heading')}</span><button type="button" className="action-filter-close" onClick={() => setMobileFiltersOpen(false)} aria-label={t('filter.close')}><X size={16} aria-hidden="true" /></button></div>
      <div className="action-filter-grid">
        <label>{t('actionCenter.filters.category')}<Select aria-label={t('actionCenter.filters.category.aria')} value={category} onChange={(value) => setCategory(value as CategoryFilter)} disabled={!hasRecommendations}><option value="all">{t('actionCenter.filters.allCategories')}</option>{Object.entries(categoryLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></label>
        <label>{t('actionCenter.filters.source')}<Select aria-label={t('actionCenter.filters.source.aria')} value={source} onChange={(value) => setSource(value as SourceFilter)} disabled={!hasRecommendations}><option value="all">{t('actionCenter.filters.allSources')}</option><option value="rfm">{t('actionCenter.filters.source.rfm')}</option><option value="cluster">{t('actionCenter.filters.source.cluster')}</option><option value="product">{t('actionCenter.filters.source.product')}</option></Select></label>
        <label>{t('actionCenter.filters.search')}<input aria-label={t('actionCenter.filters.search.aria')} type="search" placeholder={t('actionCenter.filters.search.placeholder')} value={query} onChange={(event) => setQuery(event.target.value)} disabled={!hasRecommendations}/></label>
        <label>{t('actionCenter.filters.sort')}<Select aria-label={t('actionCenter.filters.sort.aria')} value={sort} onChange={(value) => setSort(value as 'title' | 'newest')} disabled={!hasRecommendations}><option value="title">{t('actionCenter.filters.sort.title')}</option><option value="newest" disabled={!newestAvailable}>{t('actionCenter.filters.sort.newest')}</option></Select></label>
      </div>
      <div className="action-filter-footer"><span>{filtersActive ? t('actionCenter.filters.results', { count: filteredRecommendations.length }) : hasRecommendations ? t('actionCenter.filters.available', { count: allRecommendations.length }) : t('actionCenter.filters.waiting')}</span><button type="button" className="text-button" onClick={resetFilters} disabled={!filtersActive}>{t('actionCenter.filters.reset')}</button></div></div>
    </section>

    {loadState === 'success' && !hasRecommendations && <StateBlock kind="empty" title={t('actionCenter.empty')} detail={t('actionCenter.empty.detail')} />}
    {loadState === 'success' && hasRecommendations && filteredRecommendations.length === 0 && <section className="action-empty-state" role="status"><span className="action-empty-icon" aria-hidden="true">⌕</span><div><h2>{t('actionCenter.noMatch')}</h2><p>{t('actionCenter.noMatch.detail')}</p><button type="button" className="text-button" onClick={resetFilters}>{t('actionCenter.filters.reset')}</button></div></section>}
    {loadState === 'success' && filteredRecommendations.length > 0 && <section className="action-recommendation-grid reveal reveal-3" aria-label={t('actionCenter.recommendations')}>{filteredRecommendations.map((recommendation) => <RecommendationCard key={recommendation.id} recommendation={recommendation} snapshot={snapshot!} onViewEvidence={() => openEvidence(recommendation)}/>)}</section>}
    {selected && snapshot && <RecommendationEvidenceDrawer recommendation={selected} snapshot={snapshot} onClose={closeDrawer}/>}
  </div>
}
