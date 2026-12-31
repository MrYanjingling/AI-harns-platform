import {
  buildQuery,
  getLocale,
  getSessionToken,
  notifySessionExpired,
  request,
  type RequestOptions,
} from '@harns/core'
import type {
  AddVariablesResult,
  AIChatAttachment,
  AIChatMessage,
  AIChatResponse,
  AIToolApproval,
  AISettings,
  AIModelPayload,
  Collection,
  CollectionAction,
  CollectionDetail,
  CollectionPayload,
  CollectionVariable,
  CollectionVariableInput,
  Driver,
  DriverGroup,
  DriverPayload,
  DriverSchemaResponse,
  GatewayCpuResponse,
  GatewayDiskResponse,
  GatewayMemResponse,
  GatewayMeta,
  GatewayUser,
  GatewayUserPayload,
  LicenseStatus,
  LoginPayload,
  LoginResult,
  PageResp,
  PushConnector,
  PushConnectorPayload,
  PushGroup,
  PushGroupPayload,
  SimulatorDataType,
  SimulatorMode,
  SimulatorPoint,
  SimulatorState,
  SystemInfoMeta,
  ScreenItem,
  ScreenSettings,
  ScreenPayload,
  PublicScreen,
  GatewayUpdateState,
  GatewayUpdateSettingsPayload,
} from './types'

/** 网关与平台共用统一响应信封。 */
interface GatewayEnvelope<T> {
  code: number
  message?: string
  data: T
}

async function gatewayData<T>(path: string, options?: RequestOptions): Promise<T> {
  const { data } = await request<GatewayEnvelope<T>>('gateway', path, options)
  return data.data
}

export function gatewayBaseUrl(): string {
  return import.meta.env.VITE_GATEWAY_BASE || '/api/v1'
}

/** SSE/文件下载等直接 fetch 场景复用网关认证头。 */
export function gatewayAuthHeaders(accept: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'Accept-Language': getLocale(),
  }
  const token = getSessionToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

/** 直接 fetch 的 SSE/导出请求没有经过 request(),这里补齐过期会话处理。 */
export async function handleGatewayAuthFailure(response: Response): Promise<void> {
  if (response.status !== 401 && response.status !== 400) return
  const payload = (await response.clone().json().catch(() => null)) as {
    code?: number
  } | null
  if (response.status === 401 || payload?.code === 10030) {
    notifySessionExpired()
  }
}

export function login(payload: LoginPayload): Promise<LoginResult> {
  return gatewayData<LoginResult>('/auth/login', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  })
}

export function logout(): Promise<null> {
  return gatewayData<null>('/auth/logout', { method: 'POST' })
}

interface ListQuery {
  page?: number
  pageSize?: number
  keyword?: string
  driverType?: string
  driverModel?: string
  type?: string
  connectorId?: string
}

/* ---------------- 采集器 ---------------- */

export function listCollections(query: ListQuery = {}): Promise<PageResp<Collection>> {
  return gatewayData<PageResp<Collection>>(
    `/collections${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
      driverType: query.driverType,
      driverModel: query.driverModel,
    })}`,
  )
}

export function getCollection(id: string): Promise<CollectionDetail> {
  return gatewayData<CollectionDetail>(`/collections/${id}`)
}

export function createCollection(payload: CollectionPayload): Promise<CollectionDetail> {
  return gatewayData<CollectionDetail>('/collections', { method: 'POST', body: payload })
}

export function updateCollection(
  id: string,
  payload: CollectionPayload,
): Promise<CollectionDetail> {
  return gatewayData<CollectionDetail>(`/collections/${id}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deleteCollection(id: string): Promise<{ deleted: number }> {
  return gatewayData<{ deleted: number }>(`/collections/${id}`, { method: 'DELETE' })
}

export function startCollection(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/collections/${id}/start`, { method: 'POST' })
}

