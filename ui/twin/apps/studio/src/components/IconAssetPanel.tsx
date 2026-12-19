import type { Node2DType } from '@twin-studio/schema'
import { ChevronDown, ChevronRight, Image as ImageIcon, Package, Search, Upload, X } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

import { ComponentGlyph, Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { saveBlobFile } from '@/store/blob-storage'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'
import {
  BASIC_WIDGETS,
  ICON_DESIGNER_WIDGETS,
  WIDGET_CATEGORY_META,
  type WidgetCategory,
  type WidgetDefinition,
} from '@twin-studio/engine-2d'

type AssetTab = 'component' | 'image' | 'icon'
export type IconComponentCat = 'all' | WidgetCategory

export const ICON_COMPONENT_CATS: Array<{ key: IconComponentCat; label: string }> = [
  { key: 'all', label: '全部' },
  ...WIDGET_CATEGORY_META.map((c) => ({
    key: c.key,
    label: c.label,
  })),
]

/** 图标/面板设计器与 2D 工业组态共用的完整基本组件清单（25 项，来自 widgets/basic 单一数据源） */
export const BASE_2D_COMPONENT_ITEMS: WidgetDefinition[] = BASIC_WIDGETS

/** 图标编辑器（Symbol Editor）素材清单与顺序（来自 widgets/registry 统一注册表） */
export const ICON_PALETTE_ITEMS: WidgetDefinition[] = ICON_DESIGNER_WIDGETS

export const ASSET_DRAG_MIME = 'application/x-harns-twin-asset'

export type AssetDragPayload =
  | { kind: 'node2d'; type: Node2DType; symbolId?: string }
  | { kind: 'vector-icon'; iconId: string; label: string }
  | { kind: 'image'; name: string; imageUrl: string; blobKey?: string; width: number; height: number }
  | { kind: 'resource-asset'; assetId: string }
  | { kind: 'custom-symbol'; customSymbolId: string }

function startAssetDrag(e: React.DragEvent, payload: AssetDragPayload, onHideTip?: () => void) {
  onHideTip?.()
  e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
  e.dataTransfer.effectAllowed = 'copy'
}

interface HoverTipState {
  label: string
  x: number
  y: number
}

function readImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const image = new window.Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => resolve({ width: 160, height: 160 })
    image.src = url
  })
}

