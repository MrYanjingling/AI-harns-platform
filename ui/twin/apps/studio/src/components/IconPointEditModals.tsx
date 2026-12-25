import type { IconCanvasSpec, ResourceAsset } from '@twin-studio/schema'
import { Crosshair, Plus, Trash2, X } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

import { Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { NumberInput } from '@/components/NumberInput'

type AttachPoint = IconCanvasSpec['attachPoints'][number]

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function roundPoint(value: number): number {
  return Number(clamp01(value).toFixed(2))
}

function usePreviewSize(width: number, height: number, max = 300) {
  return useMemo(() => {
    const w = Math.max(1, width)
    const h = Math.max(1, height)
    const ratio = Math.min(max / w, max / h)
    return { width: Math.round(w * ratio), height: Math.round(h * ratio) }
  }, [width, height, max])
}

function usePointFromPointer(rectRef: RefObject<HTMLDivElement | null>) {
  return (event: ReactPointerEvent<HTMLDivElement>): { x: number; y: number } | null => {
    const rect = rectRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return null
    return {
      x: roundPoint((event.clientX - rect.left) / rect.width),
      y: roundPoint((event.clientY - rect.top) / rect.height),
    }
  }
}

function PointMarker({
  x,
  y,
  color,
  active = false,
  label,
}: {
  x: number
  y: number
  color: string
  active?: boolean
  label?: string
}) {
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <div
        className={`flex size-4 items-center justify-center rounded-full border text-[8px] font-bold text-white shadow ${
          active ? 'scale-110 ring-2 ring-white/90' : ''
        }`}
        style={{ backgroundColor: color, borderColor: active ? '#fff' : 'rgba(15,23,42,0.65)' }}
      >
        {label ?? ''}
      </div>
    </div>
  )
}

function PreviewStage({
  asset,
  children,
}: {
  asset: ResourceAsset
  children: ReactNode
}) {
  const { width, height } = usePreviewSize(asset.width, asset.height)
  return (
    <div className="flex min-h-[340px] items-center justify-center rounded-lg border border-slate-800 bg-[#2b313a] p-4">
      <div className="relative shadow-xl ring-1 ring-sky-500/70" style={{ width, height }}>
        {children}
      </div>
    </div>
  )
}

