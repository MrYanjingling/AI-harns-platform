import { requestAdmin, type PageResult } from '@/api/admin-api'

export type RemotePageResult<T> = PageResult<T>

export async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  return requestAdmin<T>(url, init)
}
