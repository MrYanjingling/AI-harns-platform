import {
  createWebSocketInstance,
  DatasetStreamManager,
  isStreamingDatasetType,
  normalizeStreamDeviceKeys,
  setDatasetStreamWebSocketFactory,
  type DatasetStreamHandlers,
  type ManagedStreamCallbacks,
  type WebSocketFactory,
  type WebSocketLike,
} from '@twin-studio/scene-runtime/core'

import {
  controlDatasetById,
  type DatasetControlActionItem,
  type DatasetControlResult,
} from '@/api/dataset-api'
import { getAuthToken } from '@/api/resource-api'

export {
  DatasetStreamManager,
  isStreamingDatasetType,
  setDatasetStreamWebSocketFactory,
  type DatasetControlActionItem,
  type DatasetControlResult,
  type DatasetStreamHandlers,
  type ManagedStreamCallbacks,
  type WebSocketFactory,
  type WebSocketLike,
}

function buildStudioDatasetStreamUrl(datasetId: string, deviceKeys?: string[]): string {
  const token = getAuthToken()
  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = typeof window !== 'undefined' ? window.location.host : '127.0.0.1:32400'
  const qs = new URLSearchParams()
  if (token) qs.set('token', token)
  const normalizedKeys = normalizeStreamDeviceKeys(deviceKeys)
  if (normalizedKeys.length > 0) {
    qs.set('deviceKeys', normalizedKeys.join(','))
  }
  const query = qs.toString() ? `?${qs.toString()}` : ''
  return `${protocol}//${host}/api/v1/datasets/${encodeURIComponent(datasetId)}/stream${query}`
}

export const datasetStreamManager = new DatasetStreamManager({
  buildStreamUrl: buildStudioDatasetStreamUrl,
  controlHttpFallback: (id, actions) => controlDatasetById(id, actions),
})

/** Standalone single-stream helper preserved for backward compatibility. */
export function openDatasetStream(datasetId: string, handlers: DatasetStreamHandlers): () => void {
  let closed = false
  let socket: WebSocketLike | null = null
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const connect = () => {
    if (closed) return
    const url = buildStudioDatasetStreamUrl(datasetId)
    try {
      socket = createWebSocketInstance(url)
    } catch (err) {
      handlers.onError?.(err instanceof Error ? err.message : 'WebSocket 创建失败')
      retryTimer = setTimeout(connect, 2000)
      return
    }
    if (!socket) return
    socket.onopen = () => {
      handlers.onOpen?.()
    }
    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as {
          type?: string
          data?: unknown
          message?: string
        }
        if (payload.type === 'data') {
          handlers.onData(payload.data)
        } else if (payload.type === 'error') {
          handlers.onError?.(payload.message || '流式数据集错误')
        }
      } catch {
        // ignore malformed stream frame
      }
    }
    socket.onclose = () => {
      handlers.onClose?.()
      if (!closed) {
        retryTimer = setTimeout(connect, 2000)
      }
    }
    socket.onerror = () => {
      try {
        socket?.close()
      } catch {
        // ignore
      }
    }
  }

  connect()

  return () => {
    closed = true
    if (retryTimer !== undefined) clearTimeout(retryTimer)
    try {
      socket?.close()
    } catch {
      // ignore
    }
    socket = null
  }
}