export function stopCollection(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/collections/${id}/stop`, { method: 'POST' })
}

export function restartCollection(id: string): Promise<{ restarted: boolean }> {
  return gatewayData<{ restarted: boolean }>(`/collections/${id}/restart`, { method: 'POST' })
}

export function setCollectionEnable(id: string, enable: boolean): Promise<{ enable: boolean }> {
  return gatewayData<{ enable: boolean }>(`/collections/${id}/enable`, {
    method: 'PUT',
    body: { enable },
  })
}

export function listCollectionVariables(
  id: string,
  query: ListQuery = {},
): Promise<PageResp<CollectionVariable>> {
  return gatewayData<PageResp<CollectionVariable>>(
    `/collections/${id}/variables${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
    })}`,
  )
}

export function addCollectionVariables(
  id: string,
  variables: CollectionVariableInput[],
): Promise<AddVariablesResult> {
  return gatewayData<AddVariablesResult>(`/collections/${id}/variables`, {
    method: 'POST',
    body: variables,
  })
}

export function updateCollectionVariables(
  id: string,
  variables: CollectionVariableInput[],
): Promise<CollectionVariable[]> {
  return gatewayData<CollectionVariable[]>(`/collections/${id}/variables`, {
    method: 'PUT',
    body: variables,
  })
}

export function deleteCollectionVariables(
  id: string,
  names: string[],
): Promise<{ deleted: number }> {
  return gatewayData<{ deleted: number }>(`/collections/${id}/variables`, {
    method: 'DELETE',
    body: names,
  })
}

export function deliverCollectionAction(
  id: string,
  actions: CollectionAction[],
): Promise<{ accepted: number }> {
  return gatewayData<{ accepted: number }>(`/collections/${id}/action`, {
    method: 'PUT',
    body: { actions },
  })
}

/* ---------------- 驱动 ---------------- */

export async function listDriverGroups(driverType?: string): Promise<DriverGroup[]> {
  const data = await gatewayData<{ groups: DriverGroup[] }>(
    `/drivers${buildQuery({ driverType })}`,
  )
  return data.groups ?? []
}

export async function listDriversFlat(driverType?: string): Promise<Driver[]> {
  const data = await gatewayData<{ drivers: Driver[] }>(
    `/drivers${buildQuery({ driverType, flat: true })}`,
  )
  return data.drivers ?? []
}

export function getDriver(id: string): Promise<Driver> {
  return gatewayData<Driver>(`/drivers/${id}`)
}

export function getDriverSchema(driverModel: string): Promise<DriverSchemaResponse> {
  return gatewayData<DriverSchemaResponse>(
    `/drivers/schema${buildQuery({ driverModel })}`,
  )
}

export function createDriver(payload: DriverPayload): Promise<Driver> {
  return gatewayData<Driver>('/drivers', { method: 'POST', body: payload })
}

export function updateDriver(id: string, payload: DriverPayload): Promise<Driver> {
  return gatewayData<Driver>(`/drivers/${id}`, { method: 'PUT', body: payload })
}

export function deleteDriver(id: string): Promise<null> {
  return gatewayData<null>(`/drivers/${id}`, { method: 'DELETE' })
}

export function uploadDriverPlugin(id: string, file: File): Promise<Driver> {
  const formData = new FormData()
  formData.append('file', file)
  return gatewayData<Driver>(`/drivers/${id}/plugin`, {
    method: 'POST',
    formData,
  })
}

export async function downloadDriverPluginTemplate(id: string): Promise<Blob> {
  const response = await fetch(`${gatewayBaseUrl()}/drivers/${id}/template`, {
    headers: gatewayAuthHeaders('application/zip'),
  })
  if (!response.ok) {
    throw new Error(await response.text())
  }
  return response.blob()
}

/* ---------------- AI 配置 ---------------- */

export function getAISettings(): Promise<AISettings> {
  return gatewayData<AISettings>('/ai/settings')
}

export function chatWithAssistant(
  messages: AIChatMessage[],
  attachments: AIChatAttachment[] = [],
  confirmation?: { pendingId: string; approvals: AIToolApproval[] },
): Promise<AIChatResponse> {
  return gatewayData<AIChatResponse>('/ai/chat', {
    method: 'POST',
    body: {
      messages,
      attachments: attachments.map((item) => ({
        name: item.name,
        content: item.content,
      })),
      pendingId: confirmation?.pendingId,
      approvals: confirmation?.approvals,
    },
  })
}

export function uploadAssistantDocuments(files: File[]): Promise<AIChatAttachment[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  return gatewayData<{ documents: AIChatAttachment[] }>('/ai/documents', {
    method: 'POST',
    formData,
  }).then((data) => data.documents)
}


export function updateAISettings(payload: {
  assistantEnabled: boolean
  visionEnabled: boolean
  mcpEnabled: boolean
}): Promise<AISettings> {
  return gatewayData<AISettings>('/ai/settings', { method: 'PUT', body: payload })
}

export function updateAIModel(payload: AIModelPayload): Promise<AISettings> {
  return gatewayData<AISettings>('/ai/model', { method: 'PUT', body: payload })
}

export function testAIModel(payload: AIModelPayload): Promise<{ success: boolean }> {
  return gatewayData<{ success: boolean }>('/ai/model/test', {
    method: 'POST',
    body: payload,
  })
}

export function updateAIImageModel(payload: AIModelPayload): Promise<AISettings> {
  return gatewayData<AISettings>('/ai/image-model', { method: 'PUT', body: payload })
}

export function testAIImageModel(payload: AIModelPayload): Promise<{ success: boolean }> {
  return gatewayData<{ success: boolean }>('/ai/image-model/test', {
    method: 'POST',
    body: payload,
  })
}



/* ---------------- 推送 ---------------- */

export function listPushConnectors(
  query: Pick<ListQuery, 'page' | 'pageSize' | 'keyword' | 'type'> = {},
): Promise<PageResp<PushConnector>> {
  return gatewayData<PageResp<PushConnector>>(
    `/push/connectors${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
      type: query.type,
    })}`,
  )
}

export function createPushConnector(payload: PushConnectorPayload): Promise<PushConnector> {
  return gatewayData<PushConnector>('/push/connectors', { method: 'POST', body: payload })
}

export function updatePushConnector(
  id: string,
  payload: PushConnectorPayload,
): Promise<PushConnector> {
  return gatewayData<PushConnector>(`/push/connectors/${id}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deletePushConnector(
  id: string,
  cascade = false,
): Promise<{ deleted: boolean }> {
  return gatewayData<{ deleted: boolean }>(
    `/push/connectors/${id}${buildQuery({ cascade })}`,
    { method: 'DELETE' },
  )
}

