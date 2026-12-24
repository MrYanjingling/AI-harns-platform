import type { Node2D } from '@twin-studio/schema'

export type VisualMapRecord = Record<string, any>
function asRecord(v: unknown): VisualMapRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as VisualMapRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function num(v: unknown, f: number): number { const n = Number(v); return Number.isFinite(n) ? n : f }
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') { const l = v.trim().toLowerCase(); if (['false', '0', 'no', 'off', ''].includes(l)) return false; if (['true', '1', 'yes', 'on'].includes(l)) return true }
  return f
}
function str(v: unknown, f = ''): string { return typeof v === 'string' ? v : f }

export const DEFAULT_VISUAL_MAP_LINEAR_STYLE: VisualMapRecord = {
  vertical: false,
  reverse: false,
  trackDraggable: true,
  width: 10,
  borderWidth: 0,
  gap: 12,
  barStyle: { width: 10, background: 'rgba(99,164,255,0.30)', borderWidth: 0, borderColor: '', cornerRadius: [0.5, 0.5, 0.5, 0.5], cursor: '', draw: '' },
  sliderStyle: { image: '', background: '', width: 6, height: 16, offsetX: 0, offsetY: 0, borderWidth: 1, borderColor: 'rgb(99,164,255)', cornerRadius: [0.5, 0.5, 0.5, 0.5], cursor: '', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
  valueTipStyle: { enabled: true, otherSide: false, gap: 12, labelColor: 'rgb(99,164,255)', font: '14px arial, sans-serif', draw: '', hoverTipStyle: { enabled: true, otherSide: true, gap: 6, labelColor: 'rgb(255,255,255)', font: '12px arial, sans-serif', background: 'rgba(0,0,0,0.65)', padding: [3, 6, 3, 6], cornerRadius: [2, 2, 2, 2] } },
}
export const DEFAULT_VISUAL_MAP_LEGEND_STYLE: VisualMapRecord = {
  boxDirection: 'left-top',
  hGap: 20,
  vGap: 5,
  align: 'left',
  vAlign: 'top',
  padding: [2, 2, 2, 2],
  gridAlign: false,
  iconStyle: { orientation: 'left', width: 12, height: 12, gap: 6, cornerRadius: [2, 2, 2, 2] },
  labelStyle: { font: '12px arial, sans-serif', color: '#666666' },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: { scrollable: true, pannable: true, scrollbarColor: 'rgb(35,121,207)', scrollbarGap: 0, scrollbarWidth: 4, scrollbarWidthAbsolute: false, scrollbarInteractiveSize: 6, autoHideScrollbar: false, scrollSpeed: 1, momentumScroll: true, resetWhenClear: true },
}
export const DEFAULT_VISUAL_MAP: VisualMapRecord = {
  mode: '',
  visible: false,
  id: 'vp',
  value: null,
  visualType: 'linear',
  colorStops: [{ stop: 0, color: '#69c1f2' }, { stop: 1, color: 'rgb(66,117,255)' }],
  piecewise: [{ from: 0, to: 50, color: '#69c1f2', name: 'low' }, { from: 50, to: 100, color: 'rgb(66,117,255)', name: 'high' }],
  discrete: [{ name: 'a', displayName: 'A', color: '#69c1f2' }, { name: 'b', displayName: 'B', color: 'rgb(66,117,255)' }, { name: 'c', displayName: 'C', color: '#68d48f' }],
  excludeColor: '',
  linearStyle: clone(DEFAULT_VISUAL_MAP_LINEAR_STYLE),
  legendStyle: clone(DEFAULT_VISUAL_MAP_LEGEND_STYLE),
  handleEvent: '',
}

function normalizeLinearStyle(raw: unknown): VisualMapRecord {
  const r = asRecord(raw)
  const base = DEFAULT_VISUAL_MAP_LINEAR_STYLE
  const bar = asRecord(r.barStyle)
  const slider = asRecord(r.sliderStyle)
  const tip = asRecord(r.valueTipStyle)
  return {
    ...clone(base), ...r,
    vertical: bool(r.vertical, false),
    reverse: bool(r.reverse, false),
    trackDraggable: bool(r.trackDraggable, true),
    width: Math.max(0, num(r.width, 10)),
    borderWidth: Math.max(0, num(r.borderWidth, 0)),
    gap: Math.max(0, num(r.gap, 12)),
    barStyle: { ...clone(base.barStyle), ...bar, width: Math.max(0, num(bar.width, 10)), background: str(bar.background, 'rgba(99,164,255,0.30)'), borderWidth: Math.max(0, num(bar.borderWidth, 0)), borderColor: str(bar.borderColor, ''), cursor: str(bar.cursor, ''), draw: str(bar.draw, '') },
    sliderStyle: { ...clone(base.sliderStyle), ...slider, image: str(slider.image, ''), background: str(slider.background, ''), width: Math.max(0, num(slider.width, 6)), height: Math.max(0, num(slider.height, 16)), offsetX: num(slider.offsetX, 0), offsetY: num(slider.offsetY, 0), borderWidth: Math.max(0, num(slider.borderWidth, 1)), borderColor: str(slider.borderColor, 'rgb(99,164,255)'), cursor: str(slider.cursor, ''), shadowColor: str(slider.shadowColor, ''), shadowBlur: Math.max(0, num(slider.shadowBlur, 6)), shadowOffsetX: num(slider.shadowOffsetX, 3), shadowOffsetY: num(slider.shadowOffsetY, 3) },
    valueTipStyle: { ...clone(base.valueTipStyle), ...tip, enabled: bool(tip.enabled, true), otherSide: bool(tip.otherSide, false), gap: Math.max(0, num(tip.gap, 12)), labelColor: str(tip.labelColor, 'rgb(99,164,255)'), font: str(tip.font, '14px arial, sans-serif'), draw: str(tip.draw, ''), hoverTipStyle: { ...clone(base.valueTipStyle.hoverTipStyle), ...asRecord(tip.hoverTipStyle) } },
  }
}
function normalizeLegendStyle(raw: unknown): VisualMapRecord {
  const r = asRecord(raw)
  const base = DEFAULT_VISUAL_MAP_LEGEND_STYLE
  const icon = asRecord(r.iconStyle)
  const label = asRecord(r.labelStyle)
  const invisible = asRecord(r.invisibleStyle)
  const scrollbar = asRecord(r.scrollbarStyle)
  return {
    ...clone(base), ...r,
    boxDirection: str(r.boxDirection, 'left-top'),
    hGap: Math.max(0, num(r.hGap, 20)),
    vGap: Math.max(0, num(r.vGap, 5)),
    align: str(r.align, 'left'),
    vAlign: str(r.vAlign, 'top'),
    padding: Array.isArray(r.padding) ? r.padding.map((v: unknown) => Math.max(0, num(v, 0))) : [2, 2, 2, 2],
    gridAlign: bool(r.gridAlign, false),
    iconStyle: { ...clone(base.iconStyle), ...icon, orientation: str(icon.orientation, 'left'), width: Math.max(0, num(icon.width, 12)), height: Math.max(0, num(icon.height, 12)), gap: Math.max(0, num(icon.gap, 6)) },
    labelStyle: { ...clone(base.labelStyle), ...label, font: str(label.font, '12px arial, sans-serif'), color: str(label.color, '#666666') },
    invisibleStyle: { ...clone(base.invisibleStyle), ...invisible, labelColor: str(invisible.labelColor, 'rgb(207,207,207)'), iconColor: str(invisible.iconColor, 'rgb(207,207,207)') },
    scrollbarStyle: { ...clone(base.scrollbarStyle), ...scrollbar },
  }
}

export function normalizeVisualMap(raw: unknown): VisualMapRecord {
  const r = asRecord(raw)
  const visualType = ['linear', 'piecewise', 'discrete'].includes(String(r.visualType)) ? String(r.visualType) : 'linear'
  const colorStops = Array.isArray(r.colorStops) && r.colorStops.length > 0
    ? r.colorStops.map((entry, i) => { const e = asRecord(entry); return { stop: num(e.stop, i), color: str(e.color, '#69c1f2') } }).sort((a, b) => a.stop - b.stop)
    : clone(DEFAULT_VISUAL_MAP.colorStops)
  const piecewise = Array.isArray(r.piecewise) && r.piecewise.length > 0
    ? r.piecewise.map((entry) => { const e = asRecord(entry); return { from: num(e.from, 0), to: num(e.to, 100), color: str(e.color, '#69c1f2'), name: str(e.name, '') } })
    : clone(DEFAULT_VISUAL_MAP.piecewise)
  const discrete = Array.isArray(r.discrete) && r.discrete.length > 0
    ? r.discrete.map((entry) => { const e = asRecord(entry); return { name: str(e.name, ''), displayName: str(e.displayName, str(e.name, '')), color: str(e.color, '#69c1f2') } })
    : clone(DEFAULT_VISUAL_MAP.discrete)
  const modeRaw = r.mode !== undefined ? str(r.mode, '') : (bool(r.visible, false) ? 'builtin' : '')
  const mode = ['builtin', 'global'].includes(modeRaw) ? modeRaw : ''
  return {
    ...clone(DEFAULT_VISUAL_MAP), ...r,
    mode,
    visible: mode !== '',
    id: str(r.id, 'vp'),
    value: r.value ?? null,
    visualType,
    colorStops,
    piecewise,
    discrete,
    excludeColor: str(r.excludeColor, ''),
    linearStyle: normalizeLinearStyle(r.linearStyle),
    legendStyle: normalizeLegendStyle(r.legendStyle),
    handleEvent: str(r.handleEvent, ''),
  }
}

const visualMapRegistry = new Map<string, VisualMapRecord>()

export function registerVisualMap(rawConfig: unknown): VisualMapRecord {
  const cfg = normalizeVisualMap(rawConfig)
  if (cfg.mode === 'builtin' && cfg.id) visualMapRegistry.set(String(cfg.id), cfg)
  return cfg
}

export function resolveVisualMapConfig(rawConfig: unknown): VisualMapRecord {
  const cfg = normalizeVisualMap(rawConfig)
  if (cfg.mode === 'builtin' && cfg.id) {
    visualMapRegistry.set(String(cfg.id), cfg)
    return cfg
  }
  if (cfg.mode === 'global' && cfg.id) {
    const ref = visualMapRegistry.get(String(cfg.id))
    if (ref) {
      return {
        ...ref,
        mode: 'global',
        visible: true,
        id: cfg.id,
        linearStyle: cfg.linearStyle,
        legendStyle: cfg.legendStyle,
        handleEvent: cfg.handleEvent,
      }
    }
  }
  return cfg
}

function parseColor(raw: string): [number, number, number] | null {
  const s = raw.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s)
  if (hex) { const v = hex[1]!.length === 3 ? hex[1]!.split('').map((c) => c + c).join('') : hex[1]!; return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)] }
  const m = /^rgba?\(([^)]+)\)$/i.exec(s)
  if (m) { const p = m[1]!.split(',').map((x) => Number(x.trim())); if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) return [p[0]!, p[1]!, p[2]!] }
  return null
}
function mixColor(a: string, b: string, t: number): string {
  const ca = parseColor(a); const cb = parseColor(b)
  if (!ca || !cb) return t < 0.5 ? a : b
  const mix = (x: number, y: number) => Math.round(x + (y - x) * t)
  return `rgb(${mix(ca[0], cb[0])}, ${mix(ca[1], cb[1])}, ${mix(ca[2], cb[2])})`
}

