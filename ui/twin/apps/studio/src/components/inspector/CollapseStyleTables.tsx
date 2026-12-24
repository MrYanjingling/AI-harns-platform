import { useMemo, useState } from 'react'
import { Bold, Italic } from 'lucide-react'
import type { Node2D } from '@twin-studio/schema'
import {
  DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE,
  DEFAULT_COLLAPSE_TRACK_STYLE,
  parseCollapseFont,
  resolveCollapseStyles,
  serializeCollapseFont,
  type CollapseFontParts,
  type CollapseIconItem,
  type CollapseSpacing,
  type ResolvedCollapseStyles,
} from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { uploadToBackend } from '@/api/upload'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

type StyleKey =
  | 'headStyle'
  | 'labelStyle'
  | 'expandIconStyle'
  | 'bodyStyle'
  | 'paletteIconStyle'
  | 'borderStyle'
  | 'hoverStyle'
  | 'selectStyle'
  | 'disabledStyle'
  | 'scrollbarStyle'
  | 'loadingStyle'

function normalizeSpacing(value: unknown): CollapseSpacing {
  if (typeof value === 'number') {
    const n = Number.isFinite(value) ? value : 0
    return [n, n, n, n]
  }
  if (Array.isArray(value) && value.length > 0) {
    const nums = value.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0]
  }
  return [0, 0, 0, 0]
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value.trim())
}

