import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/useLanguage'

export function ModulePlaceholderPage({ title }: { title: string }) {
  const { t } = useLanguage()
  return (
    <section className="placeholder-page">

      <h1>{title}</h1>
      <p>{t('placeholder.unavailable')}</p>
      <div className="placeholder-detail"><span className="placeholder-mark" aria-hidden="true">A�A�A�</span><div><strong>{t('placeholder.navReady')}</strong><p>{t('placeholder.nextVersion')}</p></div></div>
      <Link className="button button-secondary" to="/">{t('placeholder.backToSummary')}</Link>
    </section>
  )
}
