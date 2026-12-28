import {
  controlDatasetById,
  type DatasetControlActionItem,
  type DatasetControlResult,
} from '@/api/dataset-api'
import { getAuthToken } from '@/api/resource-api'

export interface DatasetStreamHandlers {
  onOpen?: () => void
  onData: (data: unknown) => void
  onClose?: () => void
  onError?: (message: string) => void
}

export interface ManagedStreamCallbacks {
  onOpen?: (datasetId: string) => void
  onData?: (datasetId: string, data: unknown) => void
  onClose?: (datasetId: string) => void
  onError?: (datasetId: string, message: string) => void
}

export interface WebSocketLike {
  readyState: number
  onopen: ((ev: unknown) => void) | null
  onmessage: ((ev: { data: unknown }) => void) | null
  onclose: ((ev: unknown) => void) | null
  onerror: ((ev: unknown) => void) | null
  send: (data: string) => void
  close: () => void
}

export type WebSocketFactory = (url: string) => WebSocketLike

const WS_CONNECTING = 0
const WS_OPEN = 1

export function isStreamingDatasetType(type?: string): boolean {
  return (
    type === 'harnsGateway' ||
    type === 'harnsIot' ||
    type === 'websocket' ||
    type === 'mqtt' ||
    type === 'kafka'
  )
}

function normalizeStreamDeviceKeys(deviceKeys?: string[]): string[] {
  if (!deviceKeys || deviceKeys.length === 0) return []
  const seen = new Set<string>()
  for (const raw of deviceKeys) {
    const k = raw.trim()
    if (!k || k.startsWith('{{')) continue
    seen.add(k)
  }
  return Array.from(seen).sort()
}