export function getVisualMapColor(rawConfig: unknown, value: unknown, fallback: string): string {
  const config = resolveVisualMapConfig(rawConfig)
  if (!config.visible) return fallback
  const v = Number(value)
  if (!Number.isFinite(v)) return config.excludeColor || fallback
  if (config.visualType === 'discrete') {
    const hit = (config.discrete as VisualMapRecord[]).find((it) => String(it.name) === String(value))
    return hit ? String(hit.color) : (config.excludeColor || fallback)
  }
  if (config.visualType === 'piecewise') {
    const hit = (config.piecewise as VisualMapRecord[]).find((it) => v >= num(it.from, -Infinity) && v <= num(it.to, Infinity))
    return hit ? String(hit.color) : (config.excludeColor || fallback)
  }
  const stops = (config.colorStops as VisualMapRecord[]).map((it) => ({ stop: num(it.stop, 0), color: String(it.color ?? '#69c1f2') })).sort((a, b) => a.stop - b.stop)
  if (stops.length === 0) return fallback
  if (stops.length === 1) return stops[0]!.color
  const min = stops[0]!.stop
  const max = stops[stops.length - 1]!.stop
  const t = max === min ? 0 : Math.max(0, Math.min(1, (v - min) / (max - min)))
  const scaled = t * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(scaled))
  return mixColor(stops[i]!.color, stops[i + 1]!.color, scaled - i)
}

