import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import { callListFunction, type ListItemBadge } from '../../listStyle'
import {
  resolveTreeLayout,
  treeRowFunctionInfo,
  type TreeResolvedRow,
} from '../../treeStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function rawIsBuiltinIcon(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return !value || value.startsWith('drawing.')
}

function useCachedImage(src: string | undefined): HTMLImageElement | null {
  const raw = (src ?? '').trim()
  const [image, setImage] = useState<HTMLImageElement | null>(() => (isUrl(raw) ? getCachedHtmlImage(raw) : null))
  useEffect(() => {
    if (!raw || !isUrl(raw)) {
      setImage(null)
      return
    }
    const cached = getCachedHtmlImage(raw)
    if (cached) {
      setImage(cached)
      return
    }
    let alive = true
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (alive) setImage(img)
    }
    img.onerror = () => {
      if (alive) setImage(null)
    }
    img.src = raw
    return () => {
      alive = false
    }
  }, [raw])
  return image
}

function rectPaintProps(background: string, width: number, height: number): Record<string, unknown> {
  const raw = (background ?? '').trim()
  if (!raw || raw === 'transparent' || raw === 'rgba(0,0,0,0)') return { fill: 'transparent' }
  const paint = parsePaint(raw, 'transparent')
  if (paint.type === 'color') return { fill: paint.color }
  const stops: Array<number | string> = []
  for (const stop of paint.stops) {
    stops.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  }
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * width + Math.abs(dy) * height) / 2
    return {
      fillLinearGradientStartPoint: { x: width / 2 - dx * len, y: height / 2 - dy * len },
      fillLinearGradientEndPoint: { x: width / 2 + dx * len, y: height / 2 + dy * len },
      fillLinearGradientColorStops: stops,
    }
  }
  return {
    fillRadialGradientStartPoint: { x: (width * paint.cx) / 100, y: (height * paint.cy) / 100 },
    fillRadialGradientEndPoint: { x: width / 2, y: height / 2 },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(width, height) * 0.75,
    fillRadialGradientColorStops: stops,
  }
}

function dashedProps(pattern: unknown, dashOffset = 0): { dash?: number[]; dashOffset?: number } {
  if (!Array.isArray(pattern)) return {}
  const dash = pattern.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v > 0)
  if (dash.length === 0) return {}
  return { dash, dashOffset }
}

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function DrawLayer({
  width,
  height,
  x = 0,
  y = 0,
  code,
  info,
  node,
  listening = false,
}: {
  width: number
  height: number
  x?: number
  y?: number
  code: string
  info: Record<string, unknown>
  node: WidgetCanvasContext['node']
  listening?: boolean
}) {
  if (!code.trim()) return null
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  return (
    <Shape
      x={x}
      y={y}
      width={Math.max(1, width)}
      height={Math.max(1, height)}
      listening={listening}
      sceneFunc={(shapeCtx) => {
        callListFunction(code, ['g', 'info', 'data', 'view'], [rawCtx(shapeCtx), info, node, view])
      }}
    />
  )
}

function CheckMark({
  row,
  checkIcon,
  uncheckIcon,
  halfCheckIcon,
}: {
  row: TreeResolvedRow
  checkIcon: string
  uncheckIcon: string
  halfCheckIcon: string
}) {
  const rect = row.checkRect
  if (!rect) return null
  const raw = row.checkState === 'checked' ? checkIcon : row.checkState === 'indeterminate' ? halfCheckIcon : uncheckIcon
  const img = useCachedImage(isUrl(raw) && !rawIsBuiltinIcon(raw) ? raw : undefined)
  if (img) {
    return <KonvaImage image={img} x={rect.x} y={rect.y} width={rect.width} height={rect.height} listening={false} />
  }
  if (!rawIsBuiltinIcon(raw)) {
    if (isUrl(raw)) return null
    return (
      <Text
        x={rect.x}
        y={rect.y}
        width={rect.width}
        height={rect.height}
        text={raw}
        fill={row.labelColor}
        fontSize={Math.max(8, Math.min(rect.width, rect.height) * 0.8)}
        align="center"
        verticalAlign="middle"
        listening={false}
      />
    )
  }
  const w = rect.width
  const h = rect.height
  const checked = row.checkState === 'checked'
  const half = row.checkState === 'indeterminate'
  return (
    <Group x={rect.x} y={rect.y} listening={false}>
      <Rect
        width={w}
        height={h}
        cornerRadius={Math.min(3, (w * 1.5) / 14)}
        fill={checked || half ? '#5BB5F9' : '#ffffff'}
        stroke={checked || half ? '#589EF8' : '#e4e7ed'}
        strokeWidth={checked || half ? 0.8 : 1}
      />
      {checked ? (
        <Line
          points={[w * (11.31 / 14), h * (4.12 / 14), w * (5.56 / 14), h * (9.88 / 14), w * (4.12 / 14), h * (8.44 / 14), w * (2.69 / 14), h * (7 / 14)]}
          stroke="#ffffff"
          strokeWidth={1.2}
          lineCap="butt"
          lineJoin="miter"
        />
      ) : half ? (
        <Line points={[w * 0.22, h * 0.5, w * 0.78, h * 0.5]} stroke="#ffffff" strokeWidth={1.4} lineCap="round" />
      ) : null}
    </Group>
  )
}

