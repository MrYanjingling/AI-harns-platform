import { Group, Line } from 'react-konva'
import type { WidgetDefinition, WidgetCanvasContext } from '../types'
import { build3DLayerNodes, grayColor } from './pipe2d'
import { paintFallbackColor, paintToKonvaProps } from './paint'

function resolvePoints(node: WidgetCanvasContext['node'], w: number, h: number): number[] {
  const flat = (node.points ?? [
    [0, h / 2],
    [w, h / 2],
  ]).flat()
  return flat.length >= 4 ? flat : [0, h / 2, w, h / 2]
}

function renderLine(ctx: WidgetCanvasContext, dashedByDefault: boolean) {
  const { node, w, h, commonProps, perfectDraw, shapeShadowProps, isGray, dashFlowOffset = 0 } = ctx
  const points = resolvePoints(node, w, h)
  const requestedWidth = Math.max(0.5, node.strokeWidth ?? ctx.effectiveStrokeWidth ?? 1)
  const baseWidth = node.borderWidthAbsolute
    ? requestedWidth / Math.max(0.1, ctx.canvasScale ?? 1)
    : requestedWidth
  const baseColor = grayColor(node.stroke || '#38bdf8', Boolean(isGray)) ?? '#38bdf8'
  const border3dColor = grayColor(node.border3dColor || '#ffffff', Boolean(isGray)) ?? '#ffffff'
  const dashColor = grayColor(node.dashColor || node.stroke || '#38bdf8', Boolean(isGray)) ?? '#38bdf8'
  const dash3dColor = grayColor(node.dash3dColor || '#070A1C', Boolean(isGray)) ?? '#070A1C'
  const cap = node.capStyle ?? 'butt'
  const join = node.joinStyle ?? 'round'

  const borderDash =
    node.borderDashPattern && node.borderDashPattern.length > 0
      ? node.borderDashPattern
      : node.borderPattern === 'dotted'
        ? [Math.max(1, baseWidth), Math.max(3, baseWidth * 2)]
        : node.borderPattern === 'dashed'
          ? [Math.max(6, baseWidth * 3), Math.max(4, baseWidth * 2)]
          : undefined

  const dashEnabled = dashedByDefault ? node.dashEnabled !== false : Boolean(node.dashEnabled)
  const dashWidth = Math.max(0.5, node.dashWidth ?? baseWidth)
  const dashPattern =
    node.dashCustomPattern && node.dashCustomPattern.length > 0
      ? node.dashCustomPattern
      : node.dashPattern === 'dotted'
        ? [dashWidth, Math.max(3, dashWidth * 2)]
        : node.dashPattern === 'solid'
          ? undefined
          : dashEnabled
            ? [Math.max(6, dashWidth * 3), Math.max(4, dashWidth * 2)]
            : undefined
  const showDash = dashEnabled && Boolean(dashPattern)
  const flow = showDash && node.dashFlow ? (node.dashOffset ?? 0) - dashFlowOffset : node.dashOffset ?? 0
  // CDP 虚线预设会把边框设为透明；这里在虚线层生效且未显式设置边框线型时，避免实线底边盖住虚线
  const drawBorder = !showDash || Boolean(borderDash)

  return (
    <Group {...commonProps}>
      {drawBorder && node.border3d
        ? build3DLayerNodes(
            points,
            paintFallbackColor(baseColor, '#38bdf8'),
            paintFallbackColor(border3dColor, '#ffffff'),
            baseWidth,
            borderDash,
            node.dashOffset,
            cap,
            join,
          )
        : null}
      {drawBorder ? (
        <Line
          points={points}
          {...paintToKonvaProps(baseColor, '#38bdf8', w, h, 'stroke')}
          strokeWidth={baseWidth}
          hitStrokeWidth={Math.max(16, baseWidth * 4)}
          dash={borderDash}
          dashOffset={node.dashOffset}
          lineCap={cap}
          lineJoin={join}
          perfectDrawEnabled={perfectDraw}
          {...shapeShadowProps}
        />
      ) : null}
      {showDash ? (
        <>
          <Line
            points={points}
            {...paintToKonvaProps(dashColor, '#38bdf8', w, h, 'stroke')}
            strokeWidth={dashWidth}
            hitStrokeWidth={Math.max(16, Math.max(baseWidth, dashWidth) * 4)}
            dash={dashPattern}
            dashOffset={flow}
            lineCap={cap}
            lineJoin={join}
            listening={!drawBorder}
            perfectDrawEnabled={perfectDraw}
            {...shapeShadowProps}
          />
          {node.dash3d
            ? build3DLayerNodes(
                points,
                paintFallbackColor(dashColor, '#38bdf8'),
                paintFallbackColor(dash3dColor, '#070A1C'),
                dashWidth,
                dashPattern,
                flow,
                cap,
                join,
              )
            : null}
        </>
      ) : null}
    </Group>
  )
}

export const lineWidget: WidgetDefinition = {
  type: 'line',
  label: '连线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'polyline',
  defaultSize: { width: 200, height: 24 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <path d="M3 20L11 9l6 6L25 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  renderCanvas: (ctx) => renderLine(ctx, false),
}

export const dashLineWidget: WidgetDefinition = {
  type: 'dash-line',
  label: '虚线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'polyline',
  defaultSize: { width: 200, height: 24 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <path d="M3 20L11 9l6 6L25 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 3" />
    </svg>
  ),
  renderCanvas: (ctx) => renderLine(ctx, true),
}
