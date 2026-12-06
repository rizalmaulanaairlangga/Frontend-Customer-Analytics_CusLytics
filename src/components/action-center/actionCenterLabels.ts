import type { ActionRecommendation } from '../../types/actionCenter'
import { actionRecommendationCategories, type ActionRecommendationCategory } from '../../types/actionCenter'
import { DEFAULT_LANGUAGE, translate, type Language } from '../../i18n'

export const categoryLabels: Record<ActionRecommendation['category'], string> = {
  retention: 'Retensi',
  'repeat-purchase': 'Pembelian ulang',
  'win-back': 'Kembali bertransaksi',
  'low-cost-reengagement': 'Keterlibatan ulang berbiaya rendah',
  'product-recommendation': 'Rekomendasi produk',
  loyalty: 'Loyalitas',
  reactivation: 'Reaktivasi',
  'product-affinity': 'Afinitas produk',
  channel: 'Kanal',
}

export function categoryLabelsFor(language: Language = DEFAULT_LANGUAGE): Record<ActionRecommendationCategory, string> {
  return actionRecommendationCategories.reduce<Record<ActionRecommendationCategory, string>>((labels, category) => {
    labels[category] = translate(language, `category.${category}`)
    return labels
  }, {} as Record<ActionRecommendationCategory, string>)
}

export function categoryLabel(category: ActionRecommendationCategory, language: Language = DEFAULT_LANGUAGE): string {
  return translate(language, `category.${category}`)
}

export function sourceLabel(source: ActionRecommendation['source'], language: Language = DEFAULT_LANGUAGE): string {
  return translate(language, `actionCenter.source.${source}`)
}
