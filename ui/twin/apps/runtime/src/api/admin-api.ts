import { getCurrentLocale, translateRuntime } from '@/providers/I18nProvider'

export const ADMIN_TOKEN_KEY = 'harns-twin-runtime:admin-token'
export const ADMIN_USER_KEY = 'harns-twin-runtime:admin-user'
export const ADMIN_AUTH_EXPIRED_EVENT = 'harns-twin-runtime:auth-expired'

export class AdminApiError extends Error {
  readonly status: number
  readonly code: number

  constructor(status: number, code: number, message: string) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
  }
}

export interface AdminUser {
  id: string
  version: number
  userName: string
  userNo: string
  nickName: string
  gender: string
  mail: string
  phone: string
  note: string
  lastLoginTime?: string | null
  loginFailureTimes: number
  expireTimes: number
  status: 'enabled' | 'disabled' | string
  createdTime?: string
  updatedTime?: string
}

export interface PageResult<T> {
  total: number
  page: number
  pageSize: number
  list: T[]
}

export function getAdminToken(): string {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function getStoredAdminUser(): AdminUser | null {
  try {
    const raw = window.localStorage.getItem(ADMIN_USER_KEY)
    return raw ? (JSON.parse(raw) as AdminUser) : null
  } catch {
    return null
  }
}

export function setAdminSession(token: string, user: AdminUser): void {
  try {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token)
    window.localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user))
  } catch {
    // ignore storage quota errors
  }
}

export function clearAdminSession(): void {
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY)
    window.localStorage.removeItem(ADMIN_USER_KEY)
  } catch {
    // ignore storage errors
  }
}

interface Envelope<T> {
  code: number
  message?: string
  data?: T
  errors?: Array<{ code: number; message: string; field?: string }>
}

export async function requestAdmin<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers ?? {})
  const token = getAdminToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (!headers.has('Accept-Language')) {
    headers.set('Accept-Language', getCurrentLocale())
  }

  const resp = await fetch(path, {
    ...options,
    headers,
  })

  let payload: Envelope<T> | null = null
  try {
    payload = (await resp.json()) as Envelope<T>
  } catch {
    payload = null
  }

  const msg =
    payload?.errors?.[0]?.message ||
    payload?.message ||
    translateRuntime('common.requestFailed', { status: resp.status })

  if (resp.status === 401 && !path.endsWith('/auth/login')) {
    clearAdminSession()
    window.dispatchEvent(new Event(ADMIN_AUTH_EXPIRED_EVENT))
    throw new AdminApiError(401, payload?.code ?? 401, msg)
  }

  if (!resp.ok || !payload || payload.code !== 200) {
    throw new AdminApiError(resp.status, payload?.code ?? resp.status, msg)
  }

  return payload.data as T
}

export interface SystemInfo {
  service: string
  publicUrl: string
  storageDriver: string
  version?: string
  releaseVersion?: string
  commitId?: string
  hardwareId?: string
  architecture?: string
  cpuModel?: string
  osVersion?: string
  kernelVersion?: string
  runtimeId?: string
}

export async function getSystemInfo(): Promise<SystemInfo> {
  return requestAdmin<SystemInfo>('/api/v1/system/info')
}

export interface RuntimeMeta {
  id: string
  name: string
  secret: string
  version: string
  initTime: string
  modTime?: string
  totalUptime: string
  currentUptime: string
}

export interface RuntimeUsageInfo {
  Total: string
  Used: string
  UsedPercent: string
}

export interface RuntimeCpuResponse {
  cpus?: {
    '1min'?: string
    '5min'?: string
    '15min'?: string
  }
}

export interface RuntimeMemResponse {
  mem?: RuntimeUsageInfo
}

export interface RuntimeDiskResponse {
  disk?: Record<string, RuntimeUsageInfo>
}

export async function getRuntimeMeta(): Promise<RuntimeMeta> {
  return requestAdmin<RuntimeMeta>('/api/v1/runtimeMeta')
}

export async function getRuntimeCpu(): Promise<RuntimeCpuResponse> {
  return requestAdmin<RuntimeCpuResponse>('/api/v1/runtimeCpu')
}

export async function getRuntimeMem(): Promise<RuntimeMemResponse> {
  return requestAdmin<RuntimeMemResponse>('/api/v1/runtimeMem')
}

export async function getRuntimeDisk(): Promise<RuntimeDiskResponse> {
  return requestAdmin<RuntimeDiskResponse>('/api/v1/runtimeDisk')
}

