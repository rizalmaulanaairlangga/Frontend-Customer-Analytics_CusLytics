import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useLanguage } from '../contexts/useLanguage'

function ErrorFallback() {
  const { t } = useLanguage()
  return <main className="app-error-fallback" role="alert"><h1>{t('common.errorTitle')}</h1><p>{t('common.errorDetail')}</p><button className="button button-secondary" type="button" onClick={() => window.location.reload()}>{t('common.reload')}</button></main>
}

interface Props { children: ReactNode }
interface State { failed: boolean }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('Frontend runtime error', error, info.componentStack)
  }

  render() {
    if (this.state.failed) return <ErrorFallback />
    return this.props.children
  }
}
