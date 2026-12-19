import type { Node2D } from '@twin-studio/schema'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <DraftNumberInput value={props.value} min={props.min} step={props.step ?? 1} onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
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
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
        {props.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
function ColorRow(props: { label: string; value: string; fallback: string; locale?: string; onChange: (v: string) => void }) {
  const raw = props.value || props.fallback
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[10px] text-slate-300">{props.label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500">{formatPaintDisplay(raw, props.fallback, props.locale)}</span>
        <GradientColorPicker value={raw} fallback={props.fallback} allowGradient onChange={props.onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }

function dashTypeOf(pattern: number[]): 'solid' | 'dashed' | 'dotted' {
  if (pattern.length === 0) return 'solid'
  if (pattern.length === 2 && pattern[0] === 2 && pattern[1] === 3) return 'dotted'
  return 'dashed'
}
function patternOfDashType(type: string): number[] {
  if (type === 'dashed') return [5, 3]
  if (type === 'dotted') return [2, 3]
  return []
}

export function TextBoxStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const borderRaw = asRecord(wc.textBoxBorderStyle)
  const border = {
    color: str(borderRaw.color, '#ffffff'),
    width: num(borderRaw.width, 0),
    pattern: Array.isArray(borderRaw.pattern) ? (borderRaw.pattern as number[]) : [],
    dashOffset: num(borderRaw.dashOffset, 0),
    cap: str(borderRaw.cap, 'butt'),
    join: str(borderRaw.join, 'round'),
    cornerRadius: Array.isArray(borderRaw.cornerRadius) ? num(borderRaw.cornerRadius[0], 0) : num(borderRaw.cornerRadius, 0),
  }
  const scrollRaw = asRecord(wc.textBoxScrollbarStyle)
  const trackRaw = asRecord(scrollRaw.trackStyle)
  const hoverRaw = asRecord(scrollRaw.hoverStyle)
  const activeRaw = asRecord(scrollRaw.activeStyle)
  const autoRaw = asRecord(scrollRaw.autoScrollStyle)
  const scroll = {
    scrollbarColor: str(scrollRaw.scrollbarColor, '#0097f7'),
    scrollbarGap: num(scrollRaw.scrollbarGap, 0),
    scrollbarWidth: num(scrollRaw.scrollbarWidth, 4),
    scrollbarWidthAbsolute: bool(scrollRaw.scrollbarWidthAbsolute, false),
    scrollbarInteractiveSize: num(scrollRaw.scrollbarInteractiveSize, 6),
    scrollSpeed: num(scrollRaw.scrollSpeed, 1),
    scrollable: bool(scrollRaw.scrollable, true),
    pannable: bool(scrollRaw.pannable, true),
    autoHideScrollbar: bool(scrollRaw.autoHideScrollbar, false),
    momentumScroll: bool(scrollRaw.momentumScroll, true),
    stopPropagation: bool(scrollRaw.stopPropagation, false),
    resetWhenClear: bool(scrollRaw.resetWhenClear, false),
    padding: Array.isArray(scrollRaw.padding) && scrollRaw.padding.length === 4
      ? (scrollRaw.padding as number[]).map((v) => num(v, 0))
      : [0, 0, 0, 0],
    trackStyle: {
      color: str(trackRaw.color, ''),
      cornerRadius: num(trackRaw.cornerRadius, 0),
      extendSize: num(trackRaw.extendSize, 0),
    },
    hoverStyle: { color: str(hoverRaw.color, '') },
    activeStyle: { color: str(activeRaw.color, '') },
    autoScrollStyle: {
      direction: str(autoRaw.direction, ''),
      step: num(autoRaw.step, 1),
      pauseWhenHover: bool(autoRaw.pauseWhenHover, true),
      animationType: str(autoRaw.animationType, 'loop'),
      walkDistance: num(autoRaw.walkDistance, 20),
      pauseDuration: num(autoRaw.pauseDuration, 1000),
    },
  }
  const patchBorder = (patch: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), textBoxBorderStyle: { ...border, ...borderRaw, ...patch } } })
  const patchScroll = (patch: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), textBoxScrollbarStyle: { ...scroll, ...scrollRaw, ...patch } } })
  const patchTrack = (patch: Record<string, unknown>) => patchScroll({ trackStyle: { ...scroll.trackStyle, ...patch } })
  const patchHover = (patch: Record<string, unknown>) => patchScroll({ hoverStyle: { ...scroll.hoverStyle, ...patch } })
  const patchActive = (patch: Record<string, unknown>) => patchScroll({ activeStyle: { ...scroll.activeStyle, ...patch } })
  const patchAuto = (patch: Record<string, unknown>) => patchScroll({ autoScrollStyle: { ...scroll.autoScrollStyle, ...patch } })
  const patchPadding = (i: number, v: number) => {
    const next = [...scroll.padding]
    next[i] = v
    patchScroll({ padding: next })
  }
  const padLabels = en ? ['Top', 'Right', 'Bottom', 'Left'] : ['上', '右', '下', '左']
  const boolLabels = {
    scrollable: L('可滚动', 'Scrollable'),
    pannable: L('可平移', 'Pannable'),
    absolute: L('绝对高', 'Absolute Height'),
    autoHide: L('自动隐藏', 'Auto Hide'),
    momentum: L('惯性滚动', 'Momentum Scroll'),
    stop: L('阻止冒泡', 'Stop Propagation'),
    reset: L('清空时重置', 'Reset When Clear'),
  }
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('颜色', 'Color')} value={border.color} fallback="#ffffff" locale={locale} onChange={(v) => patchBorder({ color: v })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={border.width} min={0} onChange={(v) => patchBorder({ width: v })} /></Row>
          <Row>
            <SelectRow
              label={L('虚线类型', 'Dash Type')}
              value={dashTypeOf(border.pattern)}
              options={[
                { value: 'solid', label: L('实线', 'Solid') },
                { value: 'dashed', label: L('虚线', 'Dashed') },
                { value: 'dotted', label: L('点线', 'Dotted') },
              ]}
              onChange={(v) => patchBorder({ pattern: patternOfDashType(v) })}
            />
          </Row>
          <Row><NumberRow label={L('虚线偏移', 'Dash Offset')} value={border.dashOffset} onChange={(v) => patchBorder({ dashOffset: v })} /></Row>
          <Row><SelectRow label={L('线帽样式', 'Line Cap')} value={border.cap} options={[
            { value: 'butt', label: L('平头', 'Butt') }, { value: 'round', label: L('圆头', 'Round') }, { value: 'square', label: L('方头', 'Square') },
          ]} onChange={(v) => patchBorder({ cap: v })} /></Row>
          <Row><SelectRow label={L('交汇样式', 'Line Join')} value={border.join} options={[
            { value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') },
          ]} onChange={(v) => patchBorder({ join: v })} /></Row>
          <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={border.cornerRadius} min={0} onChange={(v) => patchBorder({ cornerRadius: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动样式', 'Scroll Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
            <BoolRow label={boolLabels.scrollable} value={scroll.scrollable} onChange={(v) => patchScroll({ scrollable: v })} />
            <BoolRow label={boolLabels.pannable} value={scroll.pannable} onChange={(v) => patchScroll({ pannable: v })} />
            <BoolRow label={boolLabels.absolute} value={scroll.scrollbarWidthAbsolute} onChange={(v) => patchScroll({ scrollbarWidthAbsolute: v })} />
            <BoolRow label={boolLabels.autoHide} value={scroll.autoHideScrollbar} onChange={(v) => patchScroll({ autoHideScrollbar: v })} />
            <BoolRow label={boolLabels.momentum} value={scroll.momentumScroll} onChange={(v) => patchScroll({ momentumScroll: v })} />
            <BoolRow label={boolLabels.stop} value={scroll.stopPropagation} onChange={(v) => patchScroll({ stopPropagation: v })} />
            <BoolRow label={boolLabels.reset} value={scroll.resetWhenClear} onChange={(v) => patchScroll({ resetWhenClear: v })} />
          </div>

          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={scroll.scrollbarColor} fallback="#0097f7" locale={locale} onChange={(v) => patchScroll({ scrollbarColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('滚动条边距', 'Scrollbar Gap')} value={scroll.scrollbarGap} min={0} onChange={(v) => patchScroll({ scrollbarGap: v })} /></Row>
            <Row><NumberRow label={L('滚动条宽', 'Scrollbar Width')} value={scroll.scrollbarWidth} min={1} onChange={(v) => patchScroll({ scrollbarWidth: v })} /></Row>
            <Row><NumberRow label={L('交互大小', 'Interaction Size')} value={scroll.scrollbarInteractiveSize} min={0} onChange={(v) => patchScroll({ scrollbarInteractiveSize: v })} /></Row>
            <Row><NumberRow label={L('滚动速率', 'Scroll Speed')} value={scroll.scrollSpeed} min={0} step={0.1} onChange={(v) => patchScroll({ scrollSpeed: v })} /></Row>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {scroll.padding.map((v, i) => (
              <NumberRow key={i} label={`${L('内边距', 'Padding')} ${padLabels[i] ?? i + 1}`} value={v} min={0} onChange={(x) => patchPadding(i, x)} />
            ))}
          </div>

          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={scroll.trackStyle.color} fallback="#ffffff" locale={locale} onChange={(v) => patchTrack({ color: v })} /></Row>
              <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={scroll.trackStyle.cornerRadius} min={0} onChange={(v) => patchTrack({ cornerRadius: v })} /></Row>
              <Row><NumberRow label={L('扩展大小', 'Extend Size')} value={scroll.trackStyle.extendSize} min={0} onChange={(v) => patchTrack({ extendSize: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={scroll.hoverStyle.color} fallback="#ffffff" locale={locale} onChange={(v) => patchHover({ color: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('按下样式', 'Active Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={scroll.activeStyle.color} fallback="#ffffff" locale={locale} onChange={(v) => patchActive({ color: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('方向', 'Direction')} value={scroll.autoScrollStyle.direction} options={[
                { value: '', label: L('无', 'None') }, { value: 'h', label: L('横向', 'Horizontal') }, { value: 'v', label: L('纵向', 'Vertical') },
              ]} onChange={(v) => patchAuto({ direction: v })} /></Row>
              <Row><NumberRow label={L('步进', 'Step')} value={scroll.autoScrollStyle.step} min={0} onChange={(v) => patchAuto({ step: v })} /></Row>
              <Row><BoolRow label={L('悬浮时暂停', 'Pause On Hover')} value={scroll.autoScrollStyle.pauseWhenHover} onChange={(v) => patchAuto({ pauseWhenHover: v })} /></Row>
              <Row><SelectRow label={L('动画类型', 'Animation Type')} value={scroll.autoScrollStyle.animationType} options={[
                { value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往复', 'Ping Pong') }, { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
              ]} onChange={(v) => patchAuto({ animationType: v })} /></Row>
              <Row><NumberRow label={L('每次滚动距离', 'Walk Distance')} value={scroll.autoScrollStyle.walkDistance} min={1} onChange={(v) => patchAuto({ walkDistance: v })} /></Row>
              <Row><NumberRow label={L('暂停时长', 'Pause Duration')} value={scroll.autoScrollStyle.pauseDuration} min={0} step={50} onChange={(v) => patchAuto({ pauseDuration: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
