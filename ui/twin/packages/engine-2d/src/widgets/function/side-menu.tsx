import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { parsePaint } from '../../GradientColorPicker'
import {
  DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES,
  SIDE_MENU_DEFAULT_EMPTY_IMAGE,
  SIDE_MENU_DEFAULT_LOADING_IMAGE,
  createDefaultSideMenuData,
  normalizeSideMenuData,
  normalizeSideMenuSpacing,
  parseSideMenuFont,
  resolveSideMenuConfig,
  sideMenuDataToItems,
  sideMenuFontStyle,
  type SideMenuBadge,
  type SideMenuDataNode,
  type SideMenuFontParts,
  type SideMenuSpacing,
} from '../../sideMenuStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type StyleObj = Record<string, any>
type RowState = {
  hovered: boolean
  selected: boolean
  disabled: boolean
  expanded: boolean
  hasChildren: boolean
  collapsed: boolean
  isTitle: boolean
  isSeparator?: boolean
  index: number
  level: number
}

const DEFAULT_ROW_STYLE = {
  label: {
    color: 'rgb(99,164,255)',
    font: '14px arial, sans-serif',
    lineHeight: 1.2,
    overflow: 'clip',
    rich: [],
    formatter: '',
    getFormatter: '',
    getColor: '',
    shadowColor: '',
    shadowBlur: 6,
    shadowOffsetX: 3,
    shadowOffsetY: 3,
  },
  hover: {
    labelColor: 'rgb(99,164,255)',
    font: '',
    background: 'rgba(99,164,255,0.30)',
    rowBackgroundImage: '',
    labelShadowColor: '',
    cursor: '',
  },
  select: {
    labelColor: 'rgb(204,231,255)',
    font: '',
    background: 'rgba(0,106,255,0.70)',
    rowBackgroundImage: '',
    labelShadowColor: '',
  },
  disabled: {
    labelColor: 'rgba(130,138,161,0.38)',
    font: '',
    background: 'rgba(184,203,255,0.05)',
    rowBackgroundImage: '',
    labelShadowColor: '',
    triggerEvent: false,
    cursor: 'not-allowed',
  },
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}

function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}

function mergeStyle(...items: unknown[]): StyleObj {
  return items.reduce<StyleObj>((acc, item) => ({ ...acc, ...asRecord(item) }), {})
}

function makeDataApi(node: SideMenuDataNode) {
  return {
    ...node,
    getDisplayName: () => node.displayName,
    getName: () => node.id,
    getId: () => node.id,
    getTag: () => node.tag,
    getIcon: () => node.icon,
    s: (key: string, value?: unknown) => (value === undefined ? (node as any)[key] : undefined),
    a: (key: string, value?: unknown) => (value === undefined ? (node as any)[key] : undefined),
    getParent: () => undefined,
    hasChildren: () => Array.isArray(node.children) && node.children.length > 0,
  }
}

function formatTemplate(raw: string, api: Record<string, any>, rawText: string): string {
  const values: Record<string, string> = {
    a: rawText,
    value: rawText,
    data: rawText,
    displayName: api.displayName ?? rawText,
    name: api.displayName ?? rawText,
    tag: api.tag ?? '',
    id: api.id ?? '',
    toolTip: api.toolTip ?? '',
    label: api.displayName ?? rawText,
    0: rawText,
    1: api.displayName ?? rawText,
  }
  return raw.replace(/\{\{?\s*([A-Za-z0-9_]+|0)\s*\}?\}/g, (match, key) => {
    if (key in values) return values[key] ?? ''
    return match
  })
}

function makeRawCtx(context: unknown): CanvasRenderingContext2D | null {
  const c = context as { _context?: CanvasRenderingContext2D; canvas?: { _canvas?: HTMLCanvasElement } } | null
  if (c?._context) return c._context
  const node = (context as { canvas?: { getContext?: (kind: string) => CanvasRenderingContext2D } } | null)?.canvas
  if (node && typeof node.getContext === 'function') {
    try {
      return node.getContext('2d')
    } catch {
      return null
    }
  }
  return null
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function useBlendedImage(src: string | undefined, blendColor: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const base = new window.Image()
    base.crossOrigin = 'anonymous'
    const finish = (value: HTMLImageElement | null) => {
      if (alive) setImg(value)
    }
    base.onload = () => {
      try {
        if (!blendColor.trim()) {
          finish(base)
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = base.naturalWidth || 1
        canvas.height = base.naturalHeight || 1
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          finish(base)
          return
        }
        ctx.drawImage(base, 0, 0)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = solidColor(blendColor, '#ffffff')
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const out = new window.Image()
        out.onload = () => finish(out)
        out.onerror = () => finish(base)
        out.src = canvas.toDataURL('image/png')
      } catch {
        finish(base)
      }
    }
    base.onerror = () => finish(null)
    base.src = raw
    return () => {
      alive = false
    }
  }, [src, blendColor])
  return img && img.naturalWidth > 0 ? img : null
}

function BuiltinGlyph({
  token,
  width,
  height,
  color,
  rotation = 0,
}: {
  token: string
  width: number
  height: number
  color: string
  rotation?: number
}) {
  const key = token.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'triangle' || key === 'triangletransparent') {
    return (
      <Group x={width / 2} y={height / 2} rotation={rotation} listening={false}>
        <Line
          points={[width * 0.22, height * 0.18, width * 0.78, height * 0.18, width * 0.5, height * 0.75]}
          closed
          fill={color}
          listening={false}
        />
      </Group>
    )
  }
  if (key === 'loading') {
    return (
      <Group x={width / 2} y={height / 2} rotation={rotation} listening={false}>
        <Circle x={0} y={0} radius={Math.max(2, Math.min(width, height) * 0.36)} stroke={color} strokeWidth={Math.max(1.2, Math.min(width, height) * 0.14)} opacity={0.28} />
        <Line
          points={[0, -Math.max(2, Math.min(width, height) * 0.36), Math.max(2, Math.min(width, height) * 0.36), 0]}
          stroke={color}
          strokeWidth={Math.max(1.4, Math.min(width, height) * 0.16)}
          lineCap="round"
          listening={false}
        />
      </Group>
    )
  }
  if (key === 'emptylist') {
    return (
      <Group listening={false}>
        <Rect x={width * 0.16} y={height * 0.12} width={width * 0.68} height={height * 0.76} cornerRadius={Math.min(8, width * 0.08)} stroke={color} strokeWidth={1.2} opacity={0.7} />
        <Line points={[width * 0.3, height * 0.36, width * 0.7, height * 0.36]} stroke={color} strokeWidth={1.2} opacity={0.55} />
        <Line points={[width * 0.3, height * 0.52, width * 0.64, height * 0.52]} stroke={color} strokeWidth={1.2} opacity={0.45} />
      </Group>
    )
  }
  if (key === 'node_image' || key === 'image') {
    return (
      <Group listening={false}>
        <Rect x={width * 0.12} y={height * 0.16} width={width * 0.76} height={height * 0.68} cornerRadius={Math.min(3, width * 0.12)} stroke={color} strokeWidth={1.2} opacity={0.85} />
        <Circle x={width * 0.34} y={height * 0.4} radius={Math.max(1, width * 0.09)} fill={color} opacity={0.8} />
        <Line points={[width * 0.22, height * 0.72, width * 0.48, height * 0.5, width * 0.68, height * 0.66, width * 0.8, height * 0.56]} stroke={color} strokeWidth={1.1} opacity={0.75} />
      </Group>
    )
  }
  return (
    <Rect
      x={width * 0.16}
      y={height * 0.16}
      width={width * 0.68}
      height={height * 0.68}
      cornerRadius={Math.min(3, width * 0.12)}
      stroke={color}
      strokeWidth={1.2}
      listening={false}
    />
  )
}

function SideMenuIconView({
  icon,
  blendColor,
  width,
  height,
  fallbackColor,
  rotation = 0,
}: {
  icon: string
  blendColor: string
  width: number
  height: number
  fallbackColor: string
  rotation?: number
}) {
  const raw = (icon ?? '').trim()
  const color = solidColor(blendColor || fallbackColor, fallbackColor)
  const img = useBlendedImage(raw.startsWith('drawing.') ? '' : raw, blendColor)
  if (raw && raw.startsWith('drawing.')) {
    return <BuiltinGlyph token={raw} width={width} height={height} color={color} rotation={rotation} />
  }
  if (img) {
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight)
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    return (
      <KonvaImage
        image={img}
        x={(width - dw) / 2}
        y={(height - dh) / 2}
        width={dw}
        height={dh}
        rotation={rotation}
        listening={false}
      />
    )
  }
  if (raw) {
    return <BuiltinGlyph token="generic" width={width} height={height} color={color} rotation={rotation} />
  }
  return null
}

