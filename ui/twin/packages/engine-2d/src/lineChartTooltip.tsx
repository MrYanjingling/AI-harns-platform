import type { Node2D } from '@twin-studio/schema'
import type { ReactNode } from 'react'

import { callListFunction } from './listStyle'
import type { LineChartConfig, LineRecord, LineSeriesData } from './lineChartStyle'

export type LineTooltipImageMap = Record<string, HTMLImageElement | null>

export interface LineTooltipRow {
  name: string
  nameText: string
  valueText: string
  unit: string
  color: string
  nameColor: string
  valueColor: string
  unitColor: string
  rawValue: unknown
}

export interface LineChartTooltipModel {
  option: LineRecord
  title: string
  rows: LineTooltipRow[]
  customText: string
  image?: string
}

function asRecord(v: unknown): LineRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LineRecord) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function resolveImage(images: LineTooltipImageMap, key: string): string | undefined {
  if (!key.trim()) return undefined
  const mapped = images[key]
  if (mapped?.src) return mapped.src
  if (/^(https?:|data:|blob:|\/|\.\/)/i.test(key)) return key
  return undefined
}
function formatValue(v: unknown): string {
  const n = Number(v)
  if (!Number.isFinite(n)) return v === undefined || v === null ? '' : String(v)
  return String(Math.round(n * 1e6) / 1e6)
}
function flattenCustomOption(v: unknown): string {
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (Array.isArray(v)) return v.map(flattenCustomOption).filter(Boolean).join(' ')
  if (v && typeof v === 'object') {
    const row = v as Record<string, unknown>
    const content = row.content
    if (content !== undefined) return flattenCustomOption(content)
    return [row.title, row.name, row.value, row.label, row.unit].filter((x) => x !== undefined && x !== null && x !== '').map(flattenCustomOption).join(' ')
  }
  return ''
}

export function buildLineChartTooltipModel(input: {
  config: LineChartConfig
  node: Node2D
  categories: string[]
  series: LineSeriesData
  pointIndex: number
  seriesList: LineSeriesData[]
  images?: LineTooltipImageMap
}): LineChartTooltipModel {
  const { config, node, categories, series, pointIndex, seriesList } = input
  const images = input.images ?? {}
  const option = config.toolTipOption
  const label = asRecord(option.labelStyle)
  const trigger = config.toolTipTrigger
  const titleRaw = categories[pointIndex] ?? ''
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const valueOf = (s: LineSeriesData) => s.data[pointIndex]
  const targets = trigger === 'item' || trigger === 'series' ? [series] : seriesList
  const titleTemplate = String(label.titleFormatter || '')
  const title = titleTemplate.trim()
    ? titleTemplate.replace(/\{a\}/g, titleRaw).replace(/\{b\}/g, titleRaw)
    : titleRaw
  const rows: LineTooltipRow[] = targets.map((s) => {
    const rawValue = valueOf(s)
    const valueText = formatValue(rawValue)
    const info = {
      name: s.displayName,
      seriesName: s.displayName,
      value: valueText,
      rawValue,
      valueData: rawValue,
      category: titleRaw,
      nameData: titleRaw,
      seriesIndex: s.index,
      dataIndex: pointIndex,
      index: pointIndex,
      data: s.raw,
      series: s,
    }
    let nameText = s.displayName
    if (String(label.getNameFormatter || '').trim()) {
      const customName = callListFunction(String(label.getNameFormatter), ['info', 'data', 'view'], [info, s.raw, view])
      if (customName !== undefined && customName !== null) nameText = String(customName)
    } else if (String(label.nameFormatter || '').trim()) {
      nameText = String(label.nameFormatter).replace(/\{a\}/g, s.displayName).replace(/\{b\}/g, titleRaw)
    }
    let formattedValue = valueText
    if (String(label.getValueFormatter || '').trim()) {
      const customValue = callListFunction(String(label.getValueFormatter), ['info', 'data', 'view'], [info, s.raw, view])
      if (customValue !== undefined && customValue !== null) formattedValue = String(customValue)
    } else if (String(label.valueFormatter || '').trim()) {
      formattedValue = String(label.valueFormatter).replace(/\{a\}/g, valueText).replace(/\{b\}/g, s.displayName)
    }
    const baseColor = String(label.color || 'rgb(232,242,255)')
    let nameColor = label.useSeriesColor ? s.color : (String(label.nameColor || '') || baseColor)
    let valueColor = label.valueUseSeriesColor ? s.color : (String(label.valueColor || '') || baseColor)
    const unitColor = label.unitUseSeriesColor ? s.color : (String(label.unitColor || '') || baseColor)
    if (String(label.getValueColor || '').trim()) {
      const customColor = callListFunction(String(label.getValueColor), ['info', 'data', 'view'], [{ ...info, value: formattedValue }, s.raw, view])
      if (customColor !== undefined && customColor !== null && String(customColor).trim()) valueColor = String(customColor)
    }
    void nameColor
    return {
      name: s.displayName,
      nameText,
      valueText: formattedValue,
      unit: String(s.unit || ''),
      color: s.color,
      nameColor,
      valueColor,
      unitColor,
      rawValue,
    }
  })
  let customText = ''
  if (String(option.getOption || '').trim()) {
    const info = {
      option,
      data: series.raw,
      series,
      content: rows.map((row) => `${row.nameText}: ${row.valueText}${row.unit ? ` ${row.unit}` : ''}`).join('\n'),
      title,
      rows,
    }
    const custom = callListFunction(String(option.getOption), ['option', 'data', 'view'], [info, series.raw, view])
    if (custom !== undefined && custom !== null) {
      customText = flattenCustomOption(custom)
      if (custom && typeof custom === 'object' && !Array.isArray(custom) && typeof (custom as Record<string, unknown>).content === 'string') {
        customText = String((custom as Record<string, unknown>).content)
      }
    }
  }
  const imageKey = String(config.toolTipImage || '')
  const image = resolveImage(images, imageKey) ?? (imageKey.trim() && /^(https?:|data:|blob:|\/|\.\/)/i.test(imageKey) ? imageKey : undefined)
  return { option, title, rows, customText, image }
}

