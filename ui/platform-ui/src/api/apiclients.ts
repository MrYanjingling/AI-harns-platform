import { platformData, platformPage } from './platform'
import type { IdentityQuery } from './identity'
import type {
  APIClientInfo,
  CreateAPIClientRequest,
  UpdateAPIClientRequest,
} from './types'

export function listAPIClients(query: IdentityQuery): Promise<{
  total: number
  page: number
  pageSize: number
  list: APIClientInfo[]
}> {
  return platformPage<APIClientInfo>('/iot/apiClients', {
    page: query.page,
    pageSize: query.pageSize,
    keyword: query.keyword,
  })
}

export function createAPIClient(payload: CreateAPIClientRequest): Promise<APIClientInfo> {
  return platformData<APIClientInfo>('/iot/apiClients', { method: 'POST', body: payload })
}

export function updateAPIClient(id: string, payload: UpdateAPIClientRequest): Promise<APIClientInfo> {
  return platformData<APIClientInfo>(`/iot/apiClients/${id}`, { method: 'PUT', body: payload })
}

export function deleteAPIClient(id: string): Promise<null> {
  return platformData<null>(`/iot/apiClients/${id}`, { method: 'DELETE' })
}

export function rotateAPIClientSecret(id: string): Promise<APIClientInfo> {
  return platformData<APIClientInfo>(`/iot/apiClients/${id}/secret`, { method: 'PUT' })
}
