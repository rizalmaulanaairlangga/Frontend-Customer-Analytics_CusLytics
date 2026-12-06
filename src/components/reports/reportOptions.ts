import { BarChart3, Layers3, Package, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReportType } from '../../services/reportsService'

export interface ReportOption {
  id: ReportType
  title: string
  description: string
  requirements: string
  icon: LucideIcon
  accent: string
}

export const reportTypeOptions: ReportOption[] = [
  { id: 'sales-summary', title: 'Ringkasan Penjualan', description: 'Nilai penjualan, invoice, unit, dan tren penjualan yang tersedia.', requirements: 'Sumber analitik · filter tanggal dan negara jika tersedia', icon: BarChart3, accent: 'sales' },
  { id: 'product-performance', title: 'Kinerja Produk', description: 'Peringkat produk, unit, nilai, dan jumlah invoice dari sumber.', requirements: 'Analitik produk · metrik peringkat opsional', icon: Package, accent: 'product' },
  { id: 'customer-rfm', title: 'RFM Pelanggan', description: 'Profil pelanggan yang memenuhi syarat dan konteks observasi.', requirements: 'Sumber RFM pelanggan · data pelanggan yang memenuhi syarat', icon: UsersRound, accent: 'customer' },
  { id: 'kmeans-segmentation', title: 'Segmentasi K-Means', description: 'Jumlah cluster dan profil RFM dari eksperimen yang berhasil.', requirements: 'Eksperimen berhasil · hasil evaluasi', icon: Layers3, accent: 'segmentation' },
  { id: 'model-evaluation', title: 'Evaluasi Model', description: 'Metadata eksperimen, metrik valid, dan profil cluster.', requirements: 'Eksperimen berhasil · metadata evaluasi', icon: BarChart3, accent: 'evaluation' },
]