function BuiltinImageTokenPreview({ token }: { token: string }) {
  const key = token.trim().toLowerCase()
  if (key === 'drawing.check' || key === 'drawing.uncheck' || key === 'drawing.halfcheck') {
    const checked = key === 'drawing.check'
    const half = key === 'drawing.halfcheck'
    return (
      <svg width="36" height="36" viewBox="0 0 14 14" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="13" height="13" rx="1.5" fill={checked || half ? '#5BB5F9' : '#ffffff'} stroke={checked || half ? '#589EF8' : '#e4e7ed'} strokeWidth={checked || half ? 0.8 : 1} />
        {checked ? <path d="M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="butt" strokeLinejoin="miter" /> : null}
        {half ? <path d="M3 7H11" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" /> : null}
      </svg>
    )
  }
  if (key === 'drawing.loading') {
    return (
      <svg width="40" height="40" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="22" stroke="rgba(91,181,249,0.18)" strokeWidth="5" />
        <path d="M32 10 A22 22 0 0 1 51.05 21" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round" />
        <path d="M54 32 A22 22 0 0 1 43 51.05" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
        <path d="M32 54 A22 22 0 0 1 12.95 43" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round" opacity="0.35" />
      </svg>
    )
  }
  if (key === 'drawing.emptylist' || key === 'emptylist') {
    return (
      <svg width="52" height="54" viewBox="0 0 130 135" fill="none" aria-hidden="true">
        <rect x="22" y="28" width="86" height="78" rx="8" fill="rgba(124,124,124,0.16)" stroke="#7c7c7c" strokeWidth="4" />
        <path d="M44 56h42M44 70h30M44 84h20" stroke="#9a9a9a" strokeWidth="4" strokeLinecap="round" />
      </svg>
    )
  }
  if (key === 'drawing.sort' || key === 'drawing.sortasc' || key === 'drawing.sortdesc') {
    const asc = key === 'drawing.sortasc'
    const desc = key === 'drawing.sortdesc'
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {asc ? <path d="M12 19V5M7 10l5-5 5 5" stroke="#5bb5f9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : desc ? <path d="M12 5v14M7 14l5 5 5-5" stroke="#5bb5f9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : <><path d="M8 6v12M5 9l3-3 3 3M16 18V6M13 15l3 3 3-3" stroke="rgba(255,255,255,0.65)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>}
      </svg>
    )
  }
  if (key === 'drawing.filter' || key === 'drawing.filteractive') {
    const active = key === 'drawing.filteractive'
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 6h16l-6 7v5l-4 2v-7L4 6z" fill={active ? '#5bb5f9' : 'none'} stroke={active ? '#5bb5f9' : 'rgba(255,255,255,0.65)'} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key === 'drawing.rowdragger') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="9" cy="7" r="1.5" fill="#cbd5e1" /><circle cx="15" cy="7" r="1.5" fill="#cbd5e1" /><circle cx="9" cy="12" r="1.5" fill="#cbd5e1" /><circle cx="15" cy="12" r="1.5" fill="#cbd5e1" /><circle cx="9" cy="17" r="1.5" fill="#cbd5e1" /><circle cx="15" cy="17" r="1.5" fill="#cbd5e1" />
      </svg>
    )
  }
  if (key === 'drawing.emptylist') {
    return (
      <svg width="40" height="40" viewBox="0 0 130 135" fill="none" aria-hidden="true">
        <rect x="21" y="27" width="88" height="76" rx="10" stroke="rgba(99,164,255,0.45)" strokeWidth="4" />
        <polyline points="36,78 55,58 72,74 94,48" stroke="rgba(99,164,255,0.55)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="36" y1="92" x2="94" y2="92" stroke="rgba(99,164,255,0.28)" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  }
  if (key === 'drawing.triangle') {
    return (
      <svg width="28" height="28" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <polygon points="6,2.2 10,9 2,9" fill="#5bb5f9" />
      </svg>
    )
  }
  return null
}

export function CollapseImageDropField({
  label,
  value,
  onChange,
  locale = 'zh-CN',
  kind = 'image',
  showBuiltinIcon = false,
}: {
  label: string
  value: string | undefined
  onChange: (next: string) => void
  locale?: string
  kind?: 'image' | 'icon'
  showBuiltinIcon?: boolean
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [dragOver, setDragOver] = useState(false)
  const raw = value ?? ''
  const imageSource = isImageUrl(raw) ? raw : ''
  const isIconKind = kind === 'icon'
  const isTokenValue = /^(?:ht\.)?drawing[./]/i.test(raw.trim())
  const isImageUploaded = Boolean(imageSource)
  const showUploadPrompt = isIconKind || !isImageUploaded
  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    const url = await uploadToBackend(file, isIconKind ? 'icon' : 'image')
    if (!url) return
    onChange(url)
  }
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <label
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
        className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed px-2 py-2 text-center transition-colors ${
          dragOver
            ? 'border-sky-400 bg-sky-500/10 text-sky-300'
            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500 hover:text-sky-300'
        }`}
      >
        {isImageUploaded ? (
          <img src={imageSource} alt={label} className="h-14 max-w-full rounded object-contain" />
        ) : showBuiltinIcon && isTokenValue ? (
          <BuiltinImageTokenPreview token={raw} />
        ) : !isIconKind && raw && !isTokenValue ? (
          <span className="max-w-full truncate text-[10px] text-slate-300" title={raw}>
            {raw}
          </span>
        ) : null}
        {showUploadPrompt ? (
          <span className="text-[10px]">
            {isIconKind
              ? L('拖拽图标到此处或点击上传', 'Drop icon here or click to upload')
              : L('拖拽图片到此处或点击上传', 'Drop image here or click to upload')}
          </span>
        ) : null}
        <span className="text-[9px] text-slate-500">
          {isIconKind
            ? L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')
            : isImageUploaded
              ? L('点击或拖拽替换图片', 'Click or drag to replace image')
              : L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')}
        </span>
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
      {(isIconKind ? imageSource || raw : isImageUploaded) ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
        >
          {isIconKind ? L('清除图标', 'Clear Icon') : L('清除图片', 'Clear Image')}
        </button>
      ) : null}
    </div>
  )
}

export function CollapseSpacingField({
  label,
  value,
  onChange,
  locale = 'zh-CN',
  corner = false,
}: {
  label: string
  value: unknown
  onChange: (next: CollapseSpacing) => void
  locale?: string
  corner?: boolean
}) {
  const en = locale === 'en-US'
  const spacing = normalizeSpacing(value)
  const labels: [string, string, string, string] = corner
    ? en
      ? ['Top Left', 'Top Right', 'Bottom Right', 'Bottom Left']
      : ['左上', '右上', '右下', '左下']
    : en
      ? ['Top', 'Right', 'Bottom', 'Left']
      : ['上', '右', '下', '左']
  const update = (index: number, next: number) => {
    const copy: CollapseSpacing = [...spacing]
    copy[index] = next
    onChange(copy)
  }
  return (
    <div className="space-y-1">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="grid grid-cols-4 gap-1">
        {spacing.map((item, index) => (
          <label key={index} className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] text-slate-500">{labels[index]}</span>
            <DraftNumberInput
              value={item}
              step={1}
              onValueChange={(next) => update(index, next)}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

function CollapseNumberRow({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <DraftNumberInput
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )
}

function CollapseTextRow({
  label,
  value,
  onChange,
  placeholder,
  mono,
  multiline,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  mono?: boolean
  multiline?: boolean
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-slate-100 outline-none focus:border-sky-500 ${
            mono ? 'font-mono' : ''
          }`}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`h-7 w-full rounded border border-slate-700 bg-slate-950 px-2 text-[10px] text-slate-100 outline-none focus:border-sky-500 ${
            mono ? 'font-mono' : ''
          }`}
        />
      )}
    </label>
  )
}

function CollapseBoolRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="accent-sky-500" />
      <span>{label}</span>
    </label>
  )
}

function CollapseSelectRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (next: string) => void
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function CollapseColorRow({
  label,
  value,
  onChange,
  fallback = '#ffffff',
  allowGradient = true,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  fallback?: string
  allowGradient?: boolean
}) {
  const raw = value || fallback
  return (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <GradientColorPicker
        value={raw}
        fallback={fallback}
        allowGradient={allowGradient}
        onChange={onChange}
        className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-slate-950"
      />
    </label>
  )
}

