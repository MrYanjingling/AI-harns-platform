import { Image as ImageIcon, Search, Upload, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { saveBlobFile } from '@/store/blob-storage'
import { useResourceStore } from '@/store/resource-store'

import type { Node2D } from '@twin-studio/schema'

export interface ImagePickerResult {
  imageUrl: string
  iconName?: string
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function nodes2dToSvgDataUrl(nodes: Node2D[], width: number, height: number, backgroundColor: string): string {
  const safeW = Math.max(20, width)
  const safeH = Math.max(20, height)
  let minX = 0
  let minY = 0
  let maxX = safeW
  let maxY = safeH
  if (nodes.length > 0) {
    minX = Math.min(...nodes.map((n) => n.x))
    minY = Math.min(...nodes.map((n) => n.y))
    maxX = Math.max(...nodes.map((n) => n.x + Math.max(20, n.width)))
    maxY = Math.max(...nodes.map((n) => n.y + Math.max(20, n.height)))
  }
  const pad = 8
  const vbX = minX - pad
  const vbY = minY - pad
  const vbW = Math.max(40, maxX - minX + pad * 2)
  const vbH = Math.max(40, maxY - minY + pad * 2)
  const parts: string[] = []
  for (const n of nodes) {
    if (n.visible === false) continue
    const w = Math.max(12, n.width)
    const h = Math.max(12, n.height)
    const stroke = n.dashEnabled ? n.dashColor || n.stroke : n.stroke
    const sw = Math.max(1, n.strokeWidth || 1.5)
    const dash =
      n.dashEnabled || n.borderPattern === 'dashed'
        ? '6 4'
        : n.borderPattern === 'dotted'
          ? '2 3'
          : undefined
    const transform = n.rotation ? `rotate(${n.rotation} ${n.x + w / 2} ${n.y + h / 2})` : undefined
    const dashAttr = dash ? ` stroke-dasharray="${dash}"` : ''
    const transformAttr = transform ? ` transform="${transform}"` : ''
    if (n.type === 'image' && n.imageUrl) {
      parts.push(
        `<image href="${escapeXml(n.imageUrl)}" x="${n.x}" y="${n.y}" width="${w}" height="${h}" opacity="${n.opacity}" preserveAspectRatio="${n.imageStretch === 'fill' ? 'none' : 'xMidYMid meet'}"${transformAttr}/>`,
      )
      continue
    }
    if (n.type === 'circle') {
      const r = Math.min(w, h) / 2
      parts.push(
        `<circle cx="${n.x + r}" cy="${n.y + r}" r="${r}" fill="${escapeXml(n.fill ?? 'none')}" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${sw}"${dashAttr} opacity="${n.opacity}"${transformAttr}/>`,
      )
      continue
    }
    if (n.type === 'ellipse') {
      parts.push(
        `<ellipse cx="${n.x + w / 2}" cy="${n.y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${escapeXml(n.fill ?? 'none')}" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${sw}"${dashAttr} opacity="${n.opacity}"${transformAttr}/>`,
      )
      continue
    }
    if (n.type === 'triangle') {
      parts.push(
        `<polygon points="${n.x + w / 2},${n.y} ${n.x + w},${n.y + h} ${n.x},${n.y + h}" fill="${escapeXml(n.fill ?? 'none')}" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${sw}"${dashAttr} opacity="${n.opacity}"${transformAttr}/>`,
      )
      continue
    }
    if (n.type === 'diamond') {
      parts.push(
        `<polygon points="${n.x + w / 2},${n.y} ${n.x + w},${n.y + h / 2} ${n.x + w / 2},${n.y + h} ${n.x},${n.y + h / 2}" fill="${escapeXml(n.fill ?? 'none')}" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${sw}"${dashAttr} opacity="${n.opacity}"${transformAttr}/>`,
      )
      continue
    }
    if (n.type === 'line' || n.type === 'pipe2d' || n.type === 'edge' || n.type === 'cross-line' || n.type === 'bus-line') {
      const pts = (n.points ?? [
        [n.x, n.y + h / 2],
        [n.x + w, n.y + h / 2],
      ])
        .map(([px, py]) => `${px},${py}`)
        .join(' ')
      parts.push(
        `<polyline points="${pts}" fill="none" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${Math.max(2, sw)}"${n.type === 'pipe2d' ? ' stroke-dasharray="8 5"' : dashAttr} opacity="${n.opacity}"/>`,
      )
      continue
    }
    if (n.type === 'text') {
      parts.push(
        `<text x="${n.x + w / 2}" y="${n.y + h / 2}" fill="${escapeXml(n.textColor ?? stroke ?? '#e2e8f0')}" font-size="${Math.max(10, Math.min(20, n.fontSize))}" text-anchor="middle" dominant-baseline="middle" opacity="${n.opacity}">${escapeXml((n.text ?? n.name).slice(0, 8))}</text>`,
      )
      continue
    }
    parts.push(
      `<g opacity="${n.opacity}"${transformAttr}><rect x="${n.x}" y="${n.y}" width="${w}" height="${h}" rx="${n.cornerRadius ?? 6}" fill="${escapeXml(n.fill ?? 'none')}" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="${sw}"${dashAttr}/>${
        n.type === 'symbol'
          ? `<circle cx="${n.x + w / 2}" cy="${n.y + h * 0.45}" r="${Math.min(w, h) * 0.24}" fill="none" stroke="${escapeXml(stroke ?? 'none')}" stroke-width="2"/>`
          : ''
      }</g>`,
    )
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet"><rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="${escapeXml(backgroundColor)}"/>${parts.join('')}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function ImagePickerModal({
  open,
  locale = 'zh-CN',
  value,
  onClose,
  onSelect,
}: {
  open: boolean
  locale?: string
  value?: string
  onClose: () => void
  onSelect: (result: ImagePickerResult) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [query, setQuery] = useState('')
  const assets = useResourceStore((s) => s.assets)

  const symbolAssets = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.kind === 'symbol' &&
          (!a.canvasMode || a.canvasMode === '2d') &&
          (a.nodes2d.length > 0 || Boolean(a.thumbnailUrl)),
      ),
    [assets],
  )

  const q = query.trim().toLowerCase()
  const filteredSymbols = symbolAssets.filter(
    (a) => !q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q),
  )

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-[600px] w-full max-w-[860px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="size-4 text-sky-400" />
            <span className="text-sm font-medium text-slate-100">{L('选择图标', 'Select Icon')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L('搜索资源库图标…', 'Search library icons…')}
              className="w-full rounded border border-slate-700 bg-slate-900 py-1 pr-2 pl-7 text-[11px] text-slate-100 outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <h3 className="mb-2 text-[11px] font-medium text-sky-400">
            {L('图标库', 'Icon Library')} ({filteredSymbols.length})
          </h3>
          {filteredSymbols.length === 0 ? (
            <div className="py-12 text-center text-[11px] text-slate-500">
              {L('当前资源库暂无图标', 'No icons in the resource library')}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {filteredSymbols.map((asset) => {
                const previewUrl = asset.thumbnailUrl
                const dataUrl =
                  previewUrl ||
                  nodes2dToSvgDataUrl(
                    asset.nodes2d,
                    asset.width,
                    asset.height,
                    asset.iconCanvas?.backgroundColor ?? '#0b1220',
                  )
                const active = value === dataUrl || value === previewUrl
                return (
                  <button
                    key={asset.id}
                    type="button"
                    title={asset.description || asset.name}
                    onClick={() => {
                      onSelect({ imageUrl: dataUrl, iconName: `resource:${asset.id}` })
                      onClose()
                    }}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-slate-800 bg-slate-950/70 hover:border-sky-500 hover:bg-slate-800'
                    }`}
                  >
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={asset.name}
                        draggable={false}
                        className="h-20 w-full rounded object-contain"
                      />
                    ) : (
                      <Nodes2DThumbnail
                        nodes={asset.nodes2d}
                        width={asset.width}
                        height={asset.height}
                        backgroundColor={asset.iconCanvas?.backgroundColor ?? '#0b1220'}
                        className="pointer-events-none h-20 w-full rounded"
                      />
                    )}
                    <span className="w-full truncate text-center text-[10px] text-slate-200">{asset.name}</span>
                    {asset.category ? (
                      <span className="w-full truncate text-center text-[9px] text-slate-500">{asset.category}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ImagePickerField({
  label,
  value,
  locale = 'zh-CN',
  onSelect,
  onClear,
}: {
  label: string
  value: string
  locale?: string
  onSelect: (result: ImagePickerResult) => void
  onClear: () => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [open, setOpen] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    const blobKey = `icon-img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const url = await saveBlobFile(blobKey, file)
    onSelect({ imageUrl: url, iconName: `idb:${blobKey}` })
  }

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          void uploadFile(e.dataTransfer.files?.[0])
        }}
        onClick={() => setOpen(true)}
        className={`flex cursor-pointer items-center gap-2 rounded border border-dashed p-1.5 transition ${
          dragOver
            ? 'border-sky-400 bg-sky-500/10'
            : 'border-slate-700 bg-slate-950/60 hover:border-sky-500'
        }`}
      >
        {value ? (
          <img
            src={value}
            alt={label}
            draggable={false}
            className="h-14 w-14 shrink-0 rounded border border-slate-700 bg-slate-950 object-contain p-0.5"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-950 text-slate-600">
            <ImageIcon className="size-5" />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-[10px] text-sky-300">{L('点击选择图标', 'Click to select icon')}</div>
          <div className="text-[9px] text-slate-500">{L('从当前资源库图标库选择，或拖拽图片到此处', 'Pick from the resource icon library, or drop an image here')}</div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-sky-300 hover:border-sky-500"
        >
          <Upload className="size-3" />
          {L('上传图片', 'Upload Image')}
        </button>
        {value ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
          >
            {L('清空', 'Clear')}
          </button>
        ) : null}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void uploadFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <ImagePickerModal
        open={open}
        locale={locale}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={onSelect}
      />
    </div>
  )
}

export function ImageUploadControl({
  label,
  name,
  imageUrl,
  locale = 'zh-CN',
  onChange,
}: {
  label: string
  name: string
  imageUrl?: string
  locale?: string
  onChange: (patch: { imageUrl?: string; iconName?: string }) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [dragOver, setDragOver] = useState(false)
  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    const blobKey = `icon-img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const url = await saveBlobFile(blobKey, file)
    onChange({ imageUrl: url, iconName: `idb:${blobKey}` })
  }
  return (
    <div
      key={String(label)}
      className={`space-y-1.5 rounded border border-dashed p-1.5 transition ${
        dragOver ? 'border-sky-400 bg-sky-500/10' : 'border-transparent'
      }`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        void uploadFile(e.dataTransfer.files?.[0])
      }}
    >
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="flex items-center gap-2">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            draggable={false}
            className="h-12 w-12 shrink-0 rounded border border-slate-700 bg-slate-950 object-contain"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 text-[9px] text-slate-500">
            {L('无图', 'No Image')}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragOver(false)
              void uploadFile(e.dataTransfer.files?.[0])
            }}
            className="flex cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-500"
          >
            {imageUrl ? L('更换图片', 'Replace Image') : L('上传图片 / 拖拽到此处', 'Upload / Drop Image')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void uploadFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {imageUrl ? (
            <button
              type="button"
              onClick={() => onChange({ imageUrl: undefined, iconName: undefined })}
              className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
            >
              {L('清除图片', 'Clear Image')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
