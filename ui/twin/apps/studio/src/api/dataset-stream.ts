import { getAuthToken } from '@/api/resource-api'

export interface DatasetStreamHandlers {
  onOpen?: () => void
  onData: (data: unknown) => void
  onClose?: () => void
  onError?: (message: string) => void
}

export function openDatasetStream(datasetId: string, handlers: DatasetStreamHandlers): () => void {
  let closed = false
  let socket: WebSocket | null = null
  let retryTimer: number | undefined

  const connect = () => {
    if (closed) return
    const token = getAuthToken()
    const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = typeof window !== 'undefined' ? window.location.host : '127.0.0.1:32400'
    const query = token ? `?token=${encodeURIComponent(token)}` : ''
    const url = `${protocol}//${host}/api/v1/datasets/${encodeURIComponent(datasetId)}/stream${query}`
    try {
      socket = new WebSocket(url)
    } catch (err) {
      handlers.onError?.(err instanceof Error ? err.message : 'WebSocket 创建失败')
      retryTimer = window.setTimeout(connect, 2000)
      return
    }
    socket.onopen = () => {
      handlers.onOpen?.()
    }
    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as { type?: string; data?: unknown; message?: string }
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
        retryTimer = window.setTimeout(connect, 2000)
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
    if (retryTimer !== undefined) window.clearTimeout(retryTimer)
    try {
      socket?.close()
    } catch {
      // ignore
    }
    socket = null
  }
}