function CollapseBgColorRow({
  label,
  value,
  onChange,
  fallback = '#ffffff',
  allowGradient = true,
  locale = 'zh-CN',
}: {
  label: string
  value: string
  onChange: (next: string) => void
  fallback?: string
  allowGradient?: boolean
  locale?: string
}) {
  const raw = value || fallback
  const display = formatPaintDisplay(raw, fallback, locale)
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-slate-300">{label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[10px] text-slate-500" title={raw}>
          {display}
        </span>
        <GradientColorPicker
          value={raw}
          fallback={fallback}
          allowGradient={allowGradient}
          onChange={onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

function CollapseFontRow({
  label,
  value,
  onChange,
  locale = 'zh-CN',
}: {
  label: string
  value: string
  onChange: (next: string) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const parts = parseCollapseFont(value)
  const update = (patch: Partial<CollapseFontParts>) => {
    onChange(serializeCollapseFont({ ...parts, ...patch }))
  }
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={locale}
          />
        </label>
        <button
          type="button"
          title={en ? 'Bold' : '加粗'}
          aria-label={en ? 'Bold' : '加粗'}
          aria-pressed={parts.fontWeight === 'bold'}
          onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontWeight === 'bold'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          title={en ? 'Italic' : '倾斜'}
          aria-label={en ? 'Italic' : '倾斜'}
          aria-pressed={parts.fontStyle === 'italic'}
          onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontStyle === 'italic'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="block space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{en ? 'Font Size' : '字号'}</span>
          <span className="tabular-nums text-sky-300">{parts.fontSize}px</span>
        </div>
        <input
          type="range"
          min={1}
          max={200}
          step={1}
          value={parts.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          className="w-full accent-sky-500"
        />
      </label>
    </div>
  )
}

function CollapseIconsEditor({
  label,
  icons,
  onChange,
  locale = 'zh-CN',
}: {
  label: string
  icons: CollapseIconItem[] | undefined
  onChange: (next: CollapseIconItem[]) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const list = Array.isArray(icons) ? icons : []
  const update = (index: number, patch: Partial<CollapseIconItem>) => {
    onChange(list.map((item, idx) => (idx === index ? { ...item, ...patch } : item)))
  }
  const positionOptions = [
    { value: 'onLabelLeft', label: L('文本左侧', 'Left of Label') },
    { value: 'onLabelRight', label: L('文本右侧', 'Right of Label') },
    { value: 'onFoldIconLeft', label: L('折叠图标左侧', 'Left of Fold Icon') },
    { value: 'onFoldIconRight', label: L('折叠图标右侧', 'Right of Fold Icon') },
  ]
  return (
    <div className="space-y-1.5 rounded border border-slate-800 bg-slate-950/30 p-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-slate-400">{label}</span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...list,
              {
                icon: '',
                name: `${L('图标', 'Icon')}${list.length + 1}`,
                position: 'onLabelLeft',
                width: 16,
                height: 16,
                offsetX: 0,
                offsetY: 0,
              },
            ])
          }
          className="rounded border border-slate-700 px-1.5 py-0.5 text-[9px] text-sky-300 hover:border-sky-500"
        >
          + {L('添加图标', 'Add Icon')}
        </button>
      </div>
      {list.length === 0 ? (
        <div className="text-[9px] text-slate-600">{L('暂无图标', 'No icons')}</div>
      ) : (
        list.map((item, index) => (
          <div key={index} className="space-y-1 rounded border border-slate-800 bg-slate-950/60 p-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] text-sky-400">#{index + 1}</span>
              <button
                type="button"
                onClick={() => onChange(list.filter((_, idx) => idx !== index))}
                className="rounded px-1 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
              >
                ×
              </button>
            </div>
            <CollapseImageDropField
              label={L('图标', 'Icon')}
              value={item.icon}
              onChange={(next) => update(index, { icon: next })}
              locale={locale}
              kind="icon"
            />
            <CollapseTextRow
              label={L('名称', 'Name')}
              value={item.name ?? ''}
              onChange={(next) => update(index, { name: next })}
            />
            <CollapseSelectRow
              label={L('位置', 'Position')}
              value={item.position ?? 'onLabelLeft'}
              options={positionOptions}
              onChange={(next) => update(index, { position: next as CollapseIconItem['position'] })}
            />
            <div className="grid grid-cols-2 gap-1">
              <CollapseNumberRow label={L('宽度', 'Width')} value={item.width ?? 16} min={0} onChange={(next) => update(index, { width: next })} />
              <CollapseNumberRow label={L('高度', 'Height')} value={item.height ?? 16} min={0} onChange={(next) => update(index, { height: next })} />
              <CollapseNumberRow label={L('横偏移', 'Offset X')} value={item.offsetX ?? 0} onChange={(next) => update(index, { offsetX: next })} />
              <CollapseNumberRow label={L('纵偏移', 'Offset Y')} value={item.offsetY ?? 0} onChange={(next) => update(index, { offsetY: next })} />
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function StyleTable({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={defaultOpen}>
      <div className="space-y-2">{children}</div>
    </CollapsibleInspectorGroup>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="space-y-2">{children}</div>
}

function readStoredStyle<T extends object>(node: Node2D, key: StyleKey, resolved: T): T {
  const wc = node.widgetConfig as Record<string, unknown> | undefined
  const raw = wc?.[key]
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return { ...resolved, ...(raw as T) }
  }
  return resolved
}

export function CollapseStyleTables({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const resolved = useMemo(() => resolveCollapseStyles(node), [node])
  const patchStyle = <T extends object>(key: StyleKey, patch: Partial<T> | ((current: T) => T)) => {
    const base = readStoredStyle(node, key, resolved[key] as unknown as T)
    const next = typeof patch === 'function' ? patch(base) : { ...base, ...patch }
    const wc = node.widgetConfig ?? {}
    onChange({ widgetConfig: { ...wc, [key]: next } })
  }

  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Align Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Align Right') },
  ]
  const vAlignOptions = [
    { value: 'top', label: L('顶部', 'Top') },
    { value: 'middle', label: L('居中', 'Middle') },
    { value: 'bottom', label: L('底部', 'Bottom') },
  ]
  const blendModeOptions = [
    { value: 'multiply', label: L('正片叠底', 'Multiply') },
    { value: 'override', label: L('覆盖', 'Override') },
    { value: 'override_rgb', label: L('覆盖 RGB', 'Override RGB') },
    { value: 'override_a', label: L('覆盖 A', 'Override A') },
  ]
  const capOptions = [
    { value: 'butt', label: L('平直', 'Butt') },
    { value: 'round', label: L('圆形', 'Round') },
    { value: 'square', label: L('方形', 'Square') },
  ]
  const joinOptions = [
    { value: 'miter', label: L('尖角', 'Miter') },
    { value: 'round', label: L('圆角', 'Round') },
    { value: 'bevel', label: L('斜角', 'Bevel') },
  ]

  const head = readStoredStyle(node, 'headStyle', resolved.headStyle)
  const label = readStoredStyle(node, 'labelStyle', resolved.labelStyle)
  const expandIcon = readStoredStyle(node, 'expandIconStyle', resolved.expandIconStyle)
  const body = readStoredStyle(node, 'bodyStyle', resolved.bodyStyle)
  const paletteIcon = readStoredStyle(node, 'paletteIconStyle', resolved.paletteIconStyle)
  const border = readStoredStyle(node, 'borderStyle', resolved.borderStyle)
  const hover = readStoredStyle(node, 'hoverStyle', resolved.hoverStyle)
  const select = readStoredStyle(node, 'selectStyle', resolved.selectStyle)
  const disabled = readStoredStyle(node, 'disabledStyle', resolved.disabledStyle)
  const scrollbar = readStoredStyle(node, 'scrollbarStyle', resolved.scrollbarStyle)
  const track = { ...DEFAULT_COLLAPSE_TRACK_STYLE, ...(scrollbar.trackStyle ?? {}) }
  const autoScroll = { ...DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE, ...(scrollbar.autoScrollStyle ?? {}) }

  const patchScrollbar = (patch: Record<string, unknown>) => {
    patchStyle<ResolvedCollapseStyles['scrollbarStyle']>('scrollbarStyle', (current) => ({
      ...current,
      ...patch,
    }))
  }
  const patchTrack = (patch: Record<string, unknown>) => {
    patchStyle<ResolvedCollapseStyles['scrollbarStyle']>('scrollbarStyle', (current) => ({
      ...current,
      trackStyle: { ...DEFAULT_COLLAPSE_TRACK_STYLE, ...(current.trackStyle ?? {}), ...patch },
    }))
  }
  const patchAutoScroll = (patch: Record<string, unknown>) => {
    patchStyle<ResolvedCollapseStyles['scrollbarStyle']>('scrollbarStyle', (current) => ({
      ...current,
      autoScrollStyle: {
        ...DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE,
        ...(current.autoScrollStyle ?? {}),
        ...patch,
      },
    }))
  }

  const stateRows = (
    style: ResolvedCollapseStyles['hoverStyle'],
    key: 'hoverStyle' | 'selectStyle' | 'disabledStyle',
    withTriggerEvent: boolean,
  ) => (
    <>
      <Row>
        <CollapseBgColorRow label={L('背景', 'Background')} value={style.background} onChange={(next) => patchStyle(key, { background: next })} fallback="#000000" locale={locale} />
      </Row>
      <Row>
        <CollapseImageDropField label={L('背景图片', 'Background Image')} value={style.backgroundImage} onChange={(next) => patchStyle(key, { backgroundImage: next })} locale={locale} />
      </Row>
      <Row>
        <CollapseColorRow label={L('文本颜色', 'Label Color')} value={style.labelColor} onChange={(next) => patchStyle(key, { labelColor: next })} fallback="#ffffff" />
      </Row>
      <Row>
        <CollapseFontRow label={L('文本字体', 'Label Font')} value={style.labelFont} onChange={(next) => patchStyle(key, { labelFont: next })} locale={locale} />
      </Row>
      <Row>
        <CollapseColorRow label={L('展开图标染色', 'Expand Icon Dyeing')} value={style.expandIconBlendColor} onChange={(next) => patchStyle(key, { expandIconBlendColor: next })} fallback="#66fcff" />
      </Row>
      <Row>
        <CollapseColorRow label={L('折叠图标染色', 'Folding Icon Dyeing')} value={style.collapseIconBlendColor} onChange={(next) => patchStyle(key, { collapseIconBlendColor: next })} fallback="#63a4ff" />
      </Row>
      <Row>
        <CollapseColorRow label={L('底部线条颜色', 'Bottom Line Color')} value={style.bottomLineColor} onChange={(next) => patchStyle(key, { bottomLineColor: next })} fallback="#ffffff" />
      </Row>
      <Row>
        <CollapseIconsEditor label={L('图标', 'Icons')} icons={style.icons} onChange={(next) => patchStyle(key, { icons: next })} locale={locale} />
      </Row>
      <Row>
        <CollapseImageDropField label={L('工具图标', 'Palette Icon')} value={style.paletteIcon} onChange={(next) => patchStyle(key, { paletteIcon: next })} locale={locale}  kind="icon" />
      </Row>
      <Row>
        <CollapseColorRow label={L('工具图标染色', 'Palette Icon Dyeing')} value={style.paletteIconBlendColor} onChange={(next) => patchStyle(key, { paletteIconBlendColor: next })} fallback="#ffffff" />
      </Row>
      <Row>
        <CollapseColorRow label={L('工具图标背景', 'Palette Icon Background')} value={style.paletteIconBackground} onChange={(next) => patchStyle(key, { paletteIconBackground: next })} fallback="#000000" />
      </Row>
      {withTriggerEvent ? (
        <Row>
          <CollapseBoolRow label={L('触发事件', 'Trigger Event')} value={Boolean(style.triggerEvent)} onChange={(next) => patchStyle(key, { triggerEvent: next })} />
        </Row>
      ) : null}
    </>
  )

  return (
    <div className="space-y-2">
      <StyleTable title={L('头部样式', 'Head Style')}>
        <Row><CollapseBgColorRow label={L('背景', 'Background')} value={head.background} onChange={(next) => patchStyle('headStyle', { background: next })} fallback="#ffffff" locale={locale} /></Row>
        <Row><CollapseImageDropField label={L('背景图片', 'Background Image')} value={head.backgroundImage} onChange={(next) => patchStyle('headStyle', { backgroundImage: next })} locale={locale} /></Row>
        <Row><CollapseNumberRow label={L('宽度', 'Width')} value={head.width} min={0} onChange={(next) => patchStyle('headStyle', { width: next })} /></Row>
        <Row><CollapseNumberRow label={L('高度', 'Height')} value={head.height} min={1} onChange={(next) => patchStyle('headStyle', { height: next })} /></Row>
        <Row><CollapseBoolRow label={L('宽度占满', 'Width Full')} value={head.widthFull} onChange={(next) => patchStyle('headStyle', { widthFull: next })} /></Row>
        <Row><CollapseIconsEditor label={L('图标', 'Icons')} icons={head.icons} onChange={(next) => patchStyle('headStyle', { icons: next })} locale={locale} /></Row>
        <Row><CollapseTextRow label={L('绘制函数', 'Draw Function')} value={head.draw ?? ''} onChange={(next) => patchStyle('headStyle', { draw: next })} mono multiline /></Row>
        <Row><CollapseNumberRow label={L('底部线条宽度', 'Bottom Line Width')} value={head.bottomLineWidth} min={0} onChange={(next) => patchStyle('headStyle', { bottomLineWidth: next })} /></Row>
        <Row><CollapseColorRow label={L('底部线条颜色', 'Bottom Line Color')} value={head.bottomLineColor} onChange={(next) => patchStyle('headStyle', { bottomLineColor: next })} fallback="#ffffff" /></Row>
      </StyleTable>

      <StyleTable title={L('标签样式', 'Label Style')}>
        <Row><CollapseBoolRow label={L('可见', 'Visible')} value={label.visible} onChange={(next) => patchStyle('labelStyle', { visible: next })} /></Row>
        <Row><CollapseColorRow label={L('颜色', 'Color')} value={label.color} onChange={(next) => patchStyle('labelStyle', { color: next })} fallback="#63a4ff" /></Row>
        <Row><CollapseFontRow label={L('字体', 'Font')} value={label.font} onChange={(next) => patchStyle('labelStyle', { font: next })} locale={locale} /></Row>
        <Row><CollapseSelectRow label={L('水平对齐', 'Horizontal Alignment')} value={label.align} options={alignOptions} onChange={(next) => patchStyle('labelStyle', { align: next })} /></Row>
        <Row><CollapseSelectRow label={L('垂直对齐', 'Vertical Alignment')} value={label.vAlign} options={vAlignOptions} onChange={(next) => patchStyle('labelStyle', { vAlign: next })} /></Row>
        <Row><CollapseNumberRow label={L('横偏移', 'Offset X')} value={label.offsetX} onChange={(next) => patchStyle('labelStyle', { offsetX: next })} /></Row>
        <Row><CollapseNumberRow label={L('纵偏移', 'Offset Y')} value={label.offsetY} onChange={(next) => patchStyle('labelStyle', { offsetY: next })} /></Row>
      </StyleTable>

      <StyleTable title={L('展开图标样式', 'Expand Icon Style')}>
        <Row><CollapseImageDropField label={L('展开图标', 'Expand Icon')} value={expandIcon.expandIcon} onChange={(next) => patchStyle('expandIconStyle', { expandIcon: next })} locale={locale} kind="icon" /></Row>
        <Row><CollapseImageDropField label={L('折叠图标', 'Collapse Icon')} value={expandIcon.collapseIcon} onChange={(next) => patchStyle('expandIconStyle', { collapseIcon: next })} locale={locale} kind="icon" /></Row>
        <Row><CollapseColorRow label={L('展开图标染色', 'Expand Icon Dyeing')} value={expandIcon.expandIconBlendColor} onChange={(next) => patchStyle('expandIconStyle', { expandIconBlendColor: next })} fallback="#66fcff" /></Row>
        <Row><CollapseColorRow label={L('折叠图标染色', 'Folding Icon Dyeing')} value={expandIcon.collapseIconBlendColor} onChange={(next) => patchStyle('expandIconStyle', { collapseIconBlendColor: next })} fallback="#63a4ff" /></Row>
        <Row><CollapseTextRow label={L('展开提示', 'Expanding Tips')} value={expandIcon.expandIconTips} onChange={(next) => patchStyle('expandIconStyle', { expandIconTips: next })} /></Row>
        <Row><CollapseTextRow label={L('折叠提示', 'Folding Tips')} value={expandIcon.collapseIconTips} onChange={(next) => patchStyle('expandIconStyle', { collapseIconTips: next })} /></Row>
        <Row><CollapseNumberRow label={L('展开图标角度', 'Expand Icon Angle')} value={expandIcon.expandRotation} step={0.01} onChange={(next) => patchStyle('expandIconStyle', { expandRotation: next })} /></Row>
        <Row><CollapseNumberRow label={L('折叠图标角度', 'Fold Icon Angle')} value={expandIcon.collapseRotation} step={0.01} onChange={(next) => patchStyle('expandIconStyle', { collapseRotation: next })} /></Row>
        <Row><CollapseNumberRow label={L('宽度', 'Width')} value={expandIcon.width} min={0} onChange={(next) => patchStyle('expandIconStyle', { width: next })} /></Row>
        <Row><CollapseNumberRow label={L('高度', 'Height')} value={expandIcon.height} min={0} onChange={(next) => patchStyle('expandIconStyle', { height: next })} /></Row>
        <Row><CollapseNumberRow label={L('横偏移', 'Offset X')} value={expandIcon.offsetX} onChange={(next) => patchStyle('expandIconStyle', { offsetX: next })} /></Row>
        <Row><CollapseNumberRow label={L('纵偏移', 'Offset Y')} value={expandIcon.offsetY} onChange={(next) => patchStyle('expandIconStyle', { offsetY: next })} /></Row>
        <Row><CollapseSelectRow label={L('位置', 'Position')} value={expandIcon.position} options={alignOptions} onChange={(next) => patchStyle('expandIconStyle', { position: next })} /></Row>
      </StyleTable>

      <StyleTable title={L('内容样式', 'Body Style')}>
        <Row><CollapseBgColorRow label={L('背景', 'Background')} value={body.background} onChange={(next) => patchStyle('bodyStyle', { background: next })} fallback="#000000" locale={locale} /></Row>
        <Row><CollapseNumberRow label={L('高度', 'Height')} value={body.height} min={0} onChange={(next) => patchStyle('bodyStyle', { height: next })} /></Row>
        <Row><CollapseTextRow label={L('获取高度函数', 'Get Height Function')} value={body.getHeight ?? ''} onChange={(next) => patchStyle('bodyStyle', { getHeight: next })} mono multiline /></Row>
        <Row><CollapseTextRow label={L('绘制函数', 'Draw Function')} value={body.draw ?? ''} onChange={(next) => patchStyle('bodyStyle', { draw: next })} mono multiline /></Row>
        <Row><CollapseImageDropField label={L('图标', 'Icon')} value={body.icon} onChange={(next) => patchStyle('bodyStyle', { icon: next })} locale={locale} kind="icon" /></Row>
        <Row><CollapseNumberRow label={L('图标宽度', 'Icon Width')} value={body.iconWidth} min={0} onChange={(next) => patchStyle('bodyStyle', { iconWidth: next })} /></Row>
        <Row><CollapseNumberRow label={L('图标高度', 'Icon Height')} value={body.iconHeight} min={0} onChange={(next) => patchStyle('bodyStyle', { iconHeight: next })} /></Row>
        <Row><CollapseBoolRow label={L('图标宽度占满', 'Icon Width Full')} value={body.iconWidthFull} onChange={(next) => patchStyle('bodyStyle', { iconWidthFull: next })} /></Row>
        <Row><CollapseBoolRow label={L('图标高度占满', 'Icon Height Full')} value={body.iconHeightFull} onChange={(next) => patchStyle('bodyStyle', { iconHeightFull: next })} /></Row>
        <Row><CollapseSelectRow label={L('图标水平对齐', 'Icon Horizontal Alignment')} value={body.iconAlign} options={alignOptions} onChange={(next) => patchStyle('bodyStyle', { iconAlign: next })} /></Row>
        <Row><CollapseSelectRow label={L('图标垂直对齐', 'Icon Vertical Alignment')} value={body.iconVAlign} options={vAlignOptions} onChange={(next) => patchStyle('bodyStyle', { iconVAlign: next })} /></Row>
      </StyleTable>

      <StyleTable title={L('工具图标样式', 'Palette Icon Style')}>
        <Row><CollapseImageDropField label={L('图标', 'Icon')} value={paletteIcon.icon} onChange={(next) => patchStyle('paletteIconStyle', { icon: next })} locale={locale} kind="icon" /></Row>
        <Row><CollapseBgColorRow label={L('背景', 'Background')} value={paletteIcon.background} onChange={(next) => patchStyle('paletteIconStyle', { background: next })} fallback="#000000" locale={locale} /></Row>
        <Row><CollapseColorRow label={L('染色', 'Blend Color')} value={paletteIcon.blendColor} onChange={(next) => patchStyle('paletteIconStyle', { blendColor: next })} fallback="#ffffff" /></Row>
        <Row><CollapseSelectRow label={L('染色模式', 'Blend Mode')} value={paletteIcon.blendMode} options={blendModeOptions} onChange={(next) => patchStyle('paletteIconStyle', { blendMode: next })} /></Row>
        <Row><CollapseNumberRow label={L('宽度', 'Width')} value={paletteIcon.width} min={0} onChange={(next) => patchStyle('paletteIconStyle', { width: next })} /></Row>
        <Row><CollapseNumberRow label={L('高度', 'Height')} value={paletteIcon.height} min={0} onChange={(next) => patchStyle('paletteIconStyle', { height: next })} /></Row>
        <Row><CollapseSpacingField label={L('外边距', 'Outer Margin')} value={paletteIcon.margin} onChange={(next) => patchStyle('paletteIconStyle', { margin: next })} locale={locale} /></Row>
        <Row><CollapseSpacingField label={L('背景圆角半径', 'Background Corner Radius')} value={paletteIcon.backgroundCornerRadius} corner onChange={(next) => patchStyle('paletteIconStyle', { backgroundCornerRadius: next })} locale={locale} /></Row>
      </StyleTable>

      <StyleTable title={L('边框样式', 'Border Style')}>
        <Row><CollapseColorRow label={L('颜色', 'Color')} value={border.color} onChange={(next) => patchStyle('borderStyle', { color: next })} fallback="#ffffff" /></Row>
        <Row><CollapseNumberRow label={L('宽度', 'Width')} value={border.width} min={0} onChange={(next) => patchStyle('borderStyle', { width: next })} /></Row>
        <Row><CollapseTextRow label={L('虚线样式', 'Dash Pattern')} value={(border.pattern ?? []).join(', ')} placeholder="5, 3" onChange={(next) => patchStyle('borderStyle', { pattern: next.split(/[,，\s]+/).map((v) => Number(v)).filter((v) => Number.isFinite(v) && v >= 0) })} mono /></Row>
        <Row><CollapseNumberRow label={L('虚线偏移', 'Dash Offset')} value={border.dashOffset} onChange={(next) => patchStyle('borderStyle', { dashOffset: next })} /></Row>
        <Row><CollapseSelectRow label={L('线帽样式', 'Line Cap')} value={border.cap} options={capOptions} onChange={(next) => patchStyle('borderStyle', { cap: next })} /></Row>
        <Row><CollapseSelectRow label={L('交汇样式', 'Line Join')} value={border.join} options={joinOptions} onChange={(next) => patchStyle('borderStyle', { join: next })} /></Row>
        <Row><CollapseSpacingField label={L('圆角半径', 'Corner Radius')} value={border.cornerRadius} corner onChange={(next) => patchStyle('borderStyle', { cornerRadius: next })} locale={locale} /></Row>
      </StyleTable>

      <StyleTable title={L('悬浮样式', 'Hover Style')}>{stateRows(hover, 'hoverStyle', false)}</StyleTable>
      <StyleTable title={L('选中样式', 'Select Style')}>{stateRows(select, 'selectStyle', false)}</StyleTable>
      <StyleTable title={L('禁用样式', 'Disabled Style')}>{stateRows(disabled, 'disabledStyle', true)}</StyleTable>

      <StyleTable title={L('滚动条样式', 'Scrollbar Style')}>
        <Row><CollapseColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={scrollbar.scrollbarColor} onChange={(next) => patchScrollbar({ scrollbarColor: next })} fallback="#0097f7" /></Row>
        <Row><CollapseNumberRow label={L('滚动条边距', 'Scroll Bar Margin')} value={scrollbar.scrollbarGap} min={0} onChange={(next) => patchScrollbar({ scrollbarGap: next })} /></Row>
        <Row><CollapseNumberRow label={L('滚动条宽', 'Scrollbar Width')} value={scrollbar.scrollbarWidth} min={1} onChange={(next) => patchScrollbar({ scrollbarWidth: next })} /></Row>
        <Row><CollapseBoolRow label={L('绝对宽', 'Absolute Width')} value={scrollbar.scrollbarWidthAbsolute} onChange={(next) => patchScrollbar({ scrollbarWidthAbsolute: next })} /></Row>
        <Row><CollapseNumberRow label={L('交互大小', 'Interaction Size')} value={scrollbar.scrollbarInteractiveSize} min={0} onChange={(next) => patchScrollbar({ scrollbarInteractiveSize: next })} /></Row>
        <Row><CollapseNumberRow label={L('滚动速率', 'Rolling Rate')} value={scrollbar.scrollSpeed} min={0} step={0.1} onChange={(next) => patchScrollbar({ scrollSpeed: next })} /></Row>
        <Row><CollapseSpacingField label={L('内边距', 'Padding')} value={scrollbar.padding} onChange={(next) => patchScrollbar({ padding: next })} locale={locale} /></Row>
        <Row><CollapseColorRow label={L('轨道颜色', 'Track Color')} value={track.color} onChange={(next) => patchTrack({ color: next })} fallback="#000000" /></Row>
        <Row><CollapseSpacingField label={L('轨道圆角', 'Track Corner Radius')} value={track.cornerRadius} corner onChange={(next) => patchTrack({ cornerRadius: next })} locale={locale} /></Row>
        <Row><CollapseNumberRow label={L('轨道扩展大小', 'Track Extend Size')} value={track.extendSize} min={0} onChange={(next) => patchTrack({ extendSize: next })} /></Row>
        <Row>
          <CollapseSelectRow
            label={L('自动滚动方向', 'Auto Scroll Direction')}
            value={autoScroll.direction}
            options={[
              { value: '', label: L('无', 'None') },
              { value: 'h', label: L('水平', 'Horizontal') },
              { value: 'v', label: L('垂直', 'Vertical') },
            ]}
            onChange={(next) => patchAutoScroll({ direction: next })}
          />
        </Row>
        <Row><CollapseNumberRow label={L('步进', 'Step')} value={autoScroll.step} min={0} onChange={(next) => patchAutoScroll({ step: next })} /></Row>
        <Row><CollapseBoolRow label={L('悬浮时暂停', 'Pause When Suspended')} value={autoScroll.pauseWhenHover} onChange={(next) => patchAutoScroll({ pauseWhenHover: next })} /></Row>
        <Row>
          <CollapseSelectRow
            label={L('动画类型', 'Animation Type')}
            value={autoScroll.animationType}
            options={[
              { value: 'loop', label: L('循环', 'Loop') },
              { value: 'pingpong', label: L('往复', 'Back And Forth') },
              { value: 'walk-stop', label: L('逐步', 'Stepwise') },
            ]}
            onChange={(next) => patchAutoScroll({ animationType: next })}
          />
        </Row>
        {autoScroll.animationType === 'walk-stop' ? (
          <>
            <Row><CollapseNumberRow label={L('每次滚动距离', 'Each Rolling Distance')} value={autoScroll.walkDistance} min={1} onChange={(next) => patchAutoScroll({ walkDistance: next })} /></Row>
            <Row><CollapseNumberRow label={L('暂停时长(ms)', 'Pause Duration')} value={autoScroll.pauseDuration} min={0} step={50} onChange={(next) => patchAutoScroll({ pauseDuration: next })} /></Row>
          </>
        ) : null}
        <Row><CollapseBoolRow label={L('可滚动', 'Scrollable')} value={scrollbar.scrollable} onChange={(next) => patchScrollbar({ scrollable: next })} /></Row>
        <Row><CollapseBoolRow label={L('可平移', 'Pannable')} value={scrollbar.pannable} onChange={(next) => patchScrollbar({ pannable: next })} /></Row>
        <Row><CollapseBoolRow label={L('自动隐藏', 'Automatic Hiding')} value={scrollbar.autoHideScrollbar} onChange={(next) => patchScrollbar({ autoHideScrollbar: next })} /></Row>
        <Row><CollapseBoolRow label={L('惯性滚动', 'Inertial Scrolling')} value={scrollbar.momentumScroll} onChange={(next) => patchScrollbar({ momentumScroll: next })} /></Row>
        <Row><CollapseBoolRow label={L('阻止冒泡', 'Stop Propagation')} value={scrollbar.stopPropagation} onChange={(next) => patchScrollbar({ stopPropagation: next })} /></Row>
      </StyleTable>
    </div>
  )
}

export function CollapseLoadingStyleEditor({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const resolved = useMemo(() => resolveCollapseStyles(node), [node])
  const raw = node.widgetConfig?.loadingStyle
  const style = raw && typeof raw === 'object' ? { ...resolved.loadingStyle, ...raw } : resolved.loadingStyle
  const update = (patch: Partial<typeof style>) => {
    const wc = node.widgetConfig ?? {}
    onChange({ widgetConfig: { ...wc, loadingStyle: { ...style, ...patch } } })
  }
  return (
    <div className="space-y-2 rounded border border-slate-800 bg-slate-950/30 p-2">
      <div className="text-[10px] text-sky-400">{L('加载样式', 'Loading Style')}</div>
      <CollapseImageDropField label={L('图片', 'Image')} value={style.image} onChange={(next) => update({ image: next })} locale={locale} kind="icon" />
      <CollapseBgColorRow label={L('背景', 'Background')} value={style.background} onChange={(next) => update({ background: next })} fallback="#0f172a" locale={locale} />
      <div className="grid grid-cols-2 gap-1.5">
        <CollapseNumberRow label={L('宽度', 'Width')} value={style.width} min={1} onChange={(next) => update({ width: next })} />
        <CollapseNumberRow label={L('高度', 'Height')} value={style.height} min={1} onChange={(next) => update({ height: next })} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <CollapseNumberRow label={L('横偏移', 'Offset X')} value={style.offsetX} onChange={(next) => update({ offsetX: next })} />
        <CollapseNumberRow label={L('纵偏移', 'Offset Y')} value={style.offsetY} onChange={(next) => update({ offsetY: next })} />
      </div>
    </div>
  )
}
