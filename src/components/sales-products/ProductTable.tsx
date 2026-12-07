import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { ProductRank } from '../../types/analytics'
import { formatCurrency, formatNumber as formatNumericValue } from '../../utils/format'
import { Select } from '../ui/Select'
import { getItemColor } from '../../constants/metricColors'
import { useLanguage } from '../../contexts/useLanguage'

type SortKey = 'unitsSold' | 'salesValue' | 'uniqueInvoices'

function formatNumber(value: number | null | undefined, locale: string, currencyCode?: string): string {
  if (value === undefined || value === null) return '—'
  return currencyCode
    ? formatCurrency(value, currencyCode, 2, locale)
    : formatNumericValue(value, { maximumFractionDigits: 2 }, locale)
}

export function ProductTable({ products, currencyCode, selectedId, onClearSelection }: {
  products: ProductRank[]; currencyCode?: string; selectedId: string | null; onClearSelection: () => void
}) {
  const { t, locale } = useLanguage()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('salesValue')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    if (!filterOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFilterOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [filterOpen])
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale)
    const rows = products.filter((product) => (!selectedId || product.productId === selectedId) && (!normalized || `${product.productId} ${product.description}`.toLocaleLowerCase(locale).includes(normalized)))
    return rows.sort((a, b) => (b[sort] ?? Number.NEGATIVE_INFINITY) - (a[sort] ?? Number.NEGATIVE_INFINITY))
  }, [locale, products, query, selectedId, sort])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const start = filtered.length ? (currentPage - 1) * pageSize + 1 : 0
  const end = Math.min(currentPage * pageSize, filtered.length)
  const sortLabels: Record<SortKey, string> = {
    salesValue: t('sales.kpiSalesValue'),
    unitsSold: t('sales.colTotalUnits'),
    uniqueInvoices: t('sales.kpiInvoices'),
  }
  const trimmedQuery = query.trim()
  const filterSummary = [trimmedQuery ? `"${trimmedQuery.length > 16 ? `${trimmedQuery.slice(0, 16)}…` : trimmedQuery}"` : null, sortLabels[sort]].filter(Boolean).join(' · ')

  return (
    <section className="panel products-table-panel" aria-labelledby="products-table-title">
      <div className="panel-heading products-table-heading">
        <div><h2 id="products-table-title">{t('sales.productTableTitle')}</h2></div>
        {selectedId && <button className="button button-secondary clear-product-selection" type="button" onClick={onClearSelection}><X size={14} aria-hidden="true" /> {t('sales.showAllProducts')}</button>}
      </div>
      {selectedId && <p className="selected-product-note" role="status">{t('sales.selectedProduct', { id: selectedId })}</p>}
      <button className="mobile-filter-toggle" type="button" onClick={() => setFilterOpen((open) => !open)} aria-expanded={filterOpen} aria-label={t('sales.searchProducts')}>
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>{t('filter.toggle')}</span>
        <span className="mobile-filter-toggle__summary">{filterSummary}</span>
      </button>
      {filterOpen && <div className="mobile-filter-backdrop" aria-hidden="true" onClick={() => setFilterOpen(false)} />}
      <div className={`product-table-tools${filterOpen ? ' is-open' : ''}`}>
        <label className="product-search"><Search size={15} aria-hidden="true" /><span className="sr-only">{t('sales.searchProducts')}</span><input type="search" role="searchbox" aria-label={t('sales.searchProducts')} placeholder={t('sales.searchProductsPlaceholder')} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} /></label>
        <label className="compact-select table-select"><span>{t('sales.sortLabel')}</span><Select aria-label={t('dashboard.sortProductsAria')} value={sort} onChange={(value) => { setSort(value as SortKey); setPage(1) }}><option value="salesValue">{t('sales.kpiSalesValue')}</option><option value="unitsSold">{t('sales.colTotalUnits')}</option><option value="uniqueInvoices">{t('sales.kpiInvoices')}</option></Select></label>
        <label className="compact-select table-select page-size-select"><span>{t('sales.rowsLabel')}</span><Select aria-label={t('sales.rowsPerPageAria')} value={String(pageSize)} onChange={(value) => { setPageSize(Number(value)); setPage(1) }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option></Select></label>
      </div>
      <div className="product-table-scroll">
        <table className="product-table">
          <colgroup>
            <col className="product-col-code" />
            <col className="product-col-description" />
            <col className="product-col-units" />
            <col className="product-col-sales" />
            <col className="product-col-invoices" />
          </colgroup>
          <thead><tr><th scope="col">StockCode</th><th scope="col">{t('sales.colDescription')}</th><th scope="col">{t('sales.colTotalUnits')}</th><th scope="col">{t('sales.kpiSalesValue')}</th><th scope="col">{t('sales.kpiInvoices')}</th></tr></thead>
          <tbody>
            {visible.map((product) => <tr key={product.productId}>
              <th scope="row" data-label="StockCode"><span className="item-color-dot" style={{ backgroundColor: getItemColor(product.productId) }} aria-hidden="true" />{product.productId}</th><td data-label={t('sales.colDescription')} className="product-description-cell">{product.description}</td>
              <td data-label={t('sales.colTotalUnits')}>{formatNumber(product.unitsSold, locale)}</td><td data-label={t('sales.kpiSalesValue')}>{formatNumber(product.salesValue, locale, currencyCode)}</td><td data-label={t('sales.kpiInvoices')}>{formatNumber(product.uniqueInvoices, locale)}</td>
            </tr>)}
            {!visible.length && <tr><td className="product-table-empty" colSpan={5}>{filtered.length ? t('sales.noProductsOnPage') : query || selectedId ? t('sales.noMatchingProducts') : t('sales.noProductData')}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="product-table-footer"><span>{t('sales.showingProducts', { start, end, total: filtered.length })}</span><div className="pagination-controls"><button className="button button-secondary" type="button" disabled={currentPage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>{t('sales.prevPage')}</button><span aria-live="polite">{t('sales.pageOf', { current: currentPage, total: pageCount })}</span><button className="button button-secondary" type="button" disabled={currentPage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>{t('sales.nextPage')}</button></div></div>
    </section>
  )
}