function TreeExpandIcon({
  row,
  expandIcon,
  loadingIcon,
  rotation,
  color,
}: {
  row: TreeResolvedRow
  expandIcon: string
  loadingIcon: string
  rotation: number
  color: string
}) {
  const rect = row.expandRect
  if (!rect) return null
  const raw = row.item.loading ? loadingIcon : expandIcon
  const img = useCachedImage(isUrl(raw) && !rawIsBuiltinIcon(raw) ? raw : undefined)
  const cx = rect.x + rect.width / 2
  const cy = rect.y + rect.height / 2
  const degree = (rotation * 180) / Math.PI
  if (img) {
    return (
      <Group x={cx} y={cy} rotation={row.expanded ? 0 : 0} listening={false}>
        <KonvaImage
          image={img}
          x={0}
          y={0}
          width={rect.width}
          height={rect.height}
          offsetX={rect.width / 2}
          offsetY={rect.height / 2}
          rotation={row.expanded ? 0 : degree - Math.PI / 2}
        />
      </Group>
    )
  }
  if (!rawIsBuiltinIcon(raw)) {
    if (isUrl(raw)) return null
    return (
      <Text
        x={rect.x}
        y={rect.y}
        width={rect.width}
        height={rect.height}
        text={raw}
        fill={color}
        fontSize={Math.max(8, Math.min(rect.width, rect.height) * 0.85)}
        align="center"
        verticalAlign="middle"
        listening={false}
      />
    )
  }
  return (
    <Group x={cx} y={cy} rotation={degree} listening={false}>
      <Line
        points={[0, -rect.height / 2, rect.width / 2, rect.height / 2, -rect.width / 2, rect.height / 2]}
        closed
        fill={color}
      />
    </Group>
  )
}

function TreeIcon({ row }: { row: TreeResolvedRow }) {
  if (!row.icon) return null
  const img = useCachedImage(isUrl(row.icon) ? row.icon : undefined)
  const { x, y, width, height } = row.iconRect
  if (img) {
    return (
      <Group listening={false}>
        <KonvaImage image={img} x={x} y={y} width={width} height={height} />
        {row.iconBlend && row.iconBlend !== 'rgba(0,0,0,0)' ? (
          <Rect x={x} y={y} width={width} height={height} fill={row.iconBlend} opacity={0.4} />
        ) : null}
      </Group>
    )
  }
  if (rawIsBuiltinIcon(row.icon)) return null
  return (
    <Text
      x={x}
      y={y}
      width={width}
      height={height}
      text={row.icon.startsWith('drawing.') ? '' : row.icon}
      fill={row.labelColor}
      fontSize={Math.max(8, Math.min(width, height) * 0.85)}
      align="center"
      verticalAlign="middle"
      listening={false}
    />
  )
}

function BadgeIcon({ badge, x, y, width, height }: { badge: ListItemBadge; x: number; y: number; width: number; height: number }) {
  const raw = String(badge.icon ?? '').trim()
  const img = useCachedImage(isUrl(raw) ? raw : undefined)
  if (img) {
    return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} rotation={Number(badge.rotation) || 0} />
  }
  const color = String(badge.bodyColor ?? '').trim()
  return (
    <Group x={x} y={y} listening={false}>
      {color ? <Rect width={width} height={height} cornerRadius={height / 2} fill={color} opacity={0.88} /> : null}
      {raw && !isUrl(raw) ? (
        <Text
          width={width}
          height={height}
          text={raw.startsWith('drawing.') ? '' : raw}
          fill="#ffffff"
          fontSize={Math.max(8, Math.min(width, height) * 0.7)}
          align="center"
          verticalAlign="middle"
        />
      ) : null}
    </Group>
  )
}

function TreeCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, effectiveFill, effectiveStroke } = ctx
  const layout = useMemo(() => resolveTreeLayout(node), [node])
  const { config, rows } = layout
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderColor = config.borderStyle.color ? String(config.borderStyle.color) : effectiveStroke || 'rgba(0,0,0,0)'
  const borderRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const borderDash = dashedProps(config.borderStyle.pattern, Number(config.borderStyle.dashOffset) || 0)
  const rootFill = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : 'transparent'
  const emptyRaw = String(config.emptyStyle.image || '')
  const emptyImage = useCachedImage(emptyRaw ? emptyRaw : undefined)
  const emptyIsBuiltin = !emptyImage && emptyRaw.startsWith('drawing.')
  const loadingRaw = String(config.loadingStyle.image ?? '').trim()
  const loadingImage = useCachedImage(isUrl(loadingRaw) ? loadingRaw : undefined)
  const loadingW = Math.max(1, Number(config.loadingStyle.width) || 64)
  const loadingH = Math.max(1, Number(config.loadingStyle.height) || 64)
  const loadingX = w / 2 - loadingW / 2 + (Number(config.loadingStyle.offsetX) || 0)
  const loadingY = h / 2 - loadingH / 2 + (Number(config.loadingStyle.offsetY) || 0)
  const clipX = borderWidth
  const clipY = borderWidth
  const clipWidth = Math.max(1, w - borderWidth * 2)
  const clipHeight = Math.max(1, h - borderWidth * 2)
  const checkStyle = config.checkIconStyle
  const expandStyle = config.expandIconStyle
  const expandColor = String(expandStyle.color || config.selectStyle.labelColor || config.labelStyle.color || '#63a4ff')
  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onClick={(e) => {
          const handler = commonProps.onClick as ((evt: typeof e) => void) | undefined
          handler?.(e)
        }}
      />
      <Rect
        width={w}
        height={h}
        cornerRadius={borderRadius}
        fill={rootFill}
        stroke={borderWidth > 0 ? borderColor : undefined}
        strokeWidth={borderWidth}
        {...borderDash}
        listening={false}
      />
      <Group clipX={clipX} clipY={clipY} clipWidth={clipWidth} clipHeight={clipHeight}>
        {rows.map((row) => {
          const bg = rectPaintProps(row.background, row.width, row.height)
          const bgImg = useCachedImage(row.backgroundImage)
          const rowInfo = treeRowFunctionInfo(row, false)
          return (
            <Group key={`${row.key}-${row.index}`} y={row.y}>
              {row.background && row.background !== 'transparent' ? (
                <Rect
                  x={0}
                  y={0}
                  width={row.width}
                  height={row.height}
                  cornerRadius={row.rowClipRadius}
                  {...bg}
                  listening={false}
                />
              ) : null}
              {bgImg ? (
                <Group clipX={0} clipY={0} clipWidth={row.width} clipHeight={row.height}>
                  <KonvaImage image={bgImg} x={0} y={0} width={row.width} height={row.height} listening={false} />
                </Group>
              ) : null}
              {config.drawRowBackground.trim() ? (
                <DrawLayer width={row.width} height={row.height} code={config.drawRowBackground} info={rowInfo} node={node} />
              ) : null}
              {row.linkLines.map((line, li) => (
                <Line
                  key={`link-${li}`}
                  points={line.points.map((v, idx) => (idx % 2 === 1 ? v - row.y : v))}
                  stroke={line.stroke}
                  strokeWidth={line.strokeWidth}
                  lineCap={line.cap}
                  dash={line.dash}
                  listening={false}
                />
              ))}
              {row.separatorLine ? (
                <Line
                  points={[row.separatorLine.x, row.separatorLine.y - row.y, row.separatorLine.x + row.separatorLine.width, row.separatorLine.y - row.y]}
                  stroke={row.separatorLine.color}
                  strokeWidth={row.separatorLine.strokeWidth}
                  lineCap={row.separatorLine.cap as 'butt' | 'round' | 'square'}
                  {...dashedProps(row.separatorLine.pattern)}
                  listening={false}
                />
              ) : (
                <>
                  <TreeExpandIcon
                    row={row}
                    expandIcon={String(expandStyle.expandIcon || 'drawing.triangle')}
                    loadingIcon={String(expandStyle.loadingIcon || 'drawing.loading')}
                    rotation={row.expanded
                      ? Number(expandStyle.expandRotation ?? 3.14159)
                      : Number(expandStyle.collapseRotation ?? 1.5708)}
                    color={expandColor}
                  />
                  <CheckMark
                    row={row}
                    checkIcon={String(checkStyle.checkIcon || '')}
                    uncheckIcon={String(checkStyle.uncheckIcon || '')}
                    halfCheckIcon={String(checkStyle.halfCheckIcon || 'drawing.halfCheck')}
                  />
                  <TreeIcon row={row} />
                  {row.labelRect.width > 0 && row.text ? (
                    <Text
                      x={row.labelRect.x}
                      y={row.labelRect.y}
                      width={row.labelRect.width}
                      height={row.labelRect.height}
                      text={row.text}
                      fill={row.labelColor}
                      fontFamily={row.labelFont.fontFamily}
                      fontSize={row.labelFont.fontSize}
                      fontStyle={[row.labelFont.fontWeight === 'bold' ? 'bold' : '', row.labelFont.fontStyle === 'italic' ? 'italic' : ''].filter(Boolean).join(' ') || 'normal'}
                      align={row.labelAlign}
                      verticalAlign="middle"
                      wrap="none"
                      ellipsis={row.labelOverflow === 'ellipsis'}
                      lineHeight={row.labelLineHeight / Math.max(1, row.labelFont.fontSize)}
                      shadowColor={row.labelShadow.color || undefined}
                      shadowBlur={row.labelShadow.blur}
                      shadowOffsetX={row.labelShadow.offsetX}
                      shadowOffsetY={row.labelShadow.offsetY}
                      listening={false}
                    />
                  ) : null}
                  {row.badgeRects.map((badgeRect, bi) => (
                    <BadgeIcon
                      key={bi}
                      badge={badgeRect.badge}
                      x={badgeRect.x}
                      y={badgeRect.y}
                      width={badgeRect.width}
                      height={badgeRect.height}
                    />
                  ))}
                  {config.drawRow.trim() ? (
                    <DrawLayer width={row.width} height={row.height} code={config.drawRow} info={rowInfo} node={node} />
                  ) : null}
                </>
              )}
            </Group>
          )
        })}
        {config.rowLineStyle.color && Number(config.rowLineStyle.width) > 0
          ? rows.slice(0, -1).map((row) => {
              const lineY = row.y + row.height + Math.max(0, Number(config.rowLineStyle.width) || 0) / 2
              return (
                <Line
                  key={`line-${row.key}-${row.index}`}
                  points={[0, lineY, row.width, lineY]}
                  stroke={String(config.rowLineStyle.color)}
                  strokeWidth={Number(config.rowLineStyle.width) || 0}
                  lineCap={String(config.rowLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                  {...dashedProps(config.rowLineStyle.pattern, Number(config.rowLineStyle.dashOffset) || 0)}
                  listening={false}
                />
              )
            })
          : null}
        {config.drawBottomPainter.trim() ? (
          <DrawLayer
            width={clipWidth}
            height={clipHeight}
            code={config.drawBottomPainter}
            info={{ rect: { x: 0, y: 0, width: clipWidth, height: clipHeight }, layout }}
            node={node}
          />
        ) : null}
        {config.drawTopPainter.trim() ? (
          <DrawLayer
            width={clipWidth}
            height={clipHeight}
            code={config.drawTopPainter}
            info={{ rect: { x: 0, y: 0, width: clipWidth, height: clipHeight }, layout }}
            node={node}
          />
        ) : null}
      </Group>
      {rows.length === 0 && !config.loading ? (
        <Group listening={false}>
          {emptyImage ? (
            <KonvaImage
              image={emptyImage}
              x={w / 2 - Math.max(1, Number(config.emptyStyle.width) || 130) / 2 + (Number(config.emptyStyle.offsetX) || 0)}
              y={h / 2 - Math.max(1, Number(config.emptyStyle.height) || 135) / 2 + (Number(config.emptyStyle.offsetY) || 0)}
              width={Math.max(1, Number(config.emptyStyle.width) || 130)}
              height={Math.max(1, Number(config.emptyStyle.height) || 135)}
            />
          ) : emptyIsBuiltin ? (() => {
            const ew = Math.max(1, Number(config.emptyStyle.width) || 130)
            const eh = Math.max(1, Number(config.emptyStyle.height) || 135)
            const ex = w / 2 - ew / 2 + (Number(config.emptyStyle.offsetX) || 0)
            const ey = h / 2 - eh / 2 + (Number(config.emptyStyle.offsetY) || 0)
            return (
              <Group x={ex} y={ey} listening={false}>
                <Rect x={ew * 0.16} y={eh * 0.2} width={ew * 0.68} height={eh * 0.56} cornerRadius={Math.min(ew, eh) * 0.08} stroke="rgba(99,164,255,0.45)" strokeWidth={1.2} />
                <Line points={[ew * 0.28, eh * 0.56, ew * 0.44, eh * 0.42, ew * 0.56, eh * 0.54, ew * 0.72, eh * 0.36]} stroke="rgba(99,164,255,0.55)" strokeWidth={1.2} lineJoin="round" lineCap="round" />
                <Line points={[ew * 0.28, eh * 0.68, ew * 0.72, eh * 0.68]} stroke="rgba(99,164,255,0.28)" strokeWidth={1} lineCap="round" />
              </Group>
            )
          })() : null}
          {config.emptyStyle.label ? (
            <Text
              x={0}
              y={emptyImage ? h / 2 + Math.max(1, Number(config.emptyStyle.height) || 135) / 2 + 6 + (Number(config.emptyStyle.offsetY) || 0) : h / 2 - 8}
              width={w}
              align="center"
              text={String(config.emptyStyle.label)}
              fill={String(config.labelStyle.color || 'rgba(163,215,255,0.6)')}
              fontSize={Number(config.labelStyle.font ? (/(\d+(?:\.\d+)?)px/.exec(String(config.labelStyle.font))?.[1] ?? 14) : 14)}
              listening={false}
            />
          ) : null}
        </Group>
      ) : null}
      {config.loading ? (
        <Group listening={false}>
          <Rect width={w} height={h} fill={String(config.loadingStyle.background || 'rgba(28,37,48,0.80)')} cornerRadius={borderRadius} />
          {loadingImage ? (
            <KonvaImage
              image={loadingImage}
              x={loadingX}
              y={loadingY}
              width={loadingW}
              height={loadingH}
            />
          ) : (
            <Shape
              x={loadingX + loadingW / 2}
              y={loadingY + loadingH / 2}
              width={loadingW}
              height={loadingH}
              sceneFunc={(shapeCtx) => {
                const c = rawCtx(shapeCtx)
                const radius = Math.min(loadingW, loadingH) * 0.34
                const lineWidth = Math.max(2, Math.min(loadingW, loadingH) * 0.08)
                c.save()
                c.lineCap = 'round'
                c.lineWidth = lineWidth
                c.strokeStyle = '#5bb5f9'
                for (let i = 0; i < 3; i += 1) {
                  const start = (Math.PI * 2 * i) / 3 - Math.PI / 2
                  c.beginPath()
                  c.arc(0, 0, radius, start, start + Math.PI * 0.38)
                  c.globalAlpha = i === 0 ? 1 : i === 1 ? 0.65 : 0.35
                  c.stroke()
                }
                c.restore()
              }}
            />
          )}
        </Group>
      ) : null}
      {layout.scrollbarVisible ? (
        <Group listening={false}>
          <Rect
            x={w - layout.scrollbarWidth - layout.scrollbarGap - borderWidth}
            y={borderWidth}
            width={layout.scrollbarWidth}
            height={Math.max(1, h - borderWidth * 2)}
            fill="rgba(255,255,255,0.06)"
            cornerRadius={layout.scrollbarWidth / 2}
          />
          <Rect
            x={w - layout.scrollbarWidth - layout.scrollbarGap - borderWidth}
            y={borderWidth}
            width={layout.scrollbarWidth}
            height={Math.max(20, ((h - borderWidth * 2) * (h - borderWidth * 2)) / Math.max(1, layout.contentHeight))}
            fill={String(config.scrollbarStyle.scrollbarColor || 'rgba(255,255,255,0.1)')}
            cornerRadius={layout.scrollbarWidth / 2}
          />
        </Group>
      ) : null}
    </Group>
  )
}

export const dataTreeWidget: WidgetDefinition = {
  type: 'data-tree',
  label: '树形列表',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 320 },
  dataEditorKind: 'items-list',
  renderCanvas: (ctx) => <TreeCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><line x1="6" y1="8" x2="22" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><line x1="10" y1="14" x2="22" y2="14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><line x1="10" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
}
