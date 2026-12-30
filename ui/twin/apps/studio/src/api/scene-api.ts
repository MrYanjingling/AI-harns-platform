import type { SceneCategory, SceneDocument } from '@twin-studio/schema'

import { requestJson } from '@/api/resource-api'

export interface ScenePublishNode {
  nodeId: string
  nodeName: string
  publishedAt?: string
}

export interface SceneSummary {
  id: string
  version: string
  publishStatus: number
  publishNodes?: ScenePublishNode[]
  sceneCategory: SceneCategory
  name: string
  description: string
  mode: '2d' | '3d' | 'report'
  thumbnailUrl: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface RemoteScenePage {
  list: SceneSummary[]
  total: number
  page: number
  pageSize: number
}

export async function listRemoteScenes(params: {
  category?: SceneCategory
  keyword?: string
  publishStatus?: string
  page?: number
  pageSize?: number
} = {}): Promise<RemoteScenePage> {
  const qs = new URLSearchParams()
  if (params.category) qs.set('category', params.category)
  if (params.keyword !== undefined) qs.set('keyword', params.keyword.trim())
  if (params.publishStatus) qs.set('publishStatus', params.publishStatus)
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemoteScenePage>(`/api/v1/scenes${suffix}`)
}

export async function getRemoteScene(id: string): Promise<SceneDocument> {
  return requestJson<SceneDocument>(`/api/v1/scenes/${encodeURIComponent(id)}`)
}

export async function createRemoteScene(scene: SceneDocument): Promise<SceneDocument> {
  return requestJson<SceneDocument>('/api/v1/scenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scene),
  })
}

export async function updateRemoteScene(scene: SceneDocument): Promise<SceneDocument> {
  return requestJson<SceneDocument>(`/api/v1/scenes/${encodeURIComponent(scene.id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scene),
  })
}

export async function deleteRemoteScene(id: string): Promise<void> {
  await requestJson<unknown>(`/api/v1/scenes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function duplicateRemoteScene(id: string, name?: string): Promise<SceneDocument> {
  return requestJson<SceneDocument>(`/api/v1/scenes/${encodeURIComponent(id)}/duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(name ? { name } : {}),
  })
}


export interface BatchDeleteScenesResponse {
  succeededIds: string[]
  failed: Array<{ sceneId: string; message: string }>
}

export async function batchDeleteRemoteScenes(sceneIds: string[]): Promise<BatchDeleteScenesResponse> {
  return requestJson<BatchDeleteScenesResponse>('/api/v1/scenes/batch-delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sceneIds }),
  })
}
