import {
  buildCarouselFont,
  DEFAULT_CAROUSEL_ITEM_STYLE,
  DEFAULT_CAROUSEL_LABEL_STYLE,
  formatPaintDisplay,
  GradientColorPicker,
  normalizeCarouselItemStyle,
  normalizeCarouselLabelStyle,
  parseCarouselFont,
  type CarouselFontParts,
  type CarouselItemStyle,
  type CarouselLabelStyle,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'
import { Bold, ChevronDown, ChevronRight, Italic, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { FontFamilySelect } from '@/components/inspector/common'
import { TimelineIconUpload } from '@/components/inspector/TimelineIconUpload'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

function PaintField({
  label,
  value,
  fallback,
  locale,
  onChange,
}: {
  label: string
  value: string
  fallback: string
  locale: string
  onChange: (next: string) => void
}) {
  const display = formatPaintDisplay(value, fallback, locale)
  return (
    <div className="space-y-0.5">
      <div className="break-words text-[10px] leading-3 text-slate-400" title={label}>{label}</div>
      <div className="flex items-center justify-between gap-1.5">
        <span className="max-w-[140px] truncate font-mono text-[10px] text-slate-500" title={display}>{display}</span>
        <GradientColorPicker
          value={value}
          fallback={fallback}
          onChange={onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

function CarouselFontControl({
  label,
  value,
  fallbackSize,
  locale,
  onChange,
}: {
  label: string
  value: string
  fallbackSize: number
  locale: string
  onChange: (next: string) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const parts = parseCarouselFont(value, fallbackSize)
  const update = (patch: Partial<CarouselFontParts>) => onChange(buildCarouselFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1">
      <div className="break-words text-[10px] leading-3 text-slate-400" title={label}>{label}</div>
      <FontFamilySelect
        value={parts.fontFamily}
        onChange={(value) => update({ fontFamily: value })}
        locale={locale}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          title={L('加粗', 'Bold')}
          aria-label={L('加粗', 'Bold')}
          aria-pressed={parts.fontWeight === 'bold'}
          onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-6 w-7 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontWeight === 'bold'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          title={L('倾斜', 'Italic')}
          aria-label={L('倾斜', 'Italic')}
          aria-pressed={parts.fontStyle === 'italic'}
          onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-6 w-7 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontStyle === 'italic'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Italic className="size-3.5" />
        </button>
        <input
          type="range"
          min={6}
          max={96}
          step={1}
          value={parts.fontSize}
          title={L('字号', 'Font Size')}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          className="min-w-0 flex-1 accent-sky-500"
        />
        <span className="w-8 shrink-0 text-right text-[10px] text-sky-300">{parts.fontSize}px</span>
      </div>
    </div>
  )
}

export function CarouselDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = node.widgetConfig ?? {}
  const widgetItems = wc.items && wc.items.length > 0 ? wc.items : ['page1', 'page2', 'page3']
  const carouselImages = wc.frameImages ?? []
  const itemStyles = wc.carouselItemStyles ?? []
  const itemLabelStyles = wc.carouselItemLabelStyles ?? []
  const activeSlide = node.selectedOption ?? widgetItems[0] ?? ''
  const [openProps, setOpenProps] = useState<number | null>(null)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const globalFont = `${node.fontStyle === 'italic' ? 'italic ' : ''}${node.fontWeight === 'bold' ? 'bold ' : ''}${node.fontSize ?? 30}px ${node.fontFamily || 'sans-serif, Arial'}`
  const globalFontSize = node.fontSize ?? 30
  const globalTextColor = node.textColor || DEFAULT_CAROUSEL_LABEL_STYLE.color
  const globalItemBackground = wc.carouselItemBackground ?? DEFAULT_CAROUSEL_ITEM_STYLE.background
  const globalItemWidth = wc.carouselItemWidth ?? DEFAULT_CAROUSEL_ITEM_STYLE.width
  const globalItemHeight = wc.carouselItemHeight ?? DEFAULT_CAROUSEL_ITEM_STYLE.height
  const globalItemOpacity = wc.carouselItemOpacity ?? DEFAULT_CAROUSEL_ITEM_STYLE.opacity
  const globalItemDraw = wc.carouselItemDraw ?? DEFAULT_CAROUSEL_ITEM_STYLE.draw
  const globalLabelVisible = wc.labelVisible ?? DEFAULT_CAROUSEL_LABEL_STYLE.visible
  const globalLabelOffsetX = wc.carouselLabelOffsetX ?? DEFAULT_CAROUSEL_LABEL_STYLE.offsetX
  const globalLabelOffsetY = wc.carouselLabelOffsetY ?? DEFAULT_CAROUSEL_LABEL_STYLE.offsetY
  const patchConfig = (patch: Partial<NonNullable<Node2D['widgetConfig']>>) =>
    onChange({ widgetConfig: { ...wc, ...patch } })
  const patchItemStyle = (idx: number, patch: Partial<CarouselItemStyle>) => {
    const styles = widgetItems.map((_, i) => {
      const current = normalizeCarouselItemStyle(itemStyles[i])
      return i === idx ? { ...current, ...patch } : current
    })
    patchConfig({ items: widgetItems, carouselItemStyles: styles })
  }
  const patchLabelStyle = (idx: number, patch: Partial<CarouselLabelStyle>) => {
    const styles = widgetItems.map((_, i) => {
      const current = normalizeCarouselLabelStyle(itemLabelStyles[i])
      return i === idx ? { ...current, ...patch } : current
    })
    patchConfig({ items: widgetItems, carouselItemLabelStyles: styles })
  }
  const isSectionOpen = (key: string) => !collapsed[key]
  const toggleSection = (key: string) => setCollapsed((prev) => ({ ...prev, [key]: Boolean(prev[key]) ? false : true }))
  const patchSlideImage = (idx: number, nextUrl: string) => {
    const nextImages = widgetItems.map((_, i) => (i === idx ? nextUrl : (carouselImages[i] ?? '')))
    onChange({
      widgetConfig: {
        ...wc,
        items: widgetItems,
        frameImages: nextImages,
      },
    })
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`轮播项（共 ${widgetItems.length} 页）`, `Carousel Items (${widgetItems.length})`)}</span>
        <button
          type="button"
          onClick={() => {
            const nextName = `data${widgetItems.length + 1}`
            const nextImages = widgetItems.map((_, i) => carouselImages[i] ?? '')
            nextImages.push('')
            patchConfig({
              items: [...widgetItems, nextName],
              frameImages: nextImages,
              carouselItemStyles: [...widgetItems.map((_, i) => normalizeCarouselItemStyle(itemStyles[i])), {}],
              carouselItemLabelStyles: [...widgetItems.map((_, i) => normalizeCarouselLabelStyle(itemLabelStyles[i])), {}],
            })
          }}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('轮播页', 'Slide')}
        </button>
      </div>
      {widgetItems.map((slideName, idx) => {
        const imgUrl = carouselImages[idx] ?? ''
        const isAct = slideName === activeSlide
        const propsOpen = openProps === idx
        const itemStyle = normalizeCarouselItemStyle(itemStyles[idx])
        const labelStyle = normalizeCarouselLabelStyle(itemLabelStyles[idx])
        const itemKey = `${idx}-item-style`
        const labelKey = `${idx}-label-style`
        const itemSectionOpen = isSectionOpen(itemKey)
        const labelSectionOpen = isSectionOpen(labelKey)
        const itemWidth = itemStyle.width ?? globalItemWidth
        const itemHeight = itemStyle.height ?? globalItemHeight
        const itemBackground = itemStyle.background ?? globalItemBackground
        const itemOpacity = itemStyle.opacity ?? globalItemOpacity
        const itemDraw = itemStyle.draw ?? globalItemDraw
        const labelColor = labelStyle.color ?? globalTextColor
        const labelFont = labelStyle.font ?? globalFont
        const labelOffsetX = labelStyle.offsetX ?? globalLabelOffsetX
        const labelOffsetY = labelStyle.offsetY ?? globalLabelOffsetY
        const labelVisibleValue = labelStyle.visible ?? globalLabelVisible
        return (
          <div key={`slide-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={isAct ? L('当前预览页', 'Current slide') : L('点击切换预览此页', 'Preview this slide')}
                onClick={() => onChange({ selectedOption: slideName })}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                  isAct
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                }`}
              >
                ●
              </button>
              <input
                value={slideName}
                placeholder={`data${idx + 1}`}
                onChange={(e) => {
                  const nextName = e.target.value
                  onChange({
                    ...(isAct ? { selectedOption: nextName } : {}),
                    widgetConfig: {
                      ...wc,
                      items: widgetItems.map((v, i) => (i === idx ? nextName : v)),
                      frameImages: widgetItems.map((_, i) => carouselImages[i] ?? ''),
                    },
                  })
                }}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
              />
              {renderBind(`items[${idx}]`, slideName || L(`第 ${idx + 1} 页`, `Slide ${idx + 1}`), 'string', slideName)}
              {widgetItems.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    const nextItems = widgetItems.filter((_, i) => i !== idx)
                    const nextImages = widgetItems
                      .map((_, i) => carouselImages[i] ?? '')
                      .filter((_, i) => i !== idx)
                    const nextStyles = widgetItems
                      .map((_, i) => normalizeCarouselItemStyle(itemStyles[i]))
                      .filter((_, i) => i !== idx)
                    const nextLabelStyles = widgetItems
                      .map((_, i) => normalizeCarouselLabelStyle(itemLabelStyles[i]))
                      .filter((_, i) => i !== idx)
                    if (openProps === idx) setOpenProps(null)
                    else if (openProps !== null && openProps > idx) setOpenProps(openProps - 1)
                    onChange({
                      ...(isAct ? { selectedOption: nextItems[0] ?? '' } : {}),
                      widgetConfig: {
                        ...wc,
                        items: nextItems,
                        frameImages: nextImages,
                        carouselItemStyles: nextStyles,
                        carouselItemLabelStyles: nextLabelStyles,
                      },
                    })
                  }}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="size-3" />
                </button>
              ) : null}
              <button
                type="button"
                title={L('属性', 'Properties')}
                onClick={() => setOpenProps((prev) => (prev === idx ? null : idx))}
                className={`rounded border px-1 py-0.5 text-[9px] ${
                  propsOpen
                    ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                {L('属性', 'Props')}
              </button>
            </div>
            <div className="flex items-center gap-1">
              <input
                value={imgUrl.startsWith('data:') ? L('已上传本地图片', 'Local image uploaded') : imgUrl}
                readOnly={imgUrl.startsWith('data:')}
                placeholder={L('背景图 URL（backImage）或点击上传', 'Back image URL (backImage) or upload')}
                onChange={(e) => patchSlideImage(idx, e.target.value)}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300 placeholder:text-slate-600"
              />
              {renderBind(`items[${idx}].backImage`, L('背景图片', 'Background Image'), 'string', imgUrl)}
              <label className="cursor-pointer rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800">
                {L('上传', 'Upload')}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const reader = new FileReader()
                    reader.onload = () => {
                      if (typeof reader.result === 'string') patchSlideImage(idx, reader.result)
                    }
                    reader.readAsDataURL(file)
                    e.target.value = ''
                  }}
                />
              </label>
              {imgUrl ? (
                <button
                  type="button"
                  onClick={() => patchSlideImage(idx, '')}
                  className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-slate-400 hover:text-rose-400"
                >
                  {L('清空', 'Clear')}
                </button>
              ) : null}
            </div>
            {propsOpen ? (
              <div className="ml-5 space-y-2 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                <div className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSection(itemKey)}
                    className="flex w-full items-center gap-1 text-left text-[10px] text-slate-300"
                  >
                    {itemSectionOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                    <span>{L('节点样式', 'Node Style')}</span>
                  </button>
                  {itemSectionOpen ? (
                    <div className="mt-1.5 space-y-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="block space-y-0.5">
                          <span className="block text-[9px] leading-3 text-slate-500" title={L('宽度', 'Width')}>{L('宽度', 'Width')}</span>
                          <DraftNumberInput
                            value={itemWidth}
                            min={20}
                            max={4000}
                            step={1}
                            onValueChange={(next) => patchItemStyle(idx, { width: next })}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <span className="block text-[9px] leading-3 text-slate-500" title={L('高度', 'Height')}>{L('高度', 'Height')}</span>
                          <DraftNumberInput
                            value={itemHeight}
                            min={20}
                            max={4000}
                            step={1}
                            onValueChange={(next) => patchItemStyle(idx, { height: next })}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                          />
                        </label>
                      </div>
                      <TimelineIconUpload
                        label={L('背景图片', 'Background Image')}
                        value={itemStyle.backImage ?? ''}
                        locale={locale}
                        kind="image"
                        onChange={(next) => patchItemStyle(idx, { backImage: next })}
                      />
                      <PaintField
                        label={L('背景', 'Background')}
                        value={itemBackground}
                        fallback={DEFAULT_CAROUSEL_ITEM_STYLE.background}
                        locale={locale}
                        onChange={(next) => patchItemStyle(idx, { background: next })}
                      />
                      <label className="block space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span title={L('透明度', 'Opacity')}>{L('透明度', 'Opacity')}</span>
                          <span className="text-sky-300">{Number(itemOpacity).toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={itemOpacity}
                          onChange={(e) => patchItemStyle(idx, { opacity: Number(e.target.value) })}
                          className="w-full accent-sky-500"
                        />
                      </label>
                      <label className="block space-y-0.5">
                        <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('绘制函数', 'Draw Function')}>{L('绘制函数', 'Draw Function')}</span>
                        <textarea
                          rows={3}
                          value={itemDraw}
                          placeholder="function(ctx, params, data, view, defaultDraw) { ... }"
                          onChange={(e) => patchItemStyle(idx, { draw: e.target.value })}
                          className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[9px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                    </div>
                  ) : null}
                </div>
                <div className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSection(labelKey)}
                    className="flex w-full items-center gap-1 text-left text-[10px] text-slate-300"
                  >
                    {labelSectionOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                    <span>{L('文本样式', 'Text Style')}</span>
                  </button>
                  {labelSectionOpen ? (
                    <div className="mt-1.5 space-y-2">
                      <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={labelVisibleValue}
                          onChange={(e) => patchLabelStyle(idx, { visible: e.target.checked })}
                          className="accent-sky-500"
                        />
                        <span>{L('可见', 'Visible')}</span>
                      </label>
                      <PaintField
                        label={L('颜色', 'Color')}
                        value={labelColor}
                        fallback={DEFAULT_CAROUSEL_LABEL_STYLE.color}
                        locale={locale}
                        onChange={(next) => patchLabelStyle(idx, { color: next })}
                      />
                      <CarouselFontControl
                        label={L('字体', 'Font')}
                        value={labelFont}
                        fallbackSize={globalFontSize}
                        locale={locale}
                        onChange={(next) => patchLabelStyle(idx, { font: next })}
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="block space-y-0.5">
                          <span className="block text-[9px] leading-3 text-slate-500" title={L('偏移 X', 'Offset X')}>{L('偏移 X', 'Offset X')}</span>
                          <DraftNumberInput
                            value={labelOffsetX}
                            step={1}
                            onValueChange={(next) => patchLabelStyle(idx, { offsetX: next })}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <span className="block text-[9px] leading-3 text-slate-500" title={L('偏移 Y', 'Offset Y')}>{L('偏移 Y', 'Offset Y')}</span>
                          <DraftNumberInput
                            value={labelOffsetY}
                            step={1}
                            onValueChange={(next) => patchLabelStyle(idx, { offsetY: next })}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                          />
                        </label>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
