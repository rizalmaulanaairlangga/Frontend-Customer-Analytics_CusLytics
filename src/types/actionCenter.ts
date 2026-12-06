export const actionRecommendationCategories = [
  'retention',
  'repeat-purchase',
  'win-back',
  'low-cost-reengagement',
  'product-recommendation',
  'loyalty',
  'reactivation',
  'product-affinity',
  'channel',
] as const

export type ActionRecommendationCategory = (typeof actionRecommendationCategories)[number]
export type ActionRecommendationSource = 'rfm' | 'cluster' | 'product'
export type ActionCenterDataStatus = 'available' | 'partial' | 'unavailable'

export type LocalizationParams = Record<string, string | number | boolean | null | undefined>

export interface ActionEvidenceMetric {
  value?: number | null
  unit?: string | null
  unitCode?: string | null
  source?: string | null
  sourceCode?: string | null
}

export interface ActionCenterPeriod {
  start: string
  end: string
}

export interface ActionCenterEvidence {
  recency?: ActionEvidenceMetric | null
  frequency?: ActionEvidenceMetric | null
  monetary?: ActionEvidenceMetric | null
  cluster?: { clusterId: string | number; experimentId?: string | null } | null
  analysisPeriod?: ActionCenterPeriod | null
  customersAnalyzed?: number | null
  sourceLabel?: string | null
  sourceLabelCode?: string | null
}

export interface ActionLimitationCode {
  code: string
  params?: LocalizationParams | null
}

export interface ActionRecommendation {
  id: string
  title?: string
  titleCode?: string | null
  titleParams?: LocalizationParams | null
  category: ActionRecommendationCategory
  source: ActionRecommendationSource
  finding?: string
  findingCode?: string | null
  findingParams?: LocalizationParams | null
  interpretation?: string | null
  interpretationCode?: string | null
  interpretationParams?: LocalizationParams | null
  reasoning?: string
  reasoningCode?: string | null
  reasoningParams?: LocalizationParams | null
  ruleReference?: string | null
  ruleReferenceCode?: string | null
  ruleReferenceParams?: LocalizationParams | null
  suggestedAction?: string
  suggestedActionCode?: string | null
  suggestedActionParams?: LocalizationParams | null
  limitations?: string[] | null
  limitationCodes?: Array<string | ActionLimitationCode> | null
  evidence?: ActionCenterEvidence | null
  segment?: string | null
  segmentCode?: string | null
  segmentParams?: LocalizationParams | null
  customerIds?: string[] | null
  createdAt?: string | null
}

export interface LocalizedActionRecommendation extends ActionRecommendation {
  title: string
  finding: string
  reasoning: string
  suggestedAction: string
}

export interface ActionCenterSnapshot {
  recommendations: ActionRecommendation[]
  dataStatus?: ActionCenterDataStatus | null
  analysisPeriod?: ActionCenterPeriod | null
  sourceLabel?: string | null
  sourceLabelCode?: string | null
}

export interface ActionCenterService {
  getSnapshot(signal?: AbortSignal): Promise<ActionCenterSnapshot>
}
