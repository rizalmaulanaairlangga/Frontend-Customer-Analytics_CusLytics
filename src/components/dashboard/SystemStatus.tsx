import type { DashboardSnapshot } from '../../types/analytics'
import { useLanguage } from '../../contexts/useLanguage'

interface SystemStatusProps { status: DashboardSnapshot['status'] }

function StatusValue({ value, fallback }: { value?: string; fallback: string }) {
  return <span className={value ? 'system-value' : 'system-value system-muted'}>{value ?? fallback}</span>
}

export function SystemStatus({ status }: SystemStatusProps) {
  const { t } = useLanguage()
  const fallback = t('common.notReported')
  return (
    <section className="system-status" aria-labelledby="system-status-title">
      <div className="system-heading"><div><h2 id="system-status-title">{t('dashboard.systemStatusTitle')}</h2></div>
        <p>{t('dashboard.systemStatusNote')}</p></div>
      <div className="system-grid">
        <div><span>{t('dashboard.dataset')}</span><StatusValue value={status.dataset} fallback={fallback} /></div>
        <div><span>{t('dashboard.processing')}</span><StatusValue value={status.processing} fallback={fallback} /></div>
        <div><span>{t('dashboard.lastProcessed')}</span><StatusValue value={status.lastProcessedAt} fallback={fallback} /></div>
        <div><span>{t('dashboard.latestExperiment')}</span><StatusValue value={status.lastExperiment} fallback={fallback} /></div>
      </div>
    </section>
  )
}
