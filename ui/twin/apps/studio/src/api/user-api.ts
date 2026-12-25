import { requestJson, type RemotePageResult } from '@/api/resource-api'

export interface SystemUser {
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
  createdUser?: string
  updatedUser?: string
  createdTime?: string
  updatedTime?: string
}

export interface CreateUserPayload {
  userName: string
  password: string
  userNo?: string
  nickName?: string
  gender?: string
  mail?: string
  phone?: string
  note?: string
  expireTimes?: number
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
  expireTimes?: number
  status?: 'enabled' | 'disabled'
}

export async function listUsers(params?: {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
}): Promise<RemotePageResult<SystemUser>> {
  const qs = new URLSearchParams()
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  if (params?.keyword?.trim()) qs.set('keyword', params.keyword.trim())
  if (params?.status) qs.set('status', params.status)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return requestJson<RemotePageResult<SystemUser>>(`/api/v1/users${suffix}`)
}

export async function createUser(payload: CreateUserPayload): Promise<SystemUser> {
  return requestJson<SystemUser>('/api/v1/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<SystemUser> {
  return requestJson<SystemUser>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function updateUserStatus(id: string, status: 'enabled' | 'disabled'): Promise<void> {
  await requestJson<unknown>(`/api/v1/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

export async function resetUserPassword(id: string, newPassword: string): Promise<void> {
  await requestJson<unknown>(`/api/v1/users/${encodeURIComponent(id)}/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newPassword }),
  })
}

export async function deleteUser(id: string): Promise<void> {
  await requestJson<unknown>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
