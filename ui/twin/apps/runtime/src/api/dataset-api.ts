import { requestJson, type RemotePageResult } from '@/api/resource-api'
import type { DatasourceType } from '@/api/datasource-api'

export type DatasetDataShape = 'object' | 'array'

export interface DatasetFieldSchema {
  fieldKey: string
  fieldName: string
  valueType: 'string' | 'number' | 'boolean' | 'object' | 'array' | string
  rawDataType?: string
  accessMode?: 'r' | 'w' | 'rw' | string
  writable?: boolean
  unit?: string
  sampleValue?: unknown
}

export interface DatasetControlActionItem {
  name: string
  value: unknown
}

export interface DatasetControlResult {
  accepted: number
}

export interface DatasetControlTestResult {
  ok: boolean
  message: string
  data?: unknown
  latencyMs: number
}

export interface IoTDeviceItem {
  id: string
  thingModelId: string
  deviceKey: string
  deviceName: string
  enable: number
  onlineStatus: number
  lastActiveTime?: number
}

export interface HTTPQueryParam {
  key: string
  value: string
}

export interface HTTPDatasetQueryConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  path: string
  headers?: Record<string, string>
  queryParams?: HTTPQueryParam[]
  bodyType?: 'none' | 'json' | 'x-www-form-urlencoded' | 'form-data'
  body?: string
  formBody?: HTTPQueryParam[]
  dynamicTestData?: Record<string, unknown>
  responsePath?: string
  transformScript?: string
  samplePayload?: unknown
}

export interface DatasetItem {
  id: string
  datasourceId: string
  name: string
  type: DatasourceType
  purpose: number
  dataShape: DatasetDataShape
  refreshIntervalMs: number
  status: number
  queryConfig: Record<string, unknown>
  fieldsSchema: DatasetFieldSchema[]
  fieldCount?: number
  description?: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface MQTTSchemaSyncResult {
  payload: string
  data?: unknown
  dataShape: DatasetDataShape
  fields: DatasetFieldSchema[]
  message: string
}

export interface WebSocketSchemaSyncRequest {
  datasourceId: string
  subscribeMessage?: string
  responsePath?: string
  transformScript?: string
}

export interface DatasetTestResult {
  ok: boolean
  dataShape: DatasetDataShape
  fields: DatasetFieldSchema[]
  data?: unknown
  rowCount: number
  latencyMs: number
  message: string
}

export interface ListDatasetsParams {
  page?: number
  pageSize?: number
  keyword?: string
  datasourceId?: string
  type?: string
  status?: string
  includeFields?: boolean
}

export interface CreateDatasetPayload {
  id?: string
  datasourceId: string
  name: string
  purpose?: number
  dataShape?: DatasetDataShape
  refreshIntervalMs?: number
  status?: number
  queryConfig: Record<string, unknown>
  fieldsSchema?: DatasetFieldSchema[]
  description?: string
}

export interface UpdateDatasetPayload {
  datasourceId?: string
  name?: string
  purpose?: number
  dataShape?: DatasetDataShape
  refreshIntervalMs?: number
  status?: number
  queryConfig?: Record<string, unknown>
  fieldsSchema?: DatasetFieldSchema[]
  description?: string
}

export interface TestDatasetPayload {
  datasourceId: string
  queryConfig: Record<string, unknown>
  params?: Record<string, string>
}

function jsonHeaders(lang?: string): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (lang) headers['Accept-Language'] = lang
  return headers
}

export async function listDatasets(
  params: ListDatasetsParams = {},
  lang?: string,
): Promise<RemotePageResult<DatasetItem>> {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params.datasourceId) qs.set('datasourceId', params.datasourceId)
  if (params.type) qs.set('type', params.type)
  if (params.status !== undefined && params.status !== '') qs.set('status', params.status)
  if (params.includeFields) qs.set('includeFields', 'true')
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemotePageResult<DatasetItem>>(`/api/v1/datasets${suffix}`, {
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function getDataset(id: string, lang?: string): Promise<DatasetItem> {
  return requestJson<DatasetItem>(`/api/v1/datasets/${encodeURIComponent(id)}`, {
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function createDataset(
  payload: CreateDatasetPayload,
  lang?: string,
): Promise<DatasetItem> {
  return requestJson<DatasetItem>('/api/v1/datasets', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function updateDataset(
  id: string,
  payload: UpdateDatasetPayload,
  lang?: string,
): Promise<DatasetItem> {
  return requestJson<DatasetItem>(`/api/v1/datasets/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function updateDatasetStatus(
  id: string,
  status: number,
  lang?: string,
): Promise<void> {
  await requestJson<void>(`/api/v1/datasets/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: jsonHeaders(lang),
    body: JSON.stringify({ status }),
  })
}

export async function deleteDataset(id: string, lang?: string): Promise<void> {
  await requestJson<void>(`/api/v1/datasets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: lang ? { 'Accept-Language': lang } : undefined,
  })
}

export async function batchDeleteDatasets(
  ids: string[],
  lang?: string,
): Promise<{ deleted: number }> {
  return requestJson<{ deleted: number }>('/api/v1/datasets/batch-delete', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify({ ids }),
  })
}

export async function testDatasetConfig(
  payload: TestDatasetPayload,
  lang?: string,
): Promise<DatasetTestResult> {
  return requestJson<DatasetTestResult>('/api/v1/datasets/test', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function testDatasetById(
  id: string,
  options: { params?: Record<string, string>; syncSchema?: boolean } = {},
  lang?: string,
): Promise<DatasetTestResult> {
  return requestJson<DatasetTestResult>(`/api/v1/datasets/${encodeURIComponent(id)}/test`, {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(options),
  })
}

export async function syncMqttDatasetSchema(
  payload: {
    datasourceId: string
    topic: string
    qos?: number
    responsePath?: string
    transformScript?: string
  },
  lang?: string,
): Promise<MQTTSchemaSyncResult> {
  return requestJson<MQTTSchemaSyncResult>('/api/v1/datasets/sync-mqtt-schema', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function syncWebSocketDatasetSchema(
  payload: WebSocketSchemaSyncRequest,
  lang?: string,
): Promise<MQTTSchemaSyncResult> {
  return requestJson<MQTTSchemaSyncResult>('/api/v1/datasets/sync-websocket-schema', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function controlDatasetById(
  id: string,
  actions: DatasetControlActionItem[],
  lang?: string,
): Promise<DatasetControlResult> {
  return requestJson<DatasetControlResult>(`/api/v1/datasets/${encodeURIComponent(id)}/control`, {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify({ actions }),
  })
}

export async function testDatasetControlConfig(
  payload: {
    datasourceId: string
    queryConfig: Record<string, unknown>
    params?: Record<string, unknown>
  },
  lang?: string,
): Promise<DatasetControlTestResult> {
  return requestJson<DatasetControlTestResult>('/api/v1/datasets/test-control', {
    method: 'POST',
    headers: jsonHeaders(lang),
    body: JSON.stringify(payload),
  })
}

export async function listDatasetDevices(
  id: string,
  keyword?: string,
  lang?: string,
): Promise<{ total: number; list: IoTDeviceItem[] }> {
  const qs = new URLSearchParams()
  if (keyword?.trim()) qs.set('keyword', keyword.trim())
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<{ total: number; list: IoTDeviceItem[] }>(
    `/api/v1/datasets/${encodeURIComponent(id)}/devices${suffix}`,
    {
      headers: lang ? { 'Accept-Language': lang } : undefined,
    },
  )
}
