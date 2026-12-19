import type { Node2D } from '@twin-studio/schema'
import { Bold, Italic } from 'lucide-react'
import { useState } from 'react'

import {
  DEFAULT_TAB_BOX_BADGE_STYLE,
  DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE,
  DEFAULT_TAB_BOX_CLOSE_ICON_STYLE,
  DEFAULT_TAB_BOX_DISABLED_STYLE,
  DEFAULT_TAB_BOX_HOVER_STYLE,
  DEFAULT_TAB_BOX_ICON_STYLE,
  DEFAULT_TAB_BOX_ITEM_STYLE,
  DEFAULT_TAB_BOX_LABEL_STYLE,
  DEFAULT_TAB_BOX_SCROLLBAR_STYLE,
  DEFAULT_TAB_BOX_SELECT_STYLE,
  DEFAULT_TAB_BOX_SPLIT_LINE_STYLE,
  formatPaintDisplay,
  GradientColorPicker,
  parseTabBoxFont,
  resolveTabBoxStyles,
  serializeTabBoxFont,
  type TabBoxStateStyle,
} from '@twin-studio/engine-2d'
import { FontFamilySelect, CollapsibleInspectorGroup } from '@/components/inspector/common'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { saveBlobFile } from '@/store/blob-storage'

type StyleKey =
  | 'tabBoxItemStyle'
  | 'tabBoxLabelStyle'
  | 'tabBoxIconStyle'
  | 'tabBoxCloseIconStyle'
  | 'tabBoxBadgeStyle'
  | 'tabBoxSplitLineStyle'
  | 'tabBoxBottomLineStyle'
  | 'tabBoxHoverStyle'
  | 'tabBoxSelectStyle'
  | 'tabBoxDisabledStyle'
  | 'tabBoxScrollbarStyle'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value.trim())
}

function iconTokenLabel(raw: string, en: boolean): string {
  const key = raw.replace(/^drawing\./i, '').toLowerCase()
  const labels: Record<string, { zh: string; en: string }> = {
    clear: { zh: '清除图标', en: 'Clear Icon' },
    close: { zh: '关闭图标', en: 'Close Icon' },
    triangle: { zh: '三角图标', en: 'Triangle Icon' },
    star: { zh: '星形图标', en: 'Star Icon' },
    loading: { zh: '加载图标', en: 'Loading Icon' },
    circle: { zh: '圆形图标', en: 'Circle Icon' },
    check: { zh: '选中图标', en: 'Checked Icon' },
    uncheck: { zh: '未选中图标', en: 'Unchecked Icon' },
    halfcheck: { zh: '半选中图标', en: 'Indeterminate Icon' },
  }
  const item = labels[key]
  if (item) return en ? item.en : item.zh
  return en ? 'Default Icon' : '默认图标'
}

