import { getActiveLanguage, getGuestToken, clearGuestSession, notifyGuestExpired } from './apiClient'

export type ReportType = 'sales-summary' | 'product-performance' | 'customer-rfm' | 'kmeans-segmentation' | 'model-evaluation'
export type ReportFormat = 'csv' | 'xlsx'

export interface ReportExportRequest {
  reportType: ReportType
  format: ReportFormat
  filters: Record<string, string>
  experimentId?: string
}

export interface ReportExportResult {
  blob: Blob
  filename: string
}

export interface ReportsExportService {
  exportReport(request: ReportExportRequest, signal?: AbortSignal): Promise<ReportExportResult>
}

export class ReportExportUnavailableError extends Error {
  constructor(message = 'Ekspor hasil analitik belum tersedia karena backend belum terhubung.') {
    super(message)
    this.name = 'ReportExportUnavailableError'
  }
}

export function createApiReportsExportService(baseUrl?: string): ReportsExportService {
  return {
    async exportReport(request: ReportExportRequest, signal?: AbortSignal): Promise<ReportExportResult> {
      if (!baseUrl || !baseUrl.trim()) {
        throw new ReportExportUnavailableError('Ekspor hasil analitik belum tersedia karena backend belum terhubung.')
      }

      try {
        const url = `${baseUrl.replace(/\/+$/, '')}/api/v1/reports/export`
        const token = getGuestToken()
        const headers: Record<string, string> = {
          Accept: '*/*',
          'Content-Type': 'application/json',
          'Accept-Language': getActiveLanguage(),
        }
        if (token) headers.Authorization = `Bearer ${token}`
        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(request),
          signal,
        })

        if (response.status === 401) { clearGuestSession(); notifyGuestExpired() }
        if (!response.ok) {
          throw new ReportExportUnavailableError(`Gagal mengekspor laporan: server merespons dengan status ${response.status}.`)
        }

        const blob = await response.blob()
        const disposition = response.headers.get('Content-Disposition')
        let filename = `${request.reportType}.${request.format}`
        if (disposition) {
          const match = disposition.match(/filename=["']?([^"';]+)["']?/)
          if (match && match[1]) {
            filename = match[1]
          }
        }

        return { blob, filename }
      } catch (error) {
        if (error instanceof ReportExportUnavailableError) throw error
        throw new ReportExportUnavailableError(`Ekspor hasil analitik belum tersedia karena backend belum terhubung (${error instanceof Error ? error.message : 'Koneksi gagal'}).`)
      }
    },
  }
}

const env = import.meta.env
export const reportsExportService: ReportsExportService = createApiReportsExportService(
  env.VITE_API_BASE_URL ?? ''
)
