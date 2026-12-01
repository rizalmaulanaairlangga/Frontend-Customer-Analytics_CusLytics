import { lazy, Suspense, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Database, FileCheck2, FlaskConical, Lightbulb, PieChart, ShoppingBag, UsersRound } from 'lucide-react'
import { PageSkeleton } from '../components/PageSkeleton'
import { postJson } from '../services/apiClient'

const DataQualityPage = lazy(() => import('./DataQualityPage').then((module) => ({ default: module.DataQualityPage })))
const SalesProductsPage = lazy(() => import('./SalesProductsPage').then((module) => ({ default: module.SalesProductsPage })))
const CustomerAnalyticsPage = lazy(() => import('./CustomerAnalyticsPage').then((module) => ({ default: module.CustomerAnalyticsPage })))
const MLStudioPage = lazy(() => import('./MLStudioPage').then((module) => ({ default: module.MLStudioPage })))
const ModelEvaluationPage = lazy(() => import('./ModelEvaluationPage').then((module) => ({ default: module.ModelEvaluationPage })))
const ActionCenterPage = lazy(() => import('./ActionCenterPage').then((module) => ({ default: module.ActionCenterPage })))
const ReportsPage = lazy(() => import('./ReportsPage').then((module) => ({ default: module.ReportsPage })))

const datasetName = 'Year 2009-2010.csv'

const workflowSteps = [
  { id: 'dataset', label: 'Dataset', shortLabel: 'Dataset', icon: Database },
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
  return isWorkflowStep(value) ? value : 'dataset'
}

function WorkflowStage({ step }: { step: Exclude<WorkflowStepId, 'dataset'> }) {
  switch (step) {
    case 'quality': return <DataQualityPage />
    case 'sales': return <SalesProductsPage />
    case 'customers': return <CustomerAnalyticsPage />
    case 'segmentation': return <MLStudioPage />
    case 'evaluation': return <ModelEvaluationPage />
    case 'actions': return <ActionCenterPage />
    case 'reports': return <ReportsPage />
  }
}

