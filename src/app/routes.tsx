import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '../layouts/AppShell'
import { PageSkeleton } from '../components/PageSkeleton'
import { useGuestAuth } from '../contexts/GuestAuthContext'
import { LoginPage } from '../pages/LoginPage'

const WorkflowPage = lazy(() => import('../pages/WorkflowPage').then((module) => ({ default: module.WorkflowPage })))

const legacySteps = {
  '/data-quality': 'quality',
  '/sales-products': 'sales',
  '/customers': 'customers',
  '/ml-studio': 'segmentation',
  '/model-evaluation': 'evaluation',
  '/action-center': 'actions',
  '/reports': 'reports',
} as const

function LegacyWorkflowRedirect({ step }: { step: string }) {
  const location = useLocation()
  const search = new URLSearchParams(location.search)
  search.set('step', step)
  return <Navigate to={{ pathname: '/', search: `?${search.toString()}` }} replace />
}

function ProtectedApp() {
  const { isReady, isAuthenticated } = useGuestAuth()
  if (!isReady) return <div className="login-page"><div className="login-card"><p>Memuat...</p></div></div>
  if (!isAuthenticated) return <LoginPage />
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Suspense fallback={<PageSkeleton variant="overview" showHeader />}><WorkflowPage /></Suspense>} />
        {Object.entries(legacySteps).map(([path, step]) => <Route key={path} path={path} element={<LegacyWorkflowRedirect step={step} />} />)}
        <Route path="/workflow" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export function AppRoutes() {
  return <ProtectedApp />
}
