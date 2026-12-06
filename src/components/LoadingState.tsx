import { useLanguage } from '../contexts/useLanguage'

export function LoadingState() {
  const { t } = useLanguage()
  return (
    <div className="loading-dashboard" aria-label={t('common.loadingDashboard')} role="status">
      <span className="sr-only">{t('common.loadingData')}</span>
      <div className="skeleton skeleton-kpi" />
      <div className="skeleton skeleton-chart" />
      <div className="skeleton skeleton-panel" />
    </div>
  )
}