export async function loginAdmin(username: string, password: string): Promise<{ token: string; user: AdminUser }> {
  const res = await requestAdmin<{ token: string; user: AdminUser }>('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  setAdminSession(res.token, res.user)
  return res
}

export async function logoutAdmin(): Promise<void> {
  try {
    await requestAdmin<unknown>('/api/v1/auth/logout', { method: 'POST' })
  } catch {
    // ignore logout transport error
  } finally {
    clearAdminSession()
  }
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  return requestAdmin<AdminUser>('/api/v1/auth/me')
}

export interface RuntimeSceneItem {
  id: string
  category: string
  name: string
  description: string
  mode: string
  nodeCount: number
  releaseVersion: string
  packageId: string
  thumbnailUrl: string
  referencedSceneIds: string[]
  referencedByCount: number
  linkCount: number
  datasourceCount: number
  status: number
  sourceUpdatedAt: string
  importedBy: string
  importedAt: string
}

export interface ImportBundleResult {
  packageId: string
  entrySceneId: string
  entrySceneName: string
  releaseVersion: string
  importedScenes: string[]
  skippedOlderScenes: string[]
  datasourcesAdded: number
  datasourcesUpdated: number
  datasourcesKept: number
  datasetsUpserted: number
  filesWritten: number
}

export async function listRuntimeScenes(params?: {
  page?: number
  pageSize?: number
  category?: string
  keyword?: string
  status?: string
}): Promise<PageResult<RuntimeSceneItem>> {
  const qs = new URLSearchParams()
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params?.category) qs.set('category', params.category)
  if (params?.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params?.status !== undefined && params?.status !== '') qs.set('status', params.status)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestAdmin<PageResult<RuntimeSceneItem>>(`/api/v1/scenes${suffix}`)
}

export async function importBundleFile(file: File): Promise<ImportBundleResult> {
  const form = new FormData()
  form.append('file', file)
  return requestAdmin<ImportBundleResult>('/api/v1/bundles/import', {
    method: 'POST',
    body: form,
  })
}

