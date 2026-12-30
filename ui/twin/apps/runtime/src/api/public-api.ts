import {
  normalizeStreamDeviceKeys,
  type DatasetControlActionItem,
  type DatasetControlResult,
  type LoadedSceneBundle,
  type RuntimeDatasetExecuteResult,
  type RuntimeDatasetMeta,
} from '@twin-studio/scene-runtime'
import type { ResourceAsset, SceneDocument } from '@twin-studio/schema'

import { getCurrentLocale, translateRuntime } from '@/providers/I18nProvider'

export class RuntimeHttpError extends Error {
  readonly status: number
  readonly code: number

  constructor(status: number, code: number, message: string) {
    super(message)
    this.name = 'RuntimeHttpError'
    this.status = status
    this.code = code
  }
}

interface ApiEnvelope<T> {
  code: number
  message?: string
  data?: T
  errors?: Array<{ code: number; message: string; field?: string }>
}

async function requestPublic<T>(
  path: string,
  options: RequestInit = {},
  runtimeToken?: string,
  onUnauthorized?: (reason?: string) => void,
): Promise<T> {
  const headers = new Headers(options.headers ?? {})
  if (runtimeToken) {
    headers.set('X-Runtime-Token', runtimeToken)
  }
  if (!headers.has('Accept-Language')) {
    headers.set('Accept-Language', getCurrentLocale())
  }
  const resp = await fetch(path, {
    ...options,
    headers,
  })

  let payload: ApiEnvelope<T> | null = null
  try {
    payload = (await resp.json()) as ApiEnvelope<T>
  } catch {
    payload = null
  }

  const errMsg =
    payload?.errors?.[0]?.message ||
    payload?.message ||
    translateRuntime('common.requestFailed', { status: resp.status })

  if (resp.status === 401 || resp.status === 403) {
    onUnauthorized?.(errMsg)
    throw new RuntimeHttpError(resp.status, payload?.code ?? resp.status, errMsg)
  }

  if (!resp.ok || !payload || payload.code !== 200) {
    throw new RuntimeHttpError(resp.status, payload?.code ?? resp.status, errMsg)
  }

  return payload.data as T
}

export interface BootstrapResponse {
  runtimeToken: string
  expiresAt: string
  entrySceneId: string
  sceneName: string
  category: string
  mode: string
  allowControl: boolean
}

export interface RefreshResponse {
  runtimeToken: string
  expiresAt: string
  allowControl: boolean
}

export interface ReachableSceneSummary {
  id: string
  name: string
  category: string
  mode: string
}

export interface EntryBundleResponse {
  id: string
  name: string
  category: string
  mode: string
  releaseVersion: string
  allowControl: boolean
  scene: SceneDocument
  resources: ResourceAsset[]
  referencedSceneIds: string[]
  reachableScenes: ReachableSceneSummary[]
}

export async function bootstrapRuntimeSession(
  publishCode: string,
  accessToken?: string,
): Promise<BootstrapResponse> {
  return requestPublic<BootstrapResponse>('/api/runtime/v1/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      publishCode,
      accessToken: accessToken || '',
    }),
  })
}

export async function refreshRuntimeSession(
  runtimeToken: string,
  onUnauthorized?: (reason?: string) => void,
): Promise<RefreshResponse> {
  return requestPublic<RefreshResponse>(
    '/api/runtime/v1/refresh',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
    runtimeToken,
    onUnauthorized,
  )
}

export interface EntryBundleFetchResult {
  bundle: EntryBundleResponse | null
  etag: string
}

export async function fetchEntryBundle(
  runtimeToken: string,
  onUnauthorized?: (reason?: string) => void,
  etag?: string,
): Promise<EntryBundleFetchResult> {
  const headers = new Headers()
  headers.set('X-Runtime-Token', runtimeToken)
  headers.set('Accept-Language', getCurrentLocale())
  if (etag) headers.set('If-None-Match', etag)
  const resp = await fetch('/api/runtime/v1/bundle', { method: 'GET', headers })
  const responseEtag = resp.headers.get('ETag') || etag || ''
  if (resp.status === 304) {
    return { bundle: null, etag: responseEtag }
  }
  let payload: ApiEnvelope<EntryBundleResponse> | null = null
  try {
    payload = (await resp.json()) as ApiEnvelope<EntryBundleResponse>
  } catch {
    payload = null
  }
  const errMsg =
    payload?.errors?.[0]?.message ||
    payload?.message ||
    translateRuntime('common.requestFailed', { status: resp.status })
  if (resp.status === 401 || resp.status === 403) {
    onUnauthorized?.(errMsg)
    throw new RuntimeHttpError(resp.status, payload?.code ?? resp.status, errMsg)
  }
  if (!resp.ok || !payload || payload.code !== 200) {
    throw new RuntimeHttpError(resp.status, payload?.code ?? resp.status, errMsg)
  }
  return { bundle: payload.data as EntryBundleResponse, etag: responseEtag }
}

export async function fetchReachableScene(
  targetSceneId: string,
  runtimeToken: string,
): Promise<LoadedSceneBundle> {
  // Note: 403 on a sub-scene means target scene isn't reachable/imported, NOT that entry session expired.
  return requestPublic<LoadedSceneBundle>(
    `/api/runtime/v1/scenes/${encodeURIComponent(targetSceneId)}`,
    { method: 'GET' },
    runtimeToken,
  )
}

export async function fetchRuntimeDatasetMeta(
  datasetId: string,
  runtimeToken: string,
): Promise<RuntimeDatasetMeta> {
  return requestPublic<RuntimeDatasetMeta>(
    `/api/runtime/v1/datasets/${encodeURIComponent(datasetId)}/meta`,
    { method: 'GET' },
    runtimeToken,
  )
}

export async function executeRuntimeDataset(
  datasetId: string,
  runtimeToken: string,
  params?: Record<string, string>,
  isControl?: boolean,
  sessionId?: string,
): Promise<RuntimeDatasetExecuteResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (isControl) {
    headers['X-Runtime-Control'] = '1'
  }
  return requestPublic<RuntimeDatasetExecuteResult>(
    `/api/runtime/v1/datasets/${encodeURIComponent(datasetId)}/execute`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        params: params && Object.keys(params).length > 0 ? params : undefined,
        isControl: Boolean(isControl),
        sessionId: sessionId || undefined,
      }),
    },
    runtimeToken,
  )
}

export async function controlRuntimeDatasetHttp(
  datasetId: string,
  actions: DatasetControlActionItem[],
  runtimeToken: string,
  sessionId?: string,
): Promise<DatasetControlResult> {
  return requestPublic<DatasetControlResult>(
    `/api/runtime/v1/datasets/${encodeURIComponent(datasetId)}/control`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actions, sessionId: sessionId || undefined }),
    },
    runtimeToken,
  )
}

export function buildRuntimeDatasetStreamUrl(
  datasetId: string,
  runtimeToken: string,
  deviceKeys?: string[],
): string {
  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = typeof window !== 'undefined' ? window.location.host : '127.0.0.1:32410'
  const qs = new URLSearchParams()
  if (runtimeToken) {
    qs.set('rt', runtimeToken)
  }
  const normalizedKeys = normalizeStreamDeviceKeys(deviceKeys)
  if (normalizedKeys.length > 0) {
    qs.set('deviceKeys', normalizedKeys.join(','))
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return `${protocol}//${host}/api/runtime/v1/datasets/${encodeURIComponent(datasetId)}/stream${suffix}`
}
