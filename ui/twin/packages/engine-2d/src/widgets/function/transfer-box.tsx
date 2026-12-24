import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const DEFAULT_SOURCE = ['1# 冷机', '2# 水泵', '4# 冷却塔']
const DEFAULT_TARGET = ['3# 变电']

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function merge(defaults: Record<string, unknown>, value: unknown): Record<string, unknown> {
  return { ...defaults, ...asRecord(value) }
}
function normalizePadding(value: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(value)) {
    const nums = value.map((v) => num(v, fallback[0]))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return fallback
}
function parseFont(font: string) {
  const raw = font.trim() || '14px arial, sans-serif'
  let fontSize = 14
  let fontWeight = 'normal'
  let fontStyle = 'normal'
  const rest: string[] = []
  for (const t of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(t)) fontSize = parseFloat(t)
    else if (t.toLowerCase() === 'bold' || /^[6-9]00$/.test(t)) fontWeight = 'bold'
    else if (t.toLowerCase() === 'italic' || t.toLowerCase() === 'oblique') fontStyle = 'italic'
    else rest.push(t)
  }
  return {
    fontFamily: rest.join(' ') || 'sans-serif',
    fontSize: Math.max(6, fontSize),
    fontStyle: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
  }
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}
function glyphOf(raw: string, fallback: string): string {
  const value = raw.trim()
  if (!value) return fallback
  const key = value.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'check') return '☑'
  if (key === 'uncheck') return '☐'
  if (key === 'halfcheck' || key === 'halfcheckicon') return '⊟'
  if (key === 'emptylist') return '∅'
  if (key === 'triangle') return '▾'
  if (key === 'clear') return '×'
  return isImageUrl(value) ? fallback : value
}
function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) { setImg(null); return }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => { alive = false }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}
function CheckboxGlyph(props: { checked: boolean; half?: boolean; width: number; height: number; color: string }) {
  const size = Math.max(8, Math.min(props.width, props.height))
  const x = (props.width - size) / 2
  const y = (props.height - size) / 2
  const radius = Math.max(1.5, size * 0.18)
  const sw = Math.max(1, size * 0.09)
  return (
    <Group listening={false}>
      <Rect x={x} y={y} width={size} height={size} cornerRadius={radius} stroke={props.color} strokeWidth={sw} fillEnabled={props.checked} fill={props.color} fillOpacity={0.22} />
      {props.checked ? (
        <Line points={[x + size * 0.25, y + size * 0.52, x + size * 0.43, y + size * 0.7, x + size * 0.76, y + size * 0.32]} stroke={props.color} strokeWidth={sw * 1.4} lineCap="round" lineJoin="round" />
      ) : props.half ? (
        <Line points={[x + size * 0.25, y + size * 0.5, x + size * 0.75, y + size * 0.5]} stroke={props.color} strokeWidth={sw * 1.4} lineCap="round" />
      ) : null}
    </Group>
  )
}
function Glyph(props: { raw?: string; width: number; height: number; color: string; fallback?: string; fontSize?: number }) {
  const raw = (props.raw ?? '').trim()
  const img = useHtmlImage(isImageUrl(raw) ? raw : undefined)
  if (img) return <KonvaImage image={img} width={props.width} height={props.height} />
  const key = raw.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'check' || key === 'uncheck' || key === 'halfcheck' || key === 'halfcheckicon') {
    return <CheckboxGlyph checked={key === 'check'} half={key !== 'check' && key !== 'uncheck'} width={props.width} height={props.height} color={props.color} />
  }
  return (
    <Text
      width={props.width}
      height={props.height}
      text={glyphOf(raw, props.fallback ?? '')}
      align="center"
      verticalAlign="middle"
      fill={props.color}
      fontSize={props.fontSize ?? Math.max(8, Math.min(props.width, props.height) * 0.82)}
      fontStyle="bold"
    />
  )
}

