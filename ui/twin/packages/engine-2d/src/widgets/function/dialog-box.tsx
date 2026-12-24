import type Konva from 'konva'
import type { Node2D } from '@twin-studio/schema'
import type { KonvaEventObject } from 'konva/lib/Node'
import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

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
  return img && img.naturalWidth > 0 ? img : null
}

const ICON_URL_RE = /^(https?:|data:image\/|blob:|\/|\.\/)/i

function DialogIcon(props: {
  raw?: string
  fallback: string
  width: number
  height: number
  color?: string
  listening?: boolean
}) {
  const { raw, fallback, width, height, color = '#cbd5e1', listening = false } = props
  const value = (raw ?? '').trim()
  const isUrl = ICON_URL_RE.test(value)
  const img = useHtmlImage(isUrl ? value : undefined)
  if (isUrl && img) {
    return <KonvaImage image={img} width={width} height={height} listening={listening} />
  }
  return (
    <Text
      width={width}
      height={height}
      align="center"
      verticalAlign="middle"
      text={isUrl ? fallback : value || fallback}
      fill={color}
      fontSize={Math.max(10, Math.min(width, height) * 0.82)}
      fontStyle="bold"
      listening={listening}
    />
  )
}

export const dialogBoxWidget: WidgetDefinition = {
  type: 'dialog-box',
  label: '弹框容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 210 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" /><line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.4" /><circle cx="20.5" cy="8.5" r="1.1" fill="currentColor" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, mode, updateNode, canvasScale }) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const cr = Math.max(0, node.cornerRadius ?? 8)

    const headVisible = wc.dialogTitleVisible !== false
    const headHeight = Math.max(20, wc.dialogHeadHeight ?? 32)
    const headBorderW = Math.max(0, wc.dialogHeadBorderWidth ?? 1)
    const headBorderColor = wc.dialogHeadBorderColor ?? '#334155'
    const titleBg = wc.dialogTitleBg ?? '#1e293b'
    const titleColor = wc.dialogTitleColor ?? '#f8fafc'
    const titleSize = Math.max(8, wc.dialogTitleFontSize ?? 12)
    const titleFontFamily = wc.dialogTitleFontFamily || undefined
    const titleFontWeight = wc.dialogTitleFontWeight === 'bold' ? 'bold' : 'normal'
    const titleFontStyle = wc.dialogTitleFontStyle === 'italic' ? 'italic' : 'normal'
    const titleFontStyleValue =
      [titleFontStyle === 'italic' ? 'italic' : '', titleFontWeight === 'bold' ? 'bold' : '']
        .filter(Boolean)
        .join(' ') || 'normal'
    const headLeftPad = Math.max(0, wc.dialogHeadLeftPadding ?? 12)
    const headRightPad = Math.max(0, wc.dialogHeadRightPadding ?? 12)
    const closable = wc.dialogClosable !== false
    const maximizable = Boolean(wc.dialogMaximizable)
    const iconGap = Math.max(0, wc.dialogHeadIconGap ?? 6)
    const closeW = Math.max(8, wc.dialogCloseIconWidth ?? 16)
    const closeH = Math.max(8, wc.dialogCloseIconHeight ?? 16)
    const maxW = 16
    const maxH = 16

    const footerVisible = wc.dialogFooterVisible !== false
    const footerH = footerVisible ? Math.max(24, wc.dialogFooterHeight ?? 44) : 0
    const footerBorderW = Math.max(0, wc.dialogFooterBorderWidth ?? 1)
    const footerBorderColor = wc.dialogFooterBorderColor ?? '#334155'
    const buttonW = Math.max(28, wc.dialogButtonWidth ?? 58)
    const buttonH = Math.max(18, wc.dialogButtonHeight ?? 26)
    const buttonGap = Math.max(0, wc.dialogFooterButtonGap ?? 8)
    const footerRightPad = Math.max(0, wc.dialogFooterRightPadding ?? 12)
    const buttonRadius = Math.max(0, wc.dialogButtonRadius ?? 4)
    const buttonBorderW = Math.max(0, wc.dialogButtonBorderWidth ?? 1)

    const bodyTop = headVisible ? headHeight + headBorderW : 0
    const bodyHeight = Math.max(0, h - bodyTop - footerH)
    const bodyPadTop = Math.max(0, wc.dialogBodyPaddingTop ?? 14)
    const bodyPadRight = Math.max(0, wc.dialogBodyPaddingRight ?? 14)
    const bodyPadBottom = Math.max(0, wc.dialogBodyPaddingBottom ?? 14)
    const bodyPadLeft = Math.max(0, wc.dialogBodyPaddingLeft ?? 14)

    const cancelText = wc.dialogCancelText?.trim() || '取消'
    const confirmText = wc.dialogConfirmText?.trim() || '确定'
    const cancelBg = wc.dialogCancelBg ?? '#1e293b'
    const cancelColor = wc.dialogCancelTextColor ?? '#cbd5e1'
    const cancelFontSize = Math.max(8, wc.dialogCancelFontSize ?? 11)
    const cancelBorder = wc.dialogCancelBorderColor ?? '#475569'
    const cancelHover = wc.dialogCancelHoverBg ?? '#334155'
    const cancelActive = wc.dialogCancelActiveBg ?? '#475569'
    const confirmBg = wc.dialogConfirmBg ?? '#0284c7'
    const confirmColor = wc.dialogConfirmTextColor ?? '#ffffff'
    const confirmFontSize = Math.max(8, wc.dialogConfirmFontSize ?? 11)
    const confirmBorder = wc.dialogConfirmBorderColor ?? '#0284c7'
    const confirmHover = wc.dialogConfirmHoverBg ?? '#0369a1'
    const confirmActive = wc.dialogConfirmActiveBg ?? '#075985'

    const footerTop = h - footerH
    const buttonY = footerTop + footerBorderW + Math.max(0, (footerH - footerBorderW - buttonH) / 2)
    const confirmX = w - footerRightPad - buttonW
    const cancelX = confirmX - buttonGap - buttonW

    const runDialogFunction = (code: string | undefined, type: 'ok' | 'cancel' | 'close') => {
      const source = (code ?? '').trim()
      if (!source) return
      try {
        const runner = new Function('dialog', 'event', source)
        runner(
          { id: node.id, name: node.name, type: node.type },
          { type, nodeId: node.id },
        )
      } catch (error) {
        console.warn('[dialog-box] component function failed:', error)
      }
    }

    const renderButton = (options: {
      key: 'cancel' | 'ok'
      x: number
      label: string
      icon?: string
      bg: string
      textColor: string
      fontSize: number
      borderColor: string
      hoverBg: string
      activeBg: string
      code?: string
    }) => {
      const iconValue = (options.icon ?? '').trim()
      const fallbackIcon = options.key === 'ok' ? '✓' : '×'
      const hasIcon = true
      const iconSize = Math.min(buttonH - 10, 14)
      return (
        <Group key={options.key} x={options.x} y={buttonY} listening>
          <Rect
            width={buttonW}
            height={buttonH}
            cornerRadius={buttonRadius}
            fill={options.bg}
            stroke={options.borderColor}
            strokeWidth={buttonBorderW}
            onMouseEnter={(e) => { (e.target as Konva.Rect).setAttr('fill', options.hoverBg) }}
            onMouseLeave={(e) => { (e.target as Konva.Rect).setAttr('fill', options.bg) }}
            onMouseDown={(e) => { (e.target as Konva.Rect).setAttr('fill', options.activeBg) }}
            onMouseUp={(e) => { (e.target as Konva.Rect).setAttr('fill', options.hoverBg) }}
            onClick={(e: KonvaEventObject<MouseEvent>) => {
              e.cancelBubble = true
              ;(e.target as Konva.Rect).setAttr('fill', options.hoverBg)
              runDialogFunction(options.code, options.key === 'ok' ? 'ok' : 'cancel')
            }}
          />
          {hasIcon ? (
            <Group y={(buttonH - iconSize) / 2}>
              <DialogIcon
                raw={iconValue}
                fallback={fallbackIcon}
                width={iconSize}
                height={iconSize}
                color={options.textColor}
              />
            </Group>
          ) : null}
          <Text
            x={hasIcon ? iconSize + 4 : 0}
            y={0}
            width={hasIcon ? Math.max(8, buttonW - iconSize - 8) : buttonW}
            height={buttonH}
            align="center"
            verticalAlign="middle"
            text={options.label}
            fill={options.textColor}
            fontSize={options.fontSize}
            fontStyle={options.key === 'ok' ? 'bold' : 'normal'}
            ellipsis
            wrap="none"
            listening={false}
          />
        </Group>
      )
    }

    const bgFill = effectiveFill === 'transparent' || effectiveFill === 'none' ? 'transparent' : (effectiveFill || '#ffffff')
    const maximized = Boolean(wc.dialogMaximized)
    const toggleMaximize = (event: KonvaEventObject<MouseEvent>) => {
      event.cancelBubble = true
      if (!updateNode) return
      if (maximized) {
        const restore = wc.dialogRestoreRect && typeof wc.dialogRestoreRect === 'object' ? wc.dialogRestoreRect as Record<string, unknown> : {}
        updateNode({
          ...(typeof restore.x === 'number' ? { x: restore.x } : {}),
          ...(typeof restore.y === 'number' ? { y: restore.y } : {}),
          ...(typeof restore.width === 'number' ? { width: restore.width } : {}),
          ...(typeof restore.height === 'number' ? { height: restore.height } : {}),
          widgetConfig: { ...wc, dialogMaximized: false, dialogRestoreRect: undefined } as Node2D['widgetConfig'],
        })
      } else {
        const stage = event.target.getStage()
        const scale = Math.max(0.01, Number(canvasScale) || 1)
        const stageW = stage ? stage.width() / scale : w
        const stageH = stage ? stage.height() / scale : h
        const restoreRect = { x: node.x, y: node.y, width: w, height: h }
        updateNode({
          x: 0,
          y: 0,
          width: Math.max(120, stageW),
          height: Math.max(80, stageH),
          widgetConfig: { ...wc, dialogMaximized: true, dialogRestoreRect: restoreRect } as Node2D['widgetConfig'],
        })
      }
    }
    const loadingEnabled = Boolean(wc.dialogLoading)
    const loadingBg = wc.dialogLoadingBackground ?? '#0f172a'
    const loadingW = Math.max(8, wc.dialogLoadingWidth ?? 64)
    const loadingH = Math.max(8, wc.dialogLoadingHeight ?? 64)
    const loadingX = (w - loadingW) / 2 + (wc.dialogLoadingOffsetX ?? 0)
    const loadingY = (h - loadingH) / 2 + (wc.dialogLoadingOffsetY ?? 0)
    const loadingImage = (wc.dialogLoadingImage ?? '').trim()

    return (
      <Group
        {...commonProps}
        draggable={mode === 'preview' ? Boolean(wc.dialogMovable) : Boolean(commonProps.draggable)}
      >
        {wc.dialogModal ? (
          <Rect
            x={-12}
            y={-12}
            width={w + 24}
            height={h + 24}
            cornerRadius={cr + 6}
            fill="rgba(2,6,23,0.45)"
            listening={false}
          />
        ) : null}
        <Rect width={w} height={h} cornerRadius={cr} fill={bgFill} {...strokeProps} />

        {headVisible ? (
          <>
            <Rect width={w} height={headHeight} cornerRadius={[cr, cr, 0, 0]} fill={titleBg} listening={false} />
            <Text
              x={headLeftPad}
              y={0}
              width={Math.max(20, w - headLeftPad - headRightPad - (closable ? closeW + iconGap : 0) - (maximizable ? maxW + iconGap : 0))}
              height={headHeight}
              align="left"
              verticalAlign="middle"
              text={node.text || '弹窗标题'}
              fill={titleColor}
              fontSize={titleSize}
              fontFamily={titleFontFamily}
              fontStyle={titleFontStyleValue}
              ellipsis
              wrap="none"
              listening={false}
            />
            {maximizable ? (
              <Group
                x={
                  closable
                    ? w - headRightPad - closeW - iconGap - maxW
                    : w - headRightPad - maxW
                }
                y={(headHeight - headBorderW - maxH) / 2}
                listening
                onClick={toggleMaximize}
                onMouseEnter={(e) => {
                  const container = e.target.getStage()?.container()
                  if (container) container.style.cursor = 'pointer'
                }}
                onMouseLeave={(e) => {
                  const container = e.target.getStage()?.container()
                  if (container) container.style.cursor = 'default'
                }}
              >
                <Rect width={maxW} height={maxH} fill="rgba(0,0,0,0.001)" />
                <DialogIcon raw={wc.dialogMaxIcon} fallback={maximized ? '❐' : '□'} width={maxW} height={maxH} color={titleColor} />
              </Group>
            ) : null}
            {closable ? (
              <Group
                x={w - headRightPad - closeW}
                y={(headHeight - headBorderW - closeH) / 2}
                listening
                onClick={(e) => {
                  e.cancelBubble = true
                  runDialogFunction(wc.dialogCloseCode, 'close')
                }}
              >
                <Rect width={closeW} height={closeH} fill="rgba(0,0,0,0.001)" />
                <DialogIcon raw={wc.dialogCloseIcon} fallback="×" width={closeW} height={closeH} color={titleColor} />
              </Group>
            ) : null}
            {headBorderW > 0 ? (
              <Line
                points={[0, headHeight, w, headHeight]}
                stroke={headBorderColor}
                strokeWidth={headBorderW}
                listening={false}
              />
            ) : null}
          </>
        ) : null}

        {wc.dialogMatchBg ? (
          <Rect
            x={0}
            y={bodyTop}
            width={w}
            height={bodyHeight}
            fill={wc.dialogMatchBg}
            listening={false}
          />
        ) : null}
        <Text
          x={bodyPadLeft}
          y={bodyTop + bodyPadTop}
          width={Math.max(12, w - bodyPadLeft - bodyPadRight)}
          height={Math.max(12, bodyHeight - bodyPadTop - bodyPadBottom)}
          text={wc.dialogMessage || '弹窗内容区域(可配置提示信息或放置子组件)'}
          fill="#94a3b8"
          fontSize={11}
          ellipsis
          listening={false}
        />

        {footerVisible ? (
          <Group>
            {footerBorderW > 0 ? (
              <Line
                points={[0, footerTop, w, footerTop]}
                stroke={footerBorderColor}
                strokeWidth={footerBorderW}
                listening={false}
              />
            ) : null}
            {renderButton({
              key: 'cancel',
              x: cancelX,
              label: cancelText,
              icon: wc.dialogCancelIcon,
              bg: cancelBg,
              textColor: cancelColor,
              fontSize: cancelFontSize,
              borderColor: cancelBorder,
              hoverBg: cancelHover,
              activeBg: cancelActive,
              code: wc.dialogCancelCode,
            })}
            {renderButton({
              key: 'ok',
              x: confirmX,
              label: confirmText,
              icon: wc.dialogConfirmIcon,
              bg: confirmBg,
              textColor: confirmColor,
              fontSize: confirmFontSize,
              borderColor: confirmBorder,
              hoverBg: confirmHover,
              activeBg: confirmActive,
              code: wc.dialogOkCode,
            })}
          </Group>
        ) : null}

        {loadingEnabled ? (
          <Group listening={false}>
            <Rect width={w} height={h} cornerRadius={cr} fill={loadingBg} opacity={0.82} />
            <Group x={loadingX} y={loadingY}>
              <DialogIcon
                raw={loadingImage}
                fallback="⟳"
                width={loadingW}
                height={loadingH}
                color="#e2e8f0"
              />
            </Group>
          </Group>
        ) : null}

        {wc.dialogResizable ? (
          mode === 'preview' ? (
            <Group
              x={w - 12}
              y={h - 12}
              draggable
              onMouseEnter={(e) => {
                const container = e.target.getStage()?.container()
                if (container) container.style.cursor = 'nwse-resize'
              }}
              onMouseLeave={(e) => {
                const container = e.target.getStage()?.container()
                if (container) container.style.cursor = 'default'
              }}
              onDragEnd={(e) => {
                const target = e.target
                const dx = target.x() - (w - 12)
                const dy = target.y() - (h - 12)
                target.position({ x: w - 12, y: h - 12 })
                updateNode?.({
                  width: Math.max(120, Math.round(w + dx)),
                  height: Math.max(80, Math.round(h + dy)),
                })
              }}
            >
              <Rect width={12} height={12} fill="rgba(0,0,0,0.001)" />
              <Line points={[2, 9, 9, 2]} stroke="#94a3b8" strokeWidth={1} />
              <Line points={[6, 9, 9, 6]} stroke="#94a3b8" strokeWidth={1} />
            </Group>
          ) : (
            <Group listening={false} opacity={0.55}>
              <Line points={[w - 10, h - 3, w - 3, h - 10]} stroke="#94a3b8" strokeWidth={1} />
              <Line points={[w - 6, h - 3, w - 3, h - 6]} stroke="#94a3b8" strokeWidth={1} />
            </Group>
          )
        ) : null}
      </Group>
    )
  },
}
