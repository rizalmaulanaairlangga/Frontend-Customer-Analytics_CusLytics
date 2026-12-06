import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { DashboardSnapshot } from '../../types/analytics'
import { formatNumber } from '../../utils/format'
import { InfoTip } from '../InfoTip'
import { CountUp } from '../ui/CountUp'
import { useLanguage } from '../../contexts/useLanguage'
import { translateBackendText } from '../../i18n'

interface CustomerSummaryProps { summary: DashboardSnapshot['customerSummary'] }

export function CustomerSummary({ summary }: CustomerSummaryProps) {
  const { t, locale, language } = useLanguage()
  const rfmLabel = summary.rfmStatus === 'available' ? t('dashboard.rfmAvailable') : summary.rfmStatus === 'pending' ? t('dashboard.rfmWaiting') : t('common.unavailable')
  return (
    <section className="panel customer-panel" aria-labelledby="customer-title">
      <div className="panel-heading">
        <div><h2 id="customer-title">{t('dashboard.customerSummaryTitle')}</h2></div>
      </div>
      <div className="customer-count">
        <strong>{summary.identifiedCustomers === null ? <span aria-label={t('dashboard.customerCountUnavailable')}>—</span> : <CountUp value={summary.identifiedCustomers} format={(value) => formatNumber(value, { maximumFractionDigits: 0 }, locale)} />}</strong>
        <span>{t('dashboard.identifiedCustomersLower')}</span>
      </div>
      <div className="rfm-status-row"><span>{t('dashboard.rfmAnalytics')}</span><strong>{rfmLabel}</strong></div>
      {summary.rfmMessage && <InfoTip label={t('dashboard.rfmInfoLabel')}>{translateBackendText(summary.rfmMessage, language)}</InfoTip>}
      <Link className="text-link" to="/customers">{t('dashboard.customerAnalyticsLink')} <ArrowUpRight size={13} aria-hidden="true" /></Link>
    </section>
  )
}
