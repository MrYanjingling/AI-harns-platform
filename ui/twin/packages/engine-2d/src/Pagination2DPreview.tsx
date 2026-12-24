import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'

import { paintToBackgroundStyle } from './GradientColorPicker'
import {
  PAGINATION_DOUBLE_ARROW_PATH,
  PAGINATION_ELLIPSIS_DOTS,
  PAGINATION_ICON_VIEWBOX,
  PAGINATION_SINGLE_ARROW_PATH,
  paginationEffectiveIcon,
  paginationIconGlyph,
  paginationIconRotation,
} from './paginationIcons'
import { callListFunction } from './listStyle'
import {
  paginationTargetPage,
  resolvePaginationLayout,
  runPaginationHandleEvent,
  type PaginationResolvedItem,
} from './paginationStyle'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function fallbackIconText(item: PaginationResolvedItem): string {
  if (item.kind === 'prev') return '‹'
  if (item.kind === 'next') return '›'
  if (item.kind === 'first') return '«'
  if (item.kind === 'last') return '»'
  if (item.kind === 'ellipsis') return '…'
  return ''
}

function DrawItemCanvas({
  item,
  code,
  node,
  scale,
}: {
  item: PaginationResolvedItem
  code: string
  node: Node2D
  scale: number
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !code.trim()) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const w = Math.max(1, Math.round(item.width * scale))
    const h = Math.max(1, Math.round(item.height * scale))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const info = {
      rect: { x: 0, y: 0, width: item.width, height: item.height },
      value: item.value,
      textColor: item.labelColor,
      borderColor: item.borderColor,
      background: item.background,
      selected: item.selected,
      disabled: item.disabled,
      defaultDraw: () => undefined,
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    callListFunction(code, ['g', 'info', 'data', 'view'], [ctx, info, node, view])
  }, [code, item, node, scale])
  return (
    <canvas
      ref={ref}
      width={Math.max(1, Math.ceil(item.width * scale))}
      height={Math.max(1, Math.ceil(item.height * scale))}
      style={{ position: 'absolute', inset: 0, width: item.width * scale, height: item.height * scale, pointerEvents: 'none' }}
    />
  )
}

