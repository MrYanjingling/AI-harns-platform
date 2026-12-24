import type Konva from 'konva'
import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function toNumberPair(value: unknown, fallback: [number, number]): [number, number] {
  if (Array.isArray(value)) {
    return [Number(value[0]) || 0, Number(value[1]) || 0]
  }
  return fallback
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}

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

function SplitIconGlyph(props: { icon: string; width: number; height: number; color: string }) {
  const raw = props.icon.trim()
  if (isImageUrl(raw)) return <SplitIconImage src={raw} width={props.width} height={props.height} />
  const key = raw.replace(/^drawing\./i, '').toLowerCase()
  const halfW = props.width / 2
  const halfH = props.height / 2
  if (key === 'triangletransparent' || key === 'triangle') {
    return (
      <Line
        points={[-halfW, -halfH, halfW, 0, -halfW, halfH]}
        closed
        fill={props.color}
        listening={false}
      />
    )
  }
  const glyph =
    key === 'clear' || key === 'close'
      ? '×'
      : key === 'star'
        ? '★'
        : key === 'circle'
          ? '●'
          : raw && !raw.startsWith('drawing.')
            ? raw
            : '▶'
  return (
    <Text
      x={-halfW}
      y={-halfH}
      width={props.width}
      height={props.height}
      text={glyph}
      align="center"
      verticalAlign="middle"
      fill={props.color}
      fontSize={Math.max(6, Math.min(props.width, props.height) * 0.9)}
      fontStyle="bold"
      listening={false}
    />
  )
}

function SplitIconImage(props: { src: string; width: number; height: number }) {
  const img = useHtmlImage(props.src)
  if (!img) return null
  return (
    <KonvaImage
      image={img}
      x={-props.width / 2}
      y={-props.height / 2}
      width={props.width}
      height={props.height}
      listening={false}
    />
  )
}