const HEAD_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)'
const BODY_BG = 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)'
const DEFAULT_HEAD = {
  height: 36, background: HEAD_BG, checkIconWidth: 14, checkIconHeight: 14, checkIconLeftGap: 8, checkIconRightGap: 8,
  sourceTitle: 'Source', targetTitle: 'Target', titleFont: '14px arial, sans-serif', titleColor: '#ffffff',
  selectedNumFont: '14px sans-serif, Arial', selectedNumColor: 'rgba(255,255,255,0.5)', totalNumFont: '14px sans-serif, Arial', totalNumColor: 'rgba(255,255,255,0.5)',
}
const DEFAULT_INPUT = { visible: true, height: 32, background: 'rgba(39,100,179,0.15)', padding: [8, 8, 8, 8], placeholderLabelColor: 'rgba(163,215,255,0.6)' }
const DEFAULT_BODY = {
  rowIcon: '', background: BODY_BG, disabledMaskColor: 'rgba(0,0,0,0.5)', font: '14px arial, sans-serif',
  color: 'rgb(135,151,173)', rowHeight: 36, rowBackgroundPattern: [], rowClipRadius: 0,
  checkIconWidth: 14, checkIconHeight: 14, checkIconLeftGap: 8, checkIconRightGap: 8,
}
const DEFAULT_EMPTY = { offsetX: 0, offsetY: 0, label: '', labelFont: '14px arial, sans-serif', labelColor: '#64748b', image: 'drawing.emptyList', width: 130, height: 135 }
const DEFAULT_BUTTON = { leftTransferButton: '', rightTransferButton: '', color: '#5bb5f9', gap: 27, width: 40, height: 35, cornerRadius: 2, borderWidth: 0 }
const DEFAULT_HOVER = { cursor: 'pointer', transferButtonColor: '#7BC3FA' }
const DEFAULT_DISABLED = { cursor: 'not-allowed', transferButtonColor: 'rgba(120,128,136,0.2)' }
const DEFAULT_SCROLL = {
  scrollable: true, pannable: true, scrollbarColor: '#0097f7', scrollbarGap: 0, scrollbarWidth: 4, scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6, scrollSpeed: 1, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false, resetWhenClear: false,
  padding: [0, 0, 0, 0], trackStyle: { color: '', cornerRadius: 0, extendSize: 0 }, hoverStyle: { color: '' }, activeStyle: { color: '' },
  autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
}

function TransferBoxCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, mode, commonProps, updateNode } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const head = merge(DEFAULT_HEAD, wc.transferHeadStyle)
  const inputStyle = merge(DEFAULT_INPUT, wc.transferInputStyle)
  const body = merge(DEFAULT_BODY, wc.transferBodyStyle)
  const empty = merge(DEFAULT_EMPTY, wc.transferEmptyStyle)
  const button = merge(DEFAULT_BUTTON, wc.transferButtonStyle)
  const hoverStyle = merge(DEFAULT_HOVER, wc.transferHoverStyle)
  const disabledStyle = merge(DEFAULT_DISABLED, wc.transferDisabledStyle)
  const scroll = merge(DEFAULT_SCROLL, wc.transferScrollbarStyle)
  const scrollTrack = merge(DEFAULT_SCROLL.trackStyle, scroll.trackStyle)
  const scrollHover = merge(DEFAULT_SCROLL.hoverStyle, scroll.hoverStyle)
  const scrollActive = merge(DEFAULT_SCROLL.activeStyle, scroll.activeStyle)

  const srcItems = Array.isArray(wc.items) ? wc.items.filter((s): s is string => typeof s === 'string' && s.trim().length > 0) : DEFAULT_SOURCE
  const dstItems = Array.isArray(wc.states) ? wc.states.filter((s): s is string => typeof s === 'string' && s.trim().length > 0) : DEFAULT_TARGET
  const isDisabled = Boolean(node.disabled)

  const [selSrc, setSelSrc] = useState<number[]>([])
  const [selDst, setSelDst] = useState<number[]>([])
  const [hoverBtn, setHoverBtn] = useState<'right' | 'left' | null>(null)
  const [hoverPanel, setHoverPanel] = useState<'source' | 'target' | null>(null)
  const [hoverScroll, setHoverScroll] = useState<'source' | 'target' | null>(null)

  useEffect(() => {
    setSelSrc((arr) => arr.filter((i) => i < srcItems.length))
    setSelDst((arr) => arr.filter((i) => i < dstItems.length))
  }, [srcItems.length, dstItems.length])

  const toggleSrc = (idx: number) => {
    if (mode !== 'preview' || isDisabled) return
    setSelSrc((arr) => {
      const next = arr.includes(idx) ? arr.filter((i) => i !== idx) : [...arr, idx]
      queueMicrotask(() => fireTransferEvent('selectChange', { side: 'source', selected: next }))
      return next
    })
  }
  const toggleDst = (idx: number) => {
    if (mode !== 'preview' || isDisabled) return
    setSelDst((arr) => {
      const next = arr.includes(idx) ? arr.filter((i) => i !== idx) : [...arr, idx]
      queueMicrotask(() => fireTransferEvent('selectChange', { side: 'target', selected: next }))
      return next
    })
  }
  const toggleAll = (side: 'source' | 'target') => {
    if (mode !== 'preview' || isDisabled) return
    if (side === 'source') setSelSrc(selSrc.length === srcItems.length ? [] : srcItems.map((_, i) => i))
    else setSelDst(selDst.length === dstItems.length ? [] : dstItems.map((_, i) => i))
  }
  const fireTransferEvent = (type: 'transfer' | 'selectChange', detail: Record<string, unknown>) => {
    runNodeComponentEvent(
      node,
      { kind: type, type, ...detail },
      { width: w, height: h, id: node.id, name: node.name, type: node.type },
    )
  }

  const move = (dir: 'right' | 'left') => {
    if (mode !== 'preview' || isDisabled) return
    if (dir === 'right') {
      if (selSrc.length === 0) return
      const picked = srcItems.filter((_, i) => selSrc.includes(i))
      const nextSource = srcItems.filter((_, i) => !selSrc.includes(i))
      const nextTarget = [...dstItems, ...picked]
      updateNode?.({
        widgetConfig: { ...wc, items: nextSource, states: nextTarget },
      })
      fireTransferEvent('transfer', { source: nextSource, target: nextTarget, direction: 'sourceToTarget' })
      setSelSrc([])
    } else {
      if (selDst.length === 0) return
      const picked = dstItems.filter((_, i) => selDst.includes(i))
      const nextSource = [...srcItems, ...picked]
      const nextTarget = dstItems.filter((_, i) => !selDst.includes(i))
      updateNode?.({
        widgetConfig: { ...wc, items: nextSource, states: nextTarget },
      })
      fireTransferEvent('transfer', { source: nextSource, target: nextTarget, direction: 'targetToSource' })
      setSelDst([])
    }
  }

  const checkIcon = str(wc.checkIcon, '')
  const uncheckIcon = str(wc.uncheckIcon, '')
  const halfIcon = str(wc.halfcheckIcon, '')
  const headH = Math.max(16, num(head.height, 36))
  const headFont = parseFont(str(head.titleFont, DEFAULT_HEAD.titleFont))
  const headColor = str(head.titleColor, '#ffffff')
  const headBg = str(head.background, HEAD_BG)
  const selNumFont = parseFont(str(head.selectedNumFont, DEFAULT_HEAD.selectedNumFont))
  const totNumFont = parseFont(str(head.totalNumFont, DEFAULT_HEAD.totalNumFont))
  const headCheckW = Math.max(4, num(head.checkIconWidth, 16))
  const headCheckH = Math.max(4, num(head.checkIconHeight, 16))
  const headCheckL = Math.max(0, num(head.checkIconLeftGap, 16))
  const headCheckR = Math.max(0, num(head.checkIconRightGap, 16))

  const inputVisible = bool(inputStyle.visible, true)
  const inputH = inputVisible ? Math.max(16, num(inputStyle.height, 38)) : 0
  const inputPad = normalizePadding(inputStyle.padding, [8, 35, 8, 35])
  const inputTopPad = inputVisible ? inputPad[0] : 0
  const inputBottomPad = inputVisible ? inputPad[2] : 0

  const bodyFont = parseFont(str(body.font, DEFAULT_BODY.font))
  const bodyTextColor = str(body.color, 'rgb(135,151,173)')
  const rowH = Math.max(16, num(body.rowHeight, 36))
  const rowPattern = Array.isArray(body.rowBackgroundPattern) ? (body.rowBackgroundPattern as unknown[]).filter((v): v is string => typeof v === 'string') : []
  const rowRadius = Math.max(0, num(body.rowClipRadius, 0))
  const bodyCheckW = Math.max(4, num(body.checkIconWidth, 14))
  const bodyCheckH = Math.max(4, num(body.checkIconHeight, 14))
  const bodyCheckL = Math.max(0, num(body.checkIconLeftGap, 8))
  const bodyCheckR = Math.max(0, num(body.checkIconRightGap, 8))
  const rowIcon = str(body.rowIcon, '')
  const bodyBg = str(body.background, BODY_BG)
  const disabledMask = str(body.disabledMaskColor, 'rgba(0,0,0,0.5)')

  const outerPad = 0
  const available = Math.max(64, w)
  let panelW = Math.max(24, num(wc.panelWidth, 250))
  let panelGap = Math.max(0, num(wc.panelGap, 55))
  const rawTotal = panelW * 2 + panelGap
  if (rawTotal > available) {
    const scale = available / rawTotal
    panelW *= scale
    panelGap *= scale
  }
  const boxH = Math.max(48, h)
  const inputBlockH = inputVisible ? inputH + inputTopPad + inputBottomPad : 0
  const bodyTop = headH + inputBlockH
  const bodyH = Math.max(0, boxH - bodyTop)
  const maxRows = Math.max(1, Math.floor(bodyH / rowH))

  const btnW = Math.max(8, num(button.width, 40))
  const btnH = Math.max(8, num(button.height, 35))
  const btnGap = Math.max(0, num(button.gap, 27))
  const btnRadius = Math.max(0, num(button.cornerRadius, 2))
  const btnBorderW = Math.max(0, num(button.borderWidth, 0))
  const btnColor = str(button.color, '#5bb5f9')
  const hoverColor = str(hoverStyle.transferButtonColor, '#7BC3FA')
  const disabledColor = str(disabledStyle.transferButtonColor, 'rgba(120,128,136,0.2)')
  const btnIconLeft = str(button.leftTransferButton, '')
  const btnIconRight = str(button.rightTransferButton, '')

  const scrollCfg = {
    scrollColor: str(scroll.scrollbarColor, '#0097f7'),
    width: Math.max(1, num(scroll.scrollbarWidth, 4)),
    gap: Math.max(0, num(scroll.scrollbarGap, 0)),
    autoHide: bool(scroll.autoHideScrollbar, false),
    scrollable: bool(scroll.scrollable, true),
    trackColor: str(scrollTrack.color, 'rgba(0,0,0,0.08)'),
    trackRadius: num(scrollTrack.cornerRadius, 2),
    trackExtend: Math.max(0, num(scrollTrack.extendSize, 0)),
    hoverColor: str(scrollHover.color, ''),
    activeColor: str(scrollActive.color, ''),
  }

  const renderEmpty = (x: number, bodyY: number) => {
    const cx = x + panelW / 2 + num(empty.offsetX, 0)
    const cy = bodyY + bodyH / 2 + num(empty.offsetY, 0)
    const imgW = Math.max(0, num(empty.width, 130))
    const imgH = Math.max(0, num(empty.height, 135))
    const image = str(empty.image, '')
    const label = str(empty.label, '')
    const labelFont = parseFont(str(empty.labelFont, DEFAULT_EMPTY.labelFont))
    return (
      <Group listening={false}>
        {image ? (
          <Group x={cx - imgW / 2} y={cy - imgH / 2 - (label ? 12 : 0)}>
            <Glyph raw={image} width={imgW} height={imgH} color={str(empty.labelColor, '#64748b')} fallback="∅" fontSize={Math.min(imgW, imgH) * 0.5} />
          </Group>
        ) : null}
        {label ? (
          <Text
            x={cx - panelW / 2}
            y={cy + (image ? imgH / 2 - 8 : -labelFont.fontSize / 2)}
            width={panelW}
            height={labelFont.fontSize + 6}
            align="center"
            verticalAlign="middle"
            text={label}
            fill={str(empty.labelColor, '#64748b')}
            fontFamily={labelFont.fontFamily}
            fontSize={labelFont.fontSize}
            fontStyle={labelFont.fontStyle}
            ellipsis
            wrap="none"
          />
        ) : null}
      </Group>
    )
  }

  const renderPanel = (x: number, side: 'source' | 'target', title: string, list: string[], selected: number[], headIcon: string) => {
    const bodyY = headH + inputBlockH
    const overflow = list.length > maxRows
    const totalW = headCheckL + headCheckW + 6
    const bodyClipW = Math.max(8, panelW - (overflow && scrollCfg.scrollable && (!scrollCfg.autoHide || hoverPanel === side) ? scrollCfg.width + scrollCfg.gap : 0))
    return (
      <Group x={x} y={outerPad}>
        {headBg ? <Rect width={panelW} height={headH} cornerRadius={[2, 2, 0, 0]} {...paintToKonvaProps(headBg, 0, 0, panelW, headH, '#1e293b')} listening={false} /> : null}
        <Group listening={mode === 'preview'} onClick={() => toggleAll(side)}>
          <Rect width={Math.max(12, totalW + 16)} height={headH} fill="rgba(0,0,0,0.001)" />
          <Glyph raw={headIcon} width={headCheckW} height={headCheckH} color={headColor} fallback="☐" />
        </Group>
        <Text
          x={headCheckL + headCheckW + 8}
          y={0}
          width={Math.max(8, panelW - headCheckL - headCheckW - headCheckR - 48)}
          height={headH}
          verticalAlign="middle"
          text={title}
          fill={headColor}
          fontFamily={headFont.fontFamily}
          fontSize={headFont.fontSize}
          fontStyle={headFont.fontStyle}
          ellipsis
          wrap="none"
          listening={false}
        />
        <Text
          x={panelW - headCheckR - 36}
          y={0}
          width={36}
          height={headH}
          align="right"
          verticalAlign="middle"
          text={String(selected.length)}
          fill={str(head.selectedNumColor, 'rgba(255,255,255,0.5)')}
          fontFamily={selNumFont.fontFamily}
          fontSize={selNumFont.fontSize}
          fontStyle={selNumFont.fontStyle}
          listening={false}
        />
        <Text
          x={panelW - headCheckR - 36 - 44}
          y={0}
          width={44}
          height={headH}
          align="right"
          verticalAlign="middle"
          text={` / ${list.length}`}
          fill={str(head.totalNumColor, 'rgba(255,255,255,0.5)')}
          fontFamily={totNumFont.fontFamily}
          fontSize={totNumFont.fontSize}
          fontStyle={totNumFont.fontStyle}
          listening={false}
        />
        <Line points={[0, headH, panelW, headH]} stroke="rgba(148,163,184,0.2)" strokeWidth={1} listening={false} />

        {inputVisible ? (
          <Group x={inputPad[3]} y={headH + inputTopPad}>
            {(() => {
              const iw = Math.max(12, panelW - inputPad[3] - inputPad[1])
              const ih = Math.max(12, inputH)
              return <Rect
                width={iw}
                height={ih}
                cornerRadius={3}
                {...paintToKonvaProps(str(inputStyle.background, 'rgba(39,100,179,0.15)'), 0, 0, iw, ih, 'rgba(39,100,179,0.15)')}
                stroke="rgba(148,163,184,0.25)"
                strokeWidth={0.8}
                listening={false}
              />
            })()}
            <Text
              x={8}
              y={0}
              width={Math.max(8, panelW - inputPad[3] - inputPad[1] - 16)}
              height={Math.max(12, inputH)}
              verticalAlign="middle"
              text={node.placeholder || 'Search...'}
              fill={str(inputStyle.placeholderLabelColor, 'rgba(163,215,255,0.6)')}
              fontSize={Math.max(8, bodyFont.fontSize - 2)}
              fontFamily={bodyFont.fontFamily}
              ellipsis
              wrap="none"
              listening={false}
            />
          </Group>
        ) : null}

        {bodyBg ? <Rect x={0} y={bodyY} width={panelW} height={bodyH} cornerRadius={[0, 0, 2, 2]} {...paintToKonvaProps(bodyBg, 0, bodyY, panelW, bodyH, '#1e293b')} listening={false} /> : null}
        {list.length === 0 ? renderEmpty(0, bodyY) : (
          <Group clipX={0} clipY={bodyY} clipWidth={panelW} clipHeight={bodyH}>
            {list.slice(0, maxRows).map((item, idx) => {
              const isSel = selected.includes(idx)
              const rowBg = rowPattern[idx % Math.max(1, rowPattern.length)] || ''
              return (
                <Group
                  key={`${item}-${idx}`}
                  y={bodyY + idx * rowH}
                  listening={mode === 'preview' && !isDisabled}
                  onMouseEnter={() => setHoverPanel(side)}
                  onMouseLeave={() => setHoverPanel(null)}
                  onClick={() => side === 'source' ? toggleSrc(idx) : toggleDst(idx)}
                >
                  <Rect width={bodyClipW} height={rowH} cornerRadius={rowRadius} {...paintToKonvaProps(rowBg || 'rgba(0,0,0,0.001)', 0, 0, bodyClipW, rowH, 'rgba(0,0,0,0.001)')} listening />
                  {rowIcon ? (
                    <Group x={panelW / 2 - Math.min(32, rowH - 6) / 2} y={(rowH - Math.min(32, rowH - 6)) / 2}>
                      <Glyph raw={rowIcon} width={Math.min(32, rowH - 6)} height={Math.min(32, rowH - 6)} color={bodyTextColor} fallback="▣" />
                    </Group>
                  ) : (
                    <>
                      <Group x={bodyCheckL} y={(rowH - bodyCheckH) / 2} listening={false}>
                        <Glyph raw={isSel ? checkIcon : uncheckIcon} width={bodyCheckW} height={bodyCheckH} color={bodyTextColor} fallback={isSel ? '☑' : '☐'} />
                      </Group>
                      <Text
                        x={bodyCheckL + bodyCheckW + bodyCheckR}
                        y={0}
                        width={Math.max(8, bodyClipW - bodyCheckL - bodyCheckW - bodyCheckR * 2)}
                        height={rowH}
                        verticalAlign="middle"
                        text={item}
                        fill={bodyTextColor}
                        fontFamily={bodyFont.fontFamily}
                        fontSize={bodyFont.fontSize}
                        fontStyle={bodyFont.fontStyle}
                        ellipsis
                        wrap="none"
                        listening={false}
                      />
                    </>
                  )}
                </Group>
              )
            })}
          </Group>
        )}

        {overflow && scrollCfg.scrollable && (!scrollCfg.autoHide || hoverPanel === side) ? (() => {
          const trackW = scrollCfg.width + scrollCfg.trackExtend * 2
          const trackX = panelW - scrollCfg.gap - trackW
          const thumbH = Math.max(16, bodyH * (maxRows / Math.max(1, list.length)))
          const thumbColor = hoverScroll === side ? (scrollCfg.hoverColor || scrollCfg.scrollColor) : scrollCfg.scrollColor
          return (
            <Group listening={mode === 'preview'} onMouseEnter={() => setHoverScroll(side)} onMouseLeave={() => setHoverScroll(null)}>
              <Rect x={trackX} y={bodyY} width={trackW} height={bodyH} cornerRadius={scrollCfg.trackRadius} fill={scrollCfg.trackColor} />
              <Rect x={trackX + scrollCfg.trackExtend} y={bodyY} width={scrollCfg.width} height={thumbH} cornerRadius={scrollCfg.trackRadius} fill={thumbColor} />
            </Group>
          )
        })() : null}

        {isDisabled ? <Rect width={panelW} height={boxH} cornerRadius={4} fill={disabledMask} listening={false} /> : null}
      </Group>
    )
  }

  const midCenterX = outerPad + panelW + panelGap / 2
  const buttonsTop = outerPad + Math.max(0, (boxH - (btnH * 2 + btnGap)) / 2)
  const buttonX = midCenterX - btnW / 2

  const renderButton = (key: 'right' | 'left', y: number, icon: string) => {
    const hasSelection = key === 'right' ? selSrc.length > 0 : selDst.length > 0
    const btnDisabled = isDisabled || !hasSelection
    const hovered = hoverBtn === key && !btnDisabled
    const color = btnDisabled ? disabledColor : hovered ? hoverColor : btnColor
    const colorProps = { stroke: color, fill: color }
    return (
      <Group
        key={key}
        x={buttonX}
        y={y}
        listening={!btnDisabled}
        onMouseEnter={() => setHoverBtn(key)}
        onMouseLeave={() => setHoverBtn((prev) => (prev === key ? null : prev))}
        onClick={() => move(key === 'right' ? 'right' : 'left')}
      >
        <Rect width={btnW} height={btnH} cornerRadius={btnRadius} fill="rgba(0,0,0,0.001)" />
        {btnBorderW > 0 ? (
          <Rect width={btnW} height={btnH} cornerRadius={btnRadius} stroke={color} strokeWidth={btnBorderW} listening={false} />
        ) : null}
        {icon && isImageUrl(icon) ? (
          <Group x={(btnW - Math.min(btnW, 16)) / 2} y={(btnH - Math.min(btnH, 16)) / 2}>
            <Glyph raw={icon} width={Math.min(btnW, 16)} height={Math.min(btnH, 16)} color={color} fallback="›" />
          </Group>
        ) : (
          <Line
            points={
              key === 'right'
                ? [btnW / 2 - btnH / 12, btnH / 3, btnW / 2 + btnH / 12, btnH / 2, btnW / 2 - btnH / 12, (btnH * 2) / 3]
                : [btnW / 2 + btnH / 12, btnH / 3, btnW / 2 - btnH / 12, btnH / 2, btnW / 2 + btnH / 12, (btnH * 2) / 3]
            }
            {...colorProps}
            strokeWidth={1}
            lineCap="round"
            lineJoin="round"
            listening={false}
          />
        )}
      </Group>
    )
  }

  const srcHeadIcon = selSrc.length === 0 ? uncheckIcon : selSrc.length === srcItems.length ? checkIcon : halfIcon
  const dstHeadIcon = selDst.length === 0 ? uncheckIcon : selDst.length === dstItems.length ? checkIcon : halfIcon

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={node.cornerRadius ?? 0}
        fill="transparent"
        listening
      />
      {renderPanel(outerPad, 'source', str(head.sourceTitle, 'Source'), srcItems, selSrc, srcHeadIcon)}
      {renderPanel(outerPad + panelW + panelGap, 'target', str(head.targetTitle, 'Target'), dstItems, selDst, dstHeadIcon)}
      {renderButton('right', buttonsTop, btnIconRight)}
      {renderButton('left', buttonsTop + btnH + btnGap, btnIconLeft)}
    </Group>
  )
}

export const transferBoxWidget: WidgetDefinition = {
  type: 'transfer-box',
  label: '穿梭框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 560, height: 240 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="5" width="8.5" height="18" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.35" />
      <rect x="17" y="5" width="8.5" height="18" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.35" />
      <line x1="4.5" y1="9.5" x2="9" y2="9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="4.5" y1="13.5" x2="9" y2="13.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="4.5" y1="17.5" x2="8" y2="17.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="19" y1="9.5" x2="23.5" y2="9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="19" y1="13.5" x2="22.5" y2="13.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M12.2 11.5h3.6m-1.3-1.5 1.5 1.5-1.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.8 16.5h-3.6m1.3-1.5L12 16.5l1.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <TransferBoxCanvas {...ctx} />,
}