function SideMenuRowVisual({
  width,
  height,
  state,
  styles,
  paddingLeft,
  paddingRight,
  paddingTop = 0,
  paddingBottom = 0,
  level,
  indent,
  labelText,
  labelFont,
  labelColor,
  labelShadowColor,
  labelOverflow,
  labelLineHeight,
  background,
  backgroundImage,
  icon,
  iconBlend,
  iconWidth,
  iconHeight,
  iconOffsetX,
  iconOffsetY,
  iconMask,
  iconRightGap,
  badges,
  badgeStyle,
  expanded,
  showExpand,
  expandStyle,
  collapseMode,
  compactWidth,
  customBackgroundCode,
  customRowCode,
  customData,
  defaultBgFallback,
  rowClipRadius,
  onExpandClick,
}: {
  width: number
  height: number
  state: RowState
  styles: { label: StyleObj; hover: StyleObj; select: StyleObj; disabled: StyleObj }
  paddingLeft: number
  paddingRight: number
  paddingTop?: number
  paddingBottom?: number
  level: number
  indent: number
  labelText: string
  labelFont: SideMenuFontParts
  labelColor: string
  labelShadowColor: string
  labelOverflow: string
  labelLineHeight: number
  background: string
  backgroundImage: string
  icon: string
  iconBlend: string
  iconWidth: number
  iconHeight: number
  iconOffsetX: number
  iconOffsetY: number
  iconMask: boolean
  iconRightGap: number
  badges: SideMenuBadge[]
  badgeStyle: StyleObj
  expanded: boolean
  showExpand: boolean
  expandStyle: StyleObj
  collapseMode: boolean
  compactWidth: number
  customBackgroundCode: string
  customRowCode: string
  customData: Record<string, any>
  defaultBgFallback: string
  rowClipRadius: number
  onExpandClick?: (event: Konva.KonvaEventObject<MouseEvent>) => void
}) {
  const bgImage = useHtmlImage(backgroundImage)
  const expW = Math.max(1, num(expandStyle.width, 8))
  const expH = Math.max(1, num(expandStyle.height, 8))
  const expRightGap = Math.max(0, num(expandStyle.rightGap, 6))
  const expOffsetX = num(expandStyle.offsetX, 0)
  const expOffsetY = num(expandStyle.offsetY, 0)
  const expColor = solidColor(textOf(expandStyle.iconColor, ''), labelColor)
  const expIcon = expanded
    ? textOf(expandStyle.expandIcon, 'drawing.triangle') || 'drawing.triangle'
    : textOf(expandStyle.collapseIcon, '') || textOf(expandStyle.expandIcon, 'drawing.triangle') || 'drawing.triangle'
  const expRotation = expanded
    ? num(expandStyle.expandRotation, 0)
    : num(expandStyle.collapseRotation, Math.PI)
  const levelIndent = level * indent
  const iconReserve = icon || iconMask ? iconWidth + iconRightGap : 0
  const badgeW = badges.length > 0 ? Math.max(0, badges.length * (num(badgeStyle.width, 16) + num(badgeStyle.gap, 6))) : 0
  const expandReserve = showExpand ? expW + expRightGap : 0
  const textX = paddingLeft + levelIndent + iconReserve
  const textW = Math.max(4, width - textX - paddingRight - expandReserve - badgeW)
  const textHeight = Math.max(4, height - paddingTop - paddingBottom)
  const lineHeightRatio =
    labelLineHeight > 0
      ? labelLineHeight > 5
        ? Math.max(0.5, labelLineHeight / Math.max(6, labelFont.fontSize))
        : labelLineHeight
      : 1.2
  const shadowBlur = num(styles.label.shadowBlur, 0)
  const shadowOffsetX = num(styles.label.shadowOffsetX, 0)
  const shadowOffsetY = num(styles.label.shadowOffsetY, 0)
  const showShadow = Boolean(labelShadowColor) && shadowBlur >= 0
  const iconX = paddingLeft + levelIndent + iconOffsetX
  const iconY = (height - iconHeight) / 2 + iconOffsetY
  const badgeStartX = width - paddingRight - badgeW
  const badgeItems = badges.map((badge, idx) => {
    const bw = Math.max(2, num(badgeStyle.width, 16))
    const bh = Math.max(2, num(badgeStyle.height, 16))
    const gap = Math.max(0, num(badgeStyle.gap, 6))
    const x = Math.max(0, width - Math.max(0, num(badgeStyle.rightGap, 10)) - bw - idx * (bw + gap))
    const y = (height - bh) / 2
    return { badge, x, y, w: bw, h: bh }
  })
  void badgeStartX
  const renderDefaultBackground = () => {
    if (!background && !bgImage) return null
    if (bgImage) {
      const fitH = Math.max(0, height)
      return (
        <KonvaImage
          image={bgImage}
          x={compactWidth / 2}
          y={0}
          width={width - compactWidth}
          height={fitH}
          cornerRadius={rowClipRadius > 0 ? rowClipRadius : undefined}
          opacity={1}
          listening={false}
        />
      )
    }
    return (
      <Rect
        x={0}
        y={0}
        width={Math.max(1, width)}
        height={Math.max(1, height)}
        cornerRadius={rowClipRadius > 0 ? rowClipRadius : undefined}
        {...paintToKonvaProps(background, 0, 0, Math.max(1, width), Math.max(1, height), defaultBgFallback)}
        listening={false}
      />
    )
  }
  return (
    <>
      <Rect
        x={0}
        y={0}
        width={Math.max(1, width)}
        height={Math.max(1, height)}
        fill="rgba(0,0,0,0.001)"
        listening
      />
      {customBackgroundCode.trim() ? (
        <>
          {renderDefaultBackground()}
          <Shape
            width={width}
            height={height}
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = makeRawCtx(context)
              if (!rawCtx) return
              try {
                const runner = new Function('g', 'info', 'data', 'view', customBackgroundCode)
                runner(
                  rawCtx,
                  {
                    ...state,
                    rect: { x: 0, y: 0, width, height },
                    data: customData,
                    rowData: customData,
                    defaultDraw: () => undefined,
                  },
                  customData,
                  { width, height },
                )
              } catch (error) {
                console.warn('[side-menu] drawRowBackground failed:', error)
              }
            }}
          />
        </>
      ) : (
        renderDefaultBackground()
      )}
      {!state.isSeparator ? (
        <>
          {!state.isTitle && !collapseMode && showExpand ? (
            <Group
              x={width - paddingRight - expW + expOffsetX}
              y={(height - expH) / 2 + expOffsetY}
              listening={Boolean(onExpandClick)}
              onClick={(e) => {
                e.cancelBubble = true
                onExpandClick?.(e)
              }}
            >
              <Rect width={expW} height={expH} fill="rgba(0,0,0,0.001)" />
              <SideMenuIconView
                icon={expIcon}
                blendColor={expColor}
                width={expW}
                height={expH}
                fallbackColor={expColor}
                rotation={expRotation}
              />
            </Group>
          ) : null}
          {!state.isTitle && icon && !collapseMode ? (
            <Group x={iconX} y={iconY} listening={false}>
              <SideMenuIconView icon={icon} blendColor={iconBlend} width={iconWidth} height={iconHeight} fallbackColor={labelColor} />
            </Group>
          ) : null}
          {labelText ? (
            <Text
              x={textX}
              y={paddingTop}
              width={textW}
              height={textHeight}
              text={labelText}
              fill={labelColor}
              fontFamily={labelFont.fontFamily}
              fontSize={labelFont.fontSize}
              fontStyle={sideMenuFontStyle(labelFont)}
              lineHeight={lineHeightRatio}
              align="left"
              verticalAlign="middle"
              wrap={labelOverflow === 'break' ? 'char' : labelOverflow === 'breakWord' || labelOverflow === 'scroll' ? 'word' : 'none'}
              ellipsis={labelOverflow === 'ellipsis'}
              shadowColor={showShadow ? labelShadowColor : undefined}
              shadowBlur={showShadow ? shadowBlur : undefined}
              shadowOffsetX={showShadow ? shadowOffsetX : undefined}
              shadowOffsetY={showShadow ? shadowOffsetY : undefined}
              listening={false}
            />
          ) : null}
          {collapseMode && icon ? (
            <Group x={Math.max(0, (width - iconWidth) / 2)} y={(height - iconHeight) / 2 + iconOffsetY} listening={false}>
              <SideMenuIconView icon={icon} blendColor={iconBlend} width={iconWidth} height={iconHeight} fallbackColor={labelColor} />
            </Group>
          ) : null}
          {!collapseMode
            ? badgeItems.map(({ badge, x, y, w, h }, idx) => (
                <Group key={`badge-${idx}`} x={x} y={y} listening={false}>
                  {badge.icon ? (
                    <SideMenuIconView
                      icon={badge.icon}
                      blendColor={badge.bodyColor || textOf(badgeStyle.color, '')}
                      width={w}
                      height={h}
                      fallbackColor={solidColor(textOf(badgeStyle.color, ''), '#5bb5f9')}
                      rotation={num(badge.rotation, 0)}
                    />
                  ) : (
                    <Circle x={w / 2} y={h / 2} radius={Math.min(w, h) * 0.32} fill={solidColor(textOf(badgeStyle.color, ''), '#5bb5f9')} listening={false} />
                  )}
                </Group>
              ))
            : null}
        </>
      ) : null}
      {customRowCode.trim() ? (
        <Shape
          width={width}
          height={height}
          listening={false}
          sceneFunc={(context) => {
            const rawCtx = makeRawCtx(context)
            if (!rawCtx) return
            try {
              const runner = new Function('g', 'info', 'data', 'view', customRowCode)
              runner(
                rawCtx,
                {
                  ...state,
                  rect: { x: 0, y: 0, width, height },
                  textRect: { x: textX, y: 0, width: textW, height },
                  data: customData,
                  rowData: customData,
                  defaultDraw: () => undefined,
                },
                customData,
                { width, height },
              )
            } catch (error) {
              console.warn('[side-menu] drawRow failed:', error)
            }
          }}
        />
      ) : null}
    </>
  )
}

