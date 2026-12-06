import { DEFAULT_LANGUAGE, type Language } from '../i18n'

export type UserFacingErrorCategory = 'unavailable' | 'network' | 'timeout' | 'unauthorized' | 'forbidden' | 'notFound' | 'validation' | 'server' | 'unknown'

const idMessages: Record<UserFacingErrorCategory, string> = {
  unavailable: 'Layanan belum tersedia saat ini.',
  network: 'Tidak dapat terhubung ke layanan. Periksa koneksi internet Anda.',
  timeout: 'Prosesnya membutuhkan waktu terlalu lama.',
  unauthorized: 'Sesi Anda tidak valid atau telah berakhir.',
  forbidden: 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
  notFound: 'Data yang diminta tidak ditemukan.',
  validation: 'Periksa kembali informasi yang Anda masukkan.',
  server: 'Terjadi kesalahan pada layanan. Silakan coba kembali.',
  unknown: 'Terjadi kesalahan yang tidak terduga. Silakan coba kembali beberapa saat lagi.',
}

const enMessages: Record<UserFacingErrorCategory, string> = {
  unavailable: 'The service is currently unavailable.',
  network: 'Unable to reach the service. Check your internet connection.',
  timeout: 'The process took too long.',
  unauthorized: 'Your session is invalid or has expired.',
  forbidden: 'You do not have permission to perform this action.',
  notFound: 'The requested data was not found.',
  validation: 'Please check the information you entered.',
  server: 'Something went wrong with the service. Please try again.',
  unknown: 'An unexpected error occurred. Please try again shortly.',
}

const messages: Record<Language, Record<UserFacingErrorCategory, string>> = {
  id: idMessages,
  en: enMessages,
}

export function getUserFacingError(error: unknown, language: Language = DEFAULT_LANGUAGE): string {
  const catalog = messages[language] ?? messages[DEFAULT_LANGUAGE]
  if (error instanceof Error && /not configured|VITE_|resource path|backend.*not connected|belum terhubung/i.test(error.message)) return catalog.unavailable
  if (error instanceof Error && /service unavailable|backend unavailable/i.test(error.message)) return catalog.unavailable
  if (error instanceof Error && /could not reach|failed to fetch|network error|not reachable/i.test(error.message)) return catalog.network
  if (error instanceof Error && /timed out|timeout/i.test(error.message)) return catalog.timeout
  if (error && typeof error === 'object') {
    const candidate = error as { status?: unknown; code?: unknown; name?: unknown }
    const name = typeof candidate.name === 'string' ? candidate.name : ''
    const code = typeof candidate.code === 'string' ? candidate.code : ''
    const status = typeof candidate.status === 'number' ? candidate.status : undefined
    if (/configurationerror|unavailableerror/i.test(name) || code === 'API_UNAVAILABLE') return catalog.unavailable
    if (code === 'TIMEOUT' || name === 'TimeoutError') return catalog.timeout
    if (code === 'NETWORK_ERROR') return catalog.network
    if (status === 401) return catalog.unauthorized
    if (status === 403) return catalog.forbidden
    if (status === 404) return catalog.notFound
    if (status === 400 || status === 422) return catalog.validation
    if (status === 500 || status === 502 || status === 503 || status === 504 || (status !== undefined && status >= 500)) return catalog.server
  }
  return catalog.unknown
}