export function Pagination2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const layout = useMemo(() => resolvePaginationLayout(node, { hoveredKey }), [node, hoveredKey])
  const initFiredRef = useRef<string | null>(null)
  const { config } = layout

  const dispatchChange = (item: PaginationResolvedItem, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (layout.disabled || item.disabled) return
    const next = paginationTargetPage(item, layout.current, layout.pageCount)
    if (!Number.isFinite(next) || next === layout.current) return
    const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
    const rawCfg = wc.paginationConfig && typeof wc.paginationConfig === 'object' && !Array.isArray(wc.paginationConfig)
      ? { ...(wc.paginationConfig as Record<string, unknown>) }
      : {}
    const nextConfig = { ...rawCfg, current: next }
    const nextNode: Node2D = {
      ...node,
      value: next,
      widgetConfig: { ...wc, paginationConfig: nextConfig } as Node2D['widgetConfig'],
    }
    onUpdateNode?.(node.id, { value: next, widgetConfig: nextNode.widgetConfig })
    const payload: Record<string, unknown> = {
      kind: 'change',
      type: 'valueChange',
      trigger: 'valueChange',
      oldValue: layout.current,
      newValue: next,
      previous: layout.current,
      value: next,
      current: next,
      page: next,
      pageCount: layout.pageCount,
      pageSize: layout.pageSize,
      itemCount: layout.itemCount,
      item,
      nativeEvent: event.nativeEvent,
    }
    runPaginationHandleEvent(nextNode, payload)
    onEvent?.('click', { ...payload, kind: 'click', type: 'click', trigger: 'click' })
    onEvent?.('valueChange', payload)
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload: Record<string, unknown> = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      value: layout.current,
      current: layout.current,
      pageCount: layout.pageCount,
      pageSize: layout.pageSize,
      itemCount: layout.itemCount,
      selectedValues: [String(layout.current)],
    }
    runPaginationHandleEvent(node, payload)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const strokeWidth = Math.max(0, Number(node.strokeWidth) || 0)
  const transitionEasing = (() => {
    const raw = String(config.transition?.easing || 'ease').trim()
    const map: Record<string, string> = { easeIn: 'ease-in', easeOut: 'ease-out', easeInOut: 'ease-in-out', cubicIn: 'cubic-bezier(0.55,0.055,0.675,0.19)', cubicOut: 'cubic-bezier(0.215,0.61,0.355,1)', cubicInOut: 'cubic-bezier(0.645,0.045,0.355,1)' }
    return map[raw] || raw
  })()
  const transitionFrames = Math.max(0, Number(config.transition?.frames) || 0)
  const transitionDuration = Math.max(0, Number(config.transition?.duration) || 0) || (transitionFrames > 0 ? Math.round((transitionFrames * 1000) / 60) : 0)
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    boxSizing: 'border-box',
    background: node.fill && node.fill !== 'transparent' ? node.fill : 'transparent',
    border: strokeWidth > 0 && node.stroke ? `${strokeWidth * S}px solid ${String(node.stroke)}` : undefined,
    borderRadius: (node.cornerRadius ?? 0) * S,
    fontFamily: config.font.replace(/^\d+(?:\.\d+)?px\s*/, '') || 'Arial',
    userSelect: 'none',
  }

  return (
    <div style={rootStyle}>
      {layout.hidden
        ? null
        : layout.items.map((item) => {
            const x = (layout.offsetX + item.x) * S
            const y = (layout.offsetY + item.y) * S
            const isEllipsis = item.kind === 'ellipsis'
            const bg = paintToBackgroundStyle(item.background, 'transparent')
            const iconRaw = paginationEffectiveIcon(item, config.forwardIcon).trim()
            const isImg = isUrl(iconRaw) && !iconRaw.startsWith('drawing.')
            const glyph = isImg ? null : paginationIconGlyph(iconRaw)
            const iconText = iconRaw && !isUrl(iconRaw) && !iconRaw.startsWith('drawing.') ? iconRaw : fallbackIconText(item)
            const iconW = config.iconWidth * S
            const iconH = config.iconHeight * S
            const padding = config.itemPadding
            const style: CSSProperties = {
              position: 'absolute',
              left: x,
              top: y,
              width: item.width * S,
              height: item.height * S,
              boxSizing: 'border-box',
              border: isEllipsis || item.borderWidth <= 0 ? 'none' : `${item.borderWidth * S}px solid ${item.borderColor}`,
              borderRadius: item.cornerRadius * S,
              color: item.labelColor,
              background: 'transparent',
              ...(isEllipsis ? {} : bg),
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: `${padding[0] * S}px ${padding[1] * S}px ${padding[2] * S}px ${padding[3] * S}px`,
              fontSize: item.fontSize * S,
              fontFamily: item.fontFamily,
              fontWeight: item.selected ? 700 : 400,
              cursor: item.disabled ? String(config.disabledStyle?.cursor || 'not-allowed') : 'pointer',
              opacity: 1,
              pointerEvents: 'auto',
              outline: 'none',
              overflow: 'hidden',
              transition: config.transition?.enabled
                ? `background ${transitionDuration}ms ${transitionEasing}, background-color ${transitionDuration}ms ${transitionEasing}, border-color ${transitionDuration}ms ${transitionEasing}, color ${transitionDuration}ms ${transitionEasing}, opacity ${transitionDuration}ms ${transitionEasing}`
                : undefined,
            }
            return (
              <button
                key={item.key}
                type="button"
                disabled={Boolean(layout.disabled || item.disabled)}
                data-pagination-item={item.key}
                data-page={item.page ?? ''}
                style={style}
                onMouseEnter={() => {
                  if (!item.disabled) setHoveredKey(item.key)
                }}
                onMouseLeave={() => setHoveredKey((prev) => (prev === item.key ? null : prev))}
                onClick={(event) => {
                  event.stopPropagation()
                  dispatchChange(item, event)
                }}
              >
                {item.kind === 'page' ? (
                  <span style={{ lineHeight: 1, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{item.label}</span>
                ) : isImg ? (
                  <img src={iconRaw} alt="" draggable={false} style={{ width: iconW, height: iconH, objectFit: 'contain', display: 'block', pointerEvents: 'none' }} />
                ) : glyph ? (
                  <svg
                    width={iconW}
                    height={iconH}
                    viewBox={`0 0 ${PAGINATION_ICON_VIEWBOX} ${PAGINATION_ICON_VIEWBOX}`}
                    style={{ display: 'block', pointerEvents: 'none', transform: `rotate(${paginationIconRotation(item.kind, item.value, config.vertical)}deg)` }}
                  >
                    {glyph === 'ellipsis' ? (
                      PAGINATION_ELLIPSIS_DOTS.map((dot, index) => (
                        <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} fill={item.labelColor} />
                      ))
                    ) : (
                      <path
                        d={glyph === 'double-arrow' ? PAGINATION_DOUBLE_ARROW_PATH : PAGINATION_SINGLE_ARROW_PATH}
                        fill="none"
                        stroke={item.labelColor}
                        strokeWidth={1.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                ) : (
                  <span style={{ fontSize: Math.max(10, Math.min(iconW, iconH) * 0.85), lineHeight: 1, pointerEvents: 'none' }}>{iconText}</span>
                )}
                {config.drawItem.trim() ? <DrawItemCanvas item={item} code={config.drawItem} node={node} scale={S} /> : null}
              </button>
            )
          })}
    </div>
  )
}
