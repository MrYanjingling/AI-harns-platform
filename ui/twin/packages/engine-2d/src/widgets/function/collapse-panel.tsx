import { useState, type ReactNode } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { isGradientPaint } from '../../GradientColorPicker'
import {
  DEFAULT_COLLAPSE_TRACK_STYLE,
  buildCollapseNodeKey,
  collapseImageIsUrl,
  normalizeCollapseSpacing,
  parseCollapseFont,
  resolveCollapseBodyHeight,
  resolveCollapseDataModel,
  resolveCollapseExpandedKeys,
  resolveCollapseStateIcons,
  resolveCollapseStyles,
  type CollapseDataNode,
  type CollapseIconItem,
  type ResolvedCollapseStyles,
} from '../../collapseStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function paintStyle(value: string | undefined, x: number, y: number, w: number, h: number, fallback: string) {
  return paintToKonvaProps(value || fallback, x, y, w, h, fallback)
}

function imageUrl(value: string | undefined): string {
  return collapseImageIsUrl(value) ? (value ?? '').trim() : ''
}

function glyphFor(value: string | undefined, expanded: boolean): string {
  const raw = (value ?? '').trim()
  if (!raw) return expanded ? '▾' : '▸'
  if (raw.startsWith('drawing.')) {
    if (raw.includes('star')) return '★'
    if (raw.includes('loading')) return '◌'
    return '▶'
  }
  return raw
}

function KonvaCollapseIcon({
  value,
  color,
  x,
  y,
  width,
  height,
  rotation = 0,
  expanded = false,
}: {
  value: string | undefined
  color: string
  x: number
  y: number
  width: number
  height: number
  rotation?: number
  expanded?: boolean
}) {
  const raw = (value ?? '').trim()
  const deg = (rotation * 180) / Math.PI
  const cx = x + width / 2
  const cy = y + height / 2
  if (imageUrl(raw)) {
    const img = getCachedHtmlImage(raw)
    return (
      <Group x={cx} y={cy} rotation={deg} listening={false}>
        {img ? <KonvaImage image={img} x={-width / 2} y={-height / 2} width={width} height={height} /> : null}
      </Group>
    )
  }
  const isTriangle = raw.startsWith('drawing.') && raw.toLowerCase().includes('triangle')
  return (
    <Group x={cx} y={cy} rotation={deg} listening={false}>
      {isTriangle ? (
        <Line
          points={[0, -height / 2, width / 2, height / 2, -width / 2, height / 2]}
          closed
          fill={color}
        />
      ) : (
        <Text
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          text={glyphFor(raw, expanded)}
          fill={color}
          fontSize={Math.max(8, Math.min(width, height) * 0.82)}
          align="center"
          verticalAlign="middle"
          fontStyle="normal"
        />
      )}
    </Group>
  )
}

function resolveState(
  styles: ResolvedCollapseStyles,
  disabled: boolean,
  expanded: boolean,
  hovered: boolean,
): {
  background: string
  backgroundImage: string
  labelColor: string
  labelFont: string
  expandIconColor: string
  collapseIconColor: string
  bottomLineColor: string
  icons: CollapseIconItem[]
  paletteIcon: string
  paletteIconBlendColor: string
  paletteIconBackground: string
} {
  const head = styles.headStyle
  const label = styles.labelStyle
  const icon = styles.expandIconStyle
  const state = disabled
    ? styles.disabledStyle
    : expanded
      ? styles.selectStyle
      : hovered
        ? styles.hoverStyle
        : null
  return {
    background: state?.background || head.background,
    backgroundImage: state?.backgroundImage || head.backgroundImage,
    labelColor: state?.labelColor || label.color,
    labelFont: state?.labelFont || label.font,
    expandIconColor: state?.expandIconBlendColor || icon.expandIconBlendColor,
    collapseIconColor: state?.collapseIconBlendColor || icon.collapseIconBlendColor,
    bottomLineColor: state?.bottomLineColor || head.bottomLineColor,
    icons: state?.icons && state.icons.length > 0 ? state.icons : head.icons,
    paletteIcon: state?.paletteIcon || '',
    paletteIconBlendColor: state?.paletteIconBlendColor || '',
    paletteIconBackground: state?.paletteIconBackground || '',
  }
}