export function startPushConnector(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/connectors/${id}/start`, {
    method: 'POST',
  })
}

export function stopPushConnector(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/connectors/${id}/stop`, {
    method: 'POST',
  })
}

export function restartPushConnector(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/connectors/${id}/restart`, {
    method: 'POST',
  })
}

export function listPushGroups(
  query: Pick<ListQuery, 'page' | 'pageSize' | 'keyword' | 'connectorId'> = {},
): Promise<PageResp<PushGroup>> {
  return gatewayData<PageResp<PushGroup>>(
    `/push/groups${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
      connectorId: query.connectorId,
    })}`,
  )
}

export function createPushGroup(payload: PushGroupPayload): Promise<PushGroup> {
  return gatewayData<PushGroup>('/push/groups', { method: 'POST', body: payload })
}

export function updatePushGroup(
  id: string,
  payload: PushGroupPayload,
): Promise<PushGroup> {
  return gatewayData<PushGroup>(`/push/groups/${id}`, { method: 'PUT', body: payload })
}

export function deletePushGroup(id: string): Promise<{ deleted: boolean }> {
  return gatewayData<{ deleted: boolean }>(`/push/groups/${id}`, { method: 'DELETE' })
}

export function startPushGroup(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/groups/${id}/start`, { method: 'POST' })
}

