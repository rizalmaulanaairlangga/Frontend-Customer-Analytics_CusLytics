import { useMemo, useState, type CSSProperties } from 'react'
import { Search, RotateCcw } from 'lucide-react'
import type { CustomerHistoryPoint, CustomerRfmRecord, RfmMetric } from '../../types/customerAnalytics'
import { CustomerDetailDrawer } from './CustomerDetailDrawer'
import { formatCurrency, formatNumber } from '../../utils/format'
import { getItemColor } from '../../constants/metricColors'
import { Select } from '../ui/Select'
import { useLanguage } from '../../contexts/useLanguage'
import { translateBackendText } from '../../i18n'

type SortKey = 'customerId' | RfmMetric
const customerIdCollator = new Intl.Collator(undefined, { numeric: true })

function number(value: number | null, locale: string, currencyCode?: string, currency = false): string {
  if (value === null) return '—'
  try {
    return currency && currencyCode ? formatCurrency(value, currencyCode, 2, locale) : formatNumber(value, { maximumFractionDigits: 2 }, locale)
  } catch {
    return formatNumber(value, { maximumFractionDigits: 2 }, locale)
  }
}

export function CustomerDirectory({ customers, currencyCode, observationDate, analysisPeriod, onSelect, getCustomerHistory }: { customers: CustomerRfmRecord[]; currencyCode?: string; observationDate?: string; analysisPeriod?: { start: string; end: string }; onSelect?: (customer: CustomerRfmRecord) => void; getCustomerHistory?: (customerId: string, signal?: AbortSignal) => Promise<CustomerHistoryPoint[]> }) {
  const { t, locale, language } = useLanguage()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('customerId')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<CustomerRfmRecord | null>(null)
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase(locale)
    if (!normalizedQuery) return customers
    return customers.filter((customer) => customer.customerId.toLocaleLowerCase(locale).includes(normalizedQuery))
  }, [customers, locale, query])

  const profiles = useMemo(() => [...new Set(customers.map((customer) => customer.profile).filter((value): value is string => Boolean(value)))].sort(), [customers])
  const clusters = useMemo(() => [...new Set(customers.map((customer) => customer.clusterLabel).filter((value): value is string => Boolean(value)))].sort(), [customers])
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (sort === 'customerId') return customerIdCollator.compare(a.customerId, b.customerId)
      return (b[sort] ?? Number.NEGATIVE_INFINITY) - (a[sort] ?? Number.NEGATIVE_INFINITY)
    })
  }, [filtered, sort])
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const start = sorted.length ? (currentPage - 1) * pageSize + 1 : 0
  const end = Math.min(currentPage * pageSize, sorted.length)
  const visible = sorted.slice(start - 1, end)
  const reset = () => { setQuery(''); setSort('customerId'); setPageSize(10); setPage(1) }

  return (
    <section className="panel customer-directory" aria-labelledby="customer-directory-title">
      <div className="panel-heading">
        <div><h2 id="customer-directory-title">{t('customers.dirTitle')}</h2></div>
        <button className="button button-secondary" type="button" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> {t('filter.reset')}</button>
      </div>
      <p className="panel-subtitle">{t('customers.dirSubtitle')}</p>
      <div className="customer-table-tools">
        <label className="customer-search"><Search size={15} aria-hidden="true" /><span className="sr-only">{t('customers.search')}</span><input type="search" role="searchbox" aria-label={t('customers.search')} placeholder={t('customers.searchPlaceholder')} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} /></label>
        <label className="compact-select customer-table-select"><span>{t('sales.sortLabel')}</span><Select aria-label={t('customers.sortAria')} value={sort} onChange={(value) => { setSort(value as SortKey); setPage(1) }}><option value="customerId">{t('customers.colId')}</option><option value="recency">Recency</option><option value="frequency">Frequency</option><option value="monetary">Monetary</option></Select></label>
        <label className="compact-select customer-table-select customer-page-size"><span>{t('sales.rowsLabel')}</span><Select aria-label={t('sales.rowsPerPageAria')} value={String(pageSize)} onChange={(value) => { setPageSize(Number(value)); setPage(1) }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option></Select></label>
      </div>
      <div className="customer-table-scroll">
        {!currencyCode && <p className="customer-currency-note">{t('customers.currencyUnreported')}</p>}
        <table className="customer-table">
          <colgroup>
            <col className="customer-col-id" />
            <col className="customer-col-recency" />
            <col className="customer-col-frequency" />
            <col className="customer-col-monetary" />
            <col className="customer-col-cluster" />
            <col className="customer-col-profile" />
          </colgroup>
          <thead><tr><th scope="col">{t('customers.colId')}</th><th scope="col">Recency <span>{t('customers.colRecencyUnit')}</span></th><th scope="col">Frequency <span>{t('customers.colFrequencyUnit')}</span></th><th scope="col">Monetary{currencyCode && <span> ({currencyCode})</span>}</th><th scope="col">{t('customers.colCluster')}</th><th scope="col">{t('customers.colProfile')}</th></tr></thead>
          <tbody>
            {visible.map((customer) => <tr key={customer.customerId}>
              <th scope="row" data-label={t('customers.colId')}><button className="customer-row-link" type="button" aria-label={t('customers.viewDetailAria', { id: customer.customerId })} onClick={() => { onSelect?.(customer); setSelected(customer) }}>{customer.customerId}</button></th>
              <td data-label="Recency">{number(customer.recency, locale)}</td><td data-label="Frequency">{number(customer.frequency, locale)}</td><td data-label="Monetary">{number(customer.monetary, locale, currencyCode, true)}</td>
              <td data-label={t('customers.colCluster')}>{customer.clusterLabel ? <span className="data-type-chip" style={{ '--chip-color': getItemColor(customer.clusterLabel, clusters) } as CSSProperties}>{translateBackendText(customer.clusterLabel, language)}</span> : <span className="unavailable-value">{t('common.unavailable')}</span>}</td><td data-label={t('customers.colProfile')}>{customer.profile ? <span className="data-type-chip" style={{ '--chip-color': getItemColor(customer.profile, profiles) } as CSSProperties}>{translateBackendText(customer.profile, language)}</span> : <span className="unavailable-value">{t('common.unavailable')}</span>}</td>
            </tr>)}
            {!visible.length && <tr><td className="customer-table-empty" colSpan={6}>{customers.length && query ? t('customers.noMatching') : t('customers.noData')}</td></tr>}
          </tbody>
        </table>
      </div>
      {filtered.length > 0 && <div className="customer-table-footer"><span aria-live="polite">{t('customers.showingCustomers', { start, end, total: filtered.length })}</span><div className="pagination-controls"><button className="button button-secondary" type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>{t('sales.prevPage')}</button><span>{t('sales.pageOf', { current: currentPage, total: pageCount })}</span><button className="button button-secondary" type="button" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>{t('sales.nextPage')}</button></div></div>}
      {selected && <CustomerDetailDrawer customer={selected} currencyCode={currencyCode} observationDate={observationDate} analysisPeriod={analysisPeriod} getCustomerHistory={getCustomerHistory} onClose={() => setSelected(null)} />}
    </section>
  )
}
