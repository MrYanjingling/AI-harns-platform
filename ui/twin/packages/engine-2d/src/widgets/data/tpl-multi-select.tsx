import { Group, Image as KonvaImage, Rect, Text } from 'react-konva'
import { useEffect, useState } from 'react'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import {
  getSelectedTemplateMultiSelectValues,
  getTemplateMultiSelectOptions,
  optionMatchesTemplateMultiToken,
  resolveTemplateMultiSelectVisual,
} from '../../templateMultiSelectStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}
function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}
function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(() => getCachedHtmlImage(src))
  useEffect(() => {
    const cached = getCachedHtmlImage(src)
    if (cached) {
      setImg(cached)
      return
    }
    if (!src || !isImageUrl(src)) {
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
  return img
}
function measureText(text: string, fontSize: number): number {
  let width = 0
  for (const ch of text) width += ch.charCodeAt(0) > 255 ? fontSize * 0.95 : fontSize * 0.58
  return Math.ceil(width)
}

function TemplateMultiSelectCanvas({ node, w, h, commonProps, shapeShadowProps }: WidgetCanvasContext) {
  const sv = resolveTemplateMultiSelectVisual(node)
  const wc = node.widgetConfig ?? {}
  const options = getTemplateMultiSelectOptions(node)
  const selectedTokens = getSelectedTemplateMultiSelectValues(node)
  const selected: Array<{ label: string; value: string }> = []
  for (const token of selectedTokens) {
    const option = options.find((entry) => optionMatchesTemplateMultiToken(entry, token) && entry.visible !== false)
    if (option) selected.push(option)
    else if (wc.invalidValueVisible && token) selected.push({ label: token, value: token })
  }
  const backgroundImg = useHtmlImage(isImageUrl(sv.backgroundImage) ? sv.backgroundImage : '')
  const backgroundProps = paintToKonvaProps(sv.background, 0, 0, w, h, 'transparent')
  const borderColor = solidColor(sv.borderColor, 'rgba(91,181,249,0.2)')
  const borderWidth = sv.borderSimpleMode ? 0 : sv.borderWidth
  const cornerRadius = Math.min(sv.cornerRadius, w / 2, h / 2)
  const item = sv.item
  const closeImage = useHtmlImage(item.closeIcon && isImageUrl(item.closeIcon) ? item.closeIcon : '')
  const dropdownIconImg = useHtmlImage(isImageUrl(sv.dropdownIcon.icon) ? sv.dropdownIcon.icon : '')
  const showClear = sv.clearable && selected.length > 0 && !sv.disabled && !wc.readonly
  const rightIconsW = (showClear ? sv.clearWidth + sv.clearRightGap + 2 : 0) + sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4
  const tagH = Math.max(12, Math.min(h - sv.paddingTop - sv.paddingBottom, Math.max(item.fontSize + 4, item.fontSize + item.padding * 2)))
  const tagY = sv.paddingTop + Math.max(0, (h - sv.paddingTop - sv.paddingBottom - tagH) / 2)
  const tags: Array<{ label: string; x: number; width: number }> = []
  let cursorX = sv.paddingLeft
  const maxTagRight = Math.max(cursorX, w - sv.paddingRight - rightIconsW)
  for (const option of selected) {
    const label = option.label || option.value
    const labelW = measureText(label, item.fontSize)
    const closeW = item.closeWidth + item.closeIconLabelGap
    const tagW = item.padding * 2 + labelW + closeW
    if (cursorX > sv.paddingLeft && cursorX + tagW > maxTagRight) break
    tags.push({ label, x: cursorX, width: Math.min(tagW, Math.max(item.padding * 2, maxTagRight - cursorX)) })
    cursorX += tagW + item.hGap
  }
  const placeholderColor = solidColor(sv.placeholderColor, 'rgba(255,255,255,0.5)')
  const clearX = w - sv.dropdownIcon.width - sv.dropdownIcon.rightGap - sv.clearWidth - sv.clearRightGap
  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={cornerRadius} {...backgroundProps} stroke={borderWidth > 0 ? borderColor : undefined} strokeWidth={borderWidth} dash={sv.borderDash} dashOffset={sv.borderDashOffset} {...shapeShadowProps} />
      {backgroundImg ? (
        <Group clipFunc={(ctx) => { ctx.beginPath(); ctx.roundRect(0, 0, w, h, cornerRadius); ctx.closePath() }} listening={false}>
          <KonvaImage image={backgroundImg} x={0} y={0} width={w} height={h} />
        </Group>
      ) : null}
      {selected.length === 0 ? (
        <Text
          x={sv.paddingLeft}
          y={sv.paddingTop}
          width={Math.max(8, w - sv.paddingLeft - sv.paddingRight - rightIconsW)}
          height={Math.max(8, h - sv.paddingTop - sv.paddingBottom)}
          verticalAlign="middle"
          text={node.placeholder || sv.placeholder}
          fill={placeholderColor}
          fontFamily={sv.fontFamily}
          fontSize={sv.fontSize}
          fontStyle={[sv.fontStyle === 'italic' ? 'italic' : '', sv.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
          align={sv.textAlign}
          ellipsis
          wrap="none"
          listening={false}
        />
      ) : (
        tags.map((tag, idx) => (
          <Group key={`${tag.label}-${idx}`} x={tag.x} y={tagY} listening={false}>
            <Rect width={tag.width} height={tagH} cornerRadius={item.cornerRadius} {...paintToKonvaProps(item.background, tag.x, tagY, tag.width, tagH, 'rgba(91,181,249,0.8)')} stroke={item.borderWidth > 0 ? solidColor(item.borderColor, 'rgba(201,221,255,0.1)') : undefined} strokeWidth={item.borderWidth} />
            <Text
              x={item.closeOnLeft ? item.closeWidth + item.closeIconLabelGap : item.padding}
              y={0}
              width={Math.max(1, tag.width - item.padding * 2 - item.closeWidth - item.closeIconLabelGap)}
              height={tagH}
              verticalAlign="middle"
              text={tag.label}
              fill={solidColor(item.labelColor, 'rgb(255,255,255)')}
              fontFamily={item.fontFamily}
              fontSize={item.fontSize}
              fontStyle={[item.fontStyle === 'italic' ? 'italic' : '', item.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
              align={item.textAlign}
              ellipsis
              wrap="none"
            />
            {closeImage ? (
              <KonvaImage
                image={closeImage}
                x={item.closeOnLeft ? item.padding : Math.max(item.padding, tag.width - item.padding - item.closeWidth)}
                y={(tagH - item.closeHeight) / 2}
                width={item.closeWidth}
                height={item.closeHeight}
              />
            ) : (
              <Text
                x={item.closeOnLeft ? item.padding : Math.max(item.padding, tag.width - item.padding - item.closeWidth)}
                y={0}
                width={item.closeWidth}
                height={tagH}
                verticalAlign="middle"
                align="center"
                text={item.closeIcon || '×'}
                fill={solidColor(item.labelColor, 'rgb(255,255,255)')}
                fontSize={Math.max(8, Math.min(item.closeWidth, item.closeHeight) * 0.85)}
              />
            )}
          </Group>
        ))
      )}
      {showClear ? (
        <Text
          x={clearX}
          y={(h - sv.clearHeight) / 2}
          width={sv.clearWidth}
          height={sv.clearHeight}
          align="center"
          verticalAlign="middle"
          text="×"
          fill={sv.clearColor}
          fontSize={Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.85)}
          listening={false}
        />
      ) : null}
      {dropdownIconImg ? (
        <KonvaImage
          image={dropdownIconImg}
          x={w - sv.dropdownIcon.rightGap - sv.dropdownIcon.width}
          y={(h - sv.dropdownIcon.height) / 2}
          width={sv.dropdownIcon.width}
          height={sv.dropdownIcon.height}
          listening={false}
        />
      ) : (
        <Text
          x={w - sv.dropdownIcon.rightGap - sv.dropdownIcon.width}
          y={(h - sv.dropdownIcon.height) / 2}
          width={sv.dropdownIcon.width}
          height={sv.dropdownIcon.height}
          align="center"
          verticalAlign="middle"
          text={sv.dropdownIcon.icon || '▾'}
          fill={solidColor(sv.dropdownIcon.color, '#5bb5f9')}
          fontSize={Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)}
          listening={false}
        />
      )}
    </Group>
  )
}

export const tplMultiSelectWidget: WidgetDefinition = {
  type: 'tpl-multi-select',
  label: '模板多选',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 230, height: 40 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <rect x="4.5" y="10.8" width="6.2" height="6.4" rx="1.4" fill="currentColor" fillOpacity="0.45" />
      <rect x="11.8" y="10.8" width="6.2" height="6.4" rx="1.4" fill="currentColor" fillOpacity="0.32" />
      <path d="M19.5 12.5l2 2.6 2-2.6" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  renderCanvas: (ctx) => <TemplateMultiSelectCanvas {...ctx} />,
}