function compileUserFunction(
  cache: Map<string, Function | null>,
  code: string | undefined,
  argNames: string[],
): Function | null {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return null
  const key = `${argNames.join(',')}|${trimmed}`
  if (cache.has(key)) return cache.get(key) ?? null
  let fn: Function | null = null
  try {
    const expr = new Function(`return (${trimmed})`)()
    if (typeof expr === 'function') fn = expr
  } catch {
    // try body next
  }
  if (!fn) {
    try {
      fn = new Function(...argNames, trimmed)
    } catch {
      fn = null
    }
  }
  cache.set(key, fn)
  return fn
}

function callUserFunction(
  cache: Map<string, Function | null>,
  code: string | undefined,
  argNames: string[],
  args: unknown[],
): any {
  const fn = compileUserFunction(cache, code, argNames)
  if (!fn) return undefined
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[side-menu] function failed:', error)
    return undefined
  }
}

function formatSideMenuLabel(
  cache: Map<string, Function | null>,
  raw: string,
  labelStyle: StyleObj,
  api: Record<string, any>,
  dataApi: Record<string, any>,
  view: Record<string, any>,
): string {
  let text = raw
  const formatter = textOf(labelStyle.formatter, '')
  const getFormatter = textOf(labelStyle.getFormatter, '')
  const info = { value: raw, data: dataApi, rowData: dataApi, label: raw }
  if (getFormatter.trim()) {
    const result = callUserFunction(cache, getFormatter, ['info', 'data', 'view'], [info, api, view])
    if (result !== undefined && result !== null) text = formatTemplate(String(result), api, raw)
  }
  if (formatter.trim()) text = formatTemplate(formatter, api, text)
  return text
}

function resolveLabelColor(
  cache: Map<string, Function | null>,
  style: StyleObj,
  _state: RowState,
  info: Record<string, any>,
  api: Record<string, any>,
  view: Record<string, any>,
  fallback: string,
): string {
  const getColor = textOf(style.getColor, '')
  if (getColor.trim()) {
    const result = callUserFunction(cache, getColor, ['info', 'data', 'view'], [info, api, view])
    if (typeof result === 'string' && result.trim()) return result
  }
  return textOf(style.color, '') || fallback
}

function rowStyleState(
  config: Record<string, any>,
  node: SideMenuDataNode,
  _state?: RowState,
): { label: StyleObj; hover: StyleObj; select: StyleObj; disabled: StyleObj } {
  const label = mergeStyle(DEFAULT_ROW_STYLE.label, config.labelStyle, node.labelStyle)
  const hover = mergeStyle(DEFAULT_ROW_STYLE.hover, config.hoverStyle, node.hoverStyle)
  const select = mergeStyle(DEFAULT_ROW_STYLE.select, config.selectStyle, node.selectStyle)
  const disabled = mergeStyle(DEFAULT_ROW_STYLE.disabled, config.disabledStyle, node.disabledStyle)
  return { label, hover, select, disabled }
}

function stateFont(
  styles: { label: StyleObj; hover: StyleObj; select: StyleObj; disabled: StyleObj },
  state: RowState,
  fallbackSize = 14,
): SideMenuFontParts {
  const rawFont =
    (state.disabled && textOf(styles.disabled.font, '')) ||
    (state.selected && textOf(styles.select.font, '')) ||
    (state.hovered && textOf(styles.hover.font, '')) ||
    textOf(styles.label.font, '') ||
    '14px arial, sans-serif'
  return parseSideMenuFont(rawFont, fallbackSize)
}

function stateLabelColor(styles: { label: StyleObj; hover: StyleObj; select: StyleObj; disabled: StyleObj }, state: RowState): string {
  if (state.isTitle) return ''
  if (state.disabled && textOf(styles.disabled.labelColor, '')) return textOf(styles.disabled.labelColor, '')
  if (state.selected && textOf(styles.select.labelColor, '')) return textOf(styles.select.labelColor, '')
  if (state.hovered && textOf(styles.hover.labelColor, '')) return textOf(styles.hover.labelColor, '')
  return textOf(styles.label.color, '')
}

function stateShadowColor(styles: { label: StyleObj; hover: StyleObj; select: StyleObj; disabled: StyleObj }, state: RowState): string {
  if (state.disabled && textOf(styles.disabled.labelShadowColor, '')) return textOf(styles.disabled.labelShadowColor, '')
  if (state.selected && textOf(styles.select.labelShadowColor, '')) return textOf(styles.select.labelShadowColor, '')
  if (state.hovered && textOf(styles.hover.labelShadowColor, '')) return textOf(styles.hover.labelShadowColor, '')
  return textOf(styles.label.shadowColor, '')
}

function SideMenuCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, mode, commonProps, updateNode, onNodeEvent, canvasScale = 1 } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveSideMenuConfig(wc), [wc])
  const data = useMemo(
    () => normalizeSideMenuData(wc.sideMenuData ?? wc.items, createDefaultSideMenuData()),
    [wc.sideMenuData, wc.items],
  )
  const fnCache = useRef<Map<string, Function | null>>(new Map())
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({})
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [hoverPopupId, setHoverPopupId] = useState<string | null>(null)
  const [popupRootId, setPopupRootId] = useState<string | null>(null)
  const [scrollY, setScrollY] = useState(0)
  const [hoverRoot, setHoverRoot] = useState(false)
  const [dragState, setDragState] = useState<{ id: string; deltaY: number; targetId?: string } | null>(null)
  const [transitionAlpha, setTransitionAlpha] = useState(1)
  const popupHoverRef = useRef(false)
  const hidePopupTimer = useRef<number | null>(null)
  const dragRef = useRef<{ id: string; startY: number; moved: boolean; startScroll: number } | null>(null)
  const lastDataKey = useRef('')
  const collapsed = bool(config.collapsed, false)
  const syncSize = bool(config.syncSize, false)
  const rowPadding: SideMenuSpacing = normalizeSideMenuSpacing(config.rowPadding, [0, 12, 0, 12])
  const collapsedWidth = Math.max(1, num(config.iconStyle?.width, 10) + rowPadding[1] + rowPadding[3])
  const renderWidth = collapsed && syncSize ? Math.min(w, collapsedWidth) : w
  const paddingLeft = rowPadding[3]
  const paddingTop = rowPadding[0]
  const paddingBottom = rowPadding[2]
  const paddingRight = rowPadding[1]
  const indent = Math.max(0, num(config.indent, 14))
  const ariaView = { node, width: w, height: h }

  const dataKey = data.map((n) => `${n.id}:${n.parentId ?? ''}:${n.displayName}`).join('|')
  useEffect(() => {
    const next: Record<string, boolean> = {}
    for (const item of data) {
      if (item.expand === true) next[item.id] = true
    }
    setExpandedMap(next)
  }, [dataKey])

  useEffect(() => {
    if (lastDataKey.current === '' || lastDataKey.current === dataKey) {
      lastDataKey.current = dataKey
      return
    }
    lastDataKey.current = dataKey
    setScrollY(0)
    if (config.scrollbarStyle?.resetWhenClear === false) return
    const transition = asRecord(config.transition)
    if (bool(transition.enabled, false) && num(transition.duration, 0) > 0) {
      const duration = Math.max(1, num(transition.duration, 500))
      const start = performance.now()
      let raf = 0
      const tick = (now: number) => {
        const t = clamp((now - start) / duration, 0, 1)
        setTransitionAlpha(t)
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      setTransitionAlpha(0)
      raf = requestAnimationFrame(tick)
      return () => cancelAnimationFrame(raf)
    }
    setTransitionAlpha(1)
  }, [dataKey, config.transition, config.scrollbarStyle])

  // build tree
  const tree = useMemo(() => {
    const list = data
    const byId = new Map(list.map((item) => [item.id, item]))
    const children = new Map<string, SideMenuDataNode[]>()
    const roots: SideMenuDataNode[] = []
    for (const item of list) {
      if (item.parentId && byId.has(item.parentId)) {
        const arr = children.get(item.parentId) ?? []
        arr.push(item)
        children.set(item.parentId, arr)
      } else {
        roots.push(item)
      }
    }
    const sortFn = textOf(config.sortFunc, '')
    const sortList = (items: SideMenuDataNode[]) => {
      if (!sortFn.trim() || items.length <= 1) return items
      const decorated = items.map((item, idx) => ({ item, idx }))
      decorated.sort((a, b) => {
        const res = callUserFunction(
          fnCache.current,
          sortFn,
          ['data1', 'data2'],
          [makeDataApi(a.item), makeDataApi(b.item)],
        )
        const n = Number(res)
        return Number.isFinite(n) && n !== 0 ? n : a.idx - b.idx
      })
      return decorated.map((d) => d.item)
    }
    return { roots: sortList(roots), children, sortList }
  }, [data, config.sortFunc])

  const viewApi = { ...ariaView }

  const evaluateNodeFlag = (
    code: string,
    nodeItem: SideMenuDataNode,
    _state: RowState,
    info: Record<string, any>,
    fallback: boolean,
  ): boolean => {
    if (!code.trim()) return fallback
    const res = callUserFunction(
      fnCache.current,
      code,
      ['info', 'data', 'view'],
      [info, makeDataApi(nodeItem), viewApi],
    )
    return res === undefined || res === null ? fallback : Boolean(res)
  }

  const isNodeDisabled = (nodeItem: SideMenuDataNode, info: Record<string, any>): boolean => {
    const fallback = Boolean(nodeItem.disabled)
    const code = textOf(config.isDisabled, '')
    return evaluateNodeFlag(code, nodeItem, { hovered: false, selected: false, disabled: fallback, expanded: false, hasChildren: false, collapsed, isTitle: false, index: 0, level: 0 }, info, fallback)
  }

  const isNodeExpanded = (nodeItem: SideMenuDataNode): boolean => {
    if (Object.prototype.hasOwnProperty.call(expandedMap, nodeItem.id)) return Boolean(expandedMap[nodeItem.id])
    return Boolean(nodeItem.expand)
  }

  const selectedMatch = (nodeItem: SideMenuDataNode): boolean => {
    const selected = node.selectedOption ?? ''
    if (!selected) return false
    return nodeItem.displayName === selected || nodeItem.id === selected || Boolean(nodeItem.tag && nodeItem.tag === selected)
  }

  const hasSelectedDescendant = (nodeItem: SideMenuDataNode): boolean => {
    const stack = [...(tree.children.get(nodeItem.id) ?? [])]
    while (stack.length) {
      const current = stack.pop()!
      if (selectedMatch(current)) return true
      stack.push(...(tree.children.get(current.id) ?? []))
    }
    return false
  }

  type VisibleRow = {
    nodeItem: SideMenuDataNode
    level: number
    height: number
    y: number
    index: number
    hasChildren: boolean
    expanded: boolean
    isTitle: boolean
    isSeparator: boolean
    disabled: boolean
    selectable: boolean
    selected: boolean
    info: Record<string, any>
  }

  const rows: VisibleRow[] = []
  const seenRowIds = new Set<string>()
  let rowIndex = 0
  const collectRows = (items: SideMenuDataNode[], level: number, parentExpanded = true) => {
    for (const item of items) {
      if (seenRowIds.has(item.id)) continue
      seenRowIds.add(item.id)
      const prefixInfo = { rowData: makeDataApi(item), index: rowIndex, level }
      const visibleCode = textOf(config.isVisible, '')
      const visible = visibleCode.trim()
        ? evaluateNodeFlag(visibleCode, item, { hovered: false, selected: false, disabled: false, expanded: false, hasChildren: false, collapsed, isTitle: false, index: rowIndex, level }, prefixInfo, item.visible !== false)
        : item.visible !== false
      if (!visible) continue
      const childList = tree.children.get(item.id) ?? []
      const hasChildren = childList.length > 0 || Boolean(item.lazy)
      const expanded = isNodeExpanded(item)
      const renderType = item.renderType
      const isSeparator = renderType === 'separator'
      const isTitle = renderType === 'title'
      const sepCfg = mergeStyle(config.separatorStyle)
      const sepPadding = normalizeSideMenuSpacing(sepCfg.padding, [8, 20, 8, 20])
      const titleCfg = mergeStyle(config.titleStyle)
      let height: number
      const getRowHeightCode = textOf(config.getRowHeight, '')
      if (getRowHeightCode.trim()) {
        const res = callUserFunction(
          fnCache.current,
          getRowHeightCode,
          ['info', 'data', 'view'],
          [prefixInfo, makeDataApi(item), viewApi],
        )
        const n = Number(res)
        height = Number.isFinite(n) && n > 0 ? n : num(config.rowHeight, 36)
      } else if (isSeparator) {
        height = sepPadding[0] + sepPadding[2] + Math.max(0.1, num(sepCfg.width, 1))
      } else if (isTitle) {
        height = Math.max(1, num(titleCfg.rowHeight, 40))
      } else {
        height = Math.max(1, num(config.rowHeight, 36))
      }
      const selectedBase = selectedMatch(item)
      const selected =
        collapsed || (hasChildren && !expanded)
          ? selectedBase || hasSelectedDescendant(item)
          : selectedBase
      const infoBase = {
        rowData: makeDataApi(item),
        data: makeDataApi(item),
        index: rowIndex,
        level,
        isHovering: false,
        isSelected: selected,
        isDisabled: Boolean(item.disabled),
      }
      const disabled = isNodeDisabled(item, infoBase)
      const selectableCode = textOf(config.isSelectable, '')
      const selectable = selectableCode.trim()
        ? !evaluateNodeFlag(selectableCode, item, { hovered: false, selected, disabled, expanded, hasChildren, collapsed, isTitle, index: rowIndex, level }, infoBase, true)
          ? false
          : true
        : true
      const y = rows.reduce((sum, r) => sum + r.height, 0)
      const row: VisibleRow = {
        nodeItem: item,
        level,
        height,
        y,
        index: rowIndex,
        hasChildren,
        expanded,
        isTitle,
        isSeparator,
        disabled,
        selectable,
        selected,
        info: {
          ...infoBase,
          isHovering: hoverId === item.id,
          isSelected: selected,
          isDisabled: disabled,
          rect: { x: 0, y, width: renderWidth, height },
        },
      }
      rows.push(row)
      rowIndex++
      if (!collapsed && !isSeparator && !isTitle && hasChildren && expanded && parentExpanded) {
        collectRows(tree.sortList(childList), level + 1, true)
      }
    }
  }
  collectRows(tree.roots, 0)

  const totalHeight = rows.reduce((sum, row) => sum + row.height, 0)
  const scrollCfg = mergeStyle(config.scrollbarStyle)
  const scrollable = bool(scrollCfg.scrollable, true)
  const maxScroll = scrollable ? Math.max(0, totalHeight - h) : 0
  const effectiveScrollY = clamp(scrollY, 0, maxScroll)
  useEffect(() => {
    if (scrollY > maxScroll) setScrollY(maxScroll)
  }, [scrollY, maxScroll])

  // auto scroll
  useEffect(() => {
    const auto = asRecord(scrollCfg.autoScrollStyle)
    const direction = textOf(auto.direction, '')
    if (!scrollable || maxScroll <= 0 || (direction !== 'v' && direction !== 'vertical')) return
    if (bool(auto.pauseWhenHover, true) && (hoverId !== null || hoverRoot)) return
    const step = Math.max(0.1, num(auto.step, 1))
    const mode = textOf(auto.animationType, 'loop')
    const pauseDuration = Math.max(0, num(auto.pauseDuration, 1000))
    const interval = window.setInterval(() => {
      setScrollY((prev) => {
        if (mode === 'pingpong') {
          const next = prev + step
          if (next >= maxScroll) return Math.max(0, maxScroll - step)
          return next
        }
        if (mode === 'walk-stop') {
          if (prev >= maxScroll) return 0
          return Math.min(maxScroll, prev + step)
        }
        return prev + step > maxScroll ? 0 : prev + step
      })
    }, Math.max(16, pauseDuration > 0 && mode === 'walk-stop' ? 60 : 16))
    return () => window.clearInterval(interval)
  }, [scrollCfg.autoScrollStyle, scrollable, maxScroll, hoverId, hoverRoot])

  const patchData = (nextData: SideMenuDataNode[], extra: Record<string, unknown> = {}) => {
    updateNode?.({
      ...extra,
      widgetConfig: {
        ...wc,
        sideMenuData: nextData,
        items: sideMenuDataToItems(nextData),
        sideMenuConfig: config,
      },
    })
  }

  const patchNodeExpand = (id: string, value: boolean) => {
    const nextData = data.map((item) => (item.id === id ? { ...item, expand: value } : item))
    setExpandedMap((prev) => ({ ...prev, [id]: value }))
    patchData(nextData)
  }

  const fireEvent = (event: Record<string, any>) => {
    runNodeComponentEvent(node, event, viewApi as unknown as Record<string, unknown>)
  }

  const toggleExpand = (row: VisibleRow) => {
    if (!row.hasChildren) return
    const next = !row.expanded
    patchNodeExpand(row.nodeItem.id, next)
    fireEvent({
      kind: next ? 'expand' : 'collapse',
      type: next ? 'expand' : 'collapse',
      rowData: makeDataApi(row.nodeItem),
      index: row.index,
    })
  }

  const selectRow = (row: VisibleRow) => {
    if (!row.selectable) return
    const value = row.nodeItem.tag || row.nodeItem.displayName
    const nextData = data
    patchData(nextData, { selectedOption: value })
    fireEvent({
      kind: 'clickData',
      type: 'clickData',
      rowData: makeDataApi(row.nodeItem),
      index: row.index,
      data: makeDataApi(row.nodeItem),
      nativeEvent: undefined,
    })
    onNodeEvent?.(node.id, 'click')
  }

  const handleRowClick = (row: VisibleRow, event: Konva.KonvaEventObject<MouseEvent>, fromExpandIcon = false) => {
    if (mode !== 'preview') return
    event.cancelBubble = true
    if (row.disabled || node.disabled) {
      if (bool(config.disabledStyle?.triggerEvent, false)) {
        fireEvent({ kind: 'clickData', rowData: makeDataApi(row.nodeItem), index: row.index, data: makeDataApi(row.nodeItem) })
      }
      return
    }
    const triggerByIcon = bool(config.expandIconStyle?.triggerByIcon, false)
    if (collapsed) {
      if (row.hasChildren) setPopupRootId(row.nodeItem.id)
    } else if (row.hasChildren && (fromExpandIcon || !triggerByIcon)) {
      toggleExpand(row)
    }
    if (fromExpandIcon && triggerByIcon) {
      // clicking icon triggers expand and still updates selection
    }
    if (!row.isTitle && !row.isSeparator) selectRow(row)
  }

  const handleRowMouseEnter = (
    row: VisibleRow,
    event: Konva.KonvaEventObject<MouseEvent>,
  ) => {
    if (mode !== 'preview') return
    if (!row.disabled) setHoverId(row.nodeItem.id)
    const cursor =
      (row.disabled && textOf(config.disabledStyle?.cursor, '')) ||
      (!row.disabled && textOf(config.hoverStyle?.cursor, '')) ||
      (!row.disabled ? 'pointer' : 'default')
    const stage = event.target.getStage()
    if (stage) stage.container().style.cursor = cursor || 'default'
    if (collapsed && row.hasChildren) {
      if (hidePopupTimer.current) window.clearTimeout(hidePopupTimer.current)
      setPopupRootId(row.nodeItem.id)
    }
  }

  const handleRowMouseLeave = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    setHoverId(null)
    const stage = event.target.getStage()
    if (stage) stage.container().style.cursor = 'default'
    if (collapsed && popupRootId) {
      if (hidePopupTimer.current) window.clearTimeout(hidePopupTimer.current)
      hidePopupTimer.current = window.setTimeout(() => {
        if (!popupHoverRef.current) setPopupRootId(null)
      }, 120)
    }
  }

  // row dragging
  const canDragRow = (row: VisibleRow): boolean => {
    const dragCfg = mergeStyle(config.rowDragStyle)
    if (row.disabled || row.isTitle || row.isSeparator) return false
    if (!bool(dragCfg.rowDraggable, false)) return false
    const code = textOf(dragCfg.isDraggable, '')
    if (code.trim()) {
      const res = callUserFunction(fnCache.current, code, ['info', 'data', 'view'], [row.info, makeDataApi(row.nodeItem), viewApi])
      return res !== undefined && res !== null ? Boolean(res) : true
    }
    return true
  }

  const startRowDrag = (row: VisibleRow, event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview' || event.evt.button !== 0 || !canDragRow(row)) return
    event.cancelBubble = true
    const startY = event.evt.clientY
    const scale = Math.max(0.05, canvasScale || 1)
    dragRef.current = { id: row.nodeItem.id, startY, moved: false, startScroll: effectiveScrollY }
    const onMove = (ev: MouseEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const dy = (ev.clientY - drag.startY) / scale
      if (!drag.moved && Math.abs(dy) < 4) return
      drag.moved = true
      const siblings = row.nodeItem.parentId ? tree.children.get(row.nodeItem.parentId) ?? [] : tree.roots
      if (siblings.length <= 1 || !bool(config.rowDragStyle?.droppable, true)) return
      const curIdx = siblings.findIndex((n) => n.id === row.nodeItem.id)
      const step = Math.max(8, rows.find((r) => r.nodeItem.id === row.nodeItem.id)?.height ?? num(config.rowHeight, 36))
      const deltaIdx = Math.round(dy / step)
      const targetIdx = clamp(curIdx + deltaIdx, 0, siblings.length - 1)
      const target = siblings[targetIdx]
      setDragState({ id: row.nodeItem.id, deltaY: dy, targetId: target?.id })
      if (target && target.id !== row.nodeItem.id) {
        const updated = data.slice()
        const posA = updated.findIndex((n) => n.id === row.nodeItem.id)
        const posB = updated.findIndex((n) => n.id === target.id)
        if (posA >= 0 && posB >= 0) {
          const [moved] = updated.splice(posA, 1)
          updated.splice(posB, 0, moved!)
          patchData(updated)
        }
      }
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      dragRef.current = null
      const drag = dragRef.current
      void drag
      setDragState(null)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const openRowElement = (row: VisibleRow): ReactNode => {
    const state: RowState = {
      hovered: hoverId === row.nodeItem.id,
      selected: row.selected,
      disabled: row.disabled || Boolean(node.disabled),
      expanded: row.expanded,
      hasChildren: row.hasChildren,
      collapsed,
      isTitle: row.isTitle,
      isSeparator: row.isSeparator,
      index: row.index,
      level: row.level,
    }
    const styles = rowStyleState(config, row.nodeItem, state)
    const labelField = state.isTitle ? mergeStyle(config.titleStyle) : styles.label
    const labelFont = stateFont(styles, state, 14)
    const rawLabel = row.nodeItem.displayName
    const labelText = row.isSeparator ? '' : formatSideMenuLabel(fnCache.current, rawLabel, labelField, makeDataApi(row.nodeItem), makeDataApi(row.nodeItem), viewApi)
    const info = row.info
    const baseLabelColor = state.isTitle
      ? textOf(labelField.color, 'rgb(164,190,222)')
      : resolveLabelColor(fnCache.current, labelField, state, info, makeDataApi(row.nodeItem), viewApi, 'rgb(99,164,255)')
    const stateColor = stateLabelColor(styles, state) || baseLabelColor
    const labelColor = state.isTitle ? baseLabelColor : stateColor
    const labelShadowColor = stateShadowColor(styles, state)
    const titleBg = textOf(labelField.background, '')
    const rowBgPatternRaw = config.rowBackgroundPattern
    const rowBgPattern = Array.isArray(rowBgPatternRaw) ? rowBgPatternRaw : []
    let background =
      (state.isTitle && titleBg) ||
      (row.disabled && textOf(styles.disabled.background, '')) ||
      (row.selected && textOf(styles.select.background, '')) ||
      (state.hovered && textOf(styles.hover.background, '')) ||
      textOf(row.nodeItem.rowBackground, '') ||
      (rowBgPattern.length > 0
        ? textOf(
            rowBgPattern[
              bool(config.rowBackgroundByLevel, false)
                ? row.level % rowBgPattern.length
                : row.index % rowBgPattern.length
            ],
            '',
          )
        : '')
    if (!background) background = ''
    const backgroundImage =
      (row.nodeItem.rowBackgroundImage as string | undefined) ||
      (row.disabled && textOf(styles.disabled.rowBackgroundImage, '')) ||
      (row.selected && textOf(styles.select.rowBackgroundImage, '')) ||
      (state.hovered && textOf(styles.hover.rowBackgroundImage, '')) ||
      textOf(config.rowBackgroundImage, '')
    const iconCfg = mergeStyle(config.iconStyle)
    const iconCode = textOf(iconCfg.getIcon, '')
    let icon = textOf(row.nodeItem.icon, '')
    if (iconCode.trim()) {
      const res = callUserFunction(fnCache.current, iconCode, ['info', 'data', 'view'], [info, makeDataApi(row.nodeItem), viewApi])
      if (res !== undefined && res !== null) icon = String(res)
    }
    if (!icon) icon = textOf(iconCfg.icon, '')
    const iconBlend = textOf(row.nodeItem.iconBlend, '') || textOf(iconCfg.iconBlend, '')
    const badgeCfg = mergeStyle(config.badgeStyle)
    let badges: SideMenuBadge[] = Array.isArray(row.nodeItem.badges) ? row.nodeItem.badges : []
    const badgeCode = textOf(badgeCfg.getBadges, '')
    if (badgeCode.trim()) {
      const res = callUserFunction(fnCache.current, badgeCode, ['info', 'data', 'view'], [info, makeDataApi(row.nodeItem), viewApi])
      if (Array.isArray(res)) badges = res as SideMenuBadge[]
    }
    const visibleBadges = badges.filter((badge) => {
      if (!badge || typeof badge !== 'object') return false
      const code = textOf(badge.isVisible, '')
      if (!code.trim()) return true
      const res = callUserFunction(
        fnCache.current,
        code,
        ['info', 'data', 'view'],
        [{ ...info, badge }, makeDataApi(row.nodeItem), viewApi],
      )
      return res === undefined || res === null ? true : Boolean(res)
    })
    const rowBgCode = textOf(config.drawRowBackground, '')
    const rowDrawCode = textOf(config.drawRow, '')
    return (
      <Group
        key={`row-${row.nodeItem.id}`}
        x={0}
        y={row.y}
        opacity={transitionAlpha * (dragState?.id === row.nodeItem.id ? num(config.rowDragStyle?.draggingRowOpacity, 0.5) : 1)}
        listening={mode === 'preview'}
        onMouseEnter={(e) => handleRowMouseEnter(row, e)}
        onMouseLeave={handleRowMouseLeave}
        onMouseDown={(e) => startRowDrag(row, e)}
        onClick={(e) => handleRowClick(row, e)}
      >
        {row.isSeparator ? (
          <Line
            points={[
              paddingLeft + normalizeSideMenuSpacing(config.separatorStyle?.padding, [8, 20, 8, 20])[3],
              row.height / 2,
              renderWidth - paddingRight - normalizeSideMenuSpacing(config.separatorStyle?.padding, [8, 20, 8, 20])[1],
              row.height / 2,
            ]}
            stroke={solidColor(textOf(config.separatorStyle?.color, ''), 'rgba(145,175,255,0.30)')}
            strokeWidth={Math.max(0, num(config.separatorStyle?.width, 0.8))}
            dash={
              Array.isArray(config.separatorStyle?.pattern) && config.separatorStyle.pattern.length > 0
                ? config.separatorStyle.pattern
                : undefined
            }
            lineCap={textOf(config.separatorStyle?.cap, 'round') as any}
            listening={false}
          />
        ) : (
          <SideMenuRowVisual
            width={renderWidth}
            height={row.height}
            state={state}
            styles={styles}
            paddingLeft={paddingLeft}
            paddingRight={paddingRight}
            paddingTop={paddingTop}
            paddingBottom={paddingBottom}
            level={row.level}
            indent={indent}
            labelText={labelText}
            labelFont={labelFont}
            labelColor={labelColor}
            labelShadowColor={labelShadowColor}
            labelOverflow={textOf(labelField.overflow, 'clip')}
            labelLineHeight={num(labelField.lineHeight, 1.2)}
            background={background}
            backgroundImage={backgroundImage}
            icon={icon}
            iconBlend={iconBlend}
            iconWidth={Math.max(1, num(iconCfg.width, 10))}
            iconHeight={Math.max(1, num(iconCfg.height, 10))}
            iconOffsetX={num(iconCfg.offsetX, 0)}
            iconOffsetY={num(iconCfg.offsetY, 0)}
            iconMask={bool(iconCfg.mask, true)}
            iconRightGap={Math.max(0, num(iconCfg.rightGap, 6))}
            badges={visibleBadges}
            badgeStyle={badgeCfg}
            expanded={row.expanded}
            showExpand={row.hasChildren && !row.isTitle}
            expandStyle={mergeStyle(config.expandIconStyle)}
            collapseMode={collapsed}
            compactWidth={collapsed && syncSize ? Math.max(0, w - renderWidth) : 0}
            customBackgroundCode={rowBgCode}
            customRowCode={rowDrawCode}
            customData={makeDataApi(row.nodeItem)}
            defaultBgFallback="rgba(99,164,255,0.30)"
            rowClipRadius={Math.max(0, num(config.rowClipRadius, 0))}
            onExpandClick={mode === 'preview' ? (e) => handleRowClick(row, e, true) : undefined}
          />
        )}
      </Group>
    )
  }

  // row line between rows
  const rowLineElements: ReactNode[] = []
  if (num(config.rowLineStyle?.width, 0) > 0) {
    let y = 0
    for (const row of rows) {
      y += row.height
      rowLineElements.push(
        <Line
          key={`row-line-${row.index}`}
          points={[paddingLeft, y, renderWidth - paddingRight, y]}
          stroke={solidColor(textOf(config.rowLineStyle?.color, ''), 'rgba(145,175,255,0.30)')}
          strokeWidth={Math.max(0.5, num(config.rowLineStyle?.width, 0))}
          dash={
            Array.isArray(config.rowLineStyle?.pattern) && config.rowLineStyle.pattern.length > 0
              ? config.rowLineStyle.pattern
              : undefined
          }
          lineCap={textOf(config.rowLineStyle?.cap, 'butt') as any}
          listening={false}
        />,
      )
    }
  }

  // scrollbar
  const scrollbarNodes: ReactNode[] = []
  if (scrollable && maxScroll > 0) {
    const autoHide = bool(scrollCfg.autoHideScrollbar, false)
    const showBar = !autoHide || hoverRoot || hoverId !== null
    if (showBar) {
      const barW = Math.max(1, num(scrollCfg.scrollbarWidth, 4))
      const gap = Math.max(0, num(scrollCfg.scrollbarGap, 0))
      const x = renderWidth - gap - barW
      const viewH = Math.max(8, h)
      const thumbH = Math.max(16, (viewH / Math.max(viewH, totalHeight)) * viewH)
      const ratio = maxScroll > 0 ? effectiveScrollY / maxScroll : 0
      const thumbY = (viewH - thumbH) * ratio
      const track = asRecord(scrollCfg.trackStyle)
      if (track.color) {
        scrollbarNodes.push(
          <Rect
            key="scroll-track"
            x={x - Math.max(0, num(track.extendSize, 0))}
            y={Math.max(0, num(scrollCfg.padding?.[0], 0))}
            width={barW + Math.max(0, num(track.extendSize, 0)) * 2}
            height={viewH - num(scrollCfg.padding?.[0], 0) - num(scrollCfg.padding?.[2], 0)}
            cornerRadius={num(track.cornerRadius, barW / 2)}
            {...paintToKonvaProps(textOf(track.color, ''), 0, 0, barW, viewH, 'rgba(0,0,0,0)')}
            listening={false}
          />,
        )
      }
      scrollbarNodes.push(
        <Rect
          key="scroll-thumb"
          x={x}
          y={thumbY}
          width={barW}
          height={Math.min(viewH, thumbH)}
          cornerRadius={barW / 2}
          {...paintToKonvaProps(textOf(scrollCfg.scrollbarColor, ''), x, thumbY, barW, thumbH, 'rgba(23,139,255,0.60)')}
          listening={false}
        />,
      )
    }
  }

  // collapsed popup
  let popupNode: ReactNode = null
  if (collapsed && popupRootId && mode === 'preview') {
    const root = data.find((item) => item.id === popupRootId)
    const rootRow = rows.find((r) => r.nodeItem.id === popupRootId)
    if (root && rootRow) {
      const childrenList = tree.children.get(root.id) ?? []
      if (childrenList.length > 0) {
        const dd = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES, config.dropdownProperties)
        const ddLabel = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.labelStyle, dd.labelStyle)
        const ddHover = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.hoverStyle, dd.hoverStyle)
        const ddSelect = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.selectStyle, dd.selectStyle)
        const ddDisabled = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.disabledStyle, dd.disabledStyle)
        const ddIcon = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.iconStyle, dd.iconStyle)
        const ddBg = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.badgeStyle, dd.badgeStyle)
        const ddRowLine = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.rowLineStyle, dd.rowLineStyle)
        const ddSep = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.separatorStyle, dd.separatorStyle)
        const ddTitle = mergeStyle(DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES.titleStyle, dd.titleStyle)
        const ddRowPadding = normalizeSideMenuSpacing(dd.rowPadding, [0, 20, 0, 20])
        const ddFontSize = 14
        const ddLabelFont = parseSideMenuFont(textOf(ddLabel.font, '14px arial, sans-serif'), ddFontSize)
        const popupRows: Array<{ nodeItem: SideMenuDataNode; level: number; height: number; y: number }> = []
        let py = 0
        const addPopupRows = (items: SideMenuDataNode[], level: number) => {
          for (const item of items) {
            const childList = tree.children.get(item.id) ?? []
            const renderType = item.renderType
            const sepPadding = normalizeSideMenuSpacing(ddSep.padding, [8, 20, 8, 20])
            const height =
              renderType === 'separator'
                ? sepPadding[0] + sepPadding[2] + Math.max(0.1, num(ddSep.width, 1))
                : renderType === 'title'
                  ? Math.max(1, num(ddTitle.rowHeight, 40))
                  : Math.max(1, num(dd.rowHeight, 36))
            popupRows.push({ nodeItem: item, level, height, y: py })
            py += height
            if (childList.length > 0 && isNodeExpanded(item)) addPopupRows(childList, level + 1)
          }
        }
        addPopupRows(childrenList, 0)
        const minH = Math.max(0, num(dd['box.minHeight'], 0))
        const maxH = Math.max(0, num(dd['box.maxHeight'], 0))
        const popupHeight = clamp(py, Math.max(1, minH), maxH > 0 ? maxH : 100000)
        const longest = popupRows.reduce((max, row) => Math.max(max, row.nodeItem.displayName.length), 4)
        const popupWidth = Math.max(120, Math.min(320, longest * ddLabelFont.fontSize * 0.62 + ddRowPadding[1] + ddRowPadding[3] + 60))
        const direction = textOf(dd['box.popupDirection'], 'right')
        const gap = num(dd['box.popupGap'], 0)
        const popupX = direction === 'left' ? -popupWidth - gap : renderWidth + gap
        const vAlign = textOf(dd['box.vAlign'], 'middle')
        const popupY = vAlign === 'top' ? rootRow.y : vAlign === 'bottom' ? rootRow.y + rootRow.height - popupHeight : rootRow.y + (rootRow.height - popupHeight) / 2
        const borderRadius = num(dd['box.cornerRadius'], 0)
        const borderW = num(dd['box.borderWidth'], 0)
        const borderColor = solidColor(textOf(dd['box.borderColor'], ''), 'rgba(255,255,255,0.2)')
        popupNode = (
          <Group
            x={popupX}
            y={popupY}
            onMouseEnter={() => {
              popupHoverRef.current = true
              setHoverPopupId(popupRootId)
              if (hidePopupTimer.current) window.clearTimeout(hidePopupTimer.current)
            }}
            onMouseLeave={() => {
              popupHoverRef.current = false
              setHoverPopupId(null)
              const stage = undefined
              void stage
              setPopupRootId(null)
            }}
          >
            <Rect
              x={0}
              y={0}
              width={popupWidth}
              height={popupHeight}
              cornerRadius={borderRadius}
              {...paintToKonvaProps(textOf(dd['box.background'], ''), 0, 0, popupWidth, popupHeight, 'rgb(38,40,46)')}
              stroke={borderW > 0 ? borderColor : undefined}
              strokeWidth={borderW > 0 ? borderW : 0}
              shadowEnabled={bool(dd['box.shadow'], true)}
              shadowColor={textOf(dd['box.shadowColor'], 'rgba(0,0,0,0.80)')}
              shadowBlur={num(dd['box.shadowBlur'], 6)}
              shadowOffsetX={num(dd['box.shadowOffsetX'], 0)}
              shadowOffsetY={num(dd['box.shadowOffsetY'], 2)}
              listening
            />
            <Group clipFunc={(context) => {
              context.beginPath()
              context.rect(0, 0, popupWidth, popupHeight)
            }}>
              {popupRows.map((row) => {
                if (row.y > popupHeight) return null
                const item = row.nodeItem
                const isHovering = hoverId === item.id
                const isSelected = selectedMatch(item)
                const disabled = isNodeDisabled(item, {
                  rowData: makeDataApi(item),
                  index: 0,
                  level: row.level,
                })
                const pState: RowState = {
                  hovered: isHovering,
                  selected: isSelected,
                  disabled,
                  expanded: isNodeExpanded(item),
                  hasChildren: (tree.children.get(item.id) ?? []).length > 0,
                  collapsed: false,
                  isTitle: item.renderType === 'title',
                  index: 0,
                  level: row.level,
                }
                if (item.renderType === 'separator') {
                  const pad = normalizeSideMenuSpacing(ddSep.padding, [8, 20, 8, 20])
                  return (
                    <Group key={`popup-sep-${item.id}`} y={row.y}>
                      <Line
                        points={[pad[3], row.height / 2, popupWidth - pad[1], row.height / 2]}
                        stroke={solidColor(textOf(ddSep.color, ''), 'rgba(145,175,255,0.30)')}
                        strokeWidth={Math.max(0, num(ddSep.width, 0.8))}
                        dash={Array.isArray(ddSep.pattern) && ddSep.pattern.length > 0 ? ddSep.pattern : undefined}
                        lineCap={textOf(ddSep.cap, 'round') as any}
                        listening={false}
                      />
                    </Group>
                  )
                }
                const pStyles = {
                  label: mergeStyle(ddLabel, item.labelStyle),
                  hover: mergeStyle(ddHover, item.hoverStyle),
                  select: mergeStyle(ddSelect, item.selectStyle),
                  disabled: mergeStyle(ddDisabled, item.disabledStyle),
                }
                const pFont = stateFont(pStyles, pState, ddFontSize)
                const pColor =
                  stateLabelColor(pStyles, pState) ||
                  textOf(pStyles.label.color, 'rgb(63,131,255)')
                const pIcon = item.icon || textOf(ddIcon.icon, '')
                const pIconBlend = textOf(item.iconBlend, '') || textOf(ddIcon.iconBlend, '')
                return (
                  <Group
                    key={`popup-row-${item.id}`}
                    y={row.y}
                    listening
                    onMouseEnter={(e) => {
                      if (!disabled) setHoverId(item.id)
                      const stage = e.target.getStage()
                      if (stage) stage.container().style.cursor = disabled ? textOf(ddDisabled.cursor, 'not-allowed') : textOf(ddHover.cursor, 'pointer') || 'pointer'
                    }}
                    onMouseLeave={() => setHoverId((prev) => (prev === item.id ? null : prev))}
                    onClick={(e) => {
                      e.cancelBubble = true
                      if (disabled) return
                      const childList = tree.children.get(item.id) ?? []
                      if (childList.length > 0) {
                        patchNodeExpand(item.id, !isNodeExpanded(item))
                      } else {
                        patchData(data, { selectedOption: item.tag || item.displayName })
                        fireEvent({ kind: 'clickData', type: 'clickData', rowData: makeDataApi(item), data: makeDataApi(item) })
                        onNodeEvent?.(node.id, 'click')
                        setPopupRootId(null)
                      }
                    }}
                  >
                    <SideMenuRowVisual
                      width={popupWidth}
                      height={row.height}
                      state={pState}
                      styles={pStyles}
                      paddingLeft={ddRowPadding[3]}
                      paddingRight={ddRowPadding[1]}
                      paddingTop={ddRowPadding[0]}
                      paddingBottom={ddRowPadding[2]}
                      level={row.level}
                      indent={Math.max(0, num(config.indent, 14))}
                      labelText={formatSideMenuLabel(fnCache.current, item.displayName, pStyles.label, makeDataApi(item), makeDataApi(item), viewApi)}
                      labelFont={pFont}
                      labelColor={pColor}
                      labelShadowColor={stateShadowColor(pStyles, pState)}
                      labelOverflow={textOf(pStyles.label.overflow, 'clip')}
                      labelLineHeight={num(pStyles.label.lineHeight, 1.2)}
                      background={
                        (pState.disabled && textOf(pStyles.disabled.background, '')) ||
                        (pState.selected && textOf(pStyles.select.background, '')) ||
                        (pState.hovered && textOf(pStyles.hover.background, '')) ||
                        textOf(item.rowBackground, '')
                      }
                      backgroundImage={
                        item.rowBackgroundImage ||
                        (pState.disabled && textOf(pStyles.disabled.rowBackgroundImage, '')) ||
                        (pState.selected && textOf(pStyles.select.rowBackgroundImage, '')) ||
                        (pState.hovered && textOf(pStyles.hover.rowBackgroundImage, '')) ||
                        textOf(dd.rowBackgroundImage, '')
                      }
                      icon={pIcon}
                      iconBlend={pIconBlend}
                      iconWidth={Math.max(1, num(ddIcon.width, 12))}
                      iconHeight={Math.max(1, num(ddIcon.height, 12))}
                      iconOffsetX={num(ddIcon.offsetX, 0)}
                      iconOffsetY={num(ddIcon.offsetY, 0)}
                      iconMask={bool(ddIcon.mask, true)}
                      iconRightGap={Math.max(0, num(ddIcon.rightGap, 6))}
                      badges={Array.isArray(item.badges) ? item.badges : []}
                      badgeStyle={ddBg}
                      expanded={pState.expanded}
                      showExpand={(tree.children.get(item.id) ?? []).length > 0}
                      expandStyle={mergeStyle(config.expandIconStyle)}
                      collapseMode={false}
                      compactWidth={0}
                      customBackgroundCode={textOf(dd.drawRowBackground, '')}
                      customRowCode={textOf(dd.drawRow, '')}
                      customData={makeDataApi(item)}
                      defaultBgFallback="rgba(0,128,255,0.20)"
                      rowClipRadius={Math.max(0, num(config.rowClipRadius, 0))}
                    />
                  </Group>
                )
              })}
              {num(ddRowLine?.width, 0) > 0
                ? popupRows.map((row, idx) => (
                    <Line
                      key={`popup-line-${idx}`}
                      points={[0, row.y + row.height, popupWidth, row.y + row.height]}
                      stroke={solidColor(textOf(ddRowLine.color, ''), 'rgba(145,175,255,0.30)')}
                      strokeWidth={Math.max(0.5, num(ddRowLine.width, 0))}
                      dash={Array.isArray(ddRowLine.pattern) && ddRowLine.pattern.length > 0 ? ddRowLine.pattern : undefined}
                      lineCap={textOf(ddRowLine.cap, 'butt') as any}
                      listening={false}
                    />
                  ))
                : null}
            </Group>
            {popupRows.length === 0 ? (
              <Group x={0} y={0} listening={false}>
                <Rect width={popupWidth} height={popupHeight} fill="transparent" />
              </Group>
            ) : null}
          </Group>
        )
      }
    }
  }

  // tooltip
  let tooltipNode: ReactNode = null
  if (mode === 'preview' && bool(config.toolTipEnabled, true) && hoverId) {
    const hoveredData = data.find((d) => d.id === hoverId)
    const hoveredRow = rows.find((r) => r.nodeItem.id === hoverId)
    if (hoveredData && hoveredRow) {
      const raw = hoveredData.toolTip || hoveredData.displayName
      const styles = rowStyleState(config, hoveredData, {
        hovered: true,
        selected: false,
        disabled: false,
        expanded: false,
        hasChildren: false,
        collapsed,
        isTitle: false,
        index: hoveredRow.index,
        level: hoveredRow.level,
      })
      let text = formatSideMenuLabel(fnCache.current, raw, { ...styles.label, formatter: textOf(config.toolTipFormatter, ''), getFormatter: textOf(config.getToolTipFormatter, '') }, makeDataApi(hoveredData), makeDataApi(hoveredData), viewApi)
      if (!textOf(config.toolTipFormatter, '').trim() && !textOf(config.getToolTipFormatter, '').trim()) {
        text = formatTemplate(raw, makeDataApi(hoveredData), raw)
      }
      const tooltipInfo = { value: raw, data: makeDataApi(hoveredData), rowData: makeDataApi(hoveredData), label: text, toolTip: text, ...hoveredRow.info }
      let bg = 'rgba(15,23,42,0.92)'
      let fg = '#cbd5e1'
      let border = '#475569'
      let size = { width: Math.max(50, Math.min(w - 8, text.length * 8 + 16)), height: 26 }
      const attrCode = textOf(config.getToolTipAttr, '')
      if (attrCode.trim()) {
        const result = callUserFunction(fnCache.current, attrCode, ['info', 'data', 'view'], [tooltipInfo, makeDataApi(hoveredData), viewApi])
        if (result && typeof result === 'object') {
          const rec = result as Record<string, unknown>
          if (typeof rec.background === 'string' && rec.background) bg = rec.background
          if (typeof rec.color === 'string' && rec.color) fg = rec.color
          if (typeof rec.borderColor === 'string' && rec.borderColor) border = rec.borderColor
        }
      }
      const sizeCode = textOf(config.getToolTipSize, '')
      if (sizeCode.trim()) {
        const result = callUserFunction(fnCache.current, sizeCode, ['info', 'data', 'view'], [tooltipInfo, makeDataApi(hoveredData), viewApi])
        if (result && typeof result === 'object') {
          const rec = result as Record<string, unknown>
          const sw = Number(rec.width)
          const sh = Number(rec.height)
          if (Number.isFinite(sw) && sw > 0) size.width = sw
          if (Number.isFinite(sh) && sh > 0) size.height = sh
        }
      }
      const tooltipX = clamp(paddingLeft + 4, 0, Math.max(0, renderWidth - size.width - 4))
      const tooltipY = clamp(hoveredRow.y + hoveredRow.height + 4, 0, Math.max(0, h - size.height - 4))
      const tooltipImage = textOf(config.toolTipImage, '')
      tooltipNode = (
        <Group x={tooltipX} y={tooltipY} listening={false}>
          <Rect
            width={size.width}
            height={size.height}
            cornerRadius={4}
            fill={bg}
            stroke={border}
            strokeWidth={1}
            shadowColor="rgba(0,0,0,0.45)"
            shadowBlur={6}
            shadowOffsetY={2}
          />
          {tooltipImage ? (
            <Group x={6} y={(size.height - 14) / 2} listening={false}>
              <SideMenuIconView icon={tooltipImage} blendColor="" width={14} height={14} fallbackColor={fg} />
            </Group>
          ) : null}
          <Text
            x={tooltipImage ? 26 : 8}
            y={0}
            width={Math.max(8, size.width - (tooltipImage ? 34 : 16))}
            height={size.height}
            text={text}
            fill={fg}
            fontSize={Math.max(8, Math.min(14, size.height * 0.5))}
            verticalAlign="middle"
            wrap="none"
            ellipsis
          />
        </Group>
      )
    }
  }

  const mainContent = (
    <Group>
      {rows.length === 0 ? (
        <Group x={0} y={0} listening={false}>
          {(() => {
            const empty = mergeStyle(config.emptyStyle)
            const emptyW = Math.max(1, num(empty.width, 130))
            const emptyH = Math.max(1, num(empty.height, 135))
            const ex = (renderWidth - emptyW) / 2 + num(empty.offsetX, 0)
            const ey = (h - emptyH) / 2 + num(empty.offsetY, 0)
            const emptyImg = textOf(empty.image, SIDE_MENU_DEFAULT_EMPTY_IMAGE)
            return (
              <Group x={ex} y={ey} opacity={transitionAlpha}>
                <SideMenuIconView icon={emptyImg} blendColor="" width={emptyW} height={emptyH} fallbackColor="rgb(145,175,255)" />
                {textOf(empty.label, '') ? (
                  <Text
                    x={0}
                    y={emptyH / 2}
                    width={emptyW}
                    height={Math.max(16, emptyH * 0.24)}
                    text={textOf(empty.label, '')}
                    fill="rgb(145,175,255)"
                    fontSize={14}
                    align="center"
                    verticalAlign="middle"
                    listening={false}
                  />
                ) : null}
              </Group>
            )
          })()}
        </Group>
      ) : (
        <Group clipFunc={(context) => {
          context.beginPath()
          context.rect(0, 0, renderWidth, h)
        }}>
          <Group y={-effectiveScrollY}>
            {rows.map((row) => openRowElement(row))}
            {rowLineElements}
          </Group>
        </Group>
      )}
      {scrollbarNodes}
      {config.loading ? (
        <Group x={0} y={0} listening={false}>
          <Rect width={renderWidth} height={h} fill={textOf(config.loadingStyle?.background, 'rgba(28,37,48,0.80)')} />
          {(() => {
            const ls = mergeStyle(config.loadingStyle)
            const lw = Math.max(1, num(ls.width, 64))
            const lh = Math.max(1, num(ls.height, 64))
            const lx = (renderWidth - lw) / 2 + num(ls.offsetX, 0)
            const ly = (h - lh) / 2 + num(ls.offsetY, 0)
            return (
              <Group x={lx} y={ly}>
                <SideMenuIconView
                  icon={textOf(ls.image, SIDE_MENU_DEFAULT_LOADING_IMAGE)}
                  blendColor=""
                  width={lw}
                  height={lh}
                  fallbackColor="rgb(99,164,255)"
                />
              </Group>
            )
          })()}
        </Group>
      ) : null}
    </Group>
  )

  const bottomPainter = textOf(config.drawBottomPainter, '')
  const topPainter = textOf(config.drawTopPainter, '')
  const stageCursorReset = () => {
    if (mode !== 'preview') return
    // cursor reset handled by row leave; root leave is a fallback only when no row is hovered
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={Math.max(1, renderWidth)}
        height={h}
        fill="transparent"
        onMouseEnter={() => {
          setHoverRoot(true)
        }}
        onMouseLeave={() => {
          setHoverRoot(false)
          if (collapsed && popupRootId && !popupHoverRef.current) setPopupRootId(null)
        }}
        onWheel={(e) => {
          if (!scrollable || maxScroll <= 0) return
          e.evt.preventDefault()
          const speed = Math.max(0.01, num(config.scrollbarStyle?.scrollSpeed, 1))
          setScrollY((prev) => clamp(prev + (e.evt.deltaY || 0) / speed, 0, maxScroll))
        }}
      />
      {bottomPainter.trim() ? (
        <Shape
          width={renderWidth}
          height={h}
          listening={false}
          sceneFunc={(context) => {
            const rawCtx = makeRawCtx(context)
            if (!rawCtx) return
            try {
              const runner = new Function('g', 'info', 'data', 'view', bottomPainter)
              runner(rawCtx, { rect: { x: 0, y: 0, width: renderWidth, height: h }, rowUIs: rows }, makeDataApi({ id: node.id, displayName: node.name }), viewApi)
            } catch (error) {
              console.warn('[side-menu] drawBottomPainter failed:', error)
            }
          }}
        />
      ) : null}
      {mainContent}
      {popupNode}
      {tooltipNode}
      {topPainter.trim() ? (
        <Shape
          width={renderWidth}
          height={h}
          listening={false}
          sceneFunc={(context) => {
            const rawCtx = makeRawCtx(context)
            if (!rawCtx) return
            try {
              const runner = new Function('g', 'info', 'data', 'view', topPainter)
              runner(rawCtx, { rect: { x: 0, y: 0, width: renderWidth, height: h }, rowUIs: rows }, makeDataApi({ id: node.id, displayName: node.name }), viewApi)
            } catch (error) {
              console.warn('[side-menu] drawTopPainter failed:', error)
            }
          }}
        />
      ) : null}
      {hoverPopupId ? null : null}
      <Group onMouseLeave={stageCursorReset} />
    </Group>
  )
}

export const sideMenuWidget: WidgetDefinition = {
  type: 'side-menu',
  label: '侧边导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 320 },
  dataEditorKind: 'side-menu-tree',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="4" y="3.5" width="20" height="21" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6.5" y="6" width="15" height="4" rx="1" fill="currentColor" fillOpacity="0.82" />
      <rect x="6.5" y="12" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.25" />
      <rect x="6.5" y="17.5" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.25" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <SideMenuCanvas {...ctx} />,
}
