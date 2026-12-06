import { useMemo, useState } from 'react'
import type { ProductRank } from '../../types/analytics'
import { formatCurrency, formatNumber } from '../../utils/format'
import { BarFill } from '../ui/BarFill'
import { Select } from '../ui/Select'
import { getItemColor } from '../../constants/metricColors'
import { useLanguage } from '../../contexts/useLanguage'

interface ProductPerformanceProps { products: ProductRank[]; currencyCode?: string }
type RankMetric = 'salesValue' | 'unitsSold'

export function ProductPerformance({ products, currencyCode }: ProductPerformanceProps) {
  const { t, locale } = useLanguage()
  const [metric, setMetric] = useState<RankMetric>('salesValue')
  const ranked = useMemo(() => [...products].sort((a, b) => b[metric] - a[metric]), [products, metric])
  const max = Math.max(1, ...ranked.map((item) => item[metric]))
  const formatted = (value: number) => currencyCode && metric === 'salesValue'
    ? formatCurrency(value, currencyCode, 0, locale)
    : formatNumber(value, { maximumFractionDigits: 0 }, locale)

  return (
    <section className="panel product-panel" aria-labelledby="product-title">
      <div className="panel-heading">
        <div><h2 id="product-title">{t('dashboard.productPerfTitle')}</h2></div>
        <label className="compact-select"><span className="sr-only">{t('dashboard.sortProductsAria')}</span>
          <Select value={metric} onChange={(value) => setMetric(value as RankMetric)}>
            <option value="salesValue">{t('sales.kpiSalesValue')}</option>
            <option value="unitsSold">{t('sales.kpiUnits')}</option>
          </Select>
        </label>
      </div>
      {ranked.length === 0 ? <p className="inline-empty">{t('dashboard.noProducts')}</p> : (
        <ol className="product-ranks bar-rank-list">
          {ranked.slice(0, 5).map((product, index) => {
            const value = product[metric]
            return (
              <li className="product-rank bar-rank-item" key={product.productId} title={`${product.description}: ${formatted(value)}`}>
                <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                <div className="rank-content">
                  <div className="rank-label"><span title={product.description}>{product.description}</span><strong>{formatted(value)}</strong></div>
                  <div className="rank-meter" role="meter" aria-label={`${product.description}: ${formatted(value)}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
                    <BarFill key={`${metric}-${ranked.map((item) => `${item.productId}:${item[metric]}`).join('|')}-${product.productId}`} color={getItemColor(product.productId)} itemId={product.productId} metricKey={metric} ratio={value / max} index={index} />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
