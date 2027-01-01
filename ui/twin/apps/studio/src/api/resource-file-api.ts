import { requestJson } from './resource-api'

export interface RemoteFileAsset {
  id: string
  name: string
  description: string
  fileName: string
  filePath: string
  fileUrl?: string
  fileSize: number
  fileType: string
  postfix: string
  mimeType: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface RemoteFilePageResult {
  list: RemoteFileAsset[]
  total: number
  page: number
  pageSize: number
}

export interface CreateRemoteFilePayload {
  name: string
  description?: string
  fileName: string
  filePath: string
  fileSize: number
  fileType: string
  postfix?: string
  mimeType?: string
}

export interface UpdateRemoteFilePayload {
  name: string
  description?: string
  fileType: string
}

export interface BatchDeleteFilesResponse {
  succeededIds: string[]
  failed: Array<{ fileId: string; message: string }>
}

export async function listRemoteFiles(params?: {
  keyword?: string
  fileType?: string
  page?: number
  pageSize?: number
}): Promise<RemoteFilePageResult> {
  const qs = new URLSearchParams()
  if (params?.keyword) qs.set('keyword', params.keyword)
  if (params?.fileType) qs.set('fileType', params.fileType)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemoteFilePageResult>(`/api/v1/file-library${suffix}`)
}

export async function createRemoteFile(payload: CreateRemoteFilePayload): Promise<RemoteFileAsset> {
  return requestJson<RemoteFileAsset>('/api/v1/file-library', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateRemoteFile(
  id: string,
  payload: UpdateRemoteFilePayload,
): Promise<RemoteFileAsset> {
  return requestJson<RemoteFileAsset>(`/api/v1/file-library/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function deleteRemoteFile(id: string): Promise<void> {
  await requestJson<null>(`/api/v1/file-library/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function batchDeleteRemoteFiles(fileIds: string[]): Promise<BatchDeleteFilesResponse> {
  return requestJson<BatchDeleteFilesResponse>('/api/v1/file-library/batch-delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileIds }),
  })
}

export async function deleteUploadedObject(filePath: string): Promise<void> {
  const normalized = filePath.replace(/^\/+/, '')
  const encoded = normalized.split('/').map((part) => encodeURIComponent(part)).join('/')
  await requestJson<unknown>(`/api/v1/files/${encoded}`, { method: 'DELETE' })
}
