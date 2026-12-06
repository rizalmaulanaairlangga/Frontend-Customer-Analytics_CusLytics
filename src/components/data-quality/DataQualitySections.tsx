import { useId, useMemo, useState, type CSSProperties } from 'react'
import { AlertTriangle, BarChart3, Check, ChevronDown, ChevronUp, CircleHelp, FileWarning, Info, Rows3, Search, ShieldAlert, ShieldCheck, Tags } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ConceptualColumn, DataQualitySnapshot, QualityCategory, QualityColumn, QualityIndicatorId, RuleStatus, ValidationStatus } from '../../types/dataQuality'
import { formatNumber } from '../../utils/format'
import { StateBlock } from '../StateBlock'
import { CountUp } from '../ui/CountUp'
import { useLanguage } from '../../contexts/useLanguage'
import { translateBackendText, type Language, type Translator } from '../../i18n'

interface DataQualitySectionsProps { snapshot: DataQualitySnapshot | null }

const indicatorMeta: Array<{ id: QualityIndicatorId; category: QualityCategory }> = [
  { id: 'missing_values', category: 'missing' },
  { id: 'duplicate_rows', category: 'duplicate' },
  { id: 'cancellation_invoices', category: 'anomaly' },
  { id: 'negative_quantity', category: 'anomaly' },
  { id: 'nonpositive_price', category: 'anomaly' },
  { id: 'invalid_dates', category: 'anomaly' },
  { id: 'missing_customer_id', category: 'identity' },
  { id: 'missing_product_id', category: 'identity' },
]

const categoryColors: Record<QualityCategory, string> = {
  missing: 'var(--series-3)', duplicate: 'var(--series-2)', anomaly: 'var(--series-4)', identity: 'var(--series-1)',
}

