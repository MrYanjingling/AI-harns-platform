import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { ApiError } from '@/api/resource-api'
import { useStudioStore } from '@/store/studio-store'

export type ToastVariant = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: number
  variant: ToastVariant
  message: string
  closing?: boolean
}

type Listener = (items: ToastItem[]) => void

let seq = 1
let queue: ToastItem[] = []
const listeners = new Set<Listener>()
const timers = new Map<number, number>()
const removeTimers = new Map<number, number>()

function emit() {
  const snapshot = [...queue]
  listeners.forEach((fn) => fn(snapshot))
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
  if (!target) return
  if (target.closing) return
  queue = queue.map((item) => (item.id === id ? { ...item, closing: true } : item))
  emit()
  if (typeof window !== 'undefined') {
    const rmTimer = window.setTimeout(() => {
      removeTimers.delete(id)
      queue = queue.filter((item) => item.id !== id)
      emit()
    }, 180)
    removeTimers.set(id, rmTimer)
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

function pushToast(variant: ToastVariant, rawMessage: string, duration = 3000): number {
  const message = rawMessage.replace(/[。．.]+$/u, '').trim()
  if (!message) return 0

  // 防抖去重：若相同类型与文案的提示正在显示，仅刷新倒计时，避免重复堆叠抖动
  const existing = queue.find((item) => item.variant === variant && item.message === message)
  if (existing) {
    if (existing.closing) {
      queue = queue.map((item) => (item.id === existing.id ? { ...item, closing: false } : item))
      emit()
    }
    scheduleDismiss(existing.id, duration)
    return existing.id
  }

  const id = seq++
  queue = [...queue.slice(-3), { id, variant, message }]
  emit()
  scheduleDismiss(id, duration)
  return id
}

export const toast = {
  success: (message: string, duration = 3000) => pushToast('success', message, duration),
  error: (message: string, duration = 3500) => pushToast('error', message, duration),
  info: (message: string, duration = 3000) => pushToast('info', message, duration),
  warning: (message: string, duration = 3500) => pushToast('warning', message, duration),
  dismiss: dismissToast,
}

export function showErrorToast(error: unknown, fallback = '操作失败'): number {
  if (error instanceof ApiError) {
    return toast.error(error.message || fallback)
  }
  if (error instanceof Error && error.message) {
    return toast.error(error.message)
  }
  if (typeof error === 'string' && error.trim()) {
    return toast.error(error)
  }
  return toast.error(fallback)
}

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') return <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" />
  if (variant === 'error') return <CircleX className="mt-0.5 size-4 shrink-0 text-danger" />
  if (variant === 'warning') return <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />
  return <Info className="mt-0.5 size-4 shrink-0 text-sky-500" />
}

/**
 * 1:1 对齐 Harns Gateway AppToaster：
 * top-center、offset 16px、gap 8px、无关闭按钮、max-content (160px~560px)、防抖去重与平滑进出动效。
 */
export function AppToaster() {
  const [items, setItems] = useState<ToastItem[]>(() => [...queue])
  const legacyToast = useStudioStore((s) => s.toastMessage)
  const clearLegacyToast = useStudioStore((s) => s.showToast)

  useEffect(() => {
    listeners.add(setItems)
    return () => {
      listeners.delete(setItems)
    }
  }, [])

  // 兼容 studio-store 内部的 toastMessage，统一转发到顶部 Gateway 风格提示
  useEffect(() => {
    if (!legacyToast) return
    if (legacyToast.includes('失败') || legacyToast.includes('异常')) {
      toast.error(legacyToast)
    } else if (legacyToast.includes('未检测到') || legacyToast.includes('暂不支持')) {
      toast.warning(legacyToast)
    } else if (legacyToast.includes('已保存') || legacyToast.includes('已生成') || legacyToast.includes('已存入')) {
      toast.success(legacyToast)
    } else {
      toast.info(legacyToast)
    }
    clearLegacyToast(null)
  }, [legacyToast, clearLegacyToast])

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
          <ToastIcon variant={item.variant} />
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