export function stopPushGroup(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/groups/${id}/stop`, { method: 'POST' })
}

export function restartPushGroup(id: string): Promise<{ status: string }> {
  return gatewayData<{ status: string }>(`/push/groups/${id}/restart`, { method: 'POST' })
}

/* ---------------- 网关资源 ---------------- */

export async function getGatewayMeta(): Promise<GatewayMeta> {
  const { data, etag } = await request<GatewayEnvelope<GatewayMeta>>('gateway', '/gatewayMeta')
  return { ...data.data, eTag: data.data.eTag || etag || '' }
}

export function getSystemInfo(): Promise<SystemInfoMeta> {
  return gatewayData<SystemInfoMeta>('/systemInfo')
}

export function getLicense(): Promise<LicenseStatus> {
  return gatewayData<LicenseStatus>('/license')
}

export function importLicense(data: string): Promise<LicenseStatus> {
  return gatewayData<LicenseStatus>('/license/import', {
    method: 'POST',
    body: { data },
  })
}

/* ---------------- 用户 ---------------- */

export function listUsers(query: ListQuery = {}): Promise<PageResp<GatewayUser>> {
  return gatewayData<PageResp<GatewayUser>>(
    `/users${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
    })}`,
  )
}

export function createUser(payload: GatewayUserPayload): Promise<GatewayUser> {
  return gatewayData<GatewayUser>('/users', { method: 'POST', body: payload })
}

export function updateUser(
  id: string,
  payload: Omit<GatewayUserPayload, 'password'>,
): Promise<GatewayUser> {
  return gatewayData<GatewayUser>(`/users/${id}`, { method: 'PUT', body: payload })
}

export function deleteUser(id: string): Promise<{ deleted: boolean }> {
  return gatewayData<{ deleted: boolean }>(`/users/${id}`, { method: 'DELETE' })
}

export function resetUserPassword(id: string): Promise<GatewayUser> {
  return gatewayData<GatewayUser>(`/users/${id}/password/reset`, { method: 'POST' })
}

export function getGatewayCpu(): Promise<GatewayCpuResponse> {
  return gatewayData<GatewayCpuResponse>('/gatewayCpu')
}

export function getGatewayMem(): Promise<GatewayMemResponse> {
  return gatewayData<GatewayMemResponse>('/gatewayMem')
}

export function getGatewayDisk(): Promise<GatewayDiskResponse> {
  return gatewayData<GatewayDiskResponse>('/gatewayDisk')
}

/* ---------------- 设备模拟 ---------------- */

export function getSimulator(): Promise<SimulatorState> {
  return gatewayData<SimulatorState>('/simulator')
}

export function openSimulator(port: number): Promise<SimulatorState> {
  return gatewayData<SimulatorState>('/simulator/open', {
    method: 'POST',
    body: { port },
  })
}

export function closeSimulator(): Promise<SimulatorState> {
  return gatewayData<SimulatorState>('/simulator/close', { method: 'POST' })
}

export function createSimulatorPoint(
  address: number,
  name: string,
  description: string,
  dataType: SimulatorDataType,
  mode: SimulatorMode,
): Promise<SimulatorPoint> {
  return gatewayData<SimulatorPoint>('/simulator/points', {
    method: 'POST',
    body: { address, name, description, registerType: 'holdingRegister', dataType, mode },
  })
}

export function deleteSimulatorPoint(address: number): Promise<{ deleted: boolean }> {
  return gatewayData<{ deleted: boolean }>(`/simulator/points/${address}`, {
    method: 'DELETE',
  })
}

/* ---------------- OTA ---------------- */

export function getSystemUpdate(): Promise<GatewayUpdateState> {
  return gatewayData<GatewayUpdateState>('/system/update')
}

export function applySystemUpdate(): Promise<GatewayUpdateState> {
  return gatewayData<GatewayUpdateState>('/system/update/apply', { method: 'POST' })
}

export function rejectSystemUpdate(): Promise<GatewayUpdateState> {
  return gatewayData<GatewayUpdateState>('/system/update/reject', { method: 'POST' })
}

export function updateSystemUpdateSettings(
  payload: GatewayUpdateSettingsPayload,
): Promise<GatewayUpdateState> {
  return gatewayData<GatewayUpdateState>('/system/update/settings', {
    method: 'PUT',
    body: payload,
  })
}

/* ---------------- 画面管理 ---------------- */

export function getScreenSettings(): Promise<ScreenSettings> {
  return gatewayData<ScreenSettings>('/screens/settings')
}

export function updateScreenSettings(enabled: boolean): Promise<ScreenSettings> {
  return gatewayData<ScreenSettings>('/screens/settings', {
    method: 'PUT',
    body: { enabled },
  })
}

export function listScreens(query: ListQuery = {}): Promise<PageResp<ScreenItem>> {
  return gatewayData<PageResp<ScreenItem>>(
    `/screens${buildQuery({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword,
    })}`,
  )
}

export function createScreen(payload: ScreenPayload): Promise<ScreenItem> {
  return gatewayData<ScreenItem>('/screens', { method: 'POST', body: payload })
}

export function updateScreen(id: string, payload: ScreenPayload): Promise<ScreenItem> {
  return gatewayData<ScreenItem>(`/screens/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deleteScreen(id: string): Promise<{ deleted: boolean }> {
  return gatewayData<{ deleted: boolean }>(`/screens/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function getPublicScreen(id: string): Promise<PublicScreen> {
  return gatewayData<PublicScreen>(`/public/screens/${encodeURIComponent(id)}`, {
    skipAuth: true,
  })
}
