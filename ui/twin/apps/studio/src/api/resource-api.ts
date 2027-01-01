import { diffIconCanvasConfig, type ResourceAsset, type ResourceLibraryKind } from '@twin-studio/schema'

const TOKEN_STORAGE_KEY = 'twin-studio:auth:token'
const USER_STORAGE_KEY = 'twin-studio:auth:user'
export const AUTH_EXPIRED_EVENT = 'twin-studio:auth:expired'

export interface AuthUserInfo {
  id?: string
  userName?: string
  username?: string
  nickName?: string
}

export type AuthUser = AuthUserInfo

export interface LoginResult {
  token: string
  user?: AuthUserInfo
}

export class ApiError extends Error {
  readonly status: number
  readonly code: number

  constructor(status: number, code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

interface ApiEnvelope<T> {
  code: number
  message?: string
  data?: T
}

export interface RemotePageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export interface RemoteCategory {
  id: string
  name: string
  description: string
}

export interface RemoteAssetMeta {
  id: string
  kind: ResourceLibraryKind
  name: string
  categoryId?: string
  categoryName?: string
  description: string
  fonts: string[]
  canvasMode: '2d' | '3d'
  docFileId?: string
  docUrl?: string
  thumbnailFileId?: string
  thumbnailUrl?: string
  imageFilePath?: string
  imageUrl?: string
  stateCount: number
  dataBindingCount: number
  animBindingCount: number
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface RemoteAssetDetail {
  meta: RemoteAssetMeta
  content?: Partial<ResourceAsset>
}

export type UploadCategory = 'icon' | 'image' | 'resource' | 'file'

export interface RemoteFileInfo {
  fileId: string
  fileName: string
  originalName: string
  path: string
  url: string
  sizeBytes: number
  sha256: string
  mimeType: string
}

export function getAuthToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem('token') || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function clearAuthToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function getStoredAuthUser(): AuthUserInfo | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthUserInfo) : null
  } catch {
    return null
  }
}

export function setStoredAuthUser(user: AuthUserInfo | null): void {
  try {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getAuthToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let res: Response
  try {
    res = await fetch(url, { ...init, headers })
  } catch (err) {
    throw new ApiError(0, 0, err instanceof Error ? err.message : '网络连接失败')
  }

  const text = await res.text()
  let parsed: ApiEnvelope<T> | null = null
  if (text) {
    try {
      parsed = JSON.parse(text) as ApiEnvelope<T>
    } catch {
      parsed = null
    }
  }

  if (!res.ok || (parsed && parsed.code !== 200 && parsed.code !== 0)) {
    const msg = parsed?.message || `请求失败 (${res.status})`
    const isUnauthorized =
      res.status === 401 || parsed?.code === 401 || parsed?.code === 40100
    if (isUnauthorized && !url.includes('/api/v1/auth/login')) {
      clearAuthToken()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT))
      }
    }
    throw new ApiError(res.status, parsed?.code ?? res.status, msg)
  }
  return (parsed ? parsed.data : undefined) as T
}

export async function loginBackend(userName: string, password: string): Promise<LoginResult> {
  const data = await requestJson<LoginResult>('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userName, username: userName, password }),
  })
  if (!data?.token) {
    throw new ApiError(500, 50000, '登录响应缺少 token')
  }
  setAuthToken(data.token)
  setStoredAuthUser(data.user ?? { userName })
  return data
}

export async function fetchCurrentUser(): Promise<AuthUserInfo> {
  const user = await requestJson<AuthUserInfo>('/api/v1/auth/me')
  if (user) setStoredAuthUser(user)
  return user
}

export async function logoutBackend(): Promise<void> {
  try {
    if (getAuthToken()) {
      await requestJson<unknown>('/api/v1/auth/logout', { method: 'POST' })
    }
  } catch {
    // 会话可能已过期，仍需清理本地状态
  } finally {
    clearAuthToken()
  }
}

export async function listRemoteCategories(params?: {
  keyword?: string
  page?: number
  pageSize?: number
}): Promise<RemotePageResult<RemoteCategory>> {
  const qs = new URLSearchParams()
  if (params?.keyword) qs.set('keyword', params.keyword)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemotePageResult<RemoteCategory>>(`/api/v1/categories${suffix}`)
}

export async function listRemoteAssets(params?: {
  kind?: ResourceLibraryKind
  keyword?: string
  page?: number
  pageSize?: number
}): Promise<RemotePageResult<RemoteAssetMeta>> {
  const qs = new URLSearchParams()
  if (params?.kind) qs.set('kind', params.kind)
  if (params?.keyword) qs.set('keyword', params.keyword)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemotePageResult<RemoteAssetMeta>>(`/api/v1/resources${suffix}`)
}

export async function getRemoteAssetDetail(id: string): Promise<RemoteAssetDetail> {
  return requestJson<RemoteAssetDetail>(`/api/v1/resources/${encodeURIComponent(id)}`)
}

