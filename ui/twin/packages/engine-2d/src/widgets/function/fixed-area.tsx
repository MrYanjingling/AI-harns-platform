import { useEffect, useState } from 'react'
import { Group, Line, Rect } from 'react-konva'

import { colorToHex, parsePaint, type GradientPaint } from '../../GradientColorPicker'
import type { WidgetDefinition } from '../types'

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
    el.onload = () => {
      if (alive) setImg(el)
    }
    el.onerror = () => {
      if (alive) setImg(null)
    }
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img
}

function gradientStops(paint: GradientPaint): Array<number | string> {
  if (paint.type === 'color') return [0, paint.color, 1, paint.color]
  const stops = [...paint.stops].sort((a, b) => a.position - b.position)
  const out: Array<number | string> = []
  for (const stop of stops) {
    out.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  }
  return out.length >= 2 ? out : [0, '#38bdf8', 1, '#38bdf8']
}

function resolveFillProps(value: string | undefined, fallback: string, w: number, h: number) {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return { fill: paint.color.trim() || fallback }
  const colorStops = gradientStops(paint)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const half = Math.abs((w / 2) * dx) + Math.abs((h / 2) * dy)
    return {
      fill: undefined,
      fillLinearGradientStartPoint: { x: w / 2 - dx * half, y: h / 2 - dy * half },
      fillLinearGradientEndPoint: { x: w / 2 + dx * half, y: h / 2 + dy * half },
      fillLinearGradientColorStops: colorStops,
    }
  }
  const cx = (paint.cx / 100) * w
  const cy = (paint.cy / 100) * h
  const radius = Math.max(w, h) * 0.72
  return {
    fill: undefined,
    fillRadialGradientStartPoint: { x: cx, y: cy },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndPoint: { x: cx, y: cy },
    fillRadialGradientEndRadius: radius,
    fillRadialGradientColorStops: colorStops,
  }
}

function resolveStrokeProps(value: string | undefined, fallback: string, w: number, h: number) {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return { stroke: paint.color.trim() || fallback }
  const colorStops = gradientStops(paint)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const half = Math.abs((w / 2) * dx) + Math.abs((h / 2) * dy)
    return {
      stroke: undefined,
      strokeLinearGradientStartPoint: { x: w / 2 - dx * half, y: h / 2 - dy * half },
      strokeLinearGradientEndPoint: { x: w / 2 + dx * half, y: h / 2 + dy * half },
      strokeLinearGradientColorStops: colorStops,
    }
  }
  return { stroke: (paint.stops[0]?.color ?? fallback).trim() || fallback }
}

