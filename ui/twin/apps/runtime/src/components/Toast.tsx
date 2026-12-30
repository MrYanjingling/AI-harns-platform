import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { translateRuntime } from '@/providers/I18nProvider'

type ToastKind = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
  closing?: boolean
}

let seq = 1
let queue: ToastItem[] = []
const listeners = new Set<(items: ToastItem[]) => void>()
const timers = new Map<number, number>()
const removeTimers = new Map<number, number>()

function emit() {
  const snapshot = [...queue]
  for (const fn of listeners) fn(snapshot)
}

function clearTimers(id: number) {
  const t1 = timers.get(id)
  if (t1 !== undefined) {
    window.clearTimeout(t1)
    timers.delete(id)
  }
  const t2 = removeTimers.get(id)
  if (t2 !== undefined) {
    window.clearTimeout(t2)
    removeTimers.delete(id)
  }
}

function dismissToast(id: number) {
  clearTimers(id)
  const target = queue.find((item) => item.id === id)
  if (!target || target.closing) return
  queue = queue.map((item) => (item.id === id ? { ...item, closing: true } : item))
  emit()
  if (typeof window !== 'undefined') {
    const rm = window.setTimeout(() => {
      removeTimers.delete(id)
      queue = queue.filter((item) => item.id !== id)
      emit()
    }, 180)
    removeTimers.set(id, rm)
  } else {
    queue = queue.filter((item) => item.id !== id)
    emit()
  }
}

function scheduleDismiss(id: number, duration: number) {
  clearTimers(id)
  if (typeof window !== 'undefined' && duration > 0) {
    const timer = window.setTimeout(() => dismissToast(id), duration)
    timers.set(id, timer)
  }
}

function pushToast(kind: ToastKind, rawMessage: string, duration = 3000): number {
  const message = rawMessage.replace(/[。．.]+$/u, '').trim()
  if (!message) return 0

  const existing = queue.find((item) => item.kind === kind && item.message === message)
  if (existing) {
    if (existing.closing) {
      queue = queue.map((item) => (item.id === existing.id ? { ...item, closing: false } : item))
      emit()
    }
    scheduleDismiss(existing.id, duration)
    return existing.id
  }

  const id = seq++
  queue = [...queue.slice(-3), { id, kind, message }]
  emit()
  scheduleDismiss(id, duration)
  return id
}

export const toast = {
  success: (msg: string, duration = 3000) => pushToast('success', msg, duration),
  error: (msg: string, duration = 3500) => pushToast('error', msg, duration),
  info: (msg: string, duration = 3000) => pushToast('info', msg, duration),
  warning: (msg: string, duration = 3500) => pushToast('warning', msg, duration),
}

export function errorMessage(err: unknown, fallback?: string): string {
  if (err instanceof Error && err.message.trim()) return err.message
  return fallback ?? translateRuntime('common.operationFailed')
}

/**
 * 1:1 对齐 HarnsGateway AppToaster：
 * 顶部居中、3 秒自动关闭、无关闭按钮、中性表面细边框轻阴影。
 */
export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>(() => [...queue])

  useEffect(() => {
    listeners.add(setItems)
    return () => {
      listeners.delete(setItems)
    }
  }, [])

  if (items.length === 0 || typeof document === 'undefined') return null

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 left-1/2 z-[99999] flex -translate-x-1/2 flex-col items-center gap-2"
      style={{ width: 'min(560px, calc(100vw - 2rem))' }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          onClick={() => dismissToast(item.id)}
          style={{
            width: 'max-content',
            minWidth: '160px',
            maxWidth: 'min(560px, calc(100vw - 2rem))',
          }}
          className={`pointer-events-auto flex cursor-pointer items-start justify-start gap-2 overflow-hidden rounded-md border border-border bg-surface px-4 py-2.5 text-fg shadow-lg transition-all duration-200 ${
            item.closing ? '-translate-y-1.5 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          {item.kind === 'success' ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
          ) : item.kind === 'error' ? (
            <CircleX className="mt-0.5 size-4 shrink-0 text-danger" />
          ) : item.kind === 'warning' ? (
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          ) : (
            <Info className="mt-0.5 size-4 shrink-0 text-info" />
          )}
          <div className="min-w-0 flex-1">
            <div className="break-words text-sm leading-5 font-medium text-fg whitespace-pre-line">
              {item.message}
            </div>
          </div>
        </div>
      ))}
    </div>,
    document.body,
  )
}