export async function updateRuntimeSceneStatus(id: string, status: 0 | 1): Promise<void> {
  await requestAdmin<unknown>(`/api/v1/scenes/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

export interface DeleteSceneResult {
  deletedSceneId: string
  deletedDatasources: string[]
  deletedDatasets: string[]
  deletedFiles: string[]
}

export async function deleteRuntimeScene(id: string, force = false): Promise<DeleteSceneResult> {
  const suffix = force ? '?force=true' : ''
  return requestAdmin<DeleteSceneResult>(
    `/api/v1/scenes/${encodeURIComponent(id)}${suffix}`,
    { method: 'DELETE' },
  )
}

export interface PublishLinkItem {
  id: string
  sceneId: string
  name: string
  publishCode: string
  authMode: 'public' | 'accessToken'
  accessToken?: string
  ipWhitelist: string
  allowControl: boolean
  expiresAt?: string | null
  enabled: boolean
  policyVersion: number
  visitCount: number
  lastVisitAt?: string | null
  lastVisitIp: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface UpsertPublishLinkPayload {
  name: string
  authMode: 'public' | 'accessToken'
  ipWhitelist: string
  allowControl: boolean
  expiresAt?: string | null
  enabled?: boolean
}

export async function listSceneLinks(sceneId: string): Promise<PublishLinkItem[]> {
  return requestAdmin<PublishLinkItem[]>(
    `/api/v1/scenes/${encodeURIComponent(sceneId)}/links`,
  )
}

export async function createSceneLink(
  sceneId: string,
  payload: UpsertPublishLinkPayload,
): Promise<PublishLinkItem> {
  return requestAdmin<PublishLinkItem>(
    `/api/v1/scenes/${encodeURIComponent(sceneId)}/links`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
}

export async function updatePublishLink(
  linkId: string,
  payload: UpsertPublishLinkPayload,
): Promise<PublishLinkItem> {
  return requestAdmin<PublishLinkItem>(`/api/v1/links/${encodeURIComponent(linkId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updatePublishLinkStatus(
  linkId: string,
  enabled: boolean,
): Promise<PublishLinkItem> {
  return requestAdmin<PublishLinkItem>(
    `/api/v1/links/${encodeURIComponent(linkId)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    },
  )
}

export async function resetPublishLinkToken(linkId: string): Promise<PublishLinkItem> {
  return requestAdmin<PublishLinkItem>(
    `/api/v1/links/${encodeURIComponent(linkId)}/reset-token`,
    { method: 'POST' },
  )
}

export async function deletePublishLink(linkId: string): Promise<void> {
  await requestAdmin<unknown>(`/api/v1/links/${encodeURIComponent(linkId)}`, {
    method: 'DELETE',
  })
}

// ── Admin Users ──

export interface CreateUserPayload {
  userName: string
  password: string
  userNo?: string
  nickName?: string
  gender?: string
  mail?: string
  phone?: string
  note?: string
  status?: 'enabled' | 'disabled'
}

export interface UpdateUserPayload {
  version: number
  userNo?: string
  nickName?: string
  gender?: string
  mail?: string
  phone?: string
  note?: string
  status?: 'enabled' | 'disabled'
}

export async function listAdminUsers(params?: {
  page?: number
  pageSize?: number
  keyword?: string
}): Promise<PageResult<AdminUser>> {
  const qs = new URLSearchParams()
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params?.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestAdmin<PageResult<AdminUser>>(`/api/v1/users${suffix}`)
}

export async function createAdminUser(payload: CreateUserPayload): Promise<AdminUser> {
  return requestAdmin<AdminUser>('/api/v1/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateAdminUser(id: string, payload: UpdateUserPayload): Promise<AdminUser> {
  return requestAdmin<AdminUser>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateAdminUserStatus(
  id: string,
  status: 'enabled' | 'disabled',
): Promise<void> {
  await requestAdmin<unknown>(`/api/v1/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

export async function resetAdminUserPassword(id: string, newPassword: string): Promise<void> {
  await requestAdmin<unknown>(`/api/v1/users/${encodeURIComponent(id)}/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newPassword }),
  })
}

export async function deleteAdminUser(id: string): Promise<void> {
  await requestAdmin<unknown>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface LicenseInfo {
  maxDashboard: number
  maxScada: number
  maxScene3D: number
  contact: string
  contactEmail: string
  company: string
  licenseExpiresAt: string
  softwareRunDeadline: string
}

export interface LicenseStatus {
  status: 'unauthorized' | 'authorized' | 'expired' | string
  license?: LicenseInfo
}

export async function getLicense(): Promise<LicenseStatus> {
  return requestAdmin<LicenseStatus>('/api/v1/license')
}

export async function importLicense(data: string): Promise<LicenseStatus> {
  return requestAdmin<LicenseStatus>('/api/v1/license/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
  })
}

export interface ControlActionLogItem {
  propertyKey: string
  propertyName: string
  targetKey: string
  targetName: string
  actionType?: string
  value: unknown
}

export interface ControlLogItem {
  id: string
  sceneId: string
  sceneName: string
  datasourceId: string
  datasourceName: string
  datasetId: string
  datasetName: string
  actionCount: number
  propertySummary: string
  targetSummary: string
  actions: ControlActionLogItem[]
  resultStatus: string
  errorMessage?: string
  linkId: string
  linkName: string
  sessionId: string
  clientIp: string
  userAgent: string
  createdTime: string
  durationMs: number
}

export interface ControlLogListParams {
  page?: number
  pageSize?: number
  sceneId?: string
  datasourceId?: string
  datasetId?: string
  linkId?: string
  sessionId?: string
  resultStatus?: string
  keyword?: string
  startTime?: string
  endTime?: string
}

export async function listControlLogs(
  params: ControlLogListParams = {},
): Promise<PageResult<ControlLogItem>> {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params.sceneId) qs.set('sceneId', params.sceneId)
  if (params.datasourceId) qs.set('datasourceId', params.datasourceId)
  if (params.datasetId) qs.set('datasetId', params.datasetId)
  if (params.linkId) qs.set('linkId', params.linkId)
  if (params.sessionId) qs.set('sessionId', params.sessionId)
  if (params.resultStatus) qs.set('resultStatus', params.resultStatus)
  if (params.keyword !== undefined) qs.set('keyword', params.keyword.trim())
  if (params.startTime) qs.set('startTime', params.startTime)
  if (params.endTime) qs.set('endTime', params.endTime)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestAdmin<PageResult<ControlLogItem>>(`/api/v1/control-logs${suffix}`)
}

export async function subscribeControlLogs(
  signal: AbortSignal,
  onLog: (log: ControlLogItem) => void,
): Promise<void> {
  const headers = new Headers({ Accept: 'text/event-stream' })
  const token = getAdminToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const resp = await fetch('/api/v1/control-logs/stream', { headers, signal })
  if (!resp.ok || !resp.body) {
    throw new AdminApiError(resp.status, resp.status, `Stream failed (${resp.status})`)
  }
  const reader = resp.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  const dispatch = (block: string) => {
    let data = ''
    for (const line of block.split('\n')) {
      if (line.startsWith('data:')) data += line.slice(5).trimStart()
    }
    if (!data) return
    try {
      onLog(JSON.parse(data) as ControlLogItem)
    } catch {
      // ignore malformed event
    }
  }
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let idx = buffer.indexOf('\n\n')
    while (idx >= 0) {
      dispatch(buffer.slice(0, idx))
      buffer = buffer.slice(idx + 2)
      idx = buffer.indexOf('\n\n')
    }
  }
}
