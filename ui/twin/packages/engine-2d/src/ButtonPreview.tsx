import type { Node2D } from '@twin-studio/schema'
import { useMemo, useState, type CSSProperties } from 'react'

import { resolveButtonTooltip, resolveButtonVisual } from './buttonStyle'
import { paintToBackgroundStyle } from './GradientColorPicker'

function runButtonEvent(node: Node2D, event: Record<string, unknown>) {
  const code = node.widgetConfig?.buttonEventCode?.trim()
  if (!code) return
  try {
    const fn = new Function('event', 'data', 'view', code)
    fn({ ...event, value: node.value }, node, { width: node.width, height: node.height, id: node.id, name: node.name })
  } catch (error) {
    console.warn('[button] component event failed:', error)
  }
}

export function ButtonPreview({
  node,
  scale,
}: {
  node: Node2D
  scale: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
}) {
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focused, setFocused] = useState(false)
  const S = scale || 1
  const px = (v: number) => v * S
  const isDisabled = Boolean(node.disabled)
  const visual = resolveButtonVisual(node, isDisabled ? 'disabled' : pressed ? 'active' : hovered ? 'hover' : 'normal')
  const tooltip = useMemo(() => resolveButtonTooltip(node), [node])

  const label = visual.labelText || '按钮'
  const alignJustify =
    visual.align === 'left' ? 'flex-start' : visual.align === 'right' ? 'flex-end' : 'center'
  const vertical = visual.iconPosition === 'top' || visual.iconPosition === 'bottom'
  const iconFirst = visual.iconPosition === 'left' || visual.iconPosition === 'top'

  const iconStyle: CSSProperties = {
    width: px(visual.iconWidth),
    height: px(visual.iconHeight),
    flexShrink: 0,
    transform: `translate(${px(visual.iconOffsetX)}px, ${px(visual.iconOffsetY)}px)`,
  }

  const iconNode = visual.iconUrl ? (
    <span
      style={{
        ...iconStyle,
        backgroundColor: visual.iconColor,
        WebkitMaskImage: `url(${visual.iconUrl})`,
        WebkitMaskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskImage: `url(${visual.iconUrl})`,
        maskSize: 'contain',
        maskRepeat: 'no-repeat',
        maskPosition: 'center',
      }}
    />
  ) : visual.iconRaw ? (
    <span
      style={{
        ...iconStyle,
        color: visual.iconColor,
        fontSize: px(Math.max(10, visual.iconHeight)),
        lineHeight: `${px(visual.iconHeight)}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {visual.iconRaw}
    </span>
  ) : null

  const labelNode = visual.labelVisible ? (
    <span
      style={{
        color: visual.labelColor,
        fontFamily: visual.fontFamily,
        fontSize: px(visual.fontSize),
        fontWeight: visual.fontWeight === 'bold' ? 700 : 400,
        fontStyle: visual.fontStyle,
        textDecoration: visual.labelDecoration === 'none' ? undefined : visual.labelDecoration,
        letterSpacing: px(visual.labelLetterSpacing),
        lineHeight: visual.labelLineHeight > 0 ? `${px(visual.labelLineHeight)}px` : 1.2,
        transform: `translate(${px(visual.labelOffsetX)}px, ${px(visual.labelOffsetY)}px)`,
        WebkitTextStroke: visual.labelStrokeWidth > 0 ? `${px(visual.labelStrokeWidth)}px ${visual.labelStrokeColor}` : undefined,
        textShadow:
          visual.labelShadowBlur > 0 || visual.labelShadowOffsetX !== 0 || visual.labelShadowOffsetY !== 0
            ? `${px(visual.labelShadowOffsetX)}px ${px(visual.labelShadowOffsetY)}px ${px(visual.labelShadowBlur)}px ${visual.labelShadowColor}`
            : undefined,
        whiteSpace: 'nowrap',
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      {label}
    </span>
  ) : null

  const backgroundPaint = paintToBackgroundStyle(visual.background, '#0284c7')
  const backgroundImageLayers = [
    visual.backgroundImage ? `url(${visual.backgroundImage})` : null,
    backgroundPaint.backgroundImage,
  ].filter(Boolean)
  const buttonStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: alignJustify,
    flexDirection: vertical ? (visual.iconPosition === 'top' ? 'column' : 'column-reverse') : 'row',
    gap: px(visual.iconGap + (vertical ? visual.labelVGap : 0)),
    padding: `${px(visual.paddingTop)}px ${px(visual.paddingRight)}px ${px(visual.paddingBottom)}px ${px(visual.paddingLeft)}px`,
    backgroundColor: backgroundPaint.backgroundColor ?? 'transparent',
    backgroundImage: backgroundImageLayers.length > 0 ? backgroundImageLayers.join(', ') : undefined,
    backgroundSize: visual.backgroundImage ? 'cover' : undefined,
    backgroundPosition: visual.backgroundImage ? 'center' : undefined,
    backgroundRepeat: 'no-repeat',
    borderStyle: visual.borderType,
    borderColor: visual.borderColor,
    borderWidth: px(visual.borderWidth),
    borderRadius: visual.circleShape ? '50%' : px(visual.borderRadius),
    outline: 'none',
    cursor: visual.cursor,
    transform: `scale(${visual.scale})`,
    overflow: 'hidden',
    transition: visual.transitionEnabled
      ? `transform ${visual.transitionDuration}ms ${visual.transitionEasing}, background-color ${visual.transitionDuration}ms ${visual.transitionEasing}, border-color ${visual.transitionDuration}ms ${visual.transitionEasing}, color ${visual.transitionDuration}ms ${visual.transitionEasing}`
      : undefined,
  }

  const tipStyle: CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: '100%',
    transform: 'translateX(-50%)',
    marginTop: px(6),
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    gap: px(6),
    padding: `${px(4)}px ${px(8)}px`,
    borderRadius: px(6),
    background: String(tooltip?.style.background ?? '#0f172a'),
    color: String(tooltip?.style.color ?? '#e2e8f0'),
    border: `${Math.max(1, px(1))}px solid ${String(tooltip?.style.borderColor ?? '#334155')}`,
    fontSize: px(12),
    lineHeight: 1.4,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    width: tooltip?.width ? px(tooltip.width) : undefined,
    height: tooltip?.height ? px(tooltip.height) : undefined,
    overflow: 'hidden',
  }

  return (
    <div className="relative h-full w-full" style={{ overflow: 'visible' }}>
      <button
        type="button"
        disabled={visual.disabled && !visual.triggerEventWhenDisabled}
        aria-disabled={visual.disabled}
        title={undefined}
        className="button-preview-root"
        style={buttonStyle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false)
          setPressed(false)
        }}
        onMouseDown={(e) => {
          if (e.button !== 0) return
          setPressed(true)
        }}
        onMouseUp={() => setPressed(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          setPressed(false)
        }}
        onClick={(e) => {
          if (visual.disabled && !visual.triggerEventWhenDisabled) return
          runButtonEvent(node, { kind: 'click', type: 'click', nodeId: node.id, trigger: 'click', nativeEvent: e.nativeEvent })
        }}
      >
        {iconFirst ? iconNode : null}
        {labelNode}
        {iconFirst ? null : iconNode}
      </button>
      {tooltip && (hovered || focused) ? (
        <span style={tipStyle}>
          {tooltip.image ? (
            <img
              src={tooltip.image}
              alt=""
              style={{ width: px(16), height: px(16), objectFit: 'contain', flexShrink: 0 }}
            />
          ) : null}
          {tooltip.text ? <span>{tooltip.text}</span> : null}
        </span>
      ) : null}
    </div>
  )
}