function TabBoxImageDropField(props: {
  label: string
  value?: string
  onChange: (next: string) => void
  locale?: string
  kind?: 'image' | 'icon'
}) {
  const en = props.locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const kind = props.kind ?? 'image'
  const raw = props.value ?? ''
  const imageSource = isImageUrl(raw) ? raw : ''
  const isIconKind = kind === 'icon'
  const rawAsIdentifier = Boolean(raw) && !imageSource && /^[A-Za-z0-9_.:/@+-]+$/.test(raw)
  const rawDisplay = isIconKind && rawAsIdentifier ? iconTokenLabel(raw, en) : raw
  const [dragOver, setDragOver] = useState(false)
  const upload = async (file: File | undefined) => {
    if (!file) return
    const key = `tabbox-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const url = await saveBlobFile(key, file)
    props.onChange(url)
  }
  return (
    <div className="space-y-1">
      <div className="text-[10px] text-slate-400">{props.label}</div>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          void upload(e.dataTransfer.files?.[0])
        }}
        className={`flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed px-2 py-1.5 text-center transition-colors ${
          dragOver
            ? 'border-sky-400 bg-sky-500/10 text-sky-300'
            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500 hover:text-sky-300'
        }`}
      >
        {imageSource ? (
          <img src={imageSource} alt={props.label} className="h-10 max-w-full rounded object-contain" />
        ) : null}
        {isIconKind || !raw ? (
          <span className="text-[10px]">
            {isIconKind
              ? L('拖拽图标到此处或点击上传', 'Drop icon here or click to upload')
              : L('拖拽图片到此处或点击上传', 'Drop image here or click to upload')}
          </span>
        ) : (
          <span className="max-w-full truncate text-[10px] text-slate-300" title={rawDisplay}>
            {rawDisplay}
          </span>
        )}
        <span className="text-[9px] text-slate-500">
          {isIconKind || !raw
            ? L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')
            : L('点击或拖拽替换图片', 'Click or drag to replace image')}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void upload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {raw ? (
        <button
          type="button"
          onClick={() => props.onChange('')}
          className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
        >
          {kind === 'icon' ? L('清除图标', 'Clear Icon') : L('清除图片', 'Clear Image')}
        </button>
      ) : null}
    </div>
  )
}

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}

function NumberRow(props: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <DraftNumberInput
        value={props.value}
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )
}

function BoolRow(props: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={props.value} onChange={(e) => props.onChange(e.target.checked)} className="accent-sky-500" />
      <span>{props.label}</span>
    </label>
  )
}

function SelectRow(props: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      >
        {props.options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ColorRow(props: { label: string; value: string; fallback?: string; locale?: string; onChange: (v: string) => void }) {
  const raw = props.value || props.fallback || '#ffffff'
  const display = formatPaintDisplay(raw, props.fallback ?? '#ffffff', props.locale)
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[10px] text-slate-300">{props.label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500" title={raw}>
          {display}
        </span>
        <GradientColorPicker
          value={raw}
          fallback={props.fallback ?? '#ffffff'}
          allowGradient
          onChange={props.onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

function TextRow(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <textarea
        rows={props.mono ? 2 : 1}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className={`w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500 ${
          props.mono ? 'font-mono text-[9px] leading-4' : ''
        }`}
      />
    </label>
  )
}

function FontRow(props: { label: string; value: string; locale?: string; onChange: (v: string) => void }) {
  const en = props.locale === 'en-US'
  const parts = parseTabBoxFont(props.value)
  const update = (patch: Partial<typeof parts>) => props.onChange(serializeTabBoxFont({ ...parts, ...patch }))
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{props.label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={props.locale}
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
      <NumberRow label={en ? 'Font Size' : '字号'} value={parts.fontSize} min={6} max={72} onChange={(v) => update({ fontSize: v })} />
    </div>
  )
}

export function TabBoxStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const s = resolveTabBoxStyles(node)

  const patchStyle = (key: StyleKey, patch: Record<string, unknown>) => {
    const defaults = {
      tabBoxItemStyle: DEFAULT_TAB_BOX_ITEM_STYLE,
      tabBoxLabelStyle: DEFAULT_TAB_BOX_LABEL_STYLE,
      tabBoxIconStyle: DEFAULT_TAB_BOX_ICON_STYLE,
      tabBoxCloseIconStyle: DEFAULT_TAB_BOX_CLOSE_ICON_STYLE,
      tabBoxBadgeStyle: DEFAULT_TAB_BOX_BADGE_STYLE,
      tabBoxSplitLineStyle: DEFAULT_TAB_BOX_SPLIT_LINE_STYLE,
      tabBoxBottomLineStyle: DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE,
      tabBoxHoverStyle: DEFAULT_TAB_BOX_HOVER_STYLE,
      tabBoxSelectStyle: DEFAULT_TAB_BOX_SELECT_STYLE,
      tabBoxDisabledStyle: DEFAULT_TAB_BOX_DISABLED_STYLE,
      tabBoxScrollbarStyle: DEFAULT_TAB_BOX_SCROLLBAR_STYLE,
    }[key]
    const current = (wc[key] && typeof wc[key] === 'object' ? wc[key] : defaults) as Record<string, unknown>
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        [key]: { ...defaults, ...current, ...patch },
      },
    })
  }

  const patchScrollbar = (patch: Record<string, unknown>) => {
    const current = {
      ...DEFAULT_TAB_BOX_SCROLLBAR_STYLE,
      ...((wc.tabBoxScrollbarStyle && typeof wc.tabBoxScrollbarStyle === 'object' ? wc.tabBoxScrollbarStyle : {}) as Record<string, unknown>),
    }
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), tabBoxScrollbarStyle: { ...current, ...patch } } })
  }
  const patchTrack = (patch: Record<string, unknown>) =>
    patchScrollbar({
      trackStyle: {
        ...s.scrollbarStyle.trackStyle,
        ...((wc.tabBoxScrollbarStyle as { trackStyle?: Record<string, unknown> } | undefined)?.trackStyle ?? {}),
        ...patch,
      },
    })
  const patchAutoScroll = (patch: Record<string, unknown>) =>
    patchScrollbar({
      autoScrollStyle: {
        ...s.scrollbarStyle.autoScrollStyle,
        ...((wc.tabBoxScrollbarStyle as { autoScrollStyle?: Record<string, unknown> } | undefined)?.autoScrollStyle ?? {}),
        ...patch,
      },
    })
  const paddingLabels = en ? ['Top', 'Right', 'Bottom', 'Left'] : ['上', '右', '下', '左']
  const patchPadding = (i: number, v: number) => {
    const next = [...s.scrollbarStyle.padding] as [number, number, number, number]
    next[i] = v
    patchScrollbar({ padding: next })
  }

  const stateFields = (style: TabBoxStateStyle, key: 'tabBoxHoverStyle' | 'tabBoxSelectStyle' | 'tabBoxDisabledStyle') => (
    <>
      <Row><ColorRow label={L('文本颜色', 'Label Color')} value={style.labelColor} fallback="#606266" locale={locale} onChange={(v) => patchStyle(key, { labelColor: v })} /></Row>
      <Row><ColorRow label={L('图标染色', 'Icon Blend Color')} value={style.iconBlendColor} fallback="#ffffff" locale={locale} onChange={(v) => patchStyle(key, { iconBlendColor: v })} /></Row>
      <Row><ColorRow label={L('背景', 'Background')} value={style.itemBackground} fallback="#f5f7fa" locale={locale} onChange={(v) => patchStyle(key, { itemBackground: v })} /></Row>
      <Row><TabBoxImageDropField label={L('背景图片', 'Background Image')} value={style.itemBackgroundImage} locale={locale} onChange={(v) => patchStyle(key, { itemBackgroundImage: v })} /></Row>
      <Row><NumberRow label={L('状态线宽', 'State Line Width')} value={style.itemStateLineWidth} min={0} onChange={(v) => patchStyle(key, { itemStateLineWidth: v })} /></Row>
      <Row><ColorRow label={L('状态线颜色', 'State Line Color')} value={style.itemStateLineColor} fallback="#ffffff" locale={locale} onChange={(v) => patchStyle(key, { itemStateLineColor: v })} /></Row>
      <Row><BoolRow label={L('状态线占满', 'State Line Full')} value={style.itemStateLineFull} onChange={(v) => patchStyle(key, { itemStateLineFull: v })} /></Row>
      <Row><NumberRow label={L('状态线超出', 'State Line Oversize')} value={style.itemStateLineOverSize} min={0} onChange={(v) => patchStyle(key, { itemStateLineOverSize: v })} /></Row>
      <Row><SelectRow label={L('鼠标样式', 'Cursor')} value={style.cursor || 'pointer'} options={[
        { value: 'pointer', label: L('手形', 'Pointer') },
        { value: 'default', label: L('默认', 'Default') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
        { value: 'move', label: L('移动', 'Move') },
      ]} onChange={(v) => patchStyle(key, { cursor: v })} /></Row>
      <Row><TextRow label={L('绘制函数', 'Draw Function')} value={style.drawItem} mono placeholder="function(ctx, data) { return { ... } }" onChange={(v) => patchStyle(key, { drawItem: v })} /></Row>
    </>
  )

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('节点样式', 'Node Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('宽度', 'Width')} value={s.itemStyle.width} min={0} onChange={(v) => patchStyle('tabBoxItemStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={s.itemStyle.height} min={8} onChange={(v) => patchStyle('tabBoxItemStyle', { height: v })} /></Row>
          <Row><NumberRow label={L('左间隔', 'Left Gap')} value={s.itemStyle.leftGap} min={0} onChange={(v) => patchStyle('tabBoxItemStyle', { leftGap: v })} /></Row>
          <Row><NumberRow label={L('右间隔', 'Right Gap')} value={s.itemStyle.rightGap} min={0} onChange={(v) => patchStyle('tabBoxItemStyle', { rightGap: v })} /></Row>
          <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={s.itemStyle.cornerRadius} min={0} onChange={(v) => patchStyle('tabBoxItemStyle', { cornerRadius: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={s.itemStyle.background} fallback="#f0f2f5" locale={locale} onChange={(v) => patchStyle('tabBoxItemStyle', { background: v })} /></Row>
          <Row><TabBoxImageDropField label={L('背景图片', 'Background Image')} value={s.itemStyle.backgroundImage} locale={locale} onChange={(v) => patchStyle('tabBoxItemStyle', { backgroundImage: v })} /></Row>
          <Row><TextRow label={L('绘制函数', 'Draw Function')} value={s.itemStyle.draw} mono placeholder="function(ctx, data) { return { ... } }" onChange={(v) => patchStyle('tabBoxItemStyle', { draw: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TabBoxImageDropField label={L('图标', 'Icon')} value={s.iconStyle.icon} locale={locale} kind="icon" onChange={(v) => patchStyle('tabBoxIconStyle', { icon: v })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={s.iconStyle.width} min={1} onChange={(v) => patchStyle('tabBoxIconStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={s.iconStyle.height} min={1} onChange={(v) => patchStyle('tabBoxIconStyle', { height: v })} /></Row>
          <Row><ColorRow label={L('图标染色', 'Icon Blend Color')} value={s.iconStyle.blendColor} fallback="#ffffff" locale={locale} onChange={(v) => patchStyle('tabBoxIconStyle', { blendColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('关闭图标样式', 'Close Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={s.closeIconStyle.visible} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { visible: v })} /></Row>
          <Row><BoolRow label={L('悬浮时显示', 'Show On Hover')} value={s.closeIconStyle.onHoverShow} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { onHoverShow: v })} /></Row>
          <Row><NumberRow label={L('上间隔', 'Top Gap')} value={s.closeIconStyle.topGap} min={0} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { topGap: v })} /></Row>
          <Row><NumberRow label={L('右间隔', 'Right Gap')} value={s.closeIconStyle.rightGap} min={0} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { rightGap: v })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={s.closeIconStyle.width} min={4} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={s.closeIconStyle.height} min={4} onChange={(v) => patchStyle('tabBoxCloseIconStyle', { height: v })} /></Row>
          <Row><TabBoxImageDropField label={L('图标', 'Icon')} value={s.closeIconStyle.icon} locale={locale} kind="icon" onChange={(v) => patchStyle('tabBoxCloseIconStyle', { icon: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('徽章样式', 'Badge Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TabBoxImageDropField label={L('图标', 'Icon')} value={s.badgeStyle.icon} locale={locale} kind="icon" onChange={(v) => patchStyle('tabBoxBadgeStyle', { icon: v })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={s.badgeStyle.width} min={1} onChange={(v) => patchStyle('tabBoxBadgeStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={s.badgeStyle.height} min={1} onChange={(v) => patchStyle('tabBoxBadgeStyle', { height: v })} /></Row>
          <Row><NumberRow label={L('上间隔', 'Top Gap')} value={s.badgeStyle.topGap} min={0} onChange={(v) => patchStyle('tabBoxBadgeStyle', { topGap: v })} /></Row>
          <Row><NumberRow label={L('右间隔', 'Right Gap')} value={s.badgeStyle.rightGap} min={0} onChange={(v) => patchStyle('tabBoxBadgeStyle', { rightGap: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={s.labelStyle.visible} onChange={(v) => patchStyle('tabBoxLabelStyle', { visible: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={s.labelStyle.font} locale={locale} onChange={(v) => patchStyle('tabBoxLabelStyle', { font: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={s.labelStyle.color} fallback="#606266" locale={locale} onChange={(v) => patchStyle('tabBoxLabelStyle', { color: v })} /></Row>
          <Row><NumberRow label={L('行高', 'Line Height')} value={s.labelStyle.lineHeight} min={0} onChange={(v) => patchStyle('tabBoxLabelStyle', { lineHeight: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('分割线样式', 'Separator Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('宽度', 'Width')} value={s.splitLineStyle.width} min={0} onChange={(v) => patchStyle('tabBoxSplitLineStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={s.splitLineStyle.height} min={0} onChange={(v) => patchStyle('tabBoxSplitLineStyle', { height: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={s.splitLineStyle.color} fallback="rgba(145,175,255,0.30)" locale={locale} onChange={(v) => patchStyle('tabBoxSplitLineStyle', { color: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('底线样式', 'Bottom Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('宽度', 'Width')} value={s.bottomLineStyle.width} min={0} onChange={(v) => patchStyle('tabBoxBottomLineStyle', { width: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={s.bottomLineStyle.color} fallback="#e4e7ed" locale={locale} onChange={(v) => patchStyle('tabBoxBottomLineStyle', { color: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">{stateFields(s.hoverStyle, 'tabBoxHoverStyle')}</div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Selected Style')} defaultOpen={false}>
        <div className="space-y-2">{stateFields(s.selectStyle, 'tabBoxSelectStyle')}</div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">{stateFields(s.disabledStyle, 'tabBoxDisabledStyle')}</div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动样式', 'Scroll Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可滚动', 'Scrollable')} value={s.scrollbarStyle.scrollable} onChange={(v) => patchScrollbar({ scrollable: v })} /></Row>
          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={s.scrollbarStyle.scrollbarColor} fallback="#0097f7" locale={locale} onChange={(v) => patchScrollbar({ scrollbarColor: v })} /></Row>
          <Row><NumberRow label={L('滚动条边距', 'Scrollbar Gap')} value={s.scrollbarStyle.scrollbarGap} min={0} onChange={(v) => patchScrollbar({ scrollbarGap: v })} /></Row>
          <Row><NumberRow label={L('滚动条宽', 'Scrollbar Width')} value={s.scrollbarStyle.scrollbarWidth} min={1} onChange={(v) => patchScrollbar({ scrollbarWidth: v })} /></Row>
          <Row><BoolRow label={L('绝对宽', 'Absolute Width')} value={s.scrollbarStyle.scrollbarWidthAbsolute} onChange={(v) => patchScrollbar({ scrollbarWidthAbsolute: v })} /></Row>
          <Row><NumberRow label={L('交互大小', 'Interaction Size')} value={s.scrollbarStyle.scrollbarInteractiveSize} min={0} onChange={(v) => patchScrollbar({ scrollbarInteractiveSize: v })} /></Row>
          <Row><NumberRow label={L('滚动速率', 'Scroll Speed')} value={s.scrollbarStyle.scrollSpeed} min={0} step={0.1} onChange={(v) => patchScrollbar({ scrollSpeed: v })} /></Row>
          <Row><BoolRow label={L('自动隐藏', 'Auto Hide')} value={s.scrollbarStyle.autoHideScrollbar} onChange={(v) => patchScrollbar({ autoHideScrollbar: v })} /></Row>
          <Row><BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={s.scrollbarStyle.momentumScroll} onChange={(v) => patchScrollbar({ momentumScroll: v })} /></Row>
          <Row><BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={s.scrollbarStyle.stopPropagation} onChange={(v) => patchScrollbar({ stopPropagation: v })} /></Row>

          <CollapsibleInspectorGroup title={L('内边距', 'Padding')} defaultOpen={false}>
            <div className="space-y-2">
              {s.scrollbarStyle.padding.map((value, i) => (
                <Row key={i}><NumberRow label={paddingLabels[i] ?? String(i + 1)} value={value} min={0} onChange={(v) => patchPadding(i, v)} /></Row>
              ))}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={s.scrollbarStyle.trackStyle.color} fallback="#ffffff" locale={locale} onChange={(v) => patchTrack({ color: v })} /></Row>
              <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={s.scrollbarStyle.trackStyle.cornerRadius} min={0} onChange={(v) => patchTrack({ cornerRadius: v })} /></Row>
              <Row><NumberRow label={L('扩展大小', 'Extend Size')} value={s.scrollbarStyle.trackStyle.extendSize} min={0} onChange={(v) => patchTrack({ extendSize: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('自动滚动', 'Auto Scroll')} defaultOpen={false}>
            <div className="space-y-2">
              <Row>
                <SelectRow
                  label={L('方向', 'Direction')}
                  value={s.scrollbarStyle.autoScrollStyle.direction}
                  options={[
                    { value: '', label: L('无', 'None') },
                    { value: 'h', label: L('横向', 'Horizontal') },
                    { value: 'v', label: L('纵向', 'Vertical') },
                  ]}
                  onChange={(v) => patchAutoScroll({ direction: v })}
                />
              </Row>
              <Row><NumberRow label={L('步进', 'Step')} value={s.scrollbarStyle.autoScrollStyle.step} min={0} onChange={(v) => patchAutoScroll({ step: v })} /></Row>
              <Row><BoolRow label={L('悬浮时暂停', 'Pause On Hover')} value={s.scrollbarStyle.autoScrollStyle.pauseWhenHover} onChange={(v) => patchAutoScroll({ pauseWhenHover: v })} /></Row>
              <Row>
                <SelectRow
                  label={L('动画类型', 'Animation Type')}
                  value={s.scrollbarStyle.autoScrollStyle.animationType}
                  options={[
                    { value: 'loop', label: L('循环', 'Loop') },
                    { value: 'pingpong', label: L('往复', 'Ping Pong') },
                    { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
                  ]}
                  onChange={(v) => patchAutoScroll({ animationType: v })}
                />
              </Row>
              <Row><NumberRow label={L('每次滚动距离', 'Walk Distance')} value={s.scrollbarStyle.autoScrollStyle.walkDistance} min={1} onChange={(v) => patchAutoScroll({ walkDistance: v })} /></Row>
              <Row><NumberRow label={L('暂停时长', 'Pause Duration')} value={s.scrollbarStyle.autoScrollStyle.pauseDuration} min={0} step={50} onChange={(v) => patchAutoScroll({ pauseDuration: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