function DatasetStep({ selectedFile, error, verifyMessage, onFileChange, onContinue }: {
  selectedFile: File | null
  error: string
  verifyMessage: string
  onFileChange: (file: File | null) => void
  onContinue: () => void
}) {
  return (
    <section className="workflow-dataset panel" aria-labelledby="workflow-dataset-title">
      <div className="workflow-dataset-icon" aria-hidden="true"><Database size={22} /></div>
      <div className="workflow-dataset-copy">
        <p className="workflow-eyebrow">STEP 1 · DATA SOURCE</p>
        <h1 id="workflow-dataset-title">Choose your dataset</h1>
        <p>Start the analysis with the supported retail dataset. For now, only <strong>{datasetName}</strong> is accepted.</p>
        <input
          className="workflow-file-input"
          id="workflow-dataset-file"
          type="file"
          accept=".csv,text/csv"
          aria-describedby="workflow-file-help"
          onChange={(event) => onFileChange(event.currentTarget.files?.item(0) ?? null)}
        />
        <p className="workflow-file-help" id="workflow-file-help">Choose the file from your device. Other filenames are not accepted.</p>
        {error && <p className="workflow-file-error" role="alert">{error}</p>}
        {selectedFile && (
          <div className="workflow-selected-file" role="status">
            <Check size={17} aria-hidden="true" />
            <span>
              <strong>{selectedFile.name}</strong>
              <small>{verifyMessage || 'Selected in this browser session; not uploaded or processed.'}</small>
            </span>
          </div>
        )}
        {!verifyMessage && (
          <div className="workflow-data-disclaimer" role="note">
            File selection is local only. There is no upload or analysis backend connected, so selecting this file does not create data-quality, RFM, model, recommendation, or report results.
          </div>
        )}
        <button className="button button-primary workflow-continue" type="button" onClick={onContinue} disabled={!selectedFile}>
          Continue to data status <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}

export function WorkflowPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [verifyMessage, setVerifyMessage] = useState('')
  const currentStep = getStep(searchParams.get('step'))
  const currentIndex = workflowSteps.findIndex((step) => step.id === currentStep)

  function changeStep(step: WorkflowStepId) {
    const next = new URLSearchParams(searchParams)
    if (step === 'dataset') next.delete('step')
    else next.set('step', step)
    setSearchParams(next)
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function selectFile(file: File | null) {
    setFileError('')
    setVerifyMessage('')
    if (!file) return
    if (file.name !== datasetName) {
      setSelectedFile(null)
      setFileError(`Only ${datasetName} is supported. Select that exact filename to continue.`)
      const input = document.getElementById('workflow-dataset-file')
      if (input instanceof HTMLInputElement) input.value = ''
      return
    }
    setSelectedFile(file)
    const env = import.meta.env
    if (env.VITE_DATA_MODE === 'api' && env.VITE_API_BASE_URL) {
      void postJson<{ message?: string }>('/api/v1/dataset/verify', env.VITE_API_BASE_URL, {
        filename: file.name,
        fileSize: file.size,
      }).then((res) => {
        if (res?.message) setVerifyMessage(res.message)
      }).catch(() => {
        // Biarkan Step 2 menangani status koneksi backend secara langsung
      })
    }
  }

  return (
    <div className="workflow-page">
      <header className="workflow-heading">
        <div><p className="workflow-eyebrow">CUSLYTICS · GUIDED ANALYSIS</p><p className="workflow-heading-copy">Follow one dataset from source selection through analytics, segmentation, and reporting.</p></div>
        <span className="workflow-step-count">Step {currentIndex + 1} of {workflowSteps.length}</span>
      </header>

      <nav className="workflow-stepper" aria-label="Dataset analysis steps">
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

      {selectedFile && currentStep !== 'dataset' && (
        <div className="workflow-source-status" role="status">
          <Database size={16} aria-hidden="true" />
          <span><strong>{selectedFile.name}</strong> {verifyMessage ? 'terverifikasi cocok dengan dataset referensi di backend.' : 'is selected locally. It has not been uploaded or processed; any backend results remain separately reported.'}</span>
          <button type="button" onClick={() => changeStep('dataset')}>Change file</button>
        </div>
      )}

      <div className="workflow-stage">
        {currentStep === 'dataset' ? (
          <DatasetStep selectedFile={selectedFile} error={fileError} verifyMessage={verifyMessage} onFileChange={selectFile} onContinue={() => changeStep('quality')} />
        ) : !selectedFile ? (
          <section className="workflow-gate panel" aria-labelledby="workflow-gate-title">
            <Database size={22} aria-hidden="true" />
            <div><h1 id="workflow-gate-title">Choose the dataset first</h1><p>Select the supported CSV before opening analysis stages. No data will be read or processed by the frontend.</p><button className="button button-secondary" type="button" onClick={() => changeStep('dataset')}><ArrowLeft size={15} aria-hidden="true" />Choose dataset</button></div>
          </section>
        ) : (
          <Suspense fallback={<PageSkeleton variant="overview" showHeader />}>
            <WorkflowStage step={currentStep} />
          </Suspense>
        )}
      </div>

      {currentStep !== 'dataset' && selectedFile && (
        <div className="workflow-controls" aria-label="Workflow navigation">
          <button className="button button-secondary" type="button" onClick={() => changeStep(workflowSteps[currentIndex - 1]?.id ?? 'dataset')} disabled={currentIndex === 0}>
            <ArrowLeft size={15} aria-hidden="true" />Previous step
          </button>
          <span>{workflowSteps[currentIndex].label}</span>
          {currentIndex < workflowSteps.length - 1 && <button className="button button-primary" type="button" onClick={() => changeStep(workflowSteps[currentIndex + 1]?.id ?? 'reports')}>
            Continue <ArrowRight size={15} aria-hidden="true" />
          </button>}
        </div>
      )}
    </div>
  )
}