function buildDatasetStreamUrl(datasetId: string, deviceKeys?: string[]): string {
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

let customWsFactory: WebSocketFactory | null = null

/** Allows unit tests to inject a mock WebSocket factory without real network I/O. */
export function setDatasetStreamWebSocketFactory(factory: WebSocketFactory | null): void {
  customWsFactory = factory
}

function createWebSocketInstance(url: string): WebSocketLike | null {
  if (customWsFactory) return customWsFactory(url)
  if (typeof WebSocket !== 'undefined') {
    return new WebSocket(url) as unknown as WebSocketLike
  }
  return null
}

interface PendingControlEntry {
  resolve: (res: DatasetControlResult) => void
  reject: (err: Error) => void
  timer: ReturnType<typeof setTimeout>
  frameJson: string
  sent: boolean
}

interface PendingMessageEntry {
  frameJson: string
  resolve: () => void
  reject: (err: Error) => void
  timer: ReturnType<typeof setTimeout>
}

interface ManagedStreamEntry {
  datasetId: string
  socket: WebSocketLike | null
  manuallyClosed: boolean
  disposed: boolean
  retryTimer?: ReturnType<typeof setTimeout>
  pendingControls: Map<string, PendingControlEntry>
  pendingMessages: PendingMessageEntry[]
  deviceKeys: string[]
}

class DatasetStreamManager {
  private entries = new Map<string, ManagedStreamEntry>()
  private callbacks: ManagedStreamCallbacks = {}
  private active = false
  private reqSeq = 0

  startSession(callbacks: ManagedStreamCallbacks): void {
    this.callbacks = callbacks
    this.active = true
  }

  stopSession(): void {
    this.active = false
    this.callbacks = {}
    for (const entry of this.entries.values()) {
      this.disposeEntry(entry, false)
    }
    this.entries.clear()
  }

  isSessionActive(): boolean {
    return this.active
  }

  isConnected(datasetId: string): boolean {
    const entry = this.entries.get(datasetId)
    return Boolean(entry?.socket && entry.socket.readyState === WS_OPEN && !entry.manuallyClosed)
  }

  connect(datasetId: string, deviceKeys?: string[]): boolean {
    const id = datasetId.trim()
    if (!id) return false
    const nextKeys = deviceKeys !== undefined ? normalizeStreamDeviceKeys(deviceKeys) : undefined

    let entry = this.entries.get(id)
    if (entry) {
      entry.manuallyClosed = false
      entry.disposed = false
      const keysChanged =
        nextKeys !== undefined && nextKeys.join(',') !== entry.deviceKeys.join(',')
      if (nextKeys !== undefined) {
        entry.deviceKeys = nextKeys
      }
      if (
        entry.socket &&
        (entry.socket.readyState === WS_OPEN || entry.socket.readyState === WS_CONNECTING)
      ) {
        if (keysChanged && entry.socket.readyState === WS_OPEN) {
          try {
            entry.socket.send(
              JSON.stringify({ type: 'subscribe_devices', deviceKeys: entry.deviceKeys }),
            )
          } catch {
            // ignore transient send failure
          }
        }
        return true
      }
      if (entry.retryTimer !== undefined) {
        clearTimeout(entry.retryTimer)
        entry.retryTimer = undefined
      }
    } else {
      entry = {
        datasetId: id,
        socket: null,
        manuallyClosed: false,
        disposed: false,
        pendingControls: new Map(),
        pendingMessages: [],
        deviceKeys: nextKeys ?? [],
      }
      this.entries.set(id, entry)
    }

    this.dial(entry)
    return true
  }

  disconnect(datasetId: string): boolean {
    const id = datasetId.trim()
    const entry = this.entries.get(id)
    if (!entry) return false
    entry.manuallyClosed = true
    if (entry.retryTimer !== undefined) {
      clearTimeout(entry.retryTimer)
      entry.retryTimer = undefined
    }
    this.rejectPendingControls(entry, new Error('连接已手动关闭'))
    this.rejectPendingMessages(entry, new Error('连接已手动关闭'))
    if (entry.socket) {
      const sock = entry.socket
      entry.socket = null
      try {
        sock.close()
      } catch {
        // ignore close error
      }
      // If mock/closing socket did not synchronously invoke onclose, ensure close lifecycle still fires once.
    }
    return true
  }

  async sendControl(
    datasetId: string,
    actions: DatasetControlActionItem[],
    timeoutMs = 10000,
  ): Promise<DatasetControlResult> {
    const id = datasetId.trim()
    if (!id) throw new Error('未选择目标采集通道数据集')
    if (!actions.length) throw new Error('下发点位列表不能为空')

    // Fallback to HTTP POST only when running in a headless environment without WebSocket support.
    if (!customWsFactory && typeof WebSocket === 'undefined') {
      return controlDatasetById(id, actions)
    }

    this.connect(id)
    const entry = this.entries.get(id)
    if (!entry) throw new Error('无法创建数据集 WebSocket 连接')

    this.reqSeq += 1
    const requestId = `ctrl_${Date.now()}_${this.reqSeq}`
    const frameJson = JSON.stringify({
      type: 'control',
      requestId,
      actions,
    })

    return new Promise<DatasetControlResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        entry.pendingControls.delete(requestId)
        reject(new Error('下发控制超时，请检查网关与网络连接'))
      }, Math.max(500, timeoutMs))

      const pending: PendingControlEntry = {
        resolve,
        reject,
        timer,
        frameJson,
        sent: false,
      }
      entry.pendingControls.set(requestId, pending)

      if (entry.socket && entry.socket.readyState === WS_OPEN) {
        try {
          entry.socket.send(frameJson)
          pending.sent = true
        } catch (err) {
          clearTimeout(timer)
          entry.pendingControls.delete(requestId)
          reject(err instanceof Error ? err : new Error(String(err)))
        }
      }
    })
  }

  async sendMessage(datasetId: string, payload: unknown, timeoutMs = 10000): Promise<void> {
    const id = datasetId.trim()
    if (!id) throw new Error('未选择目标连接数据集')
    if (!customWsFactory && typeof WebSocket === 'undefined') {
      throw new Error('当前环境不支持 WebSocket 连接消息发送')
    }

    this.connect(id)
    const entry = this.entries.get(id)
    if (!entry) throw new Error('无法创建数据集 WebSocket 连接')

    const frameJson = JSON.stringify({ type: 'message', data: payload })
    if (entry.socket && entry.socket.readyState === WS_OPEN) {
      try {
        entry.socket.send(frameJson)
        return
      } catch (err) {
        throw err instanceof Error ? err : new Error(String(err))
      }
    }

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = entry.pendingMessages.findIndex((item) => item.timer === timer)
        if (idx >= 0) entry.pendingMessages.splice(idx, 1)
        reject(new Error('发送连接消息超时，请检查连接与网络'))
      }, Math.max(500, timeoutMs))
      entry.pendingMessages.push({ frameJson, resolve, reject, timer })
    })
  }

  private dial(entry: ManagedStreamEntry): void {
    if (entry.disposed || entry.manuallyClosed) return
    const url = buildDatasetStreamUrl(entry.datasetId, entry.deviceKeys)
    let sock: WebSocketLike | null = null
    try {
      sock = createWebSocketInstance(url)
    } catch (err) {
      this.callbacks.onError?.(
        entry.datasetId,
        err instanceof Error ? err.message : 'WebSocket 创建失败',
      )
      this.scheduleReconnect(entry)
      return
    }
    if (!sock) return

    entry.socket = sock
    let closeNotified = false

    sock.onopen = () => {
      if (entry.disposed || entry.manuallyClosed) return
      // Flush any control frames queued while connecting.
      for (const [reqId, pending] of entry.pendingControls.entries()) {
        if (!pending.sent) {
          try {
            sock!.send(pending.frameJson)
            pending.sent = true
          } catch (err) {
            clearTimeout(pending.timer)
            entry.pendingControls.delete(reqId)
            pending.reject(err instanceof Error ? err : new Error(String(err)))
          }
        }
      }
      if (entry.pendingMessages.length > 0) {
        const queued = entry.pendingMessages.splice(0)
        for (const pending of queued) {
          clearTimeout(pending.timer)
          try {
            sock!.send(pending.frameJson)
            pending.resolve()
          } catch (err) {
            pending.reject(err instanceof Error ? err : new Error(String(err)))
          }
        }
      }
      this.callbacks.onOpen?.(entry.datasetId)
    }

    sock.onmessage = (event) => {
      if (entry.disposed) return
      try {
        const payload = JSON.parse(String(event.data)) as {
          type?: string
          requestId?: string
          ok?: boolean
          accepted?: number
          data?: unknown
          message?: string
        }
        if (payload.type === 'data') {
          this.callbacks.onData?.(entry.datasetId, payload.data)
        } else if (payload.type === 'control_ack' && payload.requestId) {
          const pending = entry.pendingControls.get(payload.requestId)
          if (pending) {
            clearTimeout(pending.timer)
            entry.pendingControls.delete(payload.requestId)
            if (payload.ok !== false) {
              pending.resolve({ accepted: payload.accepted ?? 1 })
            } else {
              pending.reject(new Error(payload.message || '下发控制失败'))
            }
          }
        } else if (payload.type === 'error') {
          this.callbacks.onError?.(entry.datasetId, payload.message || '流式数据集错误')
        }
      } catch {
        // ignore malformed stream frame
      }
    }

    sock.onclose = () => {
      if (entry.socket === sock) {
        entry.socket = null
      }
      this.rejectPendingControls(entry, new Error('WebSocket 连接已关闭'))
      this.rejectPendingMessages(entry, new Error('WebSocket 连接已关闭'))
      if (!entry.disposed && !closeNotified) {
        closeNotified = true
        this.callbacks.onClose?.(entry.datasetId)
      }
      if (!entry.disposed && !entry.manuallyClosed && this.active) {
        this.scheduleReconnect(entry)
      }
    }

    sock.onerror = () => {
      try {
        sock?.close()
      } catch {
        // ignore
      }
    }
  }

  private scheduleReconnect(entry: ManagedStreamEntry): void {
    if (entry.disposed || entry.manuallyClosed || !this.active) return
    if (entry.retryTimer !== undefined) clearTimeout(entry.retryTimer)
    entry.retryTimer = setTimeout(() => {
      entry.retryTimer = undefined
      this.dial(entry)
    }, 2000)
  }

  private rejectPendingControls(entry: ManagedStreamEntry, err: Error): void {
    for (const [reqId, pending] of entry.pendingControls.entries()) {
      clearTimeout(pending.timer)
      entry.pendingControls.delete(reqId)
      pending.reject(err)
    }
  }

  private rejectPendingMessages(entry: ManagedStreamEntry, err: Error): void {
    const pending = entry.pendingMessages.splice(0)
    for (const item of pending) {
      clearTimeout(item.timer)
      item.reject(err)
    }
  }

  private disposeEntry(entry: ManagedStreamEntry, notifyClose: boolean): void {
    entry.disposed = true
    if (entry.retryTimer !== undefined) {
      clearTimeout(entry.retryTimer)
      entry.retryTimer = undefined
    }
    this.rejectPendingControls(entry, new Error('预览会话已结束'))
    this.rejectPendingMessages(entry, new Error('预览会话已结束'))
    if (entry.socket) {
      const sock = entry.socket
      entry.socket = null
      if (!notifyClose) {
        sock.onclose = null
      }
      try {
        sock.close()
      } catch {
        // ignore
      }
    }
  }
}

export const datasetStreamManager = new DatasetStreamManager()

/** Standalone single-stream helper preserved for backward compatibility. */
export function openDatasetStream(datasetId: string, handlers: DatasetStreamHandlers): () => void {
  let closed = false
  let socket: WebSocketLike | null = null
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const connect = () => {
    if (closed) return
    const url = buildDatasetStreamUrl(datasetId)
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