function paletteContentHeight(
  children: CollapseDataNode[],
  styles: ResolvedCollapseStyles,
  palettePad: [number, number, number, number],
  contentWidth: number,
  hGap: number,
  vGap: number,
): number {
  const count = children.length > 0 ? children.length : 3
  const pi = styles.paletteIconStyle
  const margin = normalizeCollapseSpacing(pi.margin)
  const itemW = Math.max(1, pi.width + margin[1] + margin[3])
  const itemH = Math.max(1, pi.height + margin[0] + margin[2])
  const usable = Math.max(1, contentWidth - palettePad[1] - palettePad[3])
  const cols = Math.max(1, Math.floor((usable + hGap) / Math.max(1, itemW + hGap)))
  const rows = Math.max(1, Math.ceil(count / cols))
  return palettePad[0] + palettePad[2] + rows * itemH + Math.max(0, rows - 1) * vGap
}

function measureNode(
  item: CollapseDataNode,
  index: number,
  key: string,
  expandedSet: Set<string>,
  styles: ResolvedCollapseStyles,
  node: WidgetCanvasContext['node'],
  wc: Record<string, unknown>,
  contentWidth: number,
  nestedPad: [number, number, number, number],
  palettePad: [number, number, number, number],
  gap: number,
  paletteMode: boolean,
): number {
  const headerH = styles.headStyle.height + styles.headStyle.bottomLineWidth
  if (!expandedSet.has(key)) return headerH
  if (paletteMode) {
    return (
      headerH +
      paletteContentHeight(
        item.children ?? [],
        styles,
        palettePad,
        contentWidth,
        Math.max(0, Number(wc.paletteHGap ?? 10)),
        Math.max(0, Number(wc.paletteVGap ?? 10)),
      )
    )
  }
  const children = item.children ?? []
  if (children.length > 0) {
    const innerW = Math.max(1, contentWidth - nestedPad[1] - nestedPad[3])
    const childHeights = children.reduce(
      (sum, child, idx) =>
        sum +
        measureNode(
          child,
          idx,
          buildCollapseNodeKey(key, idx),
          expandedSet,
          styles,
          node,
          wc,
          innerW,
          nestedPad,
          palettePad,
          gap,
          paletteMode,
        ),
      Math.max(0, children.length - 1) * gap,
    )
    return headerH + nestedPad[0] + nestedPad[2] + childHeights
  }
  return headerH + resolveCollapseBodyHeight(styles.bodyStyle, item, node, index)
}

function CollapseCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, shapeShadowProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, dashArray, dashOffset } = ctx
  const wc = (node.widgetConfig as Record<string, unknown> | undefined) ?? {}
  const styles = resolveCollapseStyles(node)
  const data = resolveCollapseDataModel(node)
  const expandedSet = resolveCollapseExpandedKeys(node, data)
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const head = styles.headStyle
  const labelStyle = styles.labelStyle
  const iconStyle = styles.expandIconStyle
  const bodyStyle = styles.bodyStyle
  const paletteIconStyle = styles.paletteIconStyle
  const borderStyle = styles.borderStyle
  const scrollStyle = styles.scrollbarStyle
  const nestedPad = normalizeCollapseSpacing(wc.nestedPanelPadding ?? [10])
  const palettePad = normalizeCollapseSpacing(wc.palettePadding ?? 0)
  const gap = Math.max(0, Number(wc.gap ?? 0))
  const iconLabelGap = Math.max(0, Number(wc.iconLabelGap ?? 5))
  const isVertical = wc.vertical !== false
  const paletteMode = Boolean(wc.paletteMode)
  const isRootDisabled = Boolean(node.disabled)
  const borderRadii = normalizeCollapseSpacing(borderStyle.cornerRadius)
  const outerRadius = Math.max(0, Math.max(...borderRadii))
  const bgSource = isGradientPaint(node.fill) ? node.fill : effectiveFill || node.fill || 'transparent'
  const bgProps = paintStyle(bgSource, 0, 0, w, h, 'transparent')
  const contentHeight = data.reduce(
    (sum, item, idx) =>
      sum +
      measureNode(
        item,
        idx,
        buildCollapseNodeKey('', idx),
        expandedSet,
        styles,
        node,
        wc,
        w,
        nestedPad,
        palettePad,
        gap,
        paletteMode,
      ),
    Math.max(0, data.length - 1) * gap,
  )
  const overflowY = Math.max(0, contentHeight - h)

  const renderHeaderIcons = (
    icons: CollapseIconItem[],
    headerH: number,
    iconRect: { x: number; y: number; width: number; height: number },
    titleRect: { x: number; width: number },
    color: string,
  ): ReactNode[] =>
    icons.map((item, idx) => {
      const iw = Math.max(0, item.width ?? 16)
      const ih = Math.max(0, item.height ?? 16)
      if (iw <= 0 || ih <= 0) return null
      let x = titleRect.x + (item.offsetX ?? 0)
      if (item.position === 'onLabelLeft') x = titleRect.x - iw + (item.offsetX ?? 0)
      else if (item.position === 'onLabelRight') x = titleRect.x + titleRect.width + (item.offsetX ?? 0)
      else if (item.position === 'onFoldIconLeft') x = iconRect.x - iw + (item.offsetX ?? 0)
      else if (item.position === 'onFoldIconRight') x = iconRect.x + iconRect.width + (item.offsetX ?? 0)
      const y = headerH / 2 - ih / 2 + (item.offsetY ?? 0)
      if (!item.icon) return null
      return (
        <KonvaCollapseIcon
          key={`hicon-${idx}`}
          value={item.icon}
          color={color}
          x={x}
          y={y}
          width={iw}
          height={ih}
        />
      )
    })

  const renderPanel = (
    item: CollapseDataNode,
    index: number,
    pathPrefix: string,
    x: number,
    y: number,
    width: number,
  ): ReactNode => {
    if (item.visible === false) return null
    const key = buildCollapseNodeKey(pathPrefix, index)
    const expanded = expandedSet.has(key)
    const disabled = isRootDisabled || Boolean(item.disabled)
    const hovered = hoverKey === key && !disabled
    const state = resolveState(styles, disabled, expanded, hovered)
    const headerH = Math.max(1, head.height)
    const headerW = head.widthFull ? width : Math.max(1, Math.min(width, head.width))
    const bodyTop = headerH + Math.max(0, head.bottomLineWidth)
    const bodyHeight =
      expanded
        ? paletteMode
          ? paletteContentHeight(
              item.children ?? [],
              styles,
              palettePad,
              headerW,
              Math.max(0, Number(wc.paletteHGap ?? 10)),
              Math.max(0, Number(wc.paletteVGap ?? 10)),
            )
          : item.children && item.children.length > 0
            ? nestedPad[0] +
              nestedPad[2] +
              item.children.reduce(
                (sum, child, idx) =>
                  sum +
                  measureNode(
                    child,
                    idx,
                    buildCollapseNodeKey(key, idx),
                    expandedSet,
                    styles,
                    node,
                    wc,
                    Math.max(1, headerW - nestedPad[1] - nestedPad[3]),
                    nestedPad,
                    palettePad,
                    gap,
                    paletteMode,
                  ),
                Math.max(0, item.children.length - 1) * gap,
              )
            : resolveCollapseBodyHeight(bodyStyle, item, node, index)
        : 0
    const headerBgProps = paintStyle(state.background, x, y, headerW, headerH, 'transparent')
    const headerBgImage = imageUrl(state.backgroundImage)
    const headerImg = headerBgImage ? getCachedHtmlImage(headerBgImage) : null
    const labelFontParts = parseCollapseFont(state.labelFont)
    const fontStyle = [labelFontParts.fontStyle === 'italic' ? 'italic' : '', labelFontParts.fontWeight === 'bold' ? 'bold' : '']
      .filter(Boolean)
      .join(' ') || 'normal'
    const iconW = Math.max(1, iconStyle.width)
    const iconH = Math.max(1, iconStyle.height)
    const iconX =
      iconStyle.position === 'left'
        ? x + iconStyle.offsetX
        : iconStyle.position === 'center'
          ? x + (headerW - iconW) / 2 + iconStyle.offsetX
          : x + headerW - iconW + iconStyle.offsetX
    const iconY = y + (headerH - iconH) / 2 + iconStyle.offsetY
    const titleLeft = iconStyle.position === 'left' ? Math.max(0, iconX + iconW + iconLabelGap - x) : 0
    const titleRight = iconStyle.position === 'right' ? Math.max(0, x + headerW - iconX + iconLabelGap) : 0
    const titleX = x + titleLeft + labelStyle.offsetX
    const titleWidth = Math.max(1, headerW - titleLeft - titleRight)
    const titleY = y + labelStyle.offsetY
    const stateIconColor = expanded ? state.expandIconColor : state.collapseIconColor
    const bottomLineColor = state.bottomLineColor
    const bodyBorder = bodyStyle.background ? paintStyle(bodyStyle.background, x, bodyTop, headerW, bodyHeight, 'transparent') : null

    const renderPalette = (): ReactNode => {
      const children = item.children ?? []
      const list: Array<CollapseDataNode | null> = children.length > 0 ? children : [null, null, null]
      const margin = normalizeCollapseSpacing(paletteIconStyle.margin)
      const itemW = Math.max(1, paletteIconStyle.width + margin[1] + margin[3])
      const itemH = Math.max(1, paletteIconStyle.height + margin[0] + margin[2])
      const usable = Math.max(1, headerW - palettePad[1] - palettePad[3])
      const hGap = Math.max(0, Number(wc.paletteHGap ?? 10))
      const vGap = Math.max(0, Number(wc.paletteVGap ?? 10))
      const cols = Math.max(1, Math.floor((usable + hGap) / Math.max(1, itemW + hGap)))
      const corner = normalizeCollapseSpacing(paletteIconStyle.backgroundCornerRadius)
      return list.map((child, pIdx) => {
        const row = Math.floor(pIdx / cols)
        const col = pIdx % cols
        const px = x + palettePad[3] + margin[3] + col * (itemW + hGap)
        const py = bodyTop + palettePad[0] + margin[0] + row * (itemH + vGap)
        const itemDisabled = disabled || Boolean(child?.disabled)
        const paletteStyle = itemDisabled ? styles.disabledStyle : styles.selectStyle
        const paletteBg = paletteStyle.paletteIconBackground || paletteIconStyle.background || 'transparent'
        const paletteIcon = paletteStyle.paletteIcon || child?.icon || paletteIconStyle.icon
        const paletteColor = paletteStyle.paletteIconBlendColor || paletteIconStyle.blendColor || '#ffffff'
        const radiusArray = corner.map((n) => Math.max(0, n)) as [number, number, number, number]
        const bg = paletteBg !== 'transparent' ? paintStyle(paletteBg, px, py, paletteIconStyle.width, paletteIconStyle.height, 'transparent') : { fill: 'transparent' }
        return (
          <Group key={`palette-${pIdx}`} listening={false}>
            <Rect
              x={px}
              y={py}
              width={paletteIconStyle.width}
              height={paletteIconStyle.height}
              cornerRadius={radiusArray}
              {...bg}
              opacity={itemDisabled ? 0.5 : 1}
            />
            <KonvaCollapseIcon
              value={paletteIcon}
              color={paletteColor}
              x={px}
              y={py}
              width={paletteIconStyle.width}
              height={paletteIconStyle.height}
            />
          </Group>
        )
      })
    }

    const childPanels =
      expanded && !paletteMode && item.children && item.children.length > 0
        ? (() => {
            const innerW = Math.max(1, headerW - nestedPad[1] - nestedPad[3])
            const nodes: ReactNode[] = []
            let cy = bodyTop + nestedPad[0]
            item.children.forEach((child, idx) => {
              const childKey = buildCollapseNodeKey(key, idx)
              const childHeight = measureNode(
                child,
                idx,
                childKey,
                expandedSet,
                styles,
                node,
                wc,
                innerW,
                nestedPad,
                palettePad,
                gap,
                paletteMode,
              )
              nodes.push(renderPanel(child, idx, key, x + nestedPad[3], cy, innerW))
              cy += childHeight + gap
            })
            return nodes
          })()
        : null

    const bodyContent =
      expanded && !paletteMode && !(item.children && item.children.length > 0) ? (
        <Group>
          {bodyStyle.icon ? (() => {
            const iw = bodyStyle.iconWidthFull ? headerW - nestedPad[1] - nestedPad[3] : Math.max(1, bodyStyle.iconWidth)
            const ih = bodyStyle.iconHeightFull ? bodyHeight - nestedPad[0] - nestedPad[2] : Math.max(1, bodyStyle.iconHeight)
            const areaX = x + nestedPad[3]
            const areaY = bodyTop + nestedPad[0]
            const areaW = Math.max(1, headerW - nestedPad[1] - nestedPad[3])
            const areaH = Math.max(1, bodyHeight - nestedPad[0] - nestedPad[2])
            const ix =
              bodyStyle.iconAlign === 'left'
                ? areaX
                : bodyStyle.iconAlign === 'center'
                  ? areaX + (areaW - iw) / 2
                  : areaX + areaW - iw
            const iy =
              bodyStyle.iconVAlign === 'top'
                ? areaY
                : bodyStyle.iconVAlign === 'middle'
                  ? areaY + (areaH - ih) / 2
                  : areaY + areaH - ih
            return (
              <KonvaCollapseIcon
                value={bodyStyle.icon}
                color={state.labelColor}
                x={ix}
                y={iy}
                width={iw}
                height={ih}
              />
            )
          })() : null}
          {item.body ? (
            <Text
              x={x + nestedPad[3]}
              y={bodyTop + nestedPad[0]}
              width={Math.max(1, headerW - nestedPad[1] - nestedPad[3])}
              height={Math.max(1, bodyHeight - nestedPad[0] - nestedPad[2])}
              text={item.body}
              fill={state.labelColor}
              fontFamily={labelFontParts.fontFamily}
              fontSize={labelFontParts.fontSize}
              fontStyle={fontStyle}
              ellipsis
              wrap="none"
              listening={false}
            />
          ) : null}
        </Group>
      ) : null

    const headerBgImageElement =
      headerBgImage && headerImg ? (
        <Group
          clipFunc={(context) => {
            context.beginPath()
            context.rect(x, y, headerW, headerH)
          }}
          listening={false}
        >
          <KonvaImage image={headerImg} x={x} y={y} width={headerW} height={headerH} />
        </Group>
      ) : null

    return (
      <Group key={key}>
        <Group
          clipFunc={(context) => {
            context.beginPath()
            context.rect(x, y, headerW, headerH)
          }}
          onMouseEnter={() => setHoverKey(key)}
          onMouseLeave={() => setHoverKey((prev) => (prev === key ? null : prev))}
        >
          <Rect x={x} y={y} width={headerW} height={headerH} {...headerBgProps} />
          {headerBgImageElement}
        </Group>
        {head.bottomLineWidth > 0 ? (
          <Rect
            x={x}
            y={y + headerH}
            width={headerW}
            height={head.bottomLineWidth}
            fill={bottomLineColor}
            listening={false}
          />
        ) : null}
        {headerH > 0 ? (
          <Group listening={false}>
            <KonvaCollapseIcon
              value={expanded ? iconStyle.expandIcon : iconStyle.collapseIcon || iconStyle.expandIcon}
              color={stateIconColor}
              x={iconX}
              y={iconY}
              width={iconW}
              height={iconH}
              rotation={expanded ? iconStyle.expandRotation : iconStyle.collapseRotation}
              expanded={expanded}
            />
            {labelStyle.visible ? (
              <Text
                x={titleX}
                y={titleY}
                width={titleWidth}
                height={headerH}
                text={item.displayName}
                fill={state.labelColor}
                fontFamily={labelFontParts.fontFamily}
                fontSize={labelFontParts.fontSize}
                fontStyle={fontStyle}
                align={labelStyle.align}
                verticalAlign={labelStyle.vAlign}
                ellipsis
                wrap="none"
                listening={false}
              />
            ) : null}
            {renderHeaderIcons(
              resolveCollapseStateIcons(
                disabled
                  ? styles.disabledStyle
                  : expanded
                    ? styles.selectStyle
                    : hovered
                      ? styles.hoverStyle
                      : { ...styles.hoverStyle, icons: [] },
                head.icons,
              ),
              headerH,
              { x: iconX, y: iconY, width: iconW, height: iconH },
              { x: titleX, width: Math.max(1, titleWidth - Math.abs(labelStyle.offsetX)) },
              state.labelColor,
            )}
          </Group>
        ) : null}
        {expanded ? (
          <Group listening={false}>
            {bodyBorder ? (
              <Rect x={x} y={bodyTop} width={headerW} height={bodyHeight} {...bodyBorder} listening={false} />
            ) : null}
            {paletteMode ? renderPalette() : null}
            {childPanels}
            {bodyContent}
          </Group>
        ) : null}
      </Group>
    )
  }

  const renderVertical = (): ReactNode => {
    let cursorY = 0
    return data.map((item, index) => {
      const key = buildCollapseNodeKey('', index)
      const panelHeight = measureNode(
        item,
        index,
        key,
        expandedSet,
        styles,
        node,
        wc,
        w,
        nestedPad,
        palettePad,
        gap,
        paletteMode,
      )
      const element = renderPanel(item, index, '', 0, cursorY, w)
      cursorY += panelHeight + gap
      return element
    })
  }

  const renderHorizontal = (): ReactNode => {
    const rows: ReactNode[] = []
    let cursorX = 0
    data.forEach((item, index) => {
      const key = buildCollapseNodeKey('', index)
      const expanded = expandedSet.has(key)
      const headerW = Math.max(1, head.height)
      const panelW = expanded ? Math.max(headerW, Math.min(w, head.widthFull ? w : head.width)) : headerW
      rows.push(renderPanel(item, index, '', cursorX, 0, panelW))
      cursorX += panelW + gap
    })
    return rows
  }

  const barW = Math.max(1, scrollStyle.scrollbarWidth)
  const interactive = Math.max(0, scrollStyle.scrollbarInteractiveSize)
  const track = { ...DEFAULT_COLLAPSE_TRACK_STYLE, ...(scrollStyle.trackStyle ?? {}) }
  const trackW = Math.max(barW, interactive) + Math.max(0, track.extendSize) * 2
  const showBar = scrollStyle.scrollable && overflowY > 0.5 && !scrollStyle.autoHideScrollbar
  const pad = scrollStyle.padding
  const trackH = Math.max(0, h - pad[0] - pad[2])
  const thumbH = overflowY > 0 ? Math.max(16, trackH * (h / (h + overflowY))) : trackH
  const trackX = w - pad[1] - scrollStyle.scrollbarGap - trackW
  const thumbX = w - pad[1] - scrollStyle.scrollbarGap - barW

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={borderRadii}
        {...bgProps}
        stroke={borderStyle.width > 0 ? borderStyle.color : effectiveStroke}
        strokeWidth={borderStyle.width > 0 ? borderStyle.width : Math.max(0, effectiveStrokeWidth || 0)}
        dash={borderStyle.pattern.length > 0 ? borderStyle.pattern : dashArray}
        dashOffset={borderStyle.dashOffset || dashOffset}
        lineCap={borderStyle.cap}
        lineJoin={borderStyle.join}
        {...shapeShadowProps}
      />
      <Group
        clipFunc={(context) => {
          context.beginPath()
          const radius = borderRadii[0] ?? outerRadius
          if (context.roundRect) context.roundRect(0, 0, w, h, Math.max(0, radius))
          else context.rect(0, 0, w, h)
        }}
      >
        {isVertical ? renderVertical() : renderHorizontal()}
      </Group>
      {showBar ? (
        <>
          <Rect
            x={trackX}
            y={pad[0]}
            width={trackW}
            height={trackH}
            cornerRadius={Math.max(1, normalizeCollapseSpacing(track.cornerRadius)[0])}
            fill={track.color || 'rgba(148,163,184,0.18)'}
            listening={false}
          />
          <Rect
            x={thumbX}
            y={pad[0]}
            width={barW}
            height={thumbH}
            cornerRadius={barW / 2}
            fill={scrollStyle.scrollbarColor}
            listening={false}
          />
        </>
      ) : null}
      {wc.loading ? (
        <Group listening={false}>
          <Rect
            width={w}
            height={h}
            cornerRadius={borderRadii}
            fill={styles.loadingStyle.background}
            opacity={0.9}
            listening={false}
          />
          {(() => {
            const ls = styles.loadingStyle
            const lx = (w - ls.width) / 2 + ls.offsetX
            const ly = (h - ls.height) / 2 + ls.offsetY
            if (imageUrl(ls.image)) {
              const img = getCachedHtmlImage(imageUrl(ls.image))
              return img ? <KonvaImage image={img} x={lx} y={ly} width={ls.width} height={ls.height} listening={false} /> : null
            }
            return (
              <Text
                x={lx}
                y={ly}
                width={ls.width}
                height={ls.height}
                text={ls.image?.startsWith('drawing.') ? '◌' : ls.image || '...'}
                fill="#e2e8f0"
                fontSize={Math.max(10, Math.min(ls.width, ls.height) * 0.25)}
                align="center"
                verticalAlign="middle"
                listening={false}
              />
            )
          })()}
        </Group>
      ) : null}
    </Group>
  )
}

export const collapsePanelWidget: WidgetDefinition = {
  type: 'collapse-panel',
  label: '折叠面板',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 346 },
  dataEditorKind: 'collapse-model',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="5" width="20" height="6" rx="1.5" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.4" /><path d="M19 7.5 21 9 23 7.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><rect x="4" y="13" width="20" height="10" rx="1.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <CollapseCanvas {...ctx} />,
}

export { resolveCollapseDataModel }