export function getVisualMapGradient(ctx: CanvasRenderingContext2D, rawConfig: unknown, rect: { x: number; y: number; width: number; height: number }, fallback: string): string | CanvasGradient {
  const config = resolveVisualMapConfig(rawConfig)
  if (!config.visible) return fallback
  const style = asRecord(config.linearStyle)
  const stops = config.visualType === 'piecewise'
    ? (config.piecewise as VisualMapRecord[]).map((it) => String(it.color ?? '#69c1f2'))
    : (config.colorStops as VisualMapRecord[]).map((it) => String(it.color ?? '#69c1f2'))
  if (stops.length === 0) return fallback
  if (stops.length === 1) return stops[0]!
  const vertical = Boolean(style.vertical)
  const reverse = Boolean(style.reverse)
  const grad = vertical ? ctx.createLinearGradient(rect.x, rect.y + rect.height, rect.x, rect.y) : ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.width, rect.y)
  stops.forEach((color, i) => {
    const t = i / Math.max(1, stops.length - 1)
    grad.addColorStop(reverse ? 1 - t : t, color)
  })
  return grad
}

function parseFont(font: string): { size: number; family: string } {
  const raw = (font || '12px arial, sans-serif').trim()
  const m = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return { size: m ? Math.max(6, Number(m[1]) || 12) : 12, family: m ? m[2]!.trim() : raw || 'arial, sans-serif' }
}

