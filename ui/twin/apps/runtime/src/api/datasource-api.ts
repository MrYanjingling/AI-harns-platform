import { requestJson, type RemotePageResult } from '@/api/resource-api'

export interface TLSClientConfig {
  enabled?: boolean
  skipTlsVerify?: boolean
  serverName?: string
  caCert?: string
  mutualTls?: boolean
  clientCert?: string
  clientKey?: string
  clearClientKey?: boolean
}

export type DatasourceType =
  | 'http'
  | 'database'
  | 'websocket'
  | 'mqtt'
  | 'redis'
  | 'kafka'
  | 'harnsGateway'
  | 'harnsIot'

export interface HTTPDatasourceConfig {
  baseUrl: string
  healthPath?: string
  timeoutMs?: number
  tls?: TLSClientConfig
  headers?: Record<string, string>
}

export interface HarnsGatewayDatasourceConfig {
  serverUrl: string
  gatewayId?: string
  secret?: string
  healthUrl?: string
  autoSyncDataset?: boolean
  timeoutMs?: number
  tls?: TLSClientConfig
  headers?: Record<string, string>
}

export interface HarnsIoTDatasourceConfig {
  serverUrl: string
  clientId?: string
  clientSecret?: string
  healthUrl?: string
  autoSyncDataset?: boolean
  timeoutMs?: number
  tls?: TLSClientConfig
  headers?: Record<string, string>
}

export interface RedisDatasourceConfig {
  mode?: 'single' | 'cluster' | 'sentinel'
  addresses: string[]
  masterName?: string
  db?: number
  username?: string
  password?: string
  maxActive?: number
  timeoutMs?: number
  tls?: TLSClientConfig
}

export interface DatasourceSyncResult {
  synced: number
  created: number
  updated: number
  message: string
}

export interface DatasourceItem {
  id: string
  name: string
  type: DatasourceType
  dbType?: string
  status: number
  config: Record<string, unknown>
  lastConnectStatus: number // 0=未测试, 1=成功, 2=失败
  lastConnectError?: string
  lastConnectTime?: string
  description?: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface DatasourceTestResult {
  connected: boolean
  status: number
  latencyMs: number
  message: string
  testedAt: string
}

export interface ListDatasourcesParams {
  page?: number
  pageSize?: number
  keyword?: string
  type?: string
  status?: string
}

export interface CreateDatasourcePayload {
  id?: string
  name: string
  type: DatasourceType
  dbType?: string
  status?: number
  config: Record<string, unknown>
  description?: string
}

export interface UpdateDatasourcePayload {
  name?: string
  dbType?: string
  status?: number
  config?: Record<string, unknown>
  description?: string
}

export interface TestDatasourcePayload {
  id?: string
  type: DatasourceType
  dbType?: string
  config: Record<string, unknown>
}

function jsonHeaders(lang?: string): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (lang) headers['Accept-Language'] = lang
  return headers
}

export async function listDatasources(
  params: ListDatasourcesParams = {},
  lang?: string,
): Promise<RemotePageResult<DatasourceItem>> {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params.type) qs.set('type', params.type)
  if (params.status !== undefined && params.status !== '') qs.set('status', params.status)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemotePageResult<DatasourceItem>>(`/api/v1/datasources${suffix}`, {
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function getDatasource(id: string, lang?: string): Promise<DatasourceItem> {
  return requestJson<DatasourceItem>(`/api/v1/datasources/${encodeURIComponent(id)}`, {
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function createDatasource(
  payload: CreateDatasourcePayload,
  lang?: string,
): Promise<DatasourceItem> {
  return requestJson<DatasourceItem>('/api/v1/datasources', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function updateDatasource(
  id: string,
  payload: UpdateDatasourcePayload,
  lang?: string,
): Promise<DatasourceItem> {
  return requestJson<DatasourceItem>(`/api/v1/datasources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function updateDatasourceStatus(
  id: string,
  status: number,
  lang?: string,
): Promise<void> {
  await requestJson<void>(`/api/v1/datasources/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: jsonHeaders(lang),
    body: JSON.stringify({ status }),
  })
}

export async function deleteDatasource(id: string, lang?: string): Promise<void> {
  await requestJson<void>(`/api/v1/datasources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function testDatasourceConfig(
  payload: TestDatasourcePayload,
  lang?: string,
): Promise<DatasourceTestResult> {
  return requestJson<DatasourceTestResult>('/api/v1/datasources/test', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function testDatasourceById(
  id: string,
  lang?: string,
): Promise<DatasourceTestResult> {
  return requestJson<DatasourceTestResult>(`/api/v1/datasources/${encodeURIComponent(id)}/test`, {
    method: 'POST',
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function syncDatasourceDatasets(
  id: string,
  lang?: string,
): Promise<DatasourceSyncResult> {
  return requestJson<DatasourceSyncResult>(
    `/api/v1/datasources/${encodeURIComponent(id)}/sync-datasets`,
    {
      method: 'POST',
      headers: lang ? { 'Accept-Language': lang } : undefined,
    },
  )
}
