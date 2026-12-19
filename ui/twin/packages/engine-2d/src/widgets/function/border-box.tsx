import type Konva from 'konva'
import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect } from 'react-konva'

import { isGradientPaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import { buildBorderSection, resolveBorderDash } from '../helpers'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

interface BorderRect {
  x: number
  y: number
  width: number
  height: number
}

const DEFAULT_SPLITTER_COLOR = 'rgb(43,156,242)'
const DEFAULT_EMPTY_BACKGROUND = 'rgba(43,156,242,0.2)'

function toBoolList(value: unknown, fallback: boolean[]): boolean[] {
  if (Array.isArray(value)) {
    return [0, 1, 2, 3].map((i) => (value[i] === undefined ? fallback[i]! : Boolean(value[i])))
  }
  if (typeof value === 'boolean') return [value, value, value, value]
  return fallback
}

function toNumberList(value: unknown, fallback: number[]): number[] {
  if (Array.isArray(value)) {
    return [0, 1, 2, 3].map((i) => {
      const n = Number(value[i])
      return Number.isFinite(n) ? Math.max(0, n) : fallback[i]!
    })
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [Math.max(0, value), Math.max(0, value), Math.max(0, value), Math.max(0, value)]
  return fallback
}

function toColorList(value: unknown, fallback: string): string[] {
  if (Array.isArray(value)) {
    return [0, 1, 2, 3].map((i) => (typeof value[i] === 'string' && value[i] ? (value[i] as string) : fallback))
  }
  if (typeof value === 'string' && value) return [value, value, value, value]
  return [fallback, fallback, fallback, fallback]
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

function BorderSplitterIcon({
  image,
  width,
  height,
}: {
  image: HTMLImageElement | null
  width: number
  height: number
}) {
  if (image) {
    return (
      <KonvaImage
        image={image}
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        listening={false}
      />
    )
  }
  const halfW = width / 2
  const halfH = height / 2
  return (
    <Line
      points={[-halfW, -halfH, halfW, 0, -halfW, halfH]}
      closed
      fill="#e2e8f0"
      listening={false}
    />
  )
}

function BorderBoxCanvas(ctx: WidgetCanvasContext) {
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
  const { dash: borderDash, dashOffset: borderDashOffset } = resolveBorderDash(node)
  const cornerRadius = Math.max(0, node.cornerRadius ?? 0)
  const borderWidth = Math.max(0, effectiveStrokeWidth)

  const leftVis = wc.layoutLeftVisible ?? wc.borderLeftVisible ?? true
  const rightVis = wc.layoutRightVisible ?? wc.borderRightVisible ?? true
  const topVis = wc.layoutTopVisible ?? wc.borderTopVisible ?? true
  const bottomVis = wc.layoutBottomVisible ?? wc.borderBottomVisible ?? true
  const leftW = Math.max(0, Number(wc.layoutLeftWidth ?? wc.borderLeftWidth ?? 150) || 0)
  const rightW = Math.max(0, Number(wc.layoutRightWidth ?? wc.borderRightWidth ?? 150) || 0)
  const topH = Math.max(0, Number(wc.layoutTopHeight ?? wc.borderTopHeight ?? 150) || 0)
  const bottomH = Math.max(0, Number(wc.layoutBottomHeight ?? wc.borderBottomHeight ?? 150) || 0)

  const splitterVis = toBoolList(wc.layoutSplitterVisible ?? wc.splitterVisible, [true, true, true, true])
  const splitterSize = toNumberList(wc.layoutSplitterSize ?? wc.splitterSize, [8, 8, 8, 8])
  const splitterColor = toColorList(wc.splitterColor ?? wc.splitLineColor, DEFAULT_SPLITTER_COLOR)
  const splitterResizable = toBoolList(wc.splitterResizable, [true, true, true, true])
  const iconVis = toBoolList(wc.iconVisible ?? wc.splitterIconVisible, [true, true, true, true])
  const iconW = toNumberList(wc.iconWidth ?? wc.splitterIconW, [8, 8, 8, 8])
  const iconH = toNumberList(wc.iconHeight ?? wc.splitterIconH, [8, 8, 8, 8])
  const rawIcon = typeof wc.icon === 'string' ? wc.icon.trim() : ''
  const iconImage = useHtmlImage(isImageUrl(rawIcon) ? rawIcon : undefined)

  const effectiveSplitters = {
    top: splitterVis[0] && topVis ? splitterSize[0]! : 0,
    right: splitterVis[1] && rightVis ? splitterSize[1]! : 0,
    bottom: splitterVis[2] && bottomVis ? splitterSize[2]! : 0,
    left: splitterVis[3] && leftVis ? splitterSize[3]! : 0,
  }

  let lw = leftW
  let rw = rightW
  let th = topH
  let bh = bottomH

  const horizontalDeco = (leftVis ? effectiveSplitters.left : 0) + (rightVis ? effectiveSplitters.right : 0)
  if (leftVis || rightVis) {
    const remain = w - horizontalDeco - (leftVis ? lw : 0) - (rightVis ? rw : 0)
    if (remain <= 0) {
      const sum = (leftVis ? lw : 0) + (rightVis ? rw : 0)
      if (sum > 0) {
        const scale = Math.max(0, (w - horizontalDeco) / sum)
        if (leftVis) lw *= scale
        if (rightVis) rw *= scale
      } else if (w - horizontalDeco <= 0) {
        lw = 0
        rw = 0
      }
    }
  }

  const verticalDeco = (topVis ? effectiveSplitters.top : 0) + (bottomVis ? effectiveSplitters.bottom : 0)
  if (topVis || bottomVis) {
    const remain = h - verticalDeco - (topVis ? th : 0) - (bottomVis ? bh : 0)
    if (remain <= 0) {
      const sum = (topVis ? th : 0) + (bottomVis ? bh : 0)
      if (sum > 0) {
        const scale = Math.max(0, (h - verticalDeco) / sum)
        if (topVis) th *= scale
        if (bottomVis) bh *= scale
      } else if (h - verticalDeco <= 0) {
        th = 0
        bh = 0
      }
    }
  }

  const topRect: BorderRect | null = topVis ? { x: 0, y: 0, width: w, height: th } : null
  const bottomRect: BorderRect | null = bottomVis ? { x: 0, y: h - bh, width: w, height: bh } : null
  const leftRect: BorderRect | null = leftVis
    ? {
        x: 0,
        y: topVis ? th + effectiveSplitters.top : 0,
        width: lw,
        height: Math.max(
          0,
          h - (topVis ? th + effectiveSplitters.top : 0) - (bottomVis ? bh + effectiveSplitters.bottom : 0),
        ),
      }
    : null
  const rightRect: BorderRect | null = rightVis
    ? {
        x: w - rw,
        y: topVis ? th + effectiveSplitters.top : 0,
        width: rw,
        height: Math.max(
          0,
          h - (topVis ? th + effectiveSplitters.top : 0) - (bottomVis ? bh + effectiveSplitters.bottom : 0),
        ),
      }
    : null
  const centerRect: BorderRect = {
    x: leftVis ? lw + effectiveSplitters.left : 0,
    y: topVis ? th + effectiveSplitters.top : 0,
    width: Math.max(
      0,
      w - (leftVis ? lw + effectiveSplitters.left : 0) - (rightVis ? rw + effectiveSplitters.right : 0),
    ),
    height: Math.max(
      0,
      h - (topVis ? th + effectiveSplitters.top : 0) - (bottomVis ? bh + effectiveSplitters.bottom : 0),
    ),
  }

  const splitterRects: Array<BorderRect | null> = [
    topRect && effectiveSplitters.top > 0
      ? { x: topRect.x, y: topRect.y + topRect.height, width: w, height: effectiveSplitters.top }
      : null,
    rightRect && effectiveSplitters.right > 0
      ? { x: rightRect.x - effectiveSplitters.right, y: rightRect.y, width: effectiveSplitters.right, height: rightRect.height }
      : null,
    bottomRect && effectiveSplitters.bottom > 0
      ? { x: bottomRect.x, y: bottomRect.y - effectiveSplitters.bottom, width: w, height: effectiveSplitters.bottom }
      : null,
    leftRect && effectiveSplitters.left > 0
      ? { x: leftRect.x + leftRect.width, y: leftRect.y, width: effectiveSplitters.left, height: leftRect.height }
      : null,
  ]

  const backgroundRaw = node.fill ?? ''
  const backgroundSource = isGradientPaint(backgroundRaw)
    ? backgroundRaw
    : backgroundRaw && backgroundRaw !== 'transparent' && backgroundRaw !== 'none'
      ? effectiveFill || backgroundRaw
      : 'transparent'
  const backgroundProps = paintToKonvaProps(backgroundSource, 0, 0, w, h, 'transparent')
  const emptyBackground = wc.regionEmptyBackground ?? wc.regionEmptyBg ?? DEFAULT_EMPTY_BACKGROUND

  const startResize = (index: number, e: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview' || splitterResizable[index] === false) return
    e.evt.preventDefault()
    e.cancelBubble = true
    const startValue = [topH, rightW, bottomH, leftW][index]!
    const startX = e.evt.clientX
    const startY = e.evt.clientY
    const scale = Math.max(0.05, canvasScale || 1)
    const keys = ['layoutTopHeight', 'layoutRightWidth', 'layoutBottomHeight', 'layoutLeftWidth'] as const
    const max =
      index === 0
        ? Math.max(0, h - effectiveSplitters.top - effectiveSplitters.bottom - (bottomVis ? bottomH : 0))
        : index === 2
          ? Math.max(0, h - (topVis ? topH : 0) - effectiveSplitters.top - effectiveSplitters.bottom)
          : index === 1
            ? Math.max(0, w - (leftVis ? leftW : 0) - effectiveSplitters.left - effectiveSplitters.right)
            : Math.max(0, w - effectiveSplitters.left - effectiveSplitters.right - (rightVis ? rightW : 0))
    const onMove = (ev: MouseEvent) => {
      const delta =
        index === 0 || index === 2 ? (ev.clientY - startY) / scale : (ev.clientX - startX) / scale
      const raw = index === 0 || index === 3 ? startValue + delta : startValue - delta
      const next = Math.max(0, Math.min(max, raw))
      updateNode?.({ widgetConfig: { ...wc, [keys[index]!]: next } })
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={cornerRadius}
        {...backgroundProps}
        {...shapeShadowProps}
      />
      <Group
        clipFunc={(context) => {
          context.beginPath()
          const radius = Math.max(0, Math.min(cornerRadius, w / 2, h / 2))
          if (context.roundRect) context.roundRect(0, 0, w, h, radius)
          else context.rect(0, 0, w, h)
        }}
      >
        {[topRect, bottomRect, leftRect, rightRect, centerRect].map((rect, index) =>
          rect && rect.width > 0 && rect.height > 0 ? (
            <Rect
              key={`region-${index}`}
              x={rect.x}
              y={rect.y}
              width={rect.width}
              height={rect.height}
              {...paintToKonvaProps(emptyBackground, rect.x, rect.y, rect.width, rect.height, DEFAULT_EMPTY_BACKGROUND)}
              listening={false}
            />
          ) : null,
        )}
        {splitterRects.map((rect, index) =>
          rect ? (
            <Group key={`splitter-${index}`}>
              <Rect
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                {...paintToKonvaProps(
                  splitterColor[index]!,
                  rect.x,
                  rect.y,
                  rect.width,
                  rect.height,
                  DEFAULT_SPLITTER_COLOR,
                )}
                listening={mode === 'preview'}
                onMouseDown={(e) => startResize(index, e)}
              />
              {iconVis[index] ? (
                <Group
                  x={rect.x + rect.width / 2}
                  y={rect.y + rect.height / 2}
                  rotation={index * 90}
                  listening={false}
                >
                  <BorderSplitterIcon image={iconImage} width={iconW[index]!} height={iconH[index]!} />
                </Group>
              ) : null}
            </Group>
          ) : null,
        )}
      </Group>
      {borderWidth > 0 ? (
        <Rect
          width={w}
          height={h}
          cornerRadius={cornerRadius}
          fillEnabled={false}
          stroke={effectiveStroke}
          strokeWidth={borderWidth}
          dash={borderDash}
          dashOffset={borderDashOffset}
          listening={false}
        />
      ) : null}
    </Group>
  )
}

export const borderBoxWidget: WidgetDefinition = {
  type: 'border-box',
  label: 'Border 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 500, height: 500 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3"
        y="4"
        width="22"
        height="20"
        rx="2"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="4.5" y="5.5" width="19" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.34" />
      <rect x="4.5" y="19.3" width="19" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.34" />
      <rect x="4.5" y="9.8" width="4" height="8.4" rx="0.8" fill="currentColor" fillOpacity="0.26" />
      <rect x="19.5" y="9.8" width="4" height="8.4" rx="0.8" fill="currentColor" fillOpacity="0.26" />
      <rect
        x="9.6"
        y="9.8"
        width="8.8"
        height="8.4"
        rx="0.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  ),
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'border-box-layout',
        title: L('容器(配置)', 'Container (Config)'),
        fields: [
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'transparent' },
          {
            kind: 'wColor',
            key: 'regionEmptyBackground',
            label: L('占位背景', 'Placeholder Background'),
            fallback: DEFAULT_EMPTY_BACKGROUND,
          },
        ],
      },
      {
        id: 'border-box-left',
        title: L('容器(左侧区域)', 'Container (Left Area)'),
        fields: [
          { kind: 'wBoolean', key: 'layoutLeftVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wNumber', key: 'layoutLeftWidth', label: L('宽度', 'Width'), min: 0, step: 1, fallback: 150 },
        ],
      },
      {
        id: 'border-box-right',
        title: L('容器(右侧区域)', 'Container (Right Area)'),
        fields: [
          { kind: 'wBoolean', key: 'layoutRightVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wNumber', key: 'layoutRightWidth', label: L('宽度', 'Width'), min: 0, step: 1, fallback: 150 },
        ],
      },
      {
        id: 'border-box-top',
        title: L('容器(上方区域)', 'Container (Top Area)'),
        fields: [
          { kind: 'wBoolean', key: 'layoutTopVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wNumber', key: 'layoutTopHeight', label: L('高度', 'Height'), min: 0, step: 1, fallback: 150 },
        ],
      },
      {
        id: 'border-box-bottom',
        title: L('容器(下方区域)', 'Container (Bottom Area)'),
        fields: [
          { kind: 'wBoolean', key: 'layoutBottomVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wNumber', key: 'layoutBottomHeight', label: L('高度', 'Height'), min: 0, step: 1, fallback: 150 },
        ],
      },
      {
        id: 'border-box-splitter',
        title: L('容器(分割条)', 'Container (Splitter)'),
        fields: [
          { kind: 'wBoolean', key: 'layoutSplitterVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wBoolean', key: 'splitterResizable', label: L('可拖拽', 'Draggable'), fallback: true },
          { kind: 'wNumber', key: 'layoutSplitterSize', label: L('宽度', 'Width'), min: 0, step: 1, fallback: 8 },
          {
            kind: 'wColor',
            key: 'splitterColor',
            label: L('颜色', 'Color'),
            fallback: DEFAULT_SPLITTER_COLOR,
          },
        ],
      },
      {
        id: 'border-box-splitter-icon',
        title: L('容器(分割条图标)', 'Container (Splitter Icon)'),
        fields: [
          { kind: 'wBoolean', key: 'iconVisible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'wImageUpload', key: 'icon', label: L('图标', 'Icon') },
          { kind: 'wNumber', key: 'iconWidth', label: L('宽度', 'Width'), min: 0, step: 1, fallback: 8 },
          { kind: 'wNumber', key: 'iconHeight', label: L('高度', 'Height'), min: 0, step: 1, fallback: 8 },
        ],
      },
      buildBorderSection('border-box', locale),
    ]
  },
  renderCanvas: (ctx) => <BorderBoxCanvas {...ctx} />,
}