function SplitBoxCanvas(ctx: WidgetCanvasContext) {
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
    canvasScale = 1,
  } = ctx
  const wc = node.widgetConfig ?? {}
  const layoutVertical = wc.layoutVertical === true || wc.splitOrientation === 'vertical'
  const splitterVisible = (typeof wc.layoutSplitterVisible === 'boolean' ? wc.layoutSplitterVisible : wc.splitterVisible) ?? true
  const splitterSizeRaw = wc.layoutSplitterSize ?? wc.splitterSize ?? 8
  const splitterSize = splitterVisible
    ? Math.max(1, Math.min(40, typeof splitterSizeRaw === 'number' ? splitterSizeRaw : Number(splitterSizeRaw[0]) || 8))
    : 0
  const splitterColor =
    (typeof wc.splitterColor === 'string' ? wc.splitterColor : undefined) ?? wc.splitLineColor ?? 'rgb(43,156,242)'
  const iconVisible = ((typeof wc.iconVisible === 'boolean' ? wc.iconVisible : wc.splitterIconVisible) ?? true) && splitterVisible
  const iconW = Math.max(2, Math.min(64, typeof wc.iconWidth === 'number' ? wc.iconWidth : wc.splitterIconW ?? 8))
  const iconH = Math.max(2, Math.min(64, typeof wc.iconHeight === 'number' ? wc.iconHeight : wc.splitterIconH ?? 8))
  const iconGap = Math.max(0, wc.iconGap ?? 40)
  const resizable = (typeof wc.splitterResizable === 'boolean' ? wc.splitterResizable : undefined) ?? true
  const icon = (wc.icon ?? '').trim() || 'drawing.triangleTransparent'
  const emptyBg = wc.regionEmptyBackground ?? wc.regionEmptyBg ?? 'rgba(43,156,242,0.2)'
  const cr = Math.max(0, node.cornerRadius ?? 0)
  const strokeW = Math.max(0, effectiveStrokeWidth ?? 0)

  const total = layoutVertical ? Math.max(1, h) : Math.max(1, w)
  const areaWidth = Math.max(1, w)
  const areaHeight = Math.max(1, h)
  const posType = wc.layoutPositionType ?? 'percentage'
  const posRaw =
    typeof wc.layoutPosition === 'number' ? wc.layoutPosition : (wc.splitPosition ?? 50) / 100
  let ratio = 0.5
  if (posType === 'percentage') {
    ratio = Math.max(0, Math.min(1, posRaw))
  } else {
    const px = Math.max(0, posRaw)
    ratio = posType === 'absoluteFirst' ? px / total : (total - px) / total
    ratio = Math.max(0, Math.min(1, ratio))
  }
  const minArr = layoutVertical ? toNumberPair(wc.attachMinHeight, [0, 0]) : toNumberPair(wc.attachMinWidth, [0, 0])
  const minFirst = Math.max(0, minArr[0] + splitterSize / 2) / total
  const minSecond = Math.max(0, minArr[1] + splitterSize / 2) / total
  const maxRatio = Math.max(minFirst, 1 - minSecond)
  ratio = Math.max(minFirst, Math.min(maxRatio, ratio))

  const firstW = layoutVertical ? areaWidth : Math.max(0, areaWidth * ratio - splitterSize / 2)
  const firstH = layoutVertical ? Math.max(0, areaHeight * ratio - splitterSize / 2) : areaHeight
  const secondX = layoutVertical ? 0 : areaWidth * ratio + splitterSize / 2
  const secondY = layoutVertical ? areaHeight * ratio + splitterSize / 2 : 0
  const secondW = layoutVertical ? areaWidth : Math.max(0, areaWidth * (1 - ratio) - splitterSize / 2)
  const secondH = layoutVertical ? Math.max(0, areaHeight * (1 - ratio) - splitterSize / 2) : areaHeight
  const splitterX = layoutVertical ? 0 : areaWidth * ratio - splitterSize / 2
  const splitterY = layoutVertical ? areaHeight * ratio - splitterSize / 2 : 0
  const splitterW = layoutVertical ? areaWidth : splitterSize
  const splitterH = layoutVertical ? splitterSize : areaHeight

  const updatePositionFromRatio = (nextRatio: number) => {
    const clamped = Math.max(minFirst, Math.min(maxRatio, nextRatio))
    let nextPos: number
    if (posType === 'absoluteFirst') nextPos = clamped * total
    else if (posType === 'absoluteSecond') nextPos = (1 - clamped) * total
    else nextPos = clamped
    updateNode?.({
      widgetConfig: {
        ...wc,
        layoutPosition: Math.round(nextPos * 10000) / 10000,
      },
    })
  }

  const startDrag = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!resizable || mode !== 'preview') return
    e.evt.preventDefault()
    e.cancelBubble = true
    const startClientX = e.evt.clientX
    const startClientY = e.evt.clientY
    const startRatio = ratio
    const scale = Math.max(0.05, canvasScale || 1)
    const onMove = (ev: MouseEvent) => {
      const deltaLocal = layoutVertical ? (ev.clientY - startClientY) / scale : (ev.clientX - startClientX) / scale
      updatePositionFromRatio(startRatio + deltaLocal / total)
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const toggleSide = (side: 'first' | 'second') => {
    if (mode !== 'preview') return
    updatePositionFromRatio(side === 'first' ? minFirst : maxRatio)
  }

  const iconCenterFirst = layoutVertical
    ? { x: w / 2 - iconW - iconGap / 2, y: h * ratio - iconH / 2 }
    : { x: w * ratio - iconW / 2, y: h / 2 - iconH - iconGap / 2 }
  const iconCenterSecond = layoutVertical
    ? { x: w / 2 + iconGap / 2, y: h * ratio - iconH / 2 }
    : { x: w * ratio - iconW / 2, y: h / 2 + iconGap / 2 }
  const iconRotationFirst = layoutVertical ? 0 : 1.5 * Math.PI
  const iconRotationSecond = layoutVertical ? Math.PI : Math.PI / 2

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={cr}
        fill={effectiveFill || 'transparent'}
        stroke={effectiveStroke || '#ffffff'}
        strokeWidth={strokeW}
        {...shapeShadowProps}
      />
      {emptyBg ? (
        <>
          <Rect
            x={0}
            y={0}
            width={firstW}
            height={firstH}
            fill={emptyBg}
            listening={false}
          />
          <Rect
            x={secondX}
            y={secondY}
            width={secondW}
            height={secondH}
            fill={emptyBg}
            listening={false}
          />
        </>
      ) : null}
      {splitterVisible ? (
        <Group>
          <Rect
            x={splitterX}
            y={splitterY}
            width={splitterW}
            height={splitterH}
            fill={splitterColor}
            listening={resizable && mode === 'preview'}
            onMouseDown={(e) => {
              if (resizable && mode === 'preview') startDrag(e)
            }}
          />
          {iconVisible ? (
            <>
              <Group
                x={iconCenterFirst.x + iconW / 2}
                y={iconCenterFirst.y + iconH / 2}
                rotation={iconRotationFirst}
                opacity={resizable ? 1 : 0.55}
                onClick={(e) => {
                  e.cancelBubble = true
                  toggleSide('first')
                }}
              >
                <Rect width={iconW} height={iconH} x={-iconW / 2} y={-iconH / 2} fill="rgba(0,0,0,0.001)" />
                <SplitIconGlyph icon={icon} width={iconW} height={iconH} color="#e2e8f0" />
              </Group>
              <Group
                x={iconCenterSecond.x + iconW / 2}
                y={iconCenterSecond.y + iconH / 2}
                rotation={iconRotationSecond}
                opacity={resizable ? 1 : 0.55}
                onClick={(e) => {
                  e.cancelBubble = true
                  toggleSide('second')
                }}
              >
                <Rect width={iconW} height={iconH} x={-iconW / 2} y={-iconH / 2} fill="rgba(0,0,0,0.001)" />
                <SplitIconGlyph icon={icon} width={iconW} height={iconH} color="#e2e8f0" />
              </Group>
            </>
          ) : null}
        </Group>
      ) : null}
    </Group>
  )
}

export const splitBoxWidget: WidgetDefinition = {
  type: 'split-box',
  label: 'Split 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 180 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3"
        y="4.5"
        width="22"
        height="19"
        rx="2"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="5" y="6.5" width="7.2" height="15" rx="1" fill="currentColor" fillOpacity="0.22" />
      <rect x="15.8" y="6.5" width="7.2" height="15" rx="1" fill="currentColor" fillOpacity="0.22" />
      <line x1="14" y1="5" x2="14" y2="23" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="14" cy="11.5" r="0.9" fill="currentColor" />
      <circle cx="14" cy="14" r="0.9" fill="currentColor" />
      <circle cx="14" cy="16.5" r="0.9" fill="currentColor" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <SplitBoxCanvas {...ctx} />,
}
