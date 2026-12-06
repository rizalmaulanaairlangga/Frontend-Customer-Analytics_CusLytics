import { DEFAULT_LANGUAGE, isLanguage, LANGUAGE_STORAGE_KEY, type Language } from '../i18n'

export const GUEST_TOKEN_KEY = 'cuslytics-guest-token'
export const GUEST_EXPIRES_KEY = 'cuslytics-guest-expires-at'

export function getGuestToken(): string {
  try { return localStorage.getItem(GUEST_TOKEN_KEY) || '' } catch { return '' }
}
export function setGuestSession(token: string, expiresAt: string) {
  try {
    localStorage.setItem(GUEST_TOKEN_KEY, token)
    localStorage.setItem(GUEST_EXPIRES_KEY, expiresAt)
  } catch { /* ignore */ }
}
export function clearGuestSession() {
  try {
    localStorage.removeItem(GUEST_TOKEN_KEY)
    localStorage.removeItem(GUEST_EXPIRES_KEY)
  } catch { /* ignore */ }
}
export function getGuestExpiresAt(): string {
  try { return localStorage.getItem(GUEST_EXPIRES_KEY) || '' } catch { return '' }
}
export function notifyGuestExpired() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cuslytics:guest-expired'))
}


export class ApiError extends Error {
  readonly status?: number
  readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export type Query = Record<string, string | undefined>

export function getActiveLanguage(): Language {
  if (typeof document !== 'undefined') {
    const docLang = document.documentElement.dataset.language || document.documentElement.lang
    if (isLanguage(docLang)) return docLang
  }
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Browser storage may be unavailable.
  }
  return DEFAULT_LANGUAGE
}

function createUrl(path: string, baseUrl: string): URL {
  try {
    return new URL(path.replace(/^\/+/, ''), `${baseUrl.replace(/\/+$/, '')}/`)
  } catch {
    throw new ApiError('Service unavailable', undefined, 'API_UNAVAILABLE')
  }
}

export async function getJson<T>(
  path: string,
  baseUrl: string,
  query: Query = {},
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<T> {
  if (!baseUrl.trim()) throw new ApiError('Service unavailable', undefined, 'API_UNAVAILABLE')

  const url = createUrl(path, baseUrl)
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, value)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(new DOMException('The request timed out.', 'TimeoutError')), options.timeoutMs ?? 12000)
  const abortFromCaller = () => controller.abort(options.signal?.reason)
  options.signal?.addEventListener('abort', abortFromCaller, { once: true })

  const token = getGuestToken()
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': getActiveLanguage() }
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const response = await fetch(url, { signal: controller.signal, headers })
    if (!response.ok) throw new ApiError(`Request failed (${response.status}).`, response.status)
    try {
      return await response.json() as T
    } catch {
      throw new ApiError('The server response was not valid JSON.')
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (controller.signal.aborted && !options.signal?.aborted) throw new ApiError('Request timed out', undefined, 'TIMEOUT')
    if (options.signal?.aborted) throw error
    throw new ApiError('Network request failed', undefined, 'NETWORK_ERROR')
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abortFromCaller)
  }
}

export async function postJson<T>(
  path: string,
  baseUrl: string,
  body: unknown,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<T> {
  if (!baseUrl.trim()) throw new ApiError('Service unavailable', undefined, 'API_UNAVAILABLE')

  const url = createUrl(path, baseUrl)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(new DOMException('The request timed out.', 'TimeoutError')), options.timeoutMs ?? 12000)
  const abortFromCaller = () => controller.abort(options.signal?.reason)
  options.signal?.addEventListener('abort', abortFromCaller, { once: true })

  const token = getGuestToken()
  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json', 'Accept-Language': getActiveLanguage() }
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new ApiError(`Request failed (${response.status}).`, response.status)
    try {
      return await response.json() as T
    } catch {
      throw new ApiError('The server response was not valid JSON.')
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (controller.signal.aborted && !options.signal?.aborted) throw new ApiError('Request timed out', undefined, 'TIMEOUT')
    if (options.signal?.aborted) throw error
    throw new ApiError('Network request failed', undefined, 'NETWORK_ERROR')
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abortFromCaller)
  }
}