export function IconAssetPanel({ onClose, embedded = false }: { onClose?: () => void; embedded?: boolean }) {
  const [tab, setTab] = useState<AssetTab>('component')
  const [componentCat, setComponentCat] = useState<IconComponentCat>('all')
  const [query, setQuery] = useState('')
  const [uploading, setUploading] = useState(false)
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({})
  const [hoverTip, setHoverTip] = useState<HoverTipState | null>(null)

  const doc = useStudioStore((s) => s.document)
  const addNode2D = useStudioStore((s) => s.addNode2D)
  const drawing2DType = useStudioStore((s) => s.drawing2DType)
  const setDrawing2DType = useStudioStore((s) => s.setDrawing2DType)
  const addCustomSymbolInstance = useStudioStore((s) => s.addCustomSymbolInstance)
  const addImage2D = useStudioStore((s) => s.addImage2D)
  const instantiateResourceAsset = useStudioStore((s) => s.instantiateResourceAsset)

  const editingAsset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const resourceAssets = useResourceStore((s) => s.assets)

  const q = query.trim().toLowerCase()
  const matches = (text: string) => !q || text.toLowerCase().includes(q)

  const showTip = (el: HTMLElement, label: string) => {
    const rect = el.getBoundingClientRect()
    setHoverTip({
      label,
      x: rect.left + rect.width / 2,
      y: rect.top - 6,
    })
  }
  const hideTip = () => setHoverTip(null)

  const iconAssets = resourceAssets.filter(
    (a) =>
      a.kind === 'symbol' &&
      a.canvasMode === '2d' &&
      a.id !== editingAsset?.id &&
      matches(`${a.name} ${a.category}`),
  )
  const customSymbols = (doc.customSymbols ?? []).filter((s) => matches(s.name))
  const imageNodes = doc.nodes2d.filter((n) => n.type === 'image' && n.imageUrl && matches(n.name))

  const componentItems = ICON_PALETTE_ITEMS.filter(
    (i) =>
      (componentCat === 'all' || i.category === componentCat) &&
      matches(`${i.label} ${i.type}`),
  )

  const categorySections = ICON_COMPONENT_CATS.filter((c) => c.key !== 'all')
    .filter((c) => componentCat === 'all' || c.key === componentCat)
    .map((c) => ({
      ...c,
      items: componentItems.filter((i) => i.category === c.key),
    }))
    .filter((s) => s.items.length > 0)

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const blobKey = `icon-img-${Date.now().toString(36)}`
      const url = await saveBlobFile(blobKey, file)
      const size = await readImageSize(url)
      const name = file.name.replace(/\.[^.]+$/, '')
      addImage2D(name, url, blobKey, size)
    } finally {
      setUploading(false)
    }
  }

  const insertImageNode = (node: (typeof doc.nodes2d)[number]) => {
    if (!node.imageUrl) return
    const blobKey = node.iconName?.startsWith('idb:') ? node.iconName.slice(4) : undefined
    addImage2D(node.name, node.imageUrl, blobKey, { width: node.width, height: node.height })
  }

  return (
    <aside
      className={
        embedded
          ? 'flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs'
          : 'flex w-60 shrink-0 flex-col overflow-hidden border-r border-slate-800 bg-slate-900/95 text-xs'
      }
    >
      {!embedded ? (
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 font-medium text-slate-200">
          <span className="flex items-center gap-1.5">
            <Package className="size-3.5 text-sky-400" />
            素材
          </span>
          {onClose ? (
            <button
              type="button"
              title="关闭素材面板"
              onClick={onClose}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-3 border-b border-slate-800">
        {(
          [
            ['component', '组件'],
            ['image', '图片'],
            ['icon', '图标'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key)
              hideTip()
            }}
            className={`py-2 text-[11px] font-medium ${
              tab === key
                ? 'border-b-2 border-sky-500 text-sky-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-2 border-b border-slate-800 p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="检索组件 / 图片 / 图标…"
            className="w-full rounded border border-slate-700 bg-slate-950 py-1 pr-2 pl-7 text-xs text-slate-200 outline-none focus:border-sky-500"
          />
        </div>
        {tab === 'component' ? (
          <div className="flex flex-wrap gap-1">
            {ICON_COMPONENT_CATS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setComponentCat(key)}
                className={`rounded px-1.5 py-0.5 text-[10px] ${
                  componentCat === key
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {label.replace('组件', '')}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div
        className="flex-1 space-y-2.5 overflow-y-auto p-2.5"
        onScroll={hideTip}
        onMouseLeave={hideTip}
      >
        {tab === 'component' ? (
          categorySections.length > 0 ? (
            categorySections.map((section) => {
              const collapsed = Boolean(collapsedCats[section.key])
              return (
                <section key={section.key} className="rounded-lg border border-slate-800/80 bg-slate-950/40">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedCats((prev) => ({ ...prev, [section.key]: !prev[section.key] }))
                    }
                    className="flex w-full items-center justify-between px-2 py-1.5 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
                  >
                    <span className="flex items-center gap-1">
                      {collapsed ? (
                        <ChevronRight className="size-3 text-slate-500" />
                      ) : (
                        <ChevronDown className="size-3 text-slate-400" />
                      )}
                      <span>{section.label}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">{section.items.length}</span>
                  </button>
                  {!collapsed ? (
                    <div className="grid grid-cols-3 gap-1.5 border-t border-slate-800/70 p-2">
                      {section.items.map((item) => {
                        const isWip = item.verified === false
                        const isDrawing = Boolean(item.interactiveDraw && drawing2DType === item.type)
                        const tipText = isWip ? `${item.label}（待调）` : item.label
                        return (
                          <button
                            key={`${item.category}-${item.type}`}
                            type="button"
                            draggable
                            aria-label={tipText}
                            onDragStart={(e) => startAssetDrag(e, { kind: 'node2d', type: item.type }, hideTip)}
                            onMouseEnter={(e) => showTip(e.currentTarget, tipText)}
                            onMouseLeave={hideTip}
                            onFocus={(e) => showTip(e.currentTarget, tipText)}
                            onBlur={hideTip}
                            onClick={() => {
                              if (item.interactiveDraw) {
                                setDrawing2DType(drawing2DType === item.type ? null : item.type)
                              } else {
                                if (drawing2DType) setDrawing2DType(null)
                                addNode2D(item.type)
                              }
                            }}
                            className={`relative flex aspect-square cursor-grab items-center justify-center rounded-md border bg-slate-950/90 p-1.5 transition hover:border-sky-500 hover:bg-slate-900 active:cursor-grabbing ${
                              isDrawing
                                ? 'border-sky-400 bg-sky-950/60 ring-2 ring-sky-400/50'
                                : isWip
                                  ? 'border-amber-500/40'
                                  : 'border-slate-800'
                            }`}
                          >
                            {isWip ? (
                              <span className="pointer-events-none absolute top-0.5 right-0.5 rounded bg-amber-500/90 px-1 py-px text-[8px] leading-none font-medium text-slate-950">
                                待调
                              </span>
                            ) : null}
                            <ComponentGlyph type={item.type} className="size-8 pointer-events-none" />
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </section>
              )
            })
          ) : (
            <div className="rounded border border-dashed border-slate-800 px-2 py-3 text-center text-[10px] text-slate-500">
              没有匹配的组件。
            </div>
          )
        ) : null}

        {tab === 'image' ? (
          <>
            <section>
              <h3 className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-sky-400">
                <ImageIcon className="size-3" /> 上传图片
              </h3>
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-2 text-[11px] text-sky-300 hover:border-sky-500">
                <Upload className="size-3.5" />
                {uploading ? '正在写入本地素材…' : '选择 PNG / JPG / SVG 图片'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleUpload(file)
                    e.target.value = ''
                  }}
                />
              </label>
            </section>

            <section className="border-t border-slate-800 pt-2.5">
              <h3 className="mb-1.5 text-[11px] font-medium text-slate-400">
                图标内图片 ({imageNodes.length})
              </h3>
              {imageNodes.length === 0 ? (
                <div className="rounded border border-dashed border-slate-800 px-2 py-2 text-[10px] text-slate-500">
                  暂无图片素材，上传后可重复拖入图标画布。
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {imageNodes.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      draggable
                      aria-label={node.name}
                      onDragStart={(e) => {
                        if (!node.imageUrl) return
                        const blobKey = node.iconName?.startsWith('idb:') ? node.iconName.slice(4) : undefined
                        startAssetDrag(
                          e,
                          {
                            kind: 'image',
                            name: node.name,
                            imageUrl: node.imageUrl,
                            blobKey,
                            width: node.width,
                            height: node.height,
                          },
                          hideTip,
                        )
                      }}
                      onMouseEnter={(e) => showTip(e.currentTarget, node.name)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e.currentTarget, node.name)}
                      onBlur={hideTip}
                      onClick={() => insertImageNode(node)}
                      className="flex cursor-grab flex-col gap-1 rounded border border-slate-800 bg-slate-950/70 p-1 text-left transition hover:border-sky-500 active:cursor-grabbing"
                    >
                      <img
                        src={node.imageUrl}
                        alt={node.name}
                        draggable={false}
                        className="pointer-events-none h-14 w-full rounded object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}

        {tab === 'icon' ? (
          <>
            {iconAssets.length > 0 ? (
              <section>
                <h3 className="mb-1.5 text-[11px] font-medium text-amber-400">
                  资源库图标 ({iconAssets.length})
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {iconAssets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      draggable
                      aria-label={asset.name}
                      onDragStart={(e) => startAssetDrag(e, { kind: 'resource-asset', assetId: asset.id }, hideTip)}
                      onMouseEnter={(e) => showTip(e.currentTarget, asset.name)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e.currentTarget, asset.name)}
                      onBlur={hideTip}
                      onClick={() => instantiateResourceAsset(asset)}
                      className="flex cursor-grab flex-col overflow-hidden rounded border border-amber-500/30 bg-slate-950/80 p-1 transition hover:border-amber-400 active:cursor-grabbing"
                    >
                      <Nodes2DThumbnail
                        nodes={asset.nodes2d}
                        width={asset.width}
                        height={asset.height}
                        backgroundColor={asset.iconCanvas?.backgroundColor ?? '#0b1220'}
                        className="pointer-events-none h-14 w-full rounded"
                      />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {customSymbols.length > 0 ? (
              <section className={iconAssets.length > 0 ? 'border-t border-slate-800 pt-2.5' : ''}>
                <h3 className="mb-1.5 text-[11px] font-medium text-emerald-400">自定义图标</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {customSymbols.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      draggable
                      aria-label={sym.name}
                      onDragStart={(e) => startAssetDrag(e, { kind: 'custom-symbol', customSymbolId: sym.id }, hideTip)}
                      onMouseEnter={(e) => showTip(e.currentTarget, sym.name)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e.currentTarget, sym.name)}
                      onBlur={hideTip}
                      onClick={() => addCustomSymbolInstance(sym.id)}
                      className="flex cursor-grab flex-col overflow-hidden rounded border border-emerald-500/40 bg-slate-950/80 p-1 transition hover:border-emerald-400 active:cursor-grabbing"
                    >
                      <Nodes2DThumbnail
                        nodes={sym.shapes}
                        width={sym.width}
                        height={sym.height}
                        className="pointer-events-none h-14 w-full rounded"
                      />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {iconAssets.length === 0 && customSymbols.length === 0 ? (
              <div className="rounded border border-dashed border-slate-800 px-2 py-4 text-center text-[10px] text-slate-500">
                暂无已保存的图标资产，可在资源库中新建图标后在此嵌套引用。
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {hoverTip && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              style={{
                left: `${Math.max(12, hoverTip.x)}px`,
                top: `${Math.max(8, hoverTip.y)}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none fixed z-[9999] whitespace-nowrap rounded-md border border-slate-700 bg-slate-950/95 px-2 py-1 text-[11px] font-medium text-slate-100 shadow-lg"
            >
              {hoverTip.label}
            </div>,
            document.body,
          )
        : null}
    </aside>
  )
}