function shadeColor(value: string | undefined, fallback: string, amount: number) {
  const hex = colorToHex(value, fallback)
  const num = parseInt(hex.slice(1), 16)
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  const next = channels.map((c) => {
    const mixed = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)
    return Math.max(0, Math.min(255, Math.round(mixed)))
  })
  return `#${next.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

function firstPaintColor(value: string | undefined, fallback: string) {
  const paint = parsePaint(value, fallback)
  return paint.type === 'color' ? paint.color : (paint.stops[0]?.color ?? fallback)
}

export const fixedAreaWidget: WidgetDefinition = {
  type: 'fixed-area',
  label: '固定区域',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 240, height: 150 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="5" width="20" height="18" rx="2" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /><path d="M4 9V5h4M20 5h4v4M4 19v4h4M20 23h4v-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
  /** 对照 CDP comp.feature.fixedArea 的 nodeShapeInspector：仅「样式」与「边框」两组 */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    const hasPattern = (n: Parameters<NonNullable<WidgetDefinition['getInspectorSections']>>[0]) =>
      Boolean(n.widgetConfig?.shapeRepeatImage)
    const clipActive = (n: Parameters<NonNullable<WidgetDefinition['getInspectorSections']>>[0]) =>
      (n.widgetConfig?.shapeFillClipPercentage ?? 1) < 1
    return [
      {
        id: 'fixed-area-style',
        title: L('样式', 'Style'),
        fields: [
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#e6f5ff' },
          { kind: 'wRange', key: 'fillOpacity', label: L('填充透明度', 'Fill Opacity'), min: 0, max: 1, step: 0.05, fallback: 0 },
          { kind: 'wImageUpload', key: 'shapeRepeatImage', label: L('图案叠加', 'Pattern Overlay') },
          {
            kind: 'wSelect',
            key: 'shapeRepeatStretch',
            label: L('拉伸', 'Stretch'),
            visibleWhen: hasPattern,
            options: [
              { value: 'none', label: L('无', 'None') },
              { value: 'fill', label: L('填充', 'Fill') },
              { value: 'uniform', label: L('等比', 'Proportional') },
              { value: 'centerUniform', label: L('中心等比', 'Center Proportional') },
            ],
          },
          {
            kind: 'wNumber',
            key: 'shapeRepeatRotation',
            label: L('角度', 'Angle'),
            step: 1,
            fallback: 0,
            visibleWhen: hasPattern,
          },
          {
            kind: 'wRange',
            key: 'shapeFillClipPercentage',
            label: L('裁切', 'Clip'),
            min: 0,
            max: 1,
            step: 0.01,
            fallback: 1,
          },
          {
            kind: 'wSelect',
            key: 'shapeFillClipDirection',
            label: L('裁切方向', 'Clip Direction'),
            visibleWhen: clipActive,
            options: [
              { value: 'top', label: L('从下到上', 'From bottom to top') },
              { value: 'bottom', label: L('从上到下', 'From top to bottom') },
              { value: 'right', label: L('从左到右', 'From left to right') },
              { value: 'left', label: L('从右到左', 'From right to left') },
            ],
          },
        ],
      },
      {
        id: 'fixed-area-border',
        title: L('边框', 'Border'),
        fields: [
          { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#e4e7ed' },
          { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 12, step: 1, suffix: 'px' },
          { kind: 'wNumberList', key: 'shapeBorderPattern', label: L('边框样式', 'Border Style'), placeholder: '3, 3' },
          { kind: 'wNumber', key: 'shapeDepth', label: L('深度', 'Depth'), step: 1, fallback: 0 },
          {
            kind: 'select',
            key: 'capStyle',
            label: L('线帽样式', 'Cap Style'),
            options: [
              { value: 'butt', label: L('平直', 'Butt') },
              { value: 'round', label: L('圆形', 'Round') },
              { value: 'square', label: L('方型', 'Square') },
            ],
          },
          {
            kind: 'select',
            key: 'joinStyle',
            label: L('交汇样式', 'Join Style'),
            options: [
              { value: 'miter', label: L('尖角', 'Miter') },
              { value: 'round', label: L('圆角', 'Round') },
              { value: 'bevel', label: L('斜角', 'Bevel') },
            ],
          },
        ],
      },
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const fillCol = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : '#e6f5ff'
    const strokeCol = effectiveStroke || '#e4e7ed'
    const fillOp = wc.fillOpacity ?? 0
    const strokeWidth = node.strokeWidth ?? 1
    const borderPattern =
      wc.shapeBorderPattern !== undefined
        ? wc.shapeBorderPattern
        : (node.borderDashPattern ?? [3, 3])
    const borderDash = borderPattern && borderPattern.length > 0 ? borderPattern : undefined
    const fillClipPct = wc.shapeFillClipPercentage ?? 1
    const fillClipDir = wc.shapeFillClipDirection ?? 'top'
    const clipProps =
      fillClipPct < 1
        ? fillClipDir === 'top'
          ? { clipX: 0, clipY: h * (1 - fillClipPct), clipWidth: w, clipHeight: h * fillClipPct }
          : fillClipDir === 'bottom'
            ? { clipX: 0, clipY: 0, clipWidth: w, clipHeight: h * fillClipPct }
            : fillClipDir === 'right'
              ? { clipX: 0, clipY: 0, clipWidth: w * fillClipPct, clipHeight: h }
              : { clipX: w * (1 - fillClipPct), clipY: 0, clipWidth: w * fillClipPct, clipHeight: h }
        : {}
    const hasPoly = Boolean(node.points && node.points.length >= 3)
    const flatPoly = hasPoly ? node.points!.flatMap(([px, py]) => [px, py]) : []
    const fillProps = resolveFillProps(fillCol, '#e6f5ff', w, h)
    const strokeProps = resolveStrokeProps(strokeCol, '#e4e7ed', w, h)
    const repeatImg = useHtmlImage(wc.shapeRepeatImage)
    const repeatStretch = wc.shapeRepeatStretch ?? 'none'
    const repeatRotation = wc.shapeRepeatRotation ?? 0
    let repeatProps: Record<string, unknown> | null = null
    if (repeatImg) {
      const iw = repeatImg.naturalWidth || repeatImg.width || 1
      const ih = repeatImg.naturalHeight || repeatImg.height || 1
      if (repeatStretch === 'fill') {
        repeatProps = {
          fillPatternImage: repeatImg,
          fillPatternRepeat: 'no-repeat',
          fillPatternScaleX: w / iw,
          fillPatternScaleY: h / ih,
          fillPatternRotation: repeatRotation,
          fillPriority: 'pattern',
        }
      } else if (repeatStretch === 'uniform') {
        const scale = Math.min(w / iw, h / ih)
        repeatProps = {
          fillPatternImage: repeatImg,
          fillPatternRepeat: 'no-repeat',
          fillPatternScaleX: scale,
          fillPatternScaleY: scale,
          fillPatternX: (w - iw * scale) / 2,
          fillPatternY: (h - ih * scale) / 2,
          fillPatternRotation: repeatRotation,
          fillPriority: 'pattern',
        }
      } else if (repeatStretch === 'centerUniform') {
        repeatProps = {
          fillPatternImage: repeatImg,
          fillPatternRepeat: 'no-repeat',
          fillPatternX: (w - iw) / 2,
          fillPatternY: (h - ih) / 2,
          fillPatternRotation: repeatRotation,
          fillPriority: 'pattern',
        }
      } else {
        repeatProps = {
          fillPatternImage: repeatImg,
          fillPatternRepeat: 'repeat',
          fillPatternRotation: repeatRotation,
          fillPriority: 'pattern',
        }
      }
    }
    const depth = wc.shapeDepth ?? 0
    const depthWidth = Math.abs(depth)
    const bevelColor = shadeColor(firstPaintColor(fillCol, '#e6f5ff'), '#e6f5ff', depth >= 0 ? -0.24 : 0.24)

    const fillShapes = (
      <>
        {hasPoly ? (
          <>
            <Line points={flatPoly} closed opacity={fillOp} listening={false} {...fillProps} />
            {repeatProps ? <Line points={flatPoly} closed opacity={fillOp} listening={false} {...repeatProps} /> : null}
          </>
        ) : (
          <>
            <Rect width={w} height={h} opacity={fillOp} listening={false} {...fillProps} />
            {repeatProps ? <Rect width={w} height={h} opacity={fillOp} listening={false} {...repeatProps} /> : null}
          </>
        )}
      </>
    )

    return (
      <Group {...commonProps}>
        {Object.keys(clipProps).length > 0 ? (
          <Group {...clipProps} listening={false}>
            {fillShapes}
          </Group>
        ) : (
          fillShapes
        )}
        {depthWidth > 0 ? (
          hasPoly ? (
            <Line
              points={flatPoly}
              closed
              stroke={bevelColor}
              strokeWidth={depthWidth}
              opacity={0.45}
              lineCap={node.capStyle ?? 'butt'}
              lineJoin={node.joinStyle ?? 'miter'}
              listening={false}
            />
          ) : (
            <Rect
              x={depthWidth / 2}
              y={depthWidth / 2}
              width={Math.max(0, w - depthWidth)}
              height={Math.max(0, h - depthWidth)}
              stroke={bevelColor}
              strokeWidth={depthWidth}
              opacity={0.45}
              lineJoin={node.joinStyle ?? 'miter'}
              listening={false}
            />
          )
        ) : null}
        {hasPoly ? (
          <Line
            points={flatPoly}
            closed
            fill="transparent"
            {...strokeProps}
            {...shapeShadowProps}
            strokeWidth={strokeWidth}
            dash={borderDash}
            dashOffset={(wc as Record<string, unknown>).borderDashOffset !== undefined ? Number((wc as Record<string, unknown>).borderDashOffset) || 0 : (strokeProps as Record<string, unknown>).dashOffset as number | undefined}
            lineCap={node.capStyle ?? 'butt'}
            lineJoin={node.joinStyle ?? 'miter'}
          />
        ) : (
          <Rect
            width={w}
            height={h}
            fill="transparent"
            {...strokeProps}
            {...shapeShadowProps}
            strokeWidth={strokeWidth}
            dash={borderDash}
            dashOffset={(wc as Record<string, unknown>).borderDashOffset !== undefined ? Number((wc as Record<string, unknown>).borderDashOffset) || 0 : (strokeProps as Record<string, unknown>).dashOffset as number | undefined}
            lineCap={node.capStyle ?? 'butt'}
            lineJoin={node.joinStyle ?? 'miter'}
          />
        )}
      </Group>
    )
  },
}
