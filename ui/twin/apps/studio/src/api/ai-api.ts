import { requestJson } from '@/api/resource-api'

export interface AIChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AIChatAttachment {
  id: string
  name: string
  ext: string
  size: number
  textSize: number
  chunkCount: number
  createdTime: string
}

export interface AIPendingTool {
  id: string
  name: string
  description?: string
  risk: 'write' | 'action'
  arguments: unknown
}

export interface AIToolApproval {
  id: string
  approved: boolean
}

export interface AIChatClarification {
  question: string
  options: string[]
  allowCustom: boolean
}

export interface AIImageRef {
  fileId?: string
  name?: string
  mimeType?: string
  path?: string
  url?: string
  data?: string
}

export interface AIAsset {
  kind: 'image' | 'svg' | string
  name: string
  fileId: string
  path: string
  url: string
  mimeType: string
  sizeBytes: number
  content?: string
}

export interface AIChatResponse {
  reply: string
  actions?: unknown[]
  assets?: AIAsset[]
  svg?: string
  tools?: string[]
  clarification?: AIChatClarification
  pendingId?: string
  pending?: AIPendingTool[]
}

export function chatWithAssistant(
  messages: AIChatMessage[],
  attachments: AIChatAttachment[] = [],
  confirmation?: { pendingId: string; approvals: AIToolApproval[] },
  options?: { images?: AIImageRef[]; context?: unknown },
): Promise<AIChatResponse> {
  return requestJson<AIChatResponse>('/api/v1/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      documentIds: attachments.map((item) => item.id),
      images: options?.images,
      context: options?.context,
      pendingId: confirmation?.pendingId,
      approvals: confirmation?.approvals,
    }),
  })
}

export async function uploadAssistantImages(files: File[]): Promise<AIAsset[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  const data = await requestJson<{ images: AIAsset[] }>('/api/v1/ai/images', {
    method: 'POST',
    body: formData,
  })
  return data.images
}

export async function uploadAssistantDocuments(files: File[]): Promise<AIChatAttachment[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  const data = await requestJson<{ documents: AIChatAttachment[] }>('/api/v1/ai/documents', {
    method: 'POST',
    body: formData,
  })
  return data.documents
}

export async function deleteAssistantDocument(id: string): Promise<void> {
  await requestJson<Record<string, never>>(`/api/v1/ai/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface AISettings {
  assistantEnabled: boolean
  visionEnabled: boolean
  mcpEnabled: boolean
  name: string
  remark: string
  model: string
  endpointUrl: string
  apiKey: string
  hasApiKey: boolean
  mcpToken: string
  imageModel: string
  imageEndpointUrl: string
  imageApiKey: string
  hasImageApiKey: boolean
  updatedTime: string
}

export interface AIModelPayload {
  name: string
  remark: string
  model: string
  apiKey?: string
  endpointUrl: string
  imageModel?: string
  imageEndpointUrl?: string
  imageApiKey?: string
}

export function getAISettings(): Promise<AISettings> {
  return requestJson<AISettings>('/api/v1/ai/settings')
}

export function updateAISettings(payload: {
  assistantEnabled: boolean
  visionEnabled: boolean
  mcpEnabled: boolean
}): Promise<AISettings> {
  return requestJson<AISettings>('/api/v1/ai/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateAIModel(payload: AIModelPayload): Promise<AISettings> {
  return requestJson<AISettings>('/api/v1/ai/model', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function testAIModel(payload: AIModelPayload): Promise<{ success: boolean }> {
  return requestJson<{ success: boolean }>('/api/v1/ai/model/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateAIImageModel(payload: AIModelPayload): Promise<AISettings> {
  return requestJson<AISettings>('/api/v1/ai/image-model', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function testAIImageModel(payload: AIModelPayload): Promise<{ success: boolean }> {
  return requestJson<{ success: boolean }>('/api/v1/ai/image-model/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}
