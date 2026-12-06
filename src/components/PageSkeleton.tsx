import { Skeleton } from './Skeleton'
import { useLanguage } from '../contexts/useLanguage'

export type PageSkeletonVariant = 'overview' | 'sales' | 'customers' | 'quality' | 'ml' | 'evaluation' | 'actions' | 'reports'

const count = (length: number) => Array.from({ length }, (_, index) => index)
const barRows = (rows: number) => <div className="page-skeleton-bars">{count(rows).map((index) => <div className="page-skeleton-bar-row" key={index}><Skeleton className="ps-label"/><Skeleton className="ps-bar"/><Skeleton className="ps-value"/></div>)}</div>
const card = (className = '') => <div className={`page-skeleton-card ${className}`.trim()} aria-hidden="true"><Skeleton className="ps-heading"/><Skeleton className="ps-copy"/><Skeleton className="ps-content"/></div>
const customerKpiSkeleton = (index: number) => <article className="customer-kpi customer-profile" key={index} aria-hidden="true"><div className="customer-kpi-heading"><span className="customer-kpi-icon"><Skeleton className="ps-customer-icon"/></span><Skeleton className="ps-customer-kpi-label"/><Skeleton className="ps-customer-info"/></div><Skeleton className="ps-customer-kpi-value"/></article>
const customerDefinitionSkeleton = (metric: string) => <article className={`rfm-definition rfm-${metric}`} key={metric} aria-hidden="true"><Skeleton className="ps-customer-definition-label"/><div className="ps-customer-definition-copy"><Skeleton/><Skeleton/></div><Skeleton className="ps-customer-definition-note"/></article>
const customerChartSkeleton = (kind: 'distribution' | 'comparison') => <section className="panel customer-chart-panel" key={kind} aria-hidden="true"><div className="panel-heading"><Skeleton className="ps-customer-chart-title"/>{kind === 'distribution' && <Skeleton className="ps-customer-chart-control"/>}</div><Skeleton className="ps-customer-chart-subtitle"/><div className="customer-chart"><Skeleton className="ps-customer-chart-plot"/></div></section>
const customersSkeleton = () => <>
  <section className="customer-kpi-grid" aria-hidden="true">{count(4).map(customerKpiSkeleton)}</section>
  <section className="customer-explorer" aria-hidden="true">
    <div className="customer-section-heading"><Skeleton className="ps-customer-explorer-title"/><Skeleton className="ps-customer-explorer-subtitle"/></div>
    <div className="rfm-definition-grid">{['recency', 'frequency', 'monetary'].map(customerDefinitionSkeleton)}</div>
    <div className="customer-chart-grid">{customerChartSkeleton('distribution')}{customerChartSkeleton('comparison')}</div>
  </section>
  <section className="cluster-notice" aria-hidden="true"><Skeleton className="ps-customer-cluster-icon"/><div className="ps-customer-cluster-copy"><Skeleton/><Skeleton/></div><Skeleton className="ps-customer-cluster-link"/></section>
  <section className="panel customer-directory" aria-hidden="true">
    <div className="panel-heading"><Skeleton className="ps-customer-directory-title"/><Skeleton className="ps-customer-directory-action"/></div>
    <Skeleton className="ps-customer-directory-subtitle"/>
    <div className="customer-table-tools"><Skeleton className="ps-customer-search"/><Skeleton className="ps-customer-filter"/><Skeleton className="ps-customer-page-size"/></div>
    <div className="customer-table-scroll"><table className="customer-table"><colgroup><col className="customer-col-id"/><col className="customer-col-recency"/><col className="customer-col-frequency"/><col className="customer-col-monetary"/><col className="customer-col-cluster"/><col className="customer-col-profile"/></colgroup><thead><tr>{count(6).map((index) => <th key={index}><Skeleton className="ps-customer-table-heading"/></th>)}</tr></thead><tbody>{count(6).map((row) => <tr key={row}>{count(6).map((column) => <td key={column}><Skeleton className="ps-customer-table-cell"/></td>)}</tr>)}</tbody></table></div>
    <div className="customer-table-footer"><Skeleton className="ps-customer-footer-copy"/><Skeleton className="ps-customer-footer-controls"/></div>
  </section>
</>

export function PageSkeleton({ variant, showHeader = false }: { variant: PageSkeletonVariant; showHeader?: boolean }) {
  const { t } = useLanguage()
  return <div className={`page-skeleton page-skeleton-${variant}`} aria-busy="true" role="status" aria-label={t('common.loadingContent')}>
    {showHeader && <><div className="page-skeleton-header"><Skeleton className="ps-title"/><Skeleton className="ps-subtitle"/></div><div className="page-skeleton-filters">{count(3).map((index) => <Skeleton className="ps-control" key={index}/>)}</div></>}
    {variant === 'overview' && <><div className="page-skeleton-kpis">{count(4).map(() => card('ps-kpi'))}</div>{card('ps-chart')}<div className="page-skeleton-columns">{card()}<div className="page-skeleton-card"><Skeleton className="ps-heading"/>{barRows(5)}</div></div></>}
    {variant === 'sales' && <><div className="page-skeleton-kpis">{count(4).map(() => card('ps-kpi'))}</div><div className="page-skeleton-columns">{card('ps-chart')}{card('ps-chart')}</div><div className="page-skeleton-columns"><div className="page-skeleton-card"><Skeleton className="ps-heading"/>{barRows(5)}</div>{card('ps-chart')}</div><div className="page-skeleton-card"><Skeleton className="ps-heading"/><div className="ps-table"><Skeleton className="ps-table-head"/>{count(8).map((index) => <Skeleton className="ps-table-row" key={index}/>)}</div></div>{card()}</>}
    {variant === 'customers' && customersSkeleton()}
    {variant === 'quality' && <><div className="page-skeleton-kpis">{count(4).map(() => card('ps-kpi'))}</div><div className="page-skeleton-card"><Skeleton className="ps-heading"/>{count(8).map((index) => <Skeleton className="ps-table-row" key={index}/>)}</div><div className="page-skeleton-insights">{count(8).map(() => card())}</div>{card()}</>}
    {variant === 'ml' && <><div className="page-skeleton-kpis">{count(3).map(() => card('ps-kpi'))}</div><div className="page-skeleton-columns">{card()}{card()}</div><div className="page-skeleton-card"><Skeleton className="ps-heading"/><Skeleton className="ps-table-head"/>{count(6).map((index) => <Skeleton className="ps-table-row" key={index}/>)}</div></>}
    {variant === 'evaluation' && <><div className="page-skeleton-filters"><Skeleton className="ps-heading"/><Skeleton className="ps-control"/></div><div className="page-skeleton-kpis">{count(4).map(() => card('ps-kpi'))}</div><div className="page-skeleton-columns">{card('ps-chart')}{card('ps-chart')}</div><div className="page-skeleton-card"><Skeleton className="ps-heading"/><Skeleton className="ps-table-head"/>{count(5).map((index) => <Skeleton className="ps-table-row" key={index}/>)}</div></>}
    {variant === 'actions' && <><div className="page-skeleton-filters">{count(4).map((index) => <Skeleton className="ps-control" key={index}/>)}</div><div className="page-skeleton-columns">{card()}{card()}</div>{count(3).map(() => card('ps-row-card'))}</>}
    {variant === 'reports' && <><div className="page-skeleton-reports">{count(4).map(() => card())}</div><div className="page-skeleton-columns">{card()}{card('ps-chart')}</div></>}
  </div>
}