function ModalFrame({
  title,
  subtitle,
  children,
  footer,
  onClose,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer: ReactNode
  onClose: () => void
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-100">{title}</div>
            {subtitle ? <div className="mt-0.5 text-[10px] text-slate-400">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            title="关闭"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-4 py-3">
          {footer}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function IconAnchorModal({
  open,
  asset,
  value,
  onSave,
  onClose,
}: {
  open: boolean
  asset: ResourceAsset
  value: { x: number; y: number }
  onSave: (value: { x: number; y: number }) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(value)
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const pointFromEvent = usePointFromPointer(stageRef)

  useEffect(() => {
    if (open) setDraft({ x: roundPoint(value.x), y: roundPoint(value.y) })
  }, [open, value.x, value.y])

  if (!open) return null

  const updateFromEvent = (e: ReactPointerEvent<HTMLDivElement>) => {
    const next = pointFromEvent(e)
    if (next) setDraft(next)
  }

  return (
    <ModalFrame
      title="锚点编辑"
      subtitle={`图标尺寸 ${asset.width} × ${asset.height}，点击或拖动画布中的锚点调整位置`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-300 hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft)
              onClose()
            }}
            className="rounded-md bg-sky-600 px-4 py-1.5 font-medium text-white hover:bg-sky-500"
          >
            确定
          </button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
        <PreviewStage asset={asset}>
          <div
            ref={stageRef}
            className="relative h-full w-full cursor-crosshair touch-none overflow-hidden select-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setDragging(true)
              updateFromEvent(e)
            }}
            onPointerMove={(e) => {
              if (dragging) updateFromEvent(e)
            }}
            onPointerUp={(e) => {
              setDragging(false)
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId)
              }
            }}
            onPointerCancel={() => setDragging(false)}
          >
            <Nodes2DThumbnail
              nodes={asset.nodes2d}
              width={asset.width}
              height={asset.height}
              backgroundColor="#ffffff"
              fitBounds={false}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
                backgroundSize: '25% 25%',
              }}
            />
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%` }}
            >
              <div className="flex size-7 items-center justify-center rounded-full border-2 border-sky-400 bg-sky-500/20 text-sky-600 shadow">
                <Crosshair className="size-4" />
              </div>
            </div>
          </div>
        </PreviewStage>
        <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/45 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400">
            <Crosshair className="size-3.5" /> 锚点坐标
          </div>
          <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>锚点 X</span>
            <NumberInput
              min={0}
              max={1}
              step={0.01}
              value={draft.x}
              onChange={(e) => {
                const next = Number(e.target.value)
                if (Number.isFinite(next)) setDraft((prev) => ({ ...prev, x: roundPoint(next) }))
              }}
              className="w-24 rounded border border-slate-700 bg-white px-2 py-1 text-right text-xs text-slate-900"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>锚点 Y</span>
            <NumberInput
              min={0}
              max={1}
              step={0.01}
              value={draft.y}
              onChange={(e) => {
                const next = Number(e.target.value)
                if (Number.isFinite(next)) setDraft((prev) => ({ ...prev, y: roundPoint(next) }))
              }}
              className="w-24 rounded border border-slate-700 bg-white px-2 py-1 text-right text-xs text-slate-900"
            />
          </label>
          <div className="rounded border border-slate-800 bg-slate-900/70 px-2 py-1.5 font-mono text-[10px] text-slate-400">
            {Math.round(draft.x * asset.width)} × {Math.round(draft.y * asset.height)} px
          </div>
          <p className="text-[10px] leading-relaxed text-slate-500">
            坐标使用 0~1 的比例，0.5 表示画布正中心。锚点决定图标旋转与定位时的基准点。
          </p>
        </div>
      </div>
    </ModalFrame>
  )
}

export function IconAttachPointsModal({
  open,
  asset,
  value,
  onSave,
  onClose,
}: {
  open: boolean
  asset: ResourceAsset
  value: AttachPoint[]
  onSave: (value: AttachPoint[]) => void
  onClose: () => void
}) {
  const [points, setPoints] = useState<AttachPoint[]>(value)
  const [selected, setSelected] = useState<number | null>(value.length > 0 ? 0 : null)
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragIndexRef = useRef<number | null>(null)
  const pointFromEvent = usePointFromPointer(stageRef)

  useEffect(() => {
    if (!open) return
    const next = value.map((p) => ({ x: roundPoint(p.x), y: roundPoint(p.y) }))
    setPoints(next)
    setSelected(next.length > 0 ? 0 : null)
  }, [open, value])

  if (!open) return null

  const updatePointAt = (index: number, next: { x: number; y: number }) => {
    setPoints((prev) => prev.map((p, i) => (i === index ? { ...p, ...next } : p)))
  }

  const updateSelectedFromEvent = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragIndexRef.current === null) return
    const next = pointFromEvent(e)
    if (next) updatePointAt(dragIndexRef.current, next)
  }

  const findPointNear = (pos: { x: number; y: number }): number | null => {
    if (points.length === 0) return null
      const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return null
    const px = pos.x * rect.width
    const py = pos.y * rect.height
    let best: { index: number; distance: number } | null = null
    points.forEach((point, index) => {
      const dx = point.x * rect.width - px
      const dy = point.y * rect.height - py
      const distance = Math.hypot(dx, dy)
      if (distance <= Math.max(10, Math.min(rect.width, rect.height) * 0.06) && (!best || distance < best.distance)) {
        best = { index, distance }
      }
    })
    return best ? (best as { index: number }).index : null
  }

  return (
    <ModalFrame
      title="吸附点编辑"
      subtitle={`图标尺寸 ${asset.width} × ${asset.height}，点击空白处添加吸附点，拖动圆点调整位置`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-300 hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(points)
              onClose()
            }}
            className="rounded-md bg-sky-600 px-4 py-1.5 font-medium text-white hover:bg-sky-500"
          >
            确定
          </button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <PreviewStage asset={asset}>
          <div
            ref={stageRef}
            className="relative h-full w-full cursor-crosshair touch-none overflow-hidden select-none"
            onPointerDown={(e) => {
              const pos = pointFromEvent(e)
              if (!pos) return
              e.currentTarget.setPointerCapture(e.pointerId)
              const near = findPointNear(pos)
              let index = near
              if (index === null) {
                index = points.length
                setPoints((prev) => [...prev, pos])
                setSelected(index)
              } else {
                setSelected(index)
                updatePointAt(index, pos)
              }
              dragIndexRef.current = index
              setDragging(true)
            }}
            onPointerMove={(e) => {
              if (dragging) updateSelectedFromEvent(e)
            }}
            onPointerUp={(e) => {
              dragIndexRef.current = null
              setDragging(false)
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId)
              }
            }}
            onPointerCancel={() => {
              dragIndexRef.current = null
              setDragging(false)
            }}
          >
            <Nodes2DThumbnail
              nodes={asset.nodes2d}
              width={asset.width}
              height={asset.height}
              backgroundColor="#ffffff"
              fitBounds={false}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
                backgroundSize: '25% 25%',
              }}
            />
            {points.map((point, index) => (
              <PointMarker
                key={index}
                x={point.x}
                y={point.y}
                color={selected === index ? '#f59e0b' : '#0ea5e9'}
                active={selected === index}
                label={String(index + 1)}
              />
            ))}
          </div>
        </PreviewStage>
        <div className="flex min-h-0 flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950/45 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-medium text-sky-400">吸附点列表 ({points.length})</div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="添加吸附点"
                onClick={() => {
                  const index = points.length
                  setPoints((prev) => [...prev, { x: 0.5, y: 0.5 }])
                  setSelected(index)
                }}
                className="rounded border border-slate-700 bg-slate-900 p-1 text-sky-300 hover:border-sky-500"
              >
                <Plus className="size-3.5" />
              </button>
              <button
                type="button"
                title="删除选中吸附点"
                disabled={selected === null || selected >= points.length}
                onClick={() => {
                  if (selected === null) return
                  setPoints((prev) => {
                    const next = prev.filter((_, i) => i !== selected)
                    setSelected(next.length > 0 ? Math.min(selected, next.length - 1) : null)
                    return next
                  })
                }}
                className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:border-rose-500 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
          <div className="min-h-[120px] flex-1 space-y-1 overflow-y-auto">
            {points.length === 0 ? (
              <div className="flex h-24 items-center justify-center text-[11px] text-slate-500">暂无吸附点</div>
            ) : (
              points.map((point, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setSelected(index)}
                  className={`flex w-full items-center justify-between gap-2 rounded border px-2 py-1 text-left text-[10px] transition ${
                    selected === index
                      ? 'border-amber-500/70 bg-amber-500/10 text-amber-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span className="flex size-3.5 items-center justify-center rounded-full bg-sky-500 text-[8px] font-bold text-white">
                      {index + 1}
                    </span>
                    吸附点 {index + 1}
                  </span>
                  <span className="font-mono text-slate-500">
                    {point.x.toFixed(2)}, {point.y.toFixed(2)}
                  </span>
                </button>
              ))
            )}
          </div>
          {selected !== null && selected < points.length ? (
            <div className="space-y-2 border-t border-slate-800 pt-2">
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>吸附点 X</span>
                <NumberInput
                  min={0}
                  max={1}
                  step={0.01}
                  value={points[selected]?.x ?? 0.5}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    const current = points[selected]
                    if (current && Number.isFinite(next)) updatePointAt(selected, { x: roundPoint(next), y: current.y })
                  }}
                  className="w-24 rounded border border-slate-700 bg-white px-2 py-1 text-right text-xs text-slate-900"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>吸附点 Y</span>
                <NumberInput
                  min={0}
                  max={1}
                  step={0.01}
                  value={points[selected]?.y ?? 0.5}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    const current = points[selected]
                    if (current && Number.isFinite(next)) updatePointAt(selected, { x: current.x, y: roundPoint(next) })
                  }}
                  className="w-24 rounded border border-slate-700 bg-white px-2 py-1 text-right text-xs text-slate-900"
                />
              </label>
            </div>
          ) : null}
          <p className="text-[10px] leading-relaxed text-slate-500">
            吸附点用于图标被引用时的连接位置，坐标使用 0~1 比例。
          </p>
        </div>
      </div>
    </ModalFrame>
  )
}

