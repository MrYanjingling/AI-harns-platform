import { getAuthToken, requestJson } from '@/api/resource-api'

export interface PublishSceneEntry {
  id: string
  name: string
  category: string
  mode: string
  nodeCount: number
  updatedAt: string
  archivePath: string
}

export interface PublishPreviewDatasource {
  id: string
  name: string
  type: string
}

export interface PublishPreviewSummary {
  entryScene: PublishSceneEntry
  relatedScenes: PublishSceneEntry[]
  datasourceIds: string[]
  datasources: PublishPreviewDatasource[]
  datasetCount: number
  resourceCount: number
}

export interface ScenePublishPreviewResponse {
  preview: PublishPreviewSummary
  runtimeConfigured: boolean
  runtimeEndpoint?: string
  runtimeAdminUrl?: string
}

export interface ExportBundleOptions {
  options?: Record<string, unknown>
}

export interface PushToRuntimeOptions {
  nodeIds?: string[]
  options?: Record<string, unknown>
  nodeOptions?: Record<string, Record<string, unknown>>
}

export interface NodePushResult {
  nodeId: string
  nodeName: string
  endpoint: string
  success: boolean
  error?: string
  importResult?: {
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
  runtimeAdminUrl?: string
}

export interface PushToRuntimeResponse {
  importResult?: NodePushResult['importResult']
  runtimeAdminUrl?: string
  results?: NodePushResult[]
  succeeded?: number
  failed?: number
}

export interface PublishTask {
  id: string
  sceneId: string
  sceneName: string
  nodeId: string
  nodeName: string
  endpoint: string
  relateSceneId: string
  options?: Record<string, unknown>
  releaseVersion: string
  status: 'pending' | 'running' | 'success' | 'failed' | 'canceled' | string
  errorMessage?: string
  packageId?: string
  operator: string
  createdTime: string
  startedTime?: string
  finishedTime?: string
  durationMs: number
}

export interface ListPublishTasksParams {
  sceneId?: string
  nodeId?: string
  status?: string
  keyword?: string
  page?: number
  pageSize?: number
}

export async function createPublishTask(
  sceneId: string,
  options: PushToRuntimeOptions,
): Promise<{ tasks: PublishTask[] }> {
  return requestJson<{ tasks: PublishTask[] }>(`/api/v1/scenes/${encodeURIComponent(sceneId)}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  })
}

export async function createBatchPublishTasks(
  sceneIds: string[],
  options: PushToRuntimeOptions,
): Promise<{ tasks: PublishTask[] }> {
  return requestJson<{ tasks: PublishTask[] }>('/api/v1/tasks/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sceneIds, ...options }),
  })
}

export async function getPublishTask(taskId: string): Promise<PublishTask> {
  return requestJson<PublishTask>(`/api/v1/tasks/${encodeURIComponent(taskId)}`)
}

export async function listPublishTasks(
  params: ListPublishTasksParams = {},
): Promise<{ list: PublishTask[]; total: number; page: number; pageSize: number }> {
  const qs = new URLSearchParams()
  if (params.sceneId) qs.set('sceneId', params.sceneId)
  if (params.nodeId) qs.set('nodeId', params.nodeId)
  if (params.keyword !== undefined) qs.set('keyword', params.keyword.trim())
  if (params.status) qs.set('status', params.status)
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<{ list: PublishTask[]; total: number; page: number; pageSize: number }>(
    `/api/v1/tasks${suffix}`,
  )
}

export async function getScenePublishPreview(
  sceneId: string,
): Promise<ScenePublishPreviewResponse> {
  return requestJson<ScenePublishPreviewResponse>(
    `/api/v1/scenes/${encodeURIComponent(sceneId)}/publish-preview`,
  )
}

export async function pushSceneToRuntime(
  sceneId: string,
  options: PushToRuntimeOptions,
): Promise<PushToRuntimeResponse> {
  return requestJson<PushToRuntimeResponse>(
    `/api/v1/scenes/${encodeURIComponent(sceneId)}/publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    },
  )
}

function parseContentDispositionFileName(header: string | null, fallback: string): string {
  if (!header) return fallback
  const utfMatch = header.match(/filename\*=UTF-8''([^;]+)/i)
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1])
    } catch {
      return fallback
    }
  }
  const match = header.match(/filename="?([^";]+)"?/i)
  return match?.[1] || fallback
}

async function downloadZipResponse(resp: Response, fallbackName: string): Promise<void> {
  if (!resp.ok) {
    let errMsg = `导出失败 (${resp.status})`
    try {
      const json = (await resp.json()) as { message?: string }
      if (json?.message) errMsg = json.message
    } catch {
      // ignore non-json body
    }
    throw new Error(errMsg)
  }
  const blob = await resp.blob()
  const fileName = parseContentDispositionFileName(resp.headers.get('Content-Disposition'), fallbackName)
  const objectUrl = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}

export async function downloadSceneBundle(
  sceneId: string,
  sceneName: string,
  options: ExportBundleOptions = {},
): Promise<void> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const resp = await fetch(
    `/api/v1/scenes/${encodeURIComponent(sceneId)}/export-bundle`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(options),
    },
  )
  const safeName = (sceneName || sceneId).replace(/[^\p{L}\p{N}._-]+/gu, '_') || 'scene'
  await downloadZipResponse(resp, `${safeName}.twinpkg`)
}

export async function downloadSceneBundles(
  sceneIds: string[],
  options: Record<string, unknown> = {},
): Promise<void> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const resp = await fetch('/api/v1/scenes/batch-export-bundle', {
    method: 'POST',
    headers,
    body: JSON.stringify({ sceneIds, options }),
  })
  await downloadZipResponse(resp, 'scenes-export.zip')
}
