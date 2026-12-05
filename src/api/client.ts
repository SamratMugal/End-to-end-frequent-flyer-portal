import type { NetworkMode } from '../types'

const TOKEN_STORAGE_KEY = 'ffp_auth_token_v1'
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message)
    this.status = status
    this.code = code
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage write errors
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage clear errors
  }
}

interface RequestOptions extends RequestInit {
  networkMode?: NetworkMode
  skipAuth?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { networkMode = 'Online', skipAuth = false, headers, ...rest } = options

  if (networkMode === 'Offline') {
    throw new ApiError(
      503,
      'Terminal is in simulated Offline mode. Switch to Online to sync with PostgreSQL.',
      'NETWORK_OFFLINE'
    )
  }

  if (networkMode === 'Slow 3G') {
    await new Promise((resolve) => setTimeout(resolve, 450))
  }

  const token = skipAuth ? null : getStoredToken()
  const mergedHeaders = new Headers(headers)
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json')
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: mergedHeaders,
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? await response.json() : null

  if (!response.ok) {
    const fallbackMessage =
      !isJson && (response.status === 404 || response.status >= 500)
        ? `Backend API unreachable (HTTP ${response.status}). Ensure the Express server is running on port 4000 (run "npm run dev").`
        : `Request failed with status ${response.status}`
    const message = payload?.error || fallbackMessage
    const code = payload?.code || 'HTTP_ERROR'
    throw new ApiError(response.status, message, code)
  }

  return payload as T
}