export function LineChartTooltip({
  model,
  config,
  images,
  node,
  scale = 1,
  x,
  y,
}: {
  model: LineChartTooltipModel
  config: LineChartConfig
  images?: LineTooltipImageMap
  node: Node2D
  scale?: number
  x: number
  y: number
}) {
  const S = scale || 1
  const imgMap = images ?? {}
  const option = model.option
  const label = asRecord(option.labelStyle)
  const icon = asRecord(option.iconStyle)
  const border = asRecord(option.borderStyle)
  const hPadding = Math.max(0, num(option.hPadding, 8))
  const vPadding = Math.max(0, num(option.vPadding, 0))
  const titleHeight = Math.max(0, num(option.titleHeight, 20))
  const itemHeight = Math.max(0, num(option.itemHeight, 20))
  const vGap = Math.max(0, num(option.vGap, 0))
  const borderColor = String(border.color || 'rgb(70,104,179)')
  const borderWidth = Math.max(0, num(border.width, 0))
  const borderPattern = Array.isArray(border.pattern) ? border.pattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
  const cornerRaw = border.cornerRadius
  const borderRadius = Array.isArray(cornerRaw) ? num(cornerRaw[0], 0) : num(cornerRaw, 0)
  const borderDashOffset = num(border.dashOffset, 0)
  const borderCap = String(border.cap || 'butt') as 'butt' | 'round' | 'square'
  const borderJoin = String(border.join || 'round') as 'round' | 'miter' | 'bevel'
  const labelColor = String(label.color || 'rgb(232,242,255)')
  const titleColor = String(label.titleColor || labelColor)
  const titleFont = String(label.titleFont || label.font || '14px arial, sans-serif')
  const nameFont = String(label.nameFont || label.font || '14px arial, sans-serif')
  const valueFont = String(label.valueFont || label.font || '14px arial, sans-serif')
  const unitFont = String(label.unitFont || label.font || '14px arial, sans-serif')
  const baseFont = String(label.font || '14px arial, sans-serif')
  const fontSizeMatch = /(\d+(?:\.\d+)?)px/.exec(baseFont)
  const fontSize = Number(fontSizeMatch?.[1] || 14) || 14
  const titleAlign = String(label.titleAlign || 'center')
  const unitAlign = String(label.unitAlign || 'right')
  const labelValueGap = Math.max(0, num(label.labelValueGap, 6))
  const iconW = Math.max(0, num(icon.width, 6))
  const iconH = Math.max(0, num(icon.height, 6))
  const iconGap = Math.max(0, num(icon.gap, 4))
  const iconOffsetX = num(icon.offsetX, 0)
  const iconOffsetY = num(icon.offsetY, 0)
  const iconBorderWidth = Math.max(0, num(icon.borderWidth, 0))
  const iconCornerRaw = icon.cornerRadius
  const iconCorner = Array.isArray(iconCornerRaw) ? num(iconCornerRaw[0], 0) : num(iconCornerRaw, 0)
  const iconBrightness = num(icon.borderColorBrightness, 0)
  const backgroundImage = resolveImage(imgMap, String(option.backgroundImage || ''))
  const shadow = String(label.shadowColor || '').trim()
    ? `${num(label.shadowOffsetX, 0)}px ${num(label.shadowOffsetY, 0)}px ${num(label.shadowBlur, 0)}px ${String(label.shadowColor)}`
    : undefined
  const richList = Array.isArray(label.rich) ? label.rich : []
  const richMap = new Map<string, LineRecord>()
  for (const entry of richList) {
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const rec = entry as LineRecord
      if (typeof rec.styleName === 'string') richMap.set(rec.styleName, rec)
    }
  }
  const renderRich = (text: string, baseColor: string): ReactNode => {
    if (richMap.size === 0 || !/\{[a-zA-Z0-9_]+\|[^}]+\}/.test(text)) return text
    const out: ReactNode[] = []
    const re = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
    let cursor = 0
    let match: RegExpExecArray | null
    while ((match = re.exec(text))) {
      if (match.index > cursor) out.push(text.slice(cursor, match.index))
      const style = richMap.get(match[1]!)
      out.push(
        <span
          key={`${match.index}-${out.length}`}
          style={{
            color: style?.color ? String(style.color) : baseColor,
            font: style?.font ? String(style.font) : undefined,
          }}
        >
          {match[2]}
        </span>,
      )
      cursor = match.index + match[0].length
    }
    if (cursor < text.length) out.push(text.slice(cursor))
    return out
  }
  const renderIcon = (row: LineTooltipRow) => {
    if (icon.backgroundVisible === false) return null
    let key = String(icon.icon || '')
    if (String(icon.getIcon || '').trim()) {
      const custom = callListFunction(String(icon.getIcon), ['info', 'data', 'view'], [
        { name: row.name, value: row.valueText, series: row, data: row.rawValue },
        { name: row.name, value: row.valueText },
        { width: node.width, height: node.height, id: node.id, name: node.name },
      ])
      if (custom !== undefined && custom !== null && String(custom).trim()) key = String(custom)
    }
    const url = resolveImage(imgMap, key) ?? (key.trim() && /^(https?:|data:|blob:|\/|\.\/)/i.test(key) ? key : undefined)
    const commonStyle = {
      display: 'inline-block',
      width: iconW,
      height: iconH,
      flexShrink: 0,
      marginRight: iconGap,
      marginLeft: iconOffsetX,
      marginTop: iconOffsetY,
      borderRadius: iconCorner,
      border: iconBorderWidth > 0 ? `${iconBorderWidth}px solid ${row.color}` : undefined,
      filter: iconBorderWidth > 0 ? `brightness(${Math.max(0.2, 1 + iconBrightness / 100)})` : undefined,
    }
    if (url) {
      if (icon.iconBlend !== false) {
        return (
          <span
            style={{
              ...commonStyle,
              background: row.color,
              WebkitMaskImage: `url(${url})`,
              maskImage: `url(${url})`,
              maskSize: '100% 100%',
              maskRepeat: 'no-repeat',
            }}
          />
        )
      }
      return <img src={url} alt="" style={{ ...commonStyle, objectFit: 'contain' }} />
    }
    return <span style={{ ...commonStyle, background: row.color }} />
  }
  const tooltipImage = model.image
  return (
    <div
      className={String(option.themeClass || config.themeClass || '') || undefined}
      style={{
        position: 'absolute',
        left: x * S + 10,
        top: y * S + 10,
        zIndex: 20,
        pointerEvents: 'none',
        maxWidth: 360,
        background: String(option.background || 'rgba(0,85,204,0.70)'),
        backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
        backgroundSize: '100% 100%',
        borderRadius: borderRadius || 2,
        overflow: 'hidden',
        color: labelColor,
        font: baseFont,
        fontSize: fontSize * S,
        lineHeight: 1.2,
        textShadow: shadow,
      }}
    >
      {backgroundImage ? <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${backgroundImage})`, backgroundSize: '100% 100%', pointerEvents: 'none' }} /> : null}
      {borderWidth > 0 ? (
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true">
          <rect
            x="0.5"
            y="0.5"
            width="99.5%"
            height="99.5%"
            fill="none"
            stroke={borderColor}
            strokeWidth={borderWidth}
            strokeDasharray={borderPattern.length > 0 ? borderPattern.join(' ') : undefined}
            strokeDashoffset={borderDashOffset}
            strokeLinecap={borderCap}
            strokeLinejoin={borderJoin}
            rx={borderRadius}
          />
        </svg>
      ) : null}
      {tooltipImage ? (
        <img src={tooltipImage} alt="" style={{ position: 'relative', display: 'block', maxWidth: 120, maxHeight: 90, margin: `${vPadding}px ${hPadding}px 0` }} />
      ) : null}
      {option.titleVisible !== false ? (
        <div
          style={{
            position: 'relative',
            height: titleHeight,
            lineHeight: `${titleHeight}px`,
            background: String(option.titleBackground || 'rgb(0,85,204)'),
            color: titleColor,
            font: titleFont,
            textAlign: titleAlign === 'left' ? 'left' : titleAlign === 'right' ? 'right' : 'center',
            padding: `0 ${hPadding}px`,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontWeight: 600,
          }}
        >
          {renderRich(model.title, titleColor)}
        </div>
      ) : null}
      {model.customText ? (
        <div style={{ position: 'relative', padding: `${vPadding}px ${hPadding}px`, whiteSpace: 'pre-wrap' }}>{model.customText}</div>
      ) : (
        <div style={{ position: 'relative', padding: `${vPadding}px ${hPadding}px` }}>
          {model.rows.map((row, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 0,
                height: itemHeight,
                minHeight: itemHeight,
                marginBottom: idx < model.rows.length - 1 ? vGap : 0,
                whiteSpace: 'nowrap',
              }}
            >
              {renderIcon(row)}
              <span style={{ color: row.nameColor, font: nameFont, whiteSpace: 'nowrap' }}>{renderRich(row.nameText, row.nameColor)}</span>
              {label.colonVisible !== false ? (
                <span style={{ color: row.nameColor, font: nameFont, margin: `0 ${Math.max(3, labelValueGap / 2)}px` }}>:</span>
              ) : (
                <span style={{ width: labelValueGap, flexShrink: 0 }} />
              )}
              <span style={{ color: row.valueColor, font: valueFont, marginLeft: 'auto', textAlign: 'right' }}>{renderRich(row.valueText, row.valueColor)}</span>
              {row.unit ? (
                <span
                  style={{
                    color: row.unitColor,
                    font: unitFont,
                    marginLeft: 4,
                    display: 'inline-block',
                    minWidth: 16,
                    textAlign: unitAlign === 'left' ? 'left' : 'right',
                  }}
                >
                  {row.unit}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