export function drawVisualMapLegend(ctx: CanvasRenderingContext2D, rawConfig: unknown, node: Node2D, area: { x: number; y: number; width: number; height: number } = { x: 0, y: 0, width: node.width, height: node.height }): void {
  const config = resolveVisualMapConfig(rawConfig)
  if (!config.visible) return
  const legend = asRecord(config.legendStyle)
  const padding = Array.isArray(legend.padding) ? legend.padding.map((v: unknown) => Math.max(0, num(v, 0))) : [2, 2, 2, 2]
  const pt = padding[0] ?? 2, pr = padding[1] ?? pt, pb = padding[2] ?? pt, pl = padding[3] ?? pr
  const align = str(legend.align, 'left')
  const vAlign = str(legend.vAlign, 'top')
  const anchorX = align === 'left' ? area.x + pl : align === 'right' ? area.x + area.width - pr : area.x + area.width / 2
  const anchorY = vAlign === 'top' ? area.y + pt : vAlign === 'bottom' ? area.y + area.height - pb : area.y + area.height / 2
  ctx.save()
  if (config.visualType === 'linear') {
    const ls = asRecord(config.linearStyle)
    const barStyle = asRecord(ls.barStyle)
    const sliderStyle = asRecord(ls.sliderStyle)
    const tipStyle = asRecord(ls.valueTipStyle)
    const vertical = Boolean(ls.vertical)
    const reverse = Boolean(ls.reverse)
    const barW = Math.max(2, num(barStyle.width, num(ls.width, 10)))
    const length = Math.max(24, Math.min(vertical ? area.height * 0.55 : area.width * 0.55, vertical ? 180 : 220))
    const stops = config.visualType === 'piecewise'
      ? (config.piecewise as VisualMapRecord[]).map((it) => String(it.color ?? '#69c1f2'))
      : (config.colorStops as VisualMapRecord[]).map((it) => String(it.color ?? '#69c1f2'))
    const x0 = vertical ? (align === 'right' ? anchorX - barW : anchorX) : (align === 'center' ? anchorX - length / 2 : align === 'right' ? anchorX - length : anchorX)
    const y0 = vertical ? (vAlign === 'middle' ? anchorY - length / 2 : vAlign === 'bottom' ? anchorY - length : anchorY) : (vAlign === 'middle' ? anchorY - barW / 2 : vAlign === 'bottom' ? anchorY - barW : anchorY)
    const grad = vertical ? ctx.createLinearGradient(x0, y0 + length, x0, y0) : ctx.createLinearGradient(x0, y0, x0 + length, y0)
    const ordered = reverse ? [...stops].reverse() : stops
    ordered.forEach((color, i) => grad.addColorStop(i / Math.max(1, ordered.length - 1), color))
    ctx.fillStyle = str(barStyle.background, 'rgba(99,164,255,0.30)') || grad
    const radius = Math.min(barW / 2, 20)
    ctx.beginPath()
    if (vertical) ctx.roundRect ? ctx.roundRect(x0, y0, barW, length, radius) : ctx.rect(x0, y0, barW, length)
    else ctx.roundRect ? ctx.roundRect(x0, y0, length, barW, radius) : ctx.rect(x0, y0, length, barW)
    ctx.fillStyle = grad
    ctx.fill()
    if (num(barStyle.borderWidth, 0) > 0 && barStyle.borderColor) {
      ctx.lineWidth = num(barStyle.borderWidth, 0)
      ctx.strokeStyle = String(barStyle.borderColor)
      ctx.stroke()
    }
    const sw = Math.max(2, num(sliderStyle.width, 6))
    const sh = Math.max(2, num(sliderStyle.height, 16))
    const handleColor = str(sliderStyle.borderColor, 'rgb(99,164,255)')
    const drawHandle = (cx: number, cy: number) => {
      ctx.save()
      ctx.fillStyle = str(sliderStyle.background, '#ffffff') || '#ffffff'
      ctx.strokeStyle = handleColor
      ctx.lineWidth = Math.max(1, num(sliderStyle.borderWidth, 1))
      ctx.beginPath()
      ctx.roundRect ? ctx.roundRect(cx - sw / 2, cy - sh / 2, sw, sh, Math.min(sw, sh) / 2) : ctx.rect(cx - sw / 2, cy - sh / 2, sw, sh)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    if (vertical) {
      drawHandle(x0 + barW / 2, y0)
      drawHandle(x0 + barW / 2, y0 + length)
    } else {
      drawHandle(x0, y0 + barW / 2)
      drawHandle(x0 + length, y0 + barW / 2)
    }
    if (tipStyle.enabled !== false) {
      const font = parseFont(str(tipStyle.font, '14px arial, sans-serif'))
      const color = str(tipStyle.labelColor, 'rgb(99,164,255)') || 'rgb(99,164,255)'
      const tipGap = Math.max(0, num(tipStyle.gap, 12))
      ctx.font = `${font.size}px ${font.family}`
      ctx.fillStyle = color
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      const minStop = (config.colorStops as VisualMapRecord[])[0]
      const maxStop = (config.colorStops as VisualMapRecord[])[(config.colorStops as VisualMapRecord[]).length - 1]
      const minLabel = String(num(ls.min, num(minStop?.stop, 0)))
      const maxLabel = String(num(ls.max, num(maxStop?.stop, 100)))
      if (vertical) {
        ctx.textAlign = align === 'right' ? 'right' : 'left'
        const tx = align === 'right' ? x0 - tipGap : x0 + barW + tipGap
        ctx.fillText(reverse ? minLabel : maxLabel, tx, y0)
        ctx.fillText(reverse ? maxLabel : minLabel, tx, y0 + length)
      } else {
        const ty = y0 + barW + tipGap
        ctx.fillText(reverse ? maxLabel : minLabel, x0, ty)
        ctx.textAlign = 'right'
        ctx.fillText(reverse ? minLabel : maxLabel, x0 + length, ty)
      }
    }
    ctx.restore()
    return
  }
  const entries: Array<{ label: string; color: string }> = config.visualType === 'discrete'
    ? (config.discrete as VisualMapRecord[]).map((it) => ({ label: str(it.displayName, str(it.name, '')), color: str(it.color, '#69c1f2') }))
    : (config.piecewise as VisualMapRecord[]).map((it) => ({ label: str(it.name, `${num(it.from, 0)} - ${num(it.to, 100)}`), color: str(it.color, '#69c1f2') }))
  const icon = asRecord(legend.iconStyle)
  const label = asRecord(legend.labelStyle)
  const font = parseFont(str(label.font, '12px arial, sans-serif'))
  const iconW = Math.max(4, num(icon.width, 12))
  const iconH = Math.max(4, num(icon.height, 12))
  const iconGap = Math.max(0, num(icon.gap, 6))
  const hGap = Math.max(0, num(legend.hGap, 20))
  const vGap = Math.max(0, num(legend.vGap, 5))
  const horizontal = str(legend.boxDirection, 'left-top').startsWith('top-') || str(legend.boxDirection, 'left-top').startsWith('bottom-')
  ctx.font = `${font.size}px ${font.family}`
  const rowH = Math.max(iconH, font.size) + vGap
  const widths = entries.map((e) => iconW + iconGap + ctx.measureText(e.label).width)
  let cx = align === 'center' ? anchorX - (horizontal ? (widths.reduce((a, b) => a + b, 0) + hGap * Math.max(0, entries.length - 1)) / 2 : Math.max(...widths, 0) / 2) : align === 'right' ? anchorX - (horizontal ? widths.reduce((a, b) => a + b, 0) + hGap * Math.max(0, entries.length - 1) : Math.max(...widths, 0)) : anchorX
  let cy = vAlign === 'middle' ? anchorY - (horizontal ? rowH : rowH * entries.length) / 2 : vAlign === 'bottom' ? anchorY - (horizontal ? rowH : rowH * entries.length) : anchorY
  const startX = cx
  entries.forEach((entry, idx) => {
    if (!horizontal) { cx = startX; cy = vAlign === 'middle' ? anchorY - (rowH * entries.length) / 2 + idx * rowH : vAlign === 'bottom' ? anchorY - rowH * entries.length + idx * rowH : anchorY + idx * rowH }
    ctx.fillStyle = entry.color
    ctx.fillRect(cx, cy + (rowH - vGap - iconH) / 2, iconW, iconH)
    ctx.fillStyle = str(label.color, '#666666') || '#666666'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(entry.label, cx + iconW + iconGap, cy + (rowH - vGap) / 2)
    if (horizontal) cx += widths[idx]! + hGap
  })
  ctx.restore()
}
