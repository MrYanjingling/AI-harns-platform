import { requestJson } from '@/api/resource-api'

export interface PublishNode {
  id: string
  name: string
  endpoint: string
  runtimeId: string
  secret: string
  status: 'enabled' | 'disabled' | string
  remark: string
  lastConnectStatus: number
  lastConnectTime?: string
  createdUser: string
  updatedUser: string
  createdTime: string
  updatedTime: string
}

export async function listPublishNodes(params: {
  keyword?: string
  status?: string
} = {}): Promise<PublishNode[]> {
  const qs = new URLSearchParams()
  if (params.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params.status) qs.set('status', params.status)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  const res = await requestJson<{ list?: PublishNode[] }>(`/api/v1/publishNodes${suffix}`)
  return Array.isArray(res?.list) ? res.list : []
}

import type { RemotePageResult } from '@/api/resource-api'

export interface PublishNodePayload {
  name: string
  endpoint: string
  runtimeId: string
  secret: string
  status?: 'enabled' | 'disabled'
  remark?: string
}

export async function listPublishNodesPaged(params: {
  page: number
  pageSize: number
  keyword?: string
  status?: string
}): Promise<RemotePageResult<PublishNode>> {
  const qs = new URLSearchParams()
  qs.set('page', String(params.page))
  qs.set('pageSize', String(params.pageSize))
  if (params.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params.status) qs.set('status', params.status)
  return requestJson<RemotePageResult<PublishNode>>(`/api/v1/publishNodes?${qs.toString()}`)
}

export async function createPublishNode(payload: PublishNodePayload): Promise<PublishNode> {
  return requestJson<PublishNode>('/api/v1/publishNodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updatePublishNode(
  id: string,
  payload: Partial<PublishNodePayload>,
): Promise<PublishNode> {
  return requestJson<PublishNode>(`/api/v1/publishNodes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updatePublishNodeStatus(
  id: string,
  status: 'enabled' | 'disabled',
): Promise<void> {
  await requestJson<unknown>(`/api/v1/publishNodes/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

export async function deletePublishNode(id: string): Promise<void> {
  await requestJson<unknown>(`/api/v1/publishNodes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