function chartMotionAllowed() {
  return typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const conceptualColumnNames: ConceptualColumn[] = [
  'Invoice', 'StockCode', 'Description', 'Quantity', 'InvoiceDate', 'Price', 'Customer ID', 'Country',
]

const pendingRuleIds = ['cancellations', 'returns', 'prices', 'dates', 'duplicates'] as const

function numberText(value: number | null | undefined, locale: string): string {
  return value === null || value === undefined ? '—' : formatNumber(value, undefined, locale)
}

function validationText(status: ValidationStatus | undefined, t: Translator): string {
  if (!status || status === 'pending') return t('dataQuality.validation.pending')
  if (status === 'passed') return t('dataQuality.validation.passed')
  if (status === 'warning') return t('dataQuality.validation.warning')
  return t('dataQuality.validation.failed')
}

function ruleText(status: RuleStatus | undefined, t: Translator): string {
  if (!status || status === 'pending') return t('dataQuality.ruleStatus.pending')
  if (status === 'planned') return t('dataQuality.ruleStatus.planned')
  if (status === 'configured') return t('dataQuality.ruleStatus.configured')
  return t('dataQuality.ruleStatus.executed')
}

function ColumnDetails({ column, t, language }: { column: QualityColumn; t: Translator; language: Language }) {
  const idNote = column.conceptualName === 'Invoice' || column.conceptualName === 'StockCode'
    ? t('dataQuality.preserveIdNote')
    : undefined
  const rawDetail = column.details ?? column.note
  const detailText = rawDetail ? translateBackendText(rawDetail, language) : t('dataQuality.noColumnDetails')
  return <div className="quality-disclosure-body"><p>{detailText}</p>{idNote && <p>{idNote}</p>}</div>
}

export function DataQualitySections({ snapshot }: DataQualitySectionsProps) {
  const { t, locale, language } = useLanguage()
  const [columnSearch, setColumnSearch] = useState('')
  const [expandedColumn, setExpandedColumn] = useState<string | null>(null)
  const [expandedIndicators, setExpandedIndicators] = useState<QualityIndicatorId[]>([])
  const [expandedRule, setExpandedRule] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<QualityCategory | null>(null)
  const [hoveredCategory, setHoveredCategory] = useState<QualityCategory | null>(null)

  const columns = useMemo<QualityColumn[]>(() => snapshot?.columns ?? conceptualColumnNames.map((name) => ({
    sourceName: null,
    conceptualName: name,
    role: t(`dataQuality.conceptRole.${name}`),
    validationStatus: 'pending',
  })), [snapshot, t])
  const visibleColumns = useMemo(() => {
    const query = columnSearch.trim().toLocaleLowerCase(locale)
    return columns.filter((column) => {
      const translatedRole = translateBackendText(column.role, language)
      const translatedType = column.detectedType ? translateBackendText(column.detectedType, language) : ''
      return `${column.conceptualName ?? ''} ${column.sourceName ?? ''} ${column.role} ${translatedRole} ${translatedType}`.toLocaleLowerCase(locale).includes(query)
    })
  }, [columnSearch, columns, language, locale])
  const rules = useMemo(() => snapshot?.cleaningAudit.rules ?? pendingRuleIds.map((id) => ({
    id,
    topic: t(`dataQuality.pendingRule.${id}.topic`),
    description: t(`dataQuality.pendingRule.${id}.desc`),
    impact: t('dataQuality.ruleDefaultImpact'),
    affectedRows: null,
    status: 'pending' as const,
  })), [snapshot, t])
  const categories = useMemo(() => (snapshot?.findingCategories ?? []).map((item) => ({
    ...item,
    label: translateBackendText(item.label, language),
    detail: item.detail ? translateBackendText(item.detail, language) : item.detail,
  })), [snapshot, language])
  const selectedFinding = categories.find((item) => item.category === selectedCategory)

  function toggle<T extends string>(current: T | null, value: T, set: (next: T | null) => void) {
    set(current === value ? null : value)
  }

  function toggleIndicator(id: QualityIndicatorId) {
    setExpandedIndicators((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  if (!snapshot) return <StateBlock kind="unavailable" title={t('dataQuality.unavailableTitle')} detail={t('dataQuality.unavailableDetail')} />

  return (
    <>
      <section className="quality-section" aria-labelledby="columns-title">
        <div className="quality-section-heading">
          <div><h2 id="columns-title">{t('dataQuality.columnsTitle')}</h2><p>{t('dataQuality.columnsDescription')}</p></div>
          <label className="column-search"><Search size={16} aria-hidden="true" /><span className="sr-only">{t('dataQuality.searchColumns')}</span><input type="search" aria-label={t('dataQuality.searchColumns')} placeholder={t('dataQuality.searchColumns')} value={columnSearch} onChange={(event) => setColumnSearch(event.target.value)} /></label>
        </div>
        {!snapshot && <p className="quality-inline-note"><Info size={15} aria-hidden="true" /> {t('dataQuality.conceptualOnlyNote')}</p>}
        <div className="quality-table-wrap" role="region" aria-label={t('dataQuality.columnsTableAria')} tabIndex={0}>
          <table className="quality-table">
            <colgroup>
              <col className="quality-col-conceptual" />
              <col className="quality-col-source" />
              <col className="quality-col-type" />
              <col className="quality-col-role" />
              <col className="quality-col-validation" />
              <col className="quality-col-action" />
            </colgroup>
            <thead><tr><th scope="col">{t('dataQuality.colConceptual')}</th><th scope="col">{t('dataQuality.colSource')}</th><th scope="col">{t('dataQuality.colType')}</th><th scope="col">{t('dataQuality.colRole')}</th><th scope="col">{t('dataQuality.colValidation')}</th><th scope="col" className="quality-col-action-head">{t('dataQuality.colAction')}</th></tr></thead>
            <tbody>
              {visibleColumns.map((column) => {
                const key = `${column.conceptualName ?? 'unmapped'}:${column.sourceName ?? 'no-source-name'}`
                const expanded = expandedColumn === key
                return <FragmentRow key={key} column={column} expanded={expanded} onToggle={() => toggle(expandedColumn, key, setExpandedColumn)} t={t} language={language} />
              })}
              {visibleColumns.length === 0 && <tr><td className="quality-table-empty" colSpan={6}>{t('dataQuality.noMatchingColumns')}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="quality-section" aria-labelledby="insights-title">
        <div className="quality-section-heading">
          <div><h2 id="insights-title">{t('dataQuality.insightsTitle')}</h2><p>{t('dataQuality.insightsDescription')}</p></div>
          {snapshot.source !== 'api' && <span className="quality-section-tag"><CircleHelp size={14} aria-hidden="true" /> {t('dataQuality.insightsSourceUnavailable')}</span>}
        </div>
        <div className="quality-insight-grid">
          {indicatorMeta.map((indicator) => {
            const item = snapshot?.indicators[indicator.id]
            const expanded = expandedIndicators.includes(indicator.id)
            const Icon = indicator.category === 'missing' ? FileWarning : indicator.category === 'duplicate' ? Rows3 : indicator.category === 'anomaly' ? AlertTriangle : Tags
            const label = t(`dataQuality.indicator.${indicator.id}.label`)
            const description = t(`dataQuality.indicator.${indicator.id}.desc`)
            const details = item?.details ? translateBackendText(item.details, language) : t('dataQuality.noIndicatorDetails')
            return <article key={indicator.id} className={`quality-insight-card quality-category-${indicator.category}${expanded ? ' is-expanded' : ''}`}>
              <div className="quality-insight-top"><span className="quality-insight-icon"><Icon size={17} aria-hidden="true" /></span><span className="quality-category-name">{t(`dataQuality.category.${indicator.category}`)}</span></div>
              <h3>{label}</h3>
              <strong className="quality-insight-value">{item?.count != null ? <CountUp value={item.count} format={(n) => formatNumber(n, undefined, locale)} /> : numberText(item?.count, locale)}</strong>
              <p>{description}</p>
              <button className="quality-text-action" type="button" aria-label={t(expanded ? 'dataQuality.closeDetailsAria' : 'dataQuality.viewDetailsAria', { label })} aria-expanded={expanded} aria-controls={`indicator-${indicator.id}`} onClick={() => toggleIndicator(indicator.id)}>
                <span className="quality-text-action-label" key={expanded ? 'close' : 'open'}>{t(expanded ? 'dataQuality.closeDetails' : 'dataQuality.viewDetails')}</span><ChevronDown size={15} className={expanded ? 'is-rotated' : undefined} aria-hidden="true" />
              </button>
              <div className={`quality-insight-disclosure${expanded ? ' is-open' : ''}`} id={`indicator-${indicator.id}`}><div className="quality-disclosure-body"><p>{details}</p></div></div>
            </article>
          })}
        </div>
      </section>

      <section className="quality-section" aria-labelledby="findings-chart-title">
        <div className="quality-section-heading"><div><h2 id="findings-chart-title">{t('dataQuality.findingsTitle')}</h2><p>{t('dataQuality.findingsDescription')}</p></div></div>
        {categories.length === 0 ? <div className="quality-chart-empty"><BarChart3 size={19} aria-hidden="true" /><p>{t('dataQuality.findingsEmpty')}</p><span>{t('dataQuality.findingsEmptyNote')}</span></div> : <>
          <div className="quality-chart" aria-label={t('dataQuality.findingsChartAria')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} layout="vertical" margin={{ top: 6, right: 24, left: 12, bottom: 4 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={170} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={({ active, payload }) => {
                  const entry = payload?.[0]?.payload as (typeof categories)[number] | undefined
                  return active && entry ? <div className="quality-chart-tooltip"><strong>{entry.label}</strong><span>{t('dataQuality.findingsCountSuffix', { count: numberText(entry.count, locale) })}</span><small>{entry.detail ?? t('dataQuality.findingsDefaultDetail')}</small></div> : null
                }} />
                <Bar dataKey="count" name={t('dataQuality.findingsCountLabel')} radius={[0, 5, 5, 0]} isAnimationActive={chartMotionAllowed()} animationDuration={700} animationEasing="ease-out" onClick={(entry) => {
                  if (entry && typeof entry === 'object' && 'category' in entry) setSelectedCategory(entry.category as QualityCategory)
                }}>
                  {categories.map((item) => {
                    const isHovered = hoveredCategory === item.category
                    const isDimmed = hoveredCategory !== null && !isHovered
                    return <Cell
                      key={item.category}
                      fill={categoryColors[item.category]}
                      fillOpacity={isDimmed ? 0.3 : 1}
                      stroke={isHovered ? 'var(--navy-950)' : 'none'}
                      strokeWidth={isHovered ? 1.5 : 0}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory((current) => (current === item.category ? null : current))}
                    />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="quality-chart-categories" aria-label={t('dataQuality.findingsSelectAria')}>
            {categories.map((item) => {
              const isHovered = hoveredCategory === item.category
              const isDimmed = hoveredCategory !== null && !isHovered
              return <button
                key={item.category}
                className={`quality-chart-category${isHovered ? ' is-hovered' : ''}${isDimmed ? ' is-dimmed' : ''}`}
                style={{ '--cat-accent': categoryColors[item.category] } as CSSProperties}
                type="button"
                aria-pressed={selectedCategory === item.category}
                onMouseEnter={() => setHoveredCategory(item.category)}
                onMouseLeave={() => setHoveredCategory((current) => (current === item.category ? null : current))}
                onFocus={() => setHoveredCategory(item.category)}
                onBlur={() => setHoveredCategory((current) => (current === item.category ? null : current))}
                onClick={() => toggle(selectedCategory, item.category, setSelectedCategory)}
              >
                <span style={{ background: categoryColors[item.category] }} aria-hidden="true" />{item.label}, {t('dataQuality.findingsCountSuffix', { count: numberText(item.count, locale) })}
              </button>
            })}
          </div>
          {selectedFinding && <div className="quality-chart-selected" role="status"><strong>{selectedFinding.label}</strong><span>{selectedFinding.detail ?? t('dataQuality.findingsCategoryDefaultDetail')}</span></div>}
        </>}
      </section>

      <section className="quality-section" aria-labelledby="audit-title">
        <div className="quality-section-heading"><div><h2 id="audit-title">{t('dataQuality.auditTitle')}</h2><p>{t('dataQuality.auditDescription')}</p></div></div>
        <div className="audit-summary-grid">
          <AuditSummary icon={Rows3} label={t('dataQuality.auditBefore')} value={snapshot?.cleaningAudit.rowCounts.before} locale={locale} />
          <AuditSummary icon={Check} label={t('dataQuality.auditRetained')} value={snapshot?.cleaningAudit.rowCounts.retained} locale={locale} />
          <AuditSummary icon={ShieldAlert} label={t('dataQuality.auditExcluded')} value={snapshot?.cleaningAudit.rowCounts.excluded} locale={locale} />
        </div>
        {snapshot?.cleaningAudit.exclusionReasons.length ? <ul className="exclusion-reasons">{snapshot.cleaningAudit.exclusionReasons.map((item) => <li key={item.reason}><span>{translateBackendText(item.reason, language)}</span><strong>{t('dataQuality.rowsCount', { count: numberText(item.affectedRows, locale) })}</strong></li>)}</ul> : <p className="quality-inline-note"><Info size={15} aria-hidden="true" /> {t('dataQuality.noExclusionReasons')}</p>}
        <div className="rule-list">
          {rules.map((rule) => {
            const expanded = expandedRule === rule.id
            const topic = translateBackendText(rule.topic, language)
            const description = translateBackendText(rule.description, language)
            const impact = translateBackendText(rule.impact, language)
            return <article className={`cleaning-rule${expanded ? ' is-expanded' : ''}`} key={rule.id}>
              <button className="cleaning-rule-toggle" type="button" aria-label={t(expanded ? 'dataQuality.closeRuleAria' : 'dataQuality.viewRuleAria', { topic })} aria-expanded={expanded} aria-controls={`rule-${rule.id}`} onClick={() => toggle(expandedRule, rule.id, setExpandedRule)}>
                <span className="cleaning-rule-icon"><ShieldCheck size={17} aria-hidden="true" /></span><span className="cleaning-rule-title"><strong>{topic}</strong><small>{ruleText(rule.status, t)}</small></span><span className="cleaning-rule-impact">{t('dataQuality.affectedRowsCount', { count: numberText(rule.affectedRows, locale) })}</span><ChevronDown size={17} className={expanded ? 'is-rotated' : undefined} aria-hidden="true" />
              </button>
              <div className={`cleaning-rule-disclosure${expanded ? ' is-open' : ''}`} id={`rule-${rule.id}`} aria-hidden={!expanded}><div className="quality-disclosure-body"><p>{description}</p><p>{impact}</p><span className={`rule-status rule-status-${rule.status}`}>{ruleText(rule.status, t)}</span></div></div>
            </article>
          })}
        </div>
      </section>

      <section className="quality-section validation-section" aria-labelledby="validation-title">
        <div className="quality-section-heading"><div><h2 id="validation-title">{t('dataQuality.validationTitle')}</h2><p>{t('dataQuality.validationDescription')}</p></div></div>
        {!snapshot ? <div className="validation-empty"><Info size={17} aria-hidden="true" /><div><strong>{t('dataQuality.validationWaiting')}</strong><p>{t('dataQuality.validationWaitingDetail')}</p></div></div>
          : snapshot.warnings.length === 0 ? <div className="validation-empty"><Check size={17} aria-hidden="true" /><div><strong>{t('dataQuality.noWarnings')}</strong><p>{t('dataQuality.noWarningsDetail')}</p></div></div>
            : <div className="warning-list">{snapshot.warnings.map((warning, index) => <article className="quality-warning" key={`${warning.title}-${index}`}>
              <span className="warning-mark"><AlertTriangle size={17} aria-hidden="true" /></span><div><h3>{translateBackendText(warning.title, language)}</h3><p><strong>{t('dataQuality.warningImpact')}</strong> {translateBackendText(warning.impact, language)}</p><p><strong>{t('dataQuality.warningAction')}</strong> {translateBackendText(warning.action, language)}</p>{warning.affectedRows !== undefined && <span className="warning-row-count">{t('dataQuality.affectedRowsCount', { count: numberText(warning.affectedRows, locale) })}</span>}</div>
            </article>)}</div>}
      </section>
    </>
  )
}

function FragmentRow({ column, expanded, onToggle, t, language }: { column: QualityColumn; expanded: boolean; onToggle: () => void; t: Translator; language: Language }) {
  const detailId = `column-${useId().replace(/:/g, '')}`
  const displayName = column.conceptualName ?? t('dataQuality.unmatched')
  const detectedType = column.detectedType ? translateBackendText(column.detectedType, language) : t('dataQuality.undetected')
  const role = translateBackendText(column.role, language)
  return <>
    <tr>
      <th scope="row">{displayName}</th><td>{column.sourceName ?? t('dataQuality.unmapped')}</td><td>{detectedType}</td><td>{role}</td><td><span className={`validation-pill validation-${column.validationStatus}`}><span aria-hidden="true">{column.validationStatus === 'passed' ? '✓' : column.validationStatus === 'failed' ? '!' : column.validationStatus === 'warning' ? '!' : '·'}</span>{validationText(column.validationStatus, t)}</span></td>
      <td className="quality-table-action-cell"><button className="table-detail-button" type="button" aria-label={t('dataQuality.viewColumnDetail', { name: displayName })} aria-expanded={expanded} aria-controls={detailId} onClick={onToggle}>{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button></td>
    </tr>
    <tr className={`quality-table-detail${expanded ? ' is-open' : ''}`} aria-hidden={!expanded}><td colSpan={6}><div id={detailId} className={`quality-table-disclosure${expanded ? ' is-open' : ''}`}><ColumnDetails column={column} t={t} language={language} /></div></td></tr>
  </>
}

function AuditSummary({ icon: Icon, label, value, locale }: { icon: typeof Rows3; label: string; value?: number | null; locale: string }) {
  return <article className="audit-summary-card"><span><Icon size={17} aria-hidden="true" /></span><div><small>{label}</small><strong>{value != null ? <CountUp value={value} format={(n) => formatNumber(n, undefined, locale)} /> : numberText(value, locale)}</strong></div></article>
}
