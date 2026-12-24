import {
  DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES,
  paintToBackgroundStyle,
  paintToCss,
  parseSelectFont,
  resolveDropdownProperties,
  resolveDropdownRows,
  resolveDropdownTransitionCss,
  resolveSelectConfig,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'
import type { CSSProperties } from 'react'

type PreviewRowState = 'normal' | 'hover' | 'selected' | 'disabled'

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test(raw.trim())
}
function spacing(value: unknown, fallback: [number, number, number, number]) {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => Number(v) || 0)
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0] as [number, number, number, number]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value] as [number, number, number, number]
  return fallback
}
function backgroundStyle(value: unknown, fallback = 'transparent'): CSSProperties {
  const raw = typeof value === 'string' ? value : ''
  if (!raw.trim()) return paintToBackgroundStyle(fallback, fallback)
  if (isUrl(raw)) {
    return { backgroundImage: `url("${raw}")`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }
  }
  return paintToBackgroundStyle(raw, fallback)
}

function SampleRow({
  label,
  state,
  index,
  dd,
  row,
  kind,
  showHeaderLine,
  isLast,
}: {
  label: string
  state: PreviewRowState
  index: number
  dd: Record<string, any>
  row?: {
    rowHeight: number
    background?: string
    labelColor?: string
    badges: Array<Record<string, any> | string>
    selectable: boolean
  }
  kind: 'select' | 'template' | 'multi' | 'side-menu'
  showHeaderLine: boolean
  isLast: boolean
}) {
  const pattern = Array.isArray(dd.rowBackgroundPattern)
    ? dd.rowBackgroundPattern.map((v: unknown) => String(v ?? '')).filter(Boolean)
    : []
  const stateStyle =
    state === 'disabled'
      ? record(dd.disabledStyle)
      : state === 'selected'
        ? record(dd.selectStyle)
        : state === 'hover'
          ? record(dd.hoverStyle)
          : {}
  const rowBg =
    row?.background ||
    (typeof stateStyle.background === 'string' && stateStyle.background.trim()
      ? stateStyle.background
      : pattern.length > 0
        ? pattern[index % pattern.length]
        : 'transparent')
  const stateBgImage =
    state === 'disabled'
      ? dd.disabledStyle?.backgroundImage
      : state === 'selected'
        ? dd.selectStyle?.backgroundImage
        : state === 'hover'
          ? dd.hoverStyle?.backgroundImage
          : ''
  const rowBgImage = stateBgImage || dd.rowBackgroundImage
  const labelStyle = record(dd.labelStyle)
  const font = parseSelectFont(typeof labelStyle.font === 'string' ? labelStyle.font : undefined, 14)
  const fallbackColor = labelStyle.color || '#5bb5f9'
  const rowColor =
    row?.labelColor ||
    (state === 'disabled'
      ? dd.disabledStyle?.labelColor
      : state === 'selected'
        ? dd.selectStyle?.labelColor
        : state === 'hover'
          ? dd.hoverStyle?.labelColor
          : fallbackColor) ||
    fallbackColor
  const rowPadding = spacing(dd.rowPadding, [0, 20, 0, 20])
  const rowLine = record(dd.rowLineStyle)
  const separator = record(dd.separatorStyle)
  const rowLineWidth = Math.max(0, num(rowLine.width, 0))
  const separatorWidth = Math.max(0, num(separator.width, 0.8))
  const bottomWidth = rowLineWidth > 0 ? rowLineWidth : separatorWidth
  const bottomColor = rowLineWidth > 0 ? rowLine.color : separator.color
  const bottomPattern = rowLineWidth > 0 && Array.isArray(rowLine.pattern) && rowLine.pattern.length > 0
  const iconStyle = record(dd.iconStyle)
  const iconRaw = String(iconStyle.icon || dd.rowIcon || '')
  const iconW = Math.max(0, num(iconStyle.width, 12))
  const iconH = Math.max(0, num(iconStyle.height, 12))
  const iconGap = Math.max(0, num(iconStyle.rightGap, 6))
  const iconOx = num(iconStyle.offsetX, 0)
  const iconOy = num(iconStyle.offsetY, 0)
  const checkStyle = record(dd.checkIconStyle)
  const checkW = Math.max(1, num(checkStyle.width, 15))
  const checkH = Math.max(1, num(checkStyle.height, 15))
  const checkGap = Math.max(0, num(checkStyle.rightGap, 6))
  const checkOx = num(checkStyle.offsetX, 0)
  const checkOy = num(checkStyle.offsetY, 0)
  const isSelected = state === 'selected'
  const isMultiCheck = kind === 'multi' && Boolean(dd.checkMode)
  const checkMode = Boolean(dd.checkMode) || kind === 'template'
  const showCheck = checkMode && (isSelected || Boolean(dd.checkMode) || isMultiCheck)
  const rawCheck = isSelected ? checkStyle.checkIcon : checkStyle.uncheckIcon
  const checkText = String(rawCheck ?? '')
  const builtinCheck = checkText === 'drawing.check' || checkText === 'drawing.uncheck' || checkText === ''
  const checkFallback = isSelected ? '✓' : ''
  const badgeStyle = record(dd.badgeStyle)
  const badgeW = Math.max(1, num(badgeStyle.width, 16))
  const badgeH = Math.max(1, num(badgeStyle.height, 16))
  const badgeGap = Math.max(0, num(badgeStyle.gap, 6))
  const badgeRightGap = Math.max(0, num(badgeStyle.rightGap, 10))
  const badgeFloat = Boolean(badgeStyle.float)
  const badgeColor = String(badgeStyle.color || rowColor || '#5bb5f9')
  const badges = row?.badges ?? []
  const transition = resolveDropdownTransitionCss(dd.transition)
  const overflow = labelStyle.overflow === 'ellipsis' || labelStyle.overflow === 'break' ? labelStyle.overflow : 'clip'
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: Math.max(12, row?.rowHeight ?? num(dd.rowHeight, 36)),
        padding: `${rowPadding[0]}px ${rowPadding[1]}px ${rowPadding[2]}px ${rowPadding[3]}px`,
        boxSizing: 'border-box',
        ...backgroundStyle(rowBg, 'transparent'),
        backgroundImage: rowBgImage && isUrl(String(rowBgImage)) ? `url("${String(rowBgImage)}")` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: paintToCss(rowColor, '#e2e8f0'),
        fontFamily: font.fontFamily,
        fontSize: font.fontSize,
        fontWeight: font.fontWeight === 'bold' ? 700 : 400,
        fontStyle: font.fontStyle,
        borderBottom:
          !isLast && bottomWidth > 0
            ? `${Math.max(0.5, bottomWidth)}px ${bottomPattern ? 'dashed' : 'solid'} ${paintToCss(bottomColor, 'rgba(145,175,255,0.3)')}`
            : showHeaderLine && isLast
              ? `0.5px solid ${paintToCss(bottomColor, 'rgba(145,175,255,0.3)')}`
              : 'none',
        cursor: state === 'disabled' ? String(dd.disabledStyle?.cursor || 'not-allowed') : 'pointer',
        whiteSpace: overflow === 'break' ? 'normal' : 'nowrap',
        overflow: 'hidden',
        transition,
        flexShrink: 0,
      }}
    >
      {showCheck ? (
        <span
          style={{
            width: checkW,
            height: checkH,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: checkGap,
            transform: `translate(${checkOx}px, ${checkOy}px)`,
            flexShrink: 0,
            color: paintToCss(rowColor, '#e2e8f0'),
            fontSize: Math.max(8, Math.min(checkW, checkH) * 0.85),
            lineHeight: 1,
          }}
        >
          {builtinCheck ? (
            isMultiCheck ? (
              <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.3" fill={isSelected ? 'currentColor' : 'transparent'} fillOpacity={isSelected ? 0.2 : 0} />
                {isSelected ? (
                  <path d="M4.2 8.2l2.4 2.4 5-5.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                ) : null}
              </svg>
            ) : isSelected ? (
              checkFallback
            ) : null
          ) : rawCheck && isUrl(String(rawCheck)) ? (
            <img src={String(rawCheck)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : rawCheck ? (
            String(rawCheck)
          ) : (
            checkFallback
          )}
        </span>
      ) : null}
      {iconRaw && iconW > 0 && iconH > 0 ? (
        <span
          style={{
            width: iconW,
            height: iconH,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: iconGap,
            transform: `translate(${iconOx}px, ${iconOy}px)`,
            flexShrink: 0,
            color: paintToCss(rowColor, '#e2e8f0'),
            fontSize: Math.max(8, Math.min(iconW, iconH) * 0.85),
            lineHeight: 1,
          }}
        >
          {isUrl(iconRaw) ? (
            <img src={iconRaw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            iconRaw
          )}
        </span>
      ) : null}
      <span
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: labelStyle.align || 'left',
          overflow: 'hidden',
          textOverflow: overflow === 'ellipsis' ? 'ellipsis' : 'clip',
          whiteSpace: overflow === 'break' ? 'normal' : 'nowrap',
        }}
      >
        {label}
      </span>
      {badges.map((badge, badgeIndex) => {
        const badgeRecord = typeof badge === 'string' ? { label: badge } : badge
        const badgeLabel = badgeRecord.label ?? badgeRecord.text ?? badgeRecord.value ?? ''
        const itemColor = badgeRecord.color ?? badgeColor
        return (
          <span
            key={`${badgeLabel}-${badgeIndex}`}
            style={{
              minWidth: badgeW,
              height: badgeH,
              padding: `0 ${badgeW > badgeH ? 4 : 0}px`,
              marginLeft: badgeFloat && badgeIndex === 0 ? 'auto' : badgeGap,
              marginRight: badgeIndex === badges.length - 1 ? badgeRightGap : 0,
              boxSizing: 'border-box',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: Math.min(badgeW, badgeH) / 2,
              border: `1px solid ${paintToCss(itemColor, rowColor)}`,
              color: paintToCss(itemColor, rowColor),
              fontSize: Math.max(8, Math.min(badgeW, badgeH) * 0.6),
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            {badgeLabel}
          </span>
        )
      })}
    </div>
  )
}

export function DropdownLivePreview({
  node,
  locale = 'zh-CN',
  kind,
}: {
  node: Node2D
  locale?: string
  kind: 'select' | 'template' | 'multi' | 'side-menu'
}) {
  const en = locale === 'en-US'
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const dd =
    kind === 'template'
      ? resolveDropdownProperties(wc.dropdownProperties, DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES)
      : kind === 'multi'
        ? resolveDropdownProperties(wc.dropdownProperties, DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES)
        : kind === 'side-menu'
          ? resolveDropdownProperties(
              wc.sideMenuConfig?.dropdownProperties ?? wc.dropdownProperties,
              DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES,
            )
          : (resolveSelectConfig(wc).dropdownProperties as Record<string, any>)
  const view = { width: 200, height: 260 }
  const sampleOptions = en
    ? [
        { label: 'Normal', value: '1' },
        { label: 'Hover', value: '2' },
        { label: 'Selected', value: '3' },
        { label: 'Disabled', value: '4' },
      ]
    : [
        { label: '常规', value: '1' },
        { label: '悬浮', value: '2' },
        { label: '选中', value: '3' },
        { label: '禁用', value: '4' },
      ]
  const resolvedRows = resolveDropdownRows({
    options: sampleOptions,
    dd,
    view,
    selectedValue: '3',
    tag: 'dropdown-preview',
  })
    .filter((row) => row.visible)
    .slice(0, 4)
  const states: PreviewRowState[] = ['normal', 'hover', 'selected', 'disabled']
  const canvasWidth = 200
  const canvasHeight = 260
  const innerMaxHeight = canvasHeight - 20
  const boxWidth = Math.max(60, Math.min(180, num(dd['box.width'], 0) > 0 ? num(dd['box.width'], 0) : 180))
  const boxMinHeight = Math.max(0, Math.min(innerMaxHeight, num(dd['box.minHeight'], 0)))
  const boxMaxHeight = Math.max(40, Math.min(innerMaxHeight, num(dd['box.maxHeight'], 0) > 0 ? num(dd['box.maxHeight'], 0) : innerMaxHeight))
  const ddBorderStyle = record(dd.borderStyle)
  const menuBorderWidth = num(ddBorderStyle.width, 0) > 0 ? num(ddBorderStyle.width, 0) : num(dd['box.borderWidth'], 1)
  const menuBorderColor = num(ddBorderStyle.width, 0) > 0 ? ddBorderStyle.color : dd['box.borderColor']
  const menuBorderDash = Array.isArray(ddBorderStyle.pattern) && ddBorderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const transition = resolveDropdownTransitionCss(dd.transition)
  const scrollbarStyle = record(dd.scrollbarStyle)
  const scrollbarWidth = Math.min(10, Math.max(2, num(scrollbarStyle.scrollbarWidth, 4)))
  const scrollbarGap = Math.max(0, num(scrollbarStyle.scrollbarGap, 0))
  const panelStyle: CSSProperties = {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    width: boxWidth,
    minHeight: boxMinHeight > 0 ? boxMinHeight : undefined,
    maxHeight: boxMaxHeight,
    overflow: 'hidden',
    boxSizing: 'border-box',
    ...backgroundStyle(dd['box.background'], '#132033'),
    backgroundImage: dd.image && isUrl(String(dd.image)) ? `url("${String(dd.image)}")` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    border: menuBorderWidth > 0 ? `${Math.max(1, menuBorderWidth)}px ${menuBorderDash} ${paintToCss(menuBorderColor, 'rgba(91,181,249,0.4)')}` : 'none',
    borderRadius: Math.max(0, num(ddBorderStyle.cornerRadius, 0) > 0 ? num(ddBorderStyle.cornerRadius, 0) : num(dd['box.cornerRadius'], 4)),
    boxShadow: dd['box.shadow']
      ? `${num(dd['box.shadowOffsetX'], 0)}px ${num(dd['box.shadowOffsetY'], 4)}px ${num(dd['box.shadowBlur'], 12)}px ${paintToCss(dd['box.shadowColor'], 'rgba(9,18,41,0.8)')}`
      : undefined,
    transition,
  }
  const emptyStyle = record(dd.emptyStyle)
  const visibleRows = resolvedRows
  const rowStates = states.slice(0, visibleRows.length)
  return (
    <div className="space-y-1">
      <div className="text-[9px] leading-tight text-slate-500">{en ? 'Live Preview' : '实时预览'}</div>
      <div
        className="mx-auto flex items-center justify-center overflow-hidden rounded border border-slate-800 bg-slate-950/60"
        style={{ width: canvasWidth, height: canvasHeight, padding: 10, boxSizing: 'border-box' }}
      >
        <div style={panelStyle}>
          {visibleRows.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: 12,
                color: paintToCss(record(dd.labelStyle).color, '#5bb5f9'),
              }}
            >
              {emptyStyle.image && isUrl(String(emptyStyle.image)) ? (
                <img
                  src={String(emptyStyle.image)}
                  alt=""
                  draggable={false}
                  style={{ maxWidth: num(emptyStyle.width, 130), maxHeight: num(emptyStyle.height, 135), opacity: 0.85 }}
                />
              ) : null}
              {emptyStyle.label ? (
                <span>{String(emptyStyle.label)}</span>
              ) : !emptyStyle.image || !isUrl(String(emptyStyle.image)) ? (
                <span>{en ? 'No Data' : '无数据'}</span>
              ) : null}
            </div>
          ) : (
            <div style={{ position: 'relative', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
              {visibleRows.map((row, index) => (
                <SampleRow
                  key={`${String(row.option.value ?? row.option.label)}-${index}`}
                  label={String(row.option.label ?? row.option.value ?? '')}
                  state={rowStates[index] ?? 'normal'}
                  index={index}
                  dd={dd}
                  row={row}
                  kind={kind}
                  showHeaderLine={false}
                  isLast={index === visibleRows.length - 1}
                />
              ))}
            </div>
          )}
          {scrollbarStyle.scrollable !== false && scrollbarWidth > 0 ? (
            <div
              style={{
                position: 'absolute',
                top: 4,
                right: scrollbarGap + 1,
                width: scrollbarWidth,
                height: '55%',
                borderRadius: scrollbarWidth,
                background: paintToCss(scrollbarStyle.scrollbarColor, 'rgba(91,181,249,0.2)'),
                pointerEvents: 'none',
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
