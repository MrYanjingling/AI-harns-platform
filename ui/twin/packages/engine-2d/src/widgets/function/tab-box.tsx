import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { resolveTabBoxStyles, type TabBoxStateStyle } from '../../tabBoxStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const DEFAULT_TABS = ['Tab1', 'Tab2', 'Tab3']

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function glyphOf(raw: string | undefined, fallback: string): string {
  const value = (raw ?? '').trim()
  if (!value) return fallback
  const key = value.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'clear' || key === 'close') return '×'
  if (key === 'triangle') return '▾'
  if (key === 'check') return '✓'
  if (key === 'uncheck') return '□'
  if (key === 'halfcheck') return '◪'
  if (key === 'loading') return '⟳'
  return value
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}

function TabGlyph(props: {
  value?: string
  fallback?: string
  width: number
  height: number
  color: string
  fontSize?: number
}) {
  const raw = (props.value ?? '').trim()
  const url = isImageUrl(raw) ? raw : ''
  const img = useHtmlImage(url)
  if (url && img) return <KonvaImage image={img} width={props.width} height={props.height} />
  const text = isImageUrl(raw) ? props.fallback ?? '' : glyphOf(raw, props.fallback ?? '')
  if (!text) return null
  return (
    <Text
      width={props.width}
      height={props.height}
      text={text}
      align="center"
      verticalAlign="middle"
      fill={props.color}
      fontSize={props.fontSize ?? Math.max(8, Math.min(props.width, props.height) * 0.82)}
      fontStyle="bold"
    />
  )
}

function BackgroundImage(props: { src?: string; width: number; height: number; cornerRadius: number }) {
  const url = isImageUrl(props.src ?? '') ? (props.src ?? '') : ''
  const img = useHtmlImage(url)
  if (!img) return null
  return (
    <Group clipX={0} clipY={0} clipWidth={props.width} clipHeight={props.height}>
      <KonvaImage image={img} width={props.width} height={props.height} listening={false} />
    </Group>
  )
}

function evalStyleHook(source: string | undefined, ctx: Record<string, unknown>, data: unknown): Record<string, unknown> {
  const code = (source ?? '').trim()
  if (!code) return {}
  try {
    const fn = new Function('ctx', 'data', `return (${code});`) as (ctx: Record<string, unknown>, data: unknown) => unknown
    const result = fn(ctx, data)
    return result && typeof result === 'object' && !Array.isArray(result) ? (result as Record<string, unknown>) : {}
  } catch {
    try {
      const fn = new Function('ctx', 'data', code) as (ctx: Record<string, unknown>, data: unknown) => unknown
      const result = fn(ctx, data)
      return result && typeof result === 'object' && !Array.isArray(result) ? (result as Record<string, unknown>) : {}
    } catch {
      return {}
    }
  }
}

function evalVisibleFunc(source: string | undefined, data: unknown, node: Node2D): boolean {
  const code = (source ?? '').trim()
  if (!code) return true
  try {
    const fn = new Function('data', 'node', `return (${code});`) as (data: unknown, node: Node2D) => unknown
    const result = fn(data, node)
    if (typeof result === 'function') return Boolean((result as (data: unknown) => unknown)(data))
    return result === undefined ? true : Boolean(result)
  } catch {
    return true
  }
}

function applyHookPatch(base: TabBoxStateStyle | null, patch: Record<string, unknown>): TabBoxStateStyle | null {
  if (Object.keys(patch).length === 0) return base
  const record = { ...(base ?? {}) } as Record<string, unknown>
  for (const [k, v] of Object.entries(patch)) record[k] = v
  return record as unknown as TabBoxStateStyle
}

