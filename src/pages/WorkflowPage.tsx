import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Database, FileCheck2, FlaskConical, Lightbulb, PieChart, ShoppingBag, UsersRound } from 'lucide-react'
import { useStepIndicator } from '../hooks/useStepIndicator'
import { defaultDatasetId, navigationItems } from '../layouts/navigation'
import { getJson } from '../services/apiClient'
import { formatNumber } from '../utils/format'
import { DataQualityPage } from './DataQualityPage'
import { SalesProductsPage } from './SalesProductsPage'
import { CustomerAnalyticsPage } from './CustomerAnalyticsPage'
import { MLStudioPage } from './MLStudioPage'
import { ModelEvaluationPage } from './ModelEvaluationPage'
import { ActionCenterPage } from './ActionCenterPage'
import { ReportsPage } from './ReportsPage'

interface BackendDatasetStatus {
  filename: string
  status: string
  cleanTransactionsCount?: number
  uniqueCustomersCount?: number
  dateRange?: { start: string; end: string }
  observationDate?: string
}

const workflowSteps = [
  { id: 'quality', label: 'Data status', shortLabel: 'Status', icon: FileCheck2 },
  { id: 'sales', label: 'Sales & products', shortLabel: 'Sales', icon: ShoppingBag },
  { id: 'customers', label: 'Customer RFM', shortLabel: 'Customers', icon: UsersRound },
  { id: 'segmentation', label: 'Segmentation', shortLabel: 'K-Means', icon: FlaskConical },
  { id: 'evaluation', label: 'Evaluation', shortLabel: 'Evaluation', icon: PieChart },
  { id: 'actions', label: 'Recommendations', shortLabel: 'Actions', icon: Lightbulb },
  { id: 'reports', label: 'Report', shortLabel: 'Report', icon: FileCheck2 },
] as const

type WorkflowStepId = (typeof workflowSteps)[number]['id']

function isWorkflowStep(value: string | null): value is WorkflowStepId {
  return workflowSteps.some((step) => step.id === value)
}

function getStep(value: string | null): WorkflowStepId {
  return isWorkflowStep(value) ? value : 'quality'
}

function WorkflowStage({ step, dataset }: { step: WorkflowStepId; dataset: string }) {
  switch (step) {
    case 'quality': return <DataQualityPage dataset={dataset} />
    case 'sales': return <SalesProductsPage />
    case 'customers': return <CustomerAnalyticsPage />
    case 'segmentation': return <MLStudioPage />
    case 'evaluation': return <ModelEvaluationPage />
    case 'actions': return <ActionCenterPage />
    case 'reports': return <ReportsPage />
  }
}

export function WorkflowPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [datasetStatus, setDatasetStatus] = useState<BackendDatasetStatus | null>(null)
  const [statusError, setStatusError] = useState(false)
  const currentStep = getStep(searchParams.get('step'))
  const currentIndex = workflowSteps.findIndex((step) => step.id === currentStep)
  const requestedDataset = searchParams.get('dataset')
  const activeDataset = requestedDataset && navigationItems.some((item) => item.id === requestedDataset) ? requestedDataset : defaultDatasetId
  const stepperRef = useRef<HTMLElement>(null)
  const stepperIndicatorRef = useRef<HTMLSpanElement>(null)
  useStepIndicator(stepperRef, stepperIndicatorRef, currentStep)

  useEffect(() => {
    const env = import.meta.env
    if (env.VITE_DATA_MODE !== 'api' || !env.VITE_API_BASE_URL) return

    const controller = new AbortController()
    getJson<BackendDatasetStatus>('/api/v1/dataset/status', env.VITE_API_BASE_URL, { dataset: activeDataset }, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setDatasetStatus(res)
          setStatusError(false)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatusError(true)
        }
      })

    return () => controller.abort()
  }, [activeDataset])

  function changeStep(step: WorkflowStepId) {
    const next = new URLSearchParams(searchParams)
    if (step === 'quality') next.delete('step')
    else next.set('step', step)
    setSearchParams(next)
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="workflow-page">
      <header className="workflow-heading">
        <div>
          <p className="workflow-eyebrow">CUSLYTICS · GUIDED ANALYSIS</p>
          <p className="workflow-heading-copy">Analyze the backend dataset directly from data quality through sales, RFM, segmentation, and reporting.</p>
        </div>
        <span className="workflow-step-count">Step {currentIndex + 1} of {workflowSteps.length}</span>
      </header>

      <nav ref={stepperRef} className="workflow-stepper" aria-label="Dataset analysis steps">
        <span className="workflow-stepper__indicator" aria-hidden="true" ref={stepperIndicatorRef} />
        {workflowSteps.map((step, index) => {
          const Icon = step.icon
          const isCurrent = currentStep === step.id
          return (
            <button
              className={`workflow-step${isCurrent ? ' is-current' : ''}`}
              key={step.id}
              type="button"
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Step ${index + 1}: ${step.label}`}
              onClick={() => changeStep(step.id)}
            >
              <span className="workflow-step-icon"><Icon size={15} aria-hidden="true" /></span>
              <span className="workflow-step-label"><span>{String(index + 1).padStart(2, '0')}</span>{step.shortLabel}</span>
            </button>
          )
        })}
      </nav>

      <div className="workflow-source-status" role="status">
        <Database size={16} aria-hidden="true" />
        <span>
          <strong>{activeDataset}</strong>{' '}
          {datasetStatus?.status === 'ready'
            ? `terhubung ke backend (${formatNumber(datasetStatus.cleanTransactionsCount ?? 0)} transaksi, ${formatNumber(datasetStatus.uniqueCustomersCount ?? 0)} pelanggan${datasetStatus.dateRange ? ` · ${datasetStatus.dateRange.start} – ${datasetStatus.dateRange.end}` : ''}).`
            : statusError
              ? 'gagal memeriksa status dataset di backend.'
              : 'membaca dataset langsung dari backend.'}
        </span>
      </div>

      <div className="workflow-stage">
        <WorkflowStage key={`${activeDataset}:${currentStep}`} step={currentStep} dataset={activeDataset} />
      </div>

      <div className="workflow-controls" aria-label="Workflow navigation">
        <button className="button button-secondary" type="button" onClick={() => changeStep(workflowSteps[currentIndex - 1]?.id ?? 'quality')} disabled={currentIndex === 0}>
          <ArrowLeft size={15} aria-hidden="true" />Previous step
        </button>
        <span>{workflowSteps[currentIndex].label}</span>
        {currentIndex < workflowSteps.length - 1 && (
          <button className="button button-primary" type="button" onClick={() => changeStep(workflowSteps[currentIndex + 1]?.id ?? 'reports')}>
            Continue <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