export async function createRemoteAsset(payload: {
  kind: ResourceLibraryKind
  name: string
  categoryId?: string
  categoryName?: string
  description?: string
  canvasMode?: '2d' | '3d'
  imageFilePath?: string
}): Promise<RemoteAssetMeta> {
  return requestJson<RemoteAssetMeta>('/api/v1/resources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateRemoteAsset(
  id: string,
  payload: {
    name: string
    categoryId?: string
    categoryName?: string
    description?: string
    fonts?: string[]
    canvasMode?: '2d' | '3d'
  },
): Promise<RemoteAssetMeta> {
  return requestJson<RemoteAssetMeta>(`/api/v1/resources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

function dataUrlToPngFile(dataUrl: string, fileName: string): File | null {
  if (!dataUrl.startsWith('data:image/')) return null
  const commaIdx = dataUrl.indexOf(',')
  if (commaIdx < 0) return null
  try {
    const bin = atob(dataUrl.slice(commaIdx + 1))
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i)
    }
    return new File([bytes], fileName, { type: 'image/png' })
  } catch {
    return null
  }
}

export async function saveRemoteAssetDesign(
  id: string,
  asset: ResourceAsset,
  thumbnailDataUrl?: string | null,
): Promise<RemoteAssetMeta> {
  const form = new FormData()
  form.set('name', asset.name)
  form.set('description', asset.description ?? '')
  form.set('fonts', JSON.stringify([]))
  form.set('stateCount', String(asset.states.length))
  form.set('dataBindingCount', String(asset.dataBindings.length))
  form.set('animBindingCount', String(asset.animBindings.length))

  const jsonStr = JSON.stringify(asset)
  form.set('file', new File([jsonStr], `${asset.name || id}.json`, { type: 'application/json' }))

  if (thumbnailDataUrl) {
    const pngFile = dataUrlToPngFile(thumbnailDataUrl, `${asset.name || id}.png`)
    if (pngFile) {
      form.set('icon', pngFile)
    }
  }

  return requestJson<RemoteAssetMeta>(`/api/v1/resources/${encodeURIComponent(id)}/save`, {
    method: 'PUT',
    body: form,
  })
}

export async function duplicateRemoteAsset(id: string, name?: string): Promise<RemoteAssetMeta> {
  return requestJson<RemoteAssetMeta>(`/api/v1/resources/${encodeURIComponent(id)}/duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(name ? { name } : {}),
  })
}

export async function deleteRemoteAsset(id: string): Promise<void> {
  await requestJson<null>(`/api/v1/resources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function uploadRemoteFile(file: File, type: UploadCategory = 'resource'): Promise<RemoteFileInfo> {
  const form = new FormData()
  form.set('file', file)
  form.set('type', type)
  return requestJson<RemoteFileInfo>('/api/v1/files/upload', {
    method: 'POST',
    body: form,
  })
}

export async function batchUploadRemoteFiles(files: File[], type: UploadCategory = 'resource'): Promise<RemoteFileInfo[]> {
  const form = new FormData()
  for (const f of files) {
    form.append('files', f)
  }
  form.set('type', type)
  const data = await requestJson<{ files: RemoteFileInfo[] }>('/api/v1/files/batch-upload', {
    method: 'POST',
    body: form,
  })
  return data?.files ?? []
}

export function mergeRemoteMetaToResourceAsset(
  meta: RemoteAssetMeta,
  existing?: ResourceAsset,
  content?: Partial<ResourceAsset>,
): ResourceAsset {
  const baseNodes2d = content?.nodes2d ?? existing?.nodes2d ?? []
  const baseNodes3d = content?.nodes3d ?? existing?.nodes3d ?? []
  const baseStates = content?.states ?? existing?.states ?? []
  const baseDataBindings = content?.dataBindings ?? existing?.dataBindings ?? []
  const baseAnimBindings = content?.animBindings ?? existing?.animBindings ?? []
  return {
    id: meta.id,
    name: meta.name,
    kind: meta.kind,
    category: meta.categoryName || content?.category || existing?.category || '自定义',
    canvasMode: meta.canvasMode || '2d',
    width: content?.width ?? existing?.width ?? (meta.kind === 'symbol' ? 60 : 360),
    height: content?.height ?? existing?.height ?? (meta.kind === 'symbol' ? 60 : 240),
    description: meta.description ?? '',
    createdAt: meta.createdAt || existing?.createdAt || meta.updatedAt || new Date().toISOString(),
    updatedAt: meta.updatedAt || new Date().toISOString(),
    thumbnailUrl: meta.thumbnailUrl || content?.thumbnailUrl || existing?.thumbnailUrl,
    imageUrl: meta.imageUrl || content?.imageUrl || existing?.imageUrl,
    iconCanvas: diffIconCanvasConfig(content?.iconCanvas ?? existing?.iconCanvas),
    nodes2d: baseNodes2d,
    nodes3d: baseNodes3d,
    states:
      baseStates.length > 0
        ? baseStates
        : Array.from({ length: Math.max(0, meta.stateCount) }, (_, i) => ({
            id: `st-remote-${i}`,
            name: `状态 ${i + 1}`,
          })),
    defaultStateId: content?.defaultStateId ?? existing?.defaultStateId,
    dataBindings: baseDataBindings,
    animBindings: baseAnimBindings,
    plugin: content?.plugin ?? existing?.plugin,
    theme: content?.theme ?? existing?.theme,
  }
}