function TabBoxCanvas(ctx: WidgetCanvasContext) {
  const {
    node,
    w,
    h,
    mode,
    commonProps,
    effectiveFill,
    effectiveStroke,
    effectiveStrokeWidth,
    shapeShadowProps,
    updateNode,
    onNodeEvent,
    applyCursor,
  } = ctx
  const wc = node.widgetConfig ?? {}
  const styles = useMemo(() => resolveTabBoxStyles(node), [node])
  const rawItems = wc.items?.filter((s) => typeof s === 'string' && s.trim().length > 0) ?? []
  const allTabs = rawItems.length > 0 ? rawItems : DEFAULT_TABS
  const tabs = useMemo(
    () => allTabs.filter((label) => evalVisibleFunc(wc.tabBoxVisibleFunc, label, node)),
    [allTabs, wc.tabBoxVisibleFunc, node],
  )
  const displayTabs = tabs.length > 0 ? tabs : allTabs

  const requestedActive = Math.max(
    0,
    displayTabs.findIndex((t) => t === node.selectedOption),
  )
  const [activeIdx, setActiveIdx] = useState(requestedActive)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragTarget, setDragTarget] = useState<number | null>(null)
  const [scrollOffset, setScrollOffset] = useState(0)
  const [hoverBox, setHoverBox] = useState(false)
  const scrollRef = useRef(0)
  scrollRef.current = scrollOffset

  useEffect(() => {
    setActiveIdx(requestedActive)
  }, [requestedActive, displayTabs.length])

  const fireEvent = (type: 'clickData' | 'closeData', label: string, index: number) => {
    if (type === 'closeData') {
      const nextItems = displayTabs.filter((_, i) => i !== index)
      const nextActive = nextItems[Math.min(index, Math.max(0, nextItems.length - 1))] ?? ''
      updateNode?.({
        widgetConfig: { ...wc, items: nextItems },
        selectedOption: nextActive,
      })
      onNodeEvent?.(node.id, 'click')
    } else {
      updateNode?.({ selectedOption: label })
      onNodeEvent?.(node.id, 'click')
    }
    const code = (wc.tabBoxEventHandler ?? '').trim()
    if (!code) return
    try {
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { type, data: { name: label }, index },
        { name: label, label },
        { width: w, height: h, id: node.id, name: node.name, type: node.type, index, active: label === node.selectedOption },
      )
    } catch (error) {
      console.warn('[tab-box] event handler failed:', error)
    }
  }

  useEffect(() => {
    if (!styles.autoSlide || mode !== 'preview' || displayTabs.length <= 1) return
    const gap = Math.max(100, styles.autoSlideTimeGap)
    const timer = window.setInterval(() => {
      setActiveIdx((idx) => {
        const next = (idx + 1) % displayTabs.length
        updateNode?.({ selectedOption: displayTabs[next] })
        return next
      })
    }, gap)
    return () => window.clearInterval(timer)
  }, [styles.autoSlide, styles.autoSlideTimeGap, mode, displayTabs, updateNode])

  const isDisabled = Boolean(node.disabled)
  const font = (() => {
    const parts = styles.labelStyle.font.trim().split(/\s+/)
    let fontSize = 14
    let fontWeight = 'normal'
    let fontStyle = 'normal'
    const rest: string[] = []
    for (const token of parts) {
      if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = parseFloat(token)
      else if (token.toLowerCase() === 'bold') fontWeight = 'bold'
      else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
      else rest.push(token)
    }
    return {
      fontSize: Math.max(6, fontSize),
      fontFamily: rest.join(' ') || 'sans-serif',
      fontStyle: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
      lineHeight: styles.labelStyle.lineHeight > 0 ? styles.labelStyle.lineHeight : undefined,
    }
  })()

  const pad = Math.max(0, styles.layoutPadding)
  const contentRect = { x: pad, y: pad, width: Math.max(1, w - pad * 2), height: Math.max(1, h - pad * 2) }
  const verticalPos = styles.position === 'left' || styles.position === 'right' || styles.position === 'left-vertical' || styles.position === 'right-vertical'
  const rotateTabs = styles.position === 'left-vertical' || styles.position === 'right-vertical'
  const itemH = Math.max(8, styles.itemStyle.height)
  const itemRadius = Math.max(0, styles.itemStyle.cornerRadius)
  const tabBg = styles.tabBackgrounds[styles.tabBackgrounds.length - 1] ?? effectiveFill ?? styles.background
  const containerRadius = Math.max(0, styles.backgroundCornerRadius)
  const tabBgRadius = Math.max(0, styles.tabBackgroundCornerRadius)
  const isBottom = styles.position === 'bottom'
  const isRight = styles.position === 'right' || styles.position === 'right-vertical'

  const estimateTextW = (label: string, active: boolean, hover: boolean) => {
    const textW = label.length * font.fontSize * 0.62
    const hasIcon = Boolean(styles.iconStyle.icon)
    const hasBadge = Boolean(styles.badgeStyle.icon)
    const closeVisible = styles.closeIconStyle.visible && (!styles.closeIconStyle.onHoverShow || hover || active)
    let total = textW + styles.itemStyle.leftGap + styles.itemStyle.rightGap
    if (hasIcon) total += styles.iconStyle.width + styles.iconLabelGap
    if (hasBadge) total += styles.badgeStyle.width + styles.badgeLabelGap
    if (closeVisible) total += styles.closeIconStyle.width + styles.closeIconStyle.rightGap
    return Math.max(24, total)
  }

  const availableMain = verticalPos ? contentRect.height : contentRect.width
  const gap = Math.max(0, styles.gap)
  const totalGap = gap * Math.max(0, displayTabs.length - 1) + (styles.headAndTailOccupyGap ? gap * 2 : 0)

  const tabSizes = displayTabs.map((label, idx) => {
    const active = idx === activeIdx
    const hover = hoveredIdx === idx
    const showClose = styles.closeIconStyle.visible && (!styles.closeIconStyle.onHoverShow || hover || active)
    const natural = estimateTextW(label, active, hover)
    const divide = Math.max(16, (Math.max(0, (verticalPos ? contentRect.height : contentRect.width) - totalGap)) / Math.max(1, displayTabs.length))
    const main = rotateTabs ? itemH : styles.widthAutoDivide ? divide : styles.itemStyle.width > 0 ? styles.itemStyle.width : natural
    const cross = rotateTabs ? natural : itemH
    return { main: Math.max(12, main), cross: Math.max(12, cross), showClose }
  })

  const tabsTotal = tabSizes.reduce((sum, s) => sum + s.main, 0) + totalGap
  const headerH = Math.max(...tabSizes.map((s) => s.cross), itemH)
  const headerY = isBottom ? contentRect.y + contentRect.height - headerH : contentRect.y
  const maxScroll = Math.max(0, tabsTotal - availableMain)
  const effectiveScroll = Math.min(scrollOffset, maxScroll)
  const offsetLeading = styles.headAndTailOccupyGap ? gap : 0
  let alignedStart = 0
  if (verticalPos) {
    alignedStart =
      styles.vAlign === 'middle' ? (availableMain - tabsTotal) / 2 : styles.vAlign === 'bottom' ? availableMain - tabsTotal : 0
  } else {
    alignedStart =
      styles.align === 'center' ? (availableMain - tabsTotal) / 2 : styles.align === 'right' ? availableMain - tabsTotal : 0
  }
  if (verticalPos) {
    const baseY = contentRect.y + Math.max(0, alignedStart) - effectiveScroll
    let cursor = baseY + offsetLeading
    const x = isRight ? contentRect.x + contentRect.width - Math.max(8, Math.min(contentRect.width * 0.45, Math.max(...tabSizes.map((s) => s.main)))) : contentRect.x
    const maxWidth = Math.min(contentRect.width, Math.max(32, contentRect.width * 0.45))
    const startX = isRight ? contentRect.x + contentRect.width - maxWidth : x
    const rendered = displayTabs.map((label, idx) => {
      const size = tabSizes[idx]!
      const tabW = rotateTabs ? size.cross : Math.min(maxWidth, Math.max(24, size.main))
      const tabH = rotateTabs ? Math.min(maxWidth, Math.max(24, size.main)) : size.cross
      const y = cursor
      cursor += size.main + gap
      if (y + tabH < contentRect.y || y > contentRect.y + contentRect.height) return null
      return { label, idx, x: startX, y, tabW, tabH, size }
    })
    if (styles.switchPageButtonStyle.visible) {
      // vertical page buttons drawn near content edge
    }
    return renderTabs(rendered, startX, contentRect.y, maxWidth, true)
  }

  const startX = contentRect.x + Math.max(0, alignedStart) - effectiveScroll + offsetLeading
  let cursorX = startX
  const rendered = displayTabs.map((label, idx) => {
    const size = tabSizes[idx]!
    const x = cursorX
    cursorX += size.main + gap
    const tabW = Math.min(size.main, Math.max(12, contentRect.width - (x - contentRect.x)))
    if (x + tabW < contentRect.x - 1 || x > contentRect.x + contentRect.width + 1) return null
    const tabY =
      headerY +
      (styles.vAlign === 'middle'
        ? (headerH - itemH) / 2
        : styles.vAlign === 'bottom'
          ? headerH - itemH
          : 0)
    return { label, idx, x, y: tabY, tabW, tabH: itemH, size }
  })

  function renderTabs(
    items: Array<{ label: string; idx: number; x: number; y: number; tabW: number; tabH: number; size: { main: number; cross: number; showClose: boolean } } | null>,
    tabsX: number,
    tabsY: number,
    tabsWidth: number,
    verticalMode: boolean,
  ) {
    const headerRect = verticalMode
      ? { x: tabsX, y: tabsY, width: tabsWidth, height: contentRect.height }
      : { x: contentRect.x, y: headerY, width: contentRect.width, height: headerH }
    const bottomLineY = isBottom ? headerY : verticalMode ? tabsY + contentRect.height : headerY + headerH
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={containerRadius}
          fill={effectiveFill || '#ffffff'}
          stroke={effectiveStroke || '#ffffff'}
          strokeWidth={Math.max(0, effectiveStrokeWidth ?? 0)}
          {...shapeShadowProps}
        />
        <Rect
          x={contentRect.x}
          y={contentRect.y}
          width={contentRect.width}
          height={contentRect.height}
          cornerRadius={tabBgRadius}
          fill={tabBg}
          stroke={effectiveStroke || '#ffffff'}
          strokeWidth={Math.max(0, effectiveStrokeWidth ?? 0)}
          listening={false}
        />
        {items.map((tab) => {
          if (!tab) return null
          const { label, idx, x, y, tabW, tabH, size } = tab
          const active = idx === activeIdx
          const hover = hoveredIdx === idx
          const baseState = isDisabled
            ? styles.disabledStyle
            : active
              ? styles.selectStyle
              : hover
                ? styles.hoverStyle
                : null
          const hookCtx = {
            rect: { x, y, width: tabW, height: tabH },
            data: { name: label, label },
            index: idx,
            active,
            hover,
            width: w,
            height: h,
          }
          let state = applyHookPatch(baseState, evalStyleHook(styles.itemStyle.draw, hookCtx, label))
          state = applyHookPatch(state, evalStyleHook(baseState?.drawItem, hookCtx, label))
          const bg = state?.itemBackground || styles.itemStyle.background
          const bgImage = state?.itemBackgroundImage || styles.itemStyle.backgroundImage
          const labelColor = state?.labelColor || styles.labelStyle.color
          const iconColor = state?.iconBlendColor || styles.iconStyle.blendColor || labelColor
          const lineW = Math.max(0, state?.itemStateLineWidth ?? 0)
          const lineColor = state?.itemStateLineColor || labelColor
          const lineOver = Math.max(0, state?.itemStateLineOverSize ?? 0)
          const showClose = size.showClose
          const skewX = styles.isContentSkew || styles.skewAutoFill ? styles.hSkewAngle : 0
          const skewY = styles.isContentSkew || styles.skewAutoFill ? styles.vSkewAngle : 0
          const contentPadL = styles.itemStyle.leftGap
          const contentPadR = styles.itemStyle.rightGap
          const iconW = styles.iconStyle.icon ? styles.iconStyle.width : 0
          const badgeW = styles.badgeStyle.icon ? styles.badgeStyle.width : 0
          const closeW = showClose ? styles.closeIconStyle.width + styles.closeIconStyle.rightGap : 0
          const textX = contentPadL + (iconW ? iconW + styles.iconLabelGap : 0)
          const textW = Math.max(8, tabW - textX - contentPadR - closeW)
          const fontStyle = font.fontStyle
          return (
            <Group
              key={`${label}-${idx}`}
              x={x}
              y={y}
              skewX={skewX}
              skewY={skewY}
              draggable={mode === 'preview' && styles.draggable && !isDisabled}
              onDragStart={() => {
                setDragIdx(idx)
                setDragTarget(idx)
              }}
              onDragMove={(e) => {
                const nodePos = e.target.position()
                const target = verticalMode
                  ? Math.max(0, Math.min(displayTabs.length - 1, Math.round((nodePos.y - (tabsY + offsetLeading - effectiveScroll)) / Math.max(1, itemH + gap))))
                  : Math.max(0, Math.min(displayTabs.length - 1, Math.round((nodePos.x - (tabsX + offsetLeading - effectiveScroll)) / Math.max(1, size.main + gap))))
                setDragTarget(target)
              }}
              onDragEnd={(e) => {
                const target = dragTarget ?? idx
                e.target.position({ x, y })
                if (target !== idx) {
                  const nextItems = [...displayTabs]
                  const [moved] = nextItems.splice(idx, 1)
                  if (moved !== undefined) nextItems.splice(target, 0, moved)
                  updateNode?.({
                    widgetConfig: { ...wc, items: nextItems },
                    selectedOption: moved === node.selectedOption ? nextItems[target] ?? '' : node.selectedOption,
                  })
                }
                setDragIdx(null)
                setDragTarget(null)
              }}
              onMouseEnter={(e) => {
                setHoveredIdx(idx)
                if (!isDisabled && (state?.cursor || baseState?.cursor)) applyCursor(e, true)
              }}
              onMouseLeave={(e) => {
                setHoveredIdx(null)
                applyCursor(e, false)
              }}
              onClick={(e) => {
                e.cancelBubble = true
                if (mode === 'preview' && !isDisabled) {
                  setActiveIdx(idx)
                  fireEvent('clickData', label, idx)
                }
              }}
            >
              <Rect width={tabW} height={tabH} cornerRadius={itemRadius} fill={bg} listening />
              <BackgroundImage src={bgImage} width={tabW} height={tabH} cornerRadius={itemRadius} />
              {lineW > 0 ? (
                <Line
                  points={
                    state?.itemStateLineFull
                      ? [0, 0, tabW, 0, tabW, tabH, 0, tabH, 0, 0]
                      : verticalMode
                        ? [0, 0, 0, tabH]
                        : [0, tabH, tabW, tabH]
                  }
                  stroke={lineColor}
                  strokeWidth={lineW}
                  x={state?.itemStateLineFull ? -lineOver : 0}
                  y={state?.itemStateLineFull ? -lineOver : 0}
                  listening={false}
                />
              ) : null}
              {iconW > 0 ? (
                <Group x={contentPadL} y={Math.max(0, (tabH - styles.iconStyle.height) / 2)}>
                  <TabGlyph
                    value={styles.iconStyle.icon}
                    fallback="•"
                    width={iconW}
                    height={styles.iconStyle.height}
                    color={iconColor}
                  />
                </Group>
              ) : null}
              {styles.labelStyle.visible ? (
                <Text
                  x={textX}
                  y={0}
                  width={textW}
                  height={tabH}
                  align="center"
                  verticalAlign="middle"
                  text={label}
                  fill={labelColor}
                  fontFamily={font.fontFamily}
                  fontSize={font.fontSize}
                  fontStyle={fontStyle}
                  lineHeight={font.lineHeight}
                  ellipsis
                  wrap="none"
                />
              ) : null}
              {badgeW > 0 ? (
                <Group
                  x={tabW - contentPadR - closeW - badgeW - styles.badgeStyle.rightGap}
                  y={styles.badgeStyle.topGap}
                >
                  <TabGlyph
                    value={styles.badgeStyle.icon}
                    fallback="•"
                    width={badgeW}
                    height={styles.badgeStyle.height}
                    color={labelColor}
                  />
                </Group>
              ) : null}
              {showClose ? (
                <Group
                  x={tabW - styles.closeIconStyle.rightGap - styles.closeIconStyle.width}
                  y={Math.max(0, (tabH - styles.closeIconStyle.height) / 2 + styles.closeIconStyle.topGap)}
                  onClick={(e) => {
                    e.cancelBubble = true
                    if (mode === 'preview' && styles.autoClose && !isDisabled) {
                      fireEvent('closeData', label, idx)
                    }
                  }}
                >
                  <TabGlyph
                    value={styles.closeIconStyle.icon}
                    fallback="×"
                    width={styles.closeIconStyle.width}
                    height={styles.closeIconStyle.height}
                    color={labelColor}
                  />
                </Group>
              ) : null}
            </Group>
          )
        })}

        {/* split lines */}
        {items.map((tab, i) => {
          if (!tab || i >= displayTabs.length - 1) return null
          const sw = Math.max(0, styles.splitLineStyle.width)
          if (sw <= 0) return null
          const sh = styles.splitLineStyle.height > 0 ? styles.splitLineStyle.height : tab.tabH
          const cx = tab.x + tab.tabW + gap / 2
          const cy = tab.y + tab.tabH / 2
          return (
            <Line
              key={`split-${i}`}
              points={[cx, cy - sh / 2, cx, cy + sh / 2]}
              stroke={styles.splitLineStyle.color}
              strokeWidth={sw}
              listening={false}
            />
          )
        })}

        {/* bottom line */}
        {styles.bottomLineStyle.width > 0 ? (
          verticalMode ? (
            <Line
              points={[isRight ? tabsX : tabsX + tabsWidth, tabsY, isRight ? tabsX : tabsX + tabsWidth, tabsY + contentRect.height]}
              stroke={styles.bottomLineStyle.color}
              strokeWidth={styles.bottomLineStyle.width}
              listening={false}
            />
          ) : (
            <Line
              points={[headerRect.x, bottomLineY, headerRect.x + headerRect.width, bottomLineY]}
              stroke={styles.bottomLineStyle.color}
              strokeWidth={styles.bottomLineStyle.width}
              listening={false}
            />
          )
        ) : null}

        {/* drag marker */}
        {dragIdx !== null && dragTarget !== null ? (
          <Line
            points={
              verticalMode
                ? [tabsX, tabsY + offsetLeading - effectiveScroll + dragTarget * Math.max(1, itemH + gap), tabsX + tabsWidth, tabsY + offsetLeading - effectiveScroll + dragTarget * Math.max(1, itemH + gap)]
                : [tabsX + offsetLeading - effectiveScroll + dragTarget * Math.max(1, (tabSizes[0]?.main ?? 40) + gap), tabsY, tabsX + offsetLeading - effectiveScroll + dragTarget * Math.max(1, (tabSizes[0]?.main ?? 40) + gap), tabsY + headerH]
            }
            stroke={styles.dragLineColor}
            strokeWidth={Math.max(1, styles.dragLineWidth)}
            listening={false}
          />
        ) : null}

        {/* scrollbar */}
        {maxScroll > 0 && styles.scrollbarStyle.scrollable && (!styles.scrollbarStyle.autoHideScrollbar || hoverBox) ? (() => {
          const trackW = styles.scrollbarStyle.scrollbarWidth
          const gapScroll = styles.scrollbarStyle.scrollbarGap
          const ratio = availableMain / Math.max(1, tabsTotal)
          const thumbLen = Math.max(16, availableMain * ratio)
          const thumbStart = effectiveScroll / Math.max(1, maxScroll) * Math.max(1, availableMain - thumbLen)
          if (verticalMode) {
            const sx = isRight ? contentRect.x + contentRect.width + gapScroll : contentRect.x - gapScroll - trackW
            return (
              <Group listening={false}>
                <Rect x={sx} y={contentRect.y} width={trackW} height={contentRect.height} fill={styles.scrollbarStyle.trackStyle.color || "rgba(0,0,0,0.08)"} cornerRadius={styles.scrollbarStyle.trackStyle.cornerRadius || trackW / 2} />
                <Rect x={sx} y={contentRect.y + thumbStart} width={trackW} height={thumbLen} fill={styles.scrollbarStyle.scrollbarColor} cornerRadius={trackW / 2} />
              </Group>
            )
          }
          const sy = isBottom ? contentRect.y - gapScroll - trackW : isBottom ? contentRect.y + contentRect.height + gapScroll : headerY + headerH + gapScroll
          return (
            <Group listening={false}>
              <Rect x={contentRect.x} y={sy} width={contentRect.width} height={trackW} fill={styles.scrollbarStyle.trackStyle.color || "rgba(0,0,0,0.08)"} cornerRadius={styles.scrollbarStyle.trackStyle.cornerRadius || tabWRadius(trackW)} />
              <Rect x={contentRect.x + thumbStart} y={sy} width={thumbLen} height={trackW} fill={styles.scrollbarStyle.scrollbarColor} cornerRadius={tabWRadius(trackW)} />
            </Group>
          )
        })() : null}

        {/* page switch buttons */}
        {styles.switchPageButtonStyle.visible ? (() => {
          const sw = styles.switchPageButtonStyle.width
          const sh = styles.switchPageButtonStyle.height
          const btnGap = styles.switchPageButtonStyle.gap
          const prevX = contentRect.x + btnGap
          const nextX = contentRect.x + contentRect.width - sw - btnGap
          const by = isBottom ? contentRect.y + contentRect.height - sh - btnGap : contentRect.y + btnGap
          const prev = () => {
            const next = (activeIdx - 1 + displayTabs.length) % displayTabs.length
            setActiveIdx(next)
            if (mode === 'preview') fireEvent('clickData', displayTabs[next] ?? '', next)
          }
          const next = () => {
            const nextIdx = (activeIdx + 1) % displayTabs.length
            setActiveIdx(nextIdx)
            if (mode === 'preview') fireEvent('clickData', displayTabs[nextIdx] ?? '', nextIdx)
          }
          return (
            <Group>
              <Group x={prevX} y={by} onClick={prev}>
                <Rect width={sw} height={sh} fill="rgba(0,0,0,0.001)" />
                <TabGlyph value={styles.switchPageButtonStyle.prePageIcon} fallback="‹" width={sw} height={sh} color={styles.labelStyle.color} />
              </Group>
              <Group x={nextX} y={by} onClick={next}>
                <Rect width={sw} height={sh} fill="rgba(0,0,0,0.001)" />
                <TabGlyph value={styles.switchPageButtonStyle.nextPageIcon} fallback="›" width={sw} height={sh} color={styles.labelStyle.color} />
              </Group>
            </Group>
          )
        })() : null}

        {/* tooltip */}
        {styles.labelStyle.visible && wc.tabBoxToolTipEnabled && hoveredIdx !== null && displayTabs[hoveredIdx] ? (() => {
          const label = displayTabs[hoveredIdx]!
          let tip = styles.labelStyle.visible ? '提示' : ''
          const formatter = (wc.tabBoxToolTipFormatter ?? '').trim()
          if (formatter) tip = formatter.replace(/\{name\}/g, label).replace(/\{label\}/g, label)
          const getter = (wc.tabBoxGetToolTipFormatter ?? '').trim()
          if (getter) {
            try {
              const fn = new Function('data', 'label', `return (${getter});`) as (d: unknown, l: string) => unknown
              const res = fn({ name: label, label }, label)
              if (typeof res === 'function') {
                const v = (res as (d: unknown) => unknown)({ name: label, label })
                if (v !== undefined && v !== null) tip = String(v)
              } else if (res !== undefined && res !== null) tip = String(res)
            } catch {
              // ignore bad user function
            }
          }
          if (!tip) return null
          const tipW = Math.max(28, Math.min(contentRect.width, tip.length * 9 + 12))
          const tipH = 20
          const tipX = contentRect.x + (contentRect.width - tipW) / 2
          const tipY = contentRect.y + contentRect.height - tipH - 2
          return (
            <Group listening={false}>
              <Rect x={tipX} y={tipY} width={tipW} height={tipH} cornerRadius={4} fill="rgba(7,11,20,0.88)" />
              <Text x={tipX + 6} y={tipY} width={tipW - 12} height={tipH} verticalAlign="middle" text={tip} fill="#e2e8f0" fontSize={11} ellipsis wrap="none" />
            </Group>
          )
        })() : null}
      </Group>
    )
  }

  return (
    <Group
      onMouseEnter={() => setHoverBox(true)}
      onMouseLeave={() => setHoverBox(false)}
      onWheel={(e) => {
        if (!styles.scrollbarStyle.scrollable || maxScroll <= 0) return
        e.evt.preventDefault()
        const delta = e.evt.deltaY !== 0 ? e.evt.deltaY : e.evt.deltaX
        const next = Math.max(0, Math.min(maxScroll, scrollOffset + delta * Math.max(0.1, styles.scrollbarStyle.scrollSpeed)))
        setScrollOffset(next)
      }}
    >
      {renderTabs(rendered, contentRect.x, headerY, contentRect.width, false)}
    </Group>
  )
}

function tabWRadius(w: number): number {
  return w / 2
}

export const tabBoxWidget: WidgetDefinition = {
  type: 'tab-box',
  label: 'Tab 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 420, height: 200 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="3" y="9.5" width="22" height="13.5" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4 9.5V6.8C4 6 4.6 5.5 5.3 5.5h5.4c.7 0 1.3.5 1.3 1.3v2.7Z" fill="currentColor" fillOpacity="0.85" />
      <path d="M13 9.5V7c0-.7.5-1.2 1.2-1.2h4.6c.7 0 1.2.5 1.2 1.2v2.5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1" />
      <path d="M21 9.5V7.2c0-.6.4-1 1-1h2c.6 0 1 .4 1 1v2.3Z" fill="currentColor" fillOpacity="0.16" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <TabBoxCanvas {...ctx} />,
}
