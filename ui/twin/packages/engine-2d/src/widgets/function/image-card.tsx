import { useEffect, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { resolveBorderDash } from '../helpers'
import type { WidgetDefinition } from '../types'

function parseTintColor(raw: string | undefined): [number, number, number] | null {
  if (!raw) return null
  const value = raw.trim().toLowerCase()
  if (!value || value === 'transparent' || value === 'none' || value === '#ffffff' || value === '#fff') return null
  if (value.startsWith('#')) {
    const hex = value.slice(1)
    if (hex.length === 3) {
      return [parseInt(hex[0]! + hex[0]!, 16), parseInt(hex[1]! + hex[1]!, 16), parseInt(hex[2]! + hex[2]!, 16)]
    }
    if (hex.length >= 6) {
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
    }
  }
  const match = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/)
  if (match) return [Number(match[1]), Number(match[2]), Number(match[3])]
  return null
}

function useImageCardMedia(src: string | undefined, tint: string | undefined, gray: boolean) {
  const [media, setMedia] = useState<HTMLImageElement | HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!src) {
      setMedia(null)
      return
    }
    let alive = true
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      if (!alive) return
      const tintRgb = gray ? null : parseTintColor(tint)
      if (!gray && !tintRgb) {
        setMedia(image)
        return
      }
      const iw = image.naturalWidth || image.width
      const ih = image.naturalHeight || image.height
      if (iw <= 0 || ih <= 0) {
        setMedia(image)
        return
      }
      try {
        const off = document.createElement('canvas')
        off.width = iw
        off.height = ih
        const ctx = off.getContext('2d')
        if (!ctx) {
          setMedia(image)
          return
        }
        ctx.drawImage(image, 0, 0, iw, ih)
        const pixels = ctx.getImageData(0, 0, iw, ih)
        const data = pixels.data
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue
          let r = data[i]!
          let g = data[i + 1]!
          let b = data[i + 2]!
          if (gray) {
            const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
            r = lum
            g = lum
            b = lum
          }
          if (tintRgb) {
            r = Math.round((r * tintRgb[0]) / 255)
            g = Math.round((g * tintRgb[1]) / 255)
            b = Math.round((b * tintRgb[2]) / 255)
          }
          data[i] = r
          data[i + 1] = g
          data[i + 2] = b
        }
        ctx.putImageData(pixels, 0, 0)
        setMedia(off)
      } catch {
        setMedia(image)
      }
    }
    image.onerror = () => {
      if (alive) setMedia(null)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, tint, gray])

  return media
}

function resolveFitRect(
  iw: number,
  ih: number,
  w: number,
  h: number,
  fit: 'fill' | 'uniform' | 'centerUniform' | 'cover',
) {
  if (!iw || !ih) return { x: 0, y: 0, width: w, height: h }
  if (fit === 'fill') return { x: 0, y: 0, width: w, height: h }
  if (fit === 'centerUniform') return { x: (w - iw) / 2, y: (h - ih) / 2, width: iw, height: ih }
  const scale = fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih)
  const dw = iw * scale
  const dh = ih * scale
  return { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh }
}

function ImageCardMedia({
  src,
  tint,
  gray,
  w,
  h,
  fit,
  pixelPerfect,
}: {
  src: string
  tint?: string
  gray: boolean
  w: number
  h: number
  fit: 'fill' | 'uniform' | 'centerUniform' | 'cover'
  pixelPerfect: boolean
}) {
  const media = useImageCardMedia(src, tint, gray)
  if (!media) return null
  const iw = 'naturalWidth' in media ? media.naturalWidth : media.width
  const ih = 'naturalHeight' in media ? media.naturalHeight : media.height
  const draw = resolveFitRect(iw, ih, w, h, fit)
  return (
    <KonvaImage
      image={media}
      x={draw.x}
      y={draw.y}
      width={Math.max(1, draw.width)}
      height={Math.max(1, draw.height)}
      perfectDrawEnabled={pixelPerfect}
      listening={false}
    />
  )
}

export const imageCardWidget: WidgetDefinition = {
  type: 'image-card',
  label: '图像卡片',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 160, height: 120 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><circle cx="10" cy="11" r="2" fill="currentColor" /><path d="M4 20l6-6 4 4 4-4 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
  ),
  /** 参照 CDP 图片组件：图片（可选图标/上传/绑定）、颜色、拉伸，以及图像卡片的标题与边框配置 */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'image-card-image',
        title: L('图片', 'Image'),
        fields: [
          { kind: 'imagePicker', key: 'imageUrl', label: L('图片', 'Image'), bindable: true },
          { kind: 'color', key: 'blendColor', label: L('颜色', 'Color'), fallback: '#ffffff' },
          {
            kind: 'select',
            key: 'stretch',
            label: L('拉伸', 'Stretch'),
            options: [
              { value: 'fill', label: L('填充', 'Fill') },
              { value: 'uniform', label: L('等比', 'Uniform') },
              { value: 'centerUniform', label: L('中心等比', 'Center Uniform') },
            ],
          },
        ],
      },
      {
        id: 'image-card-card',
        title: L('卡片', 'Card'),
        fields: [
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
          { kind: 'text', key: 'text', label: L('标题', 'Title'), placeholder: L('留空则不显示标题条', 'Leave empty to hide caption') },
          {
            kind: 'wSelect',
            key: 'imageCaptionPos',
            label: L('标题位置', 'Title Position'),
            options: [
              { value: 'bottom', label: L('底部', 'Bottom') },
              { value: 'top', label: L('顶部', 'Top') },
              { value: 'none', label: L('隐藏', 'Hidden') },
            ],
          },
        ],
      },
      {
        id: 'image-card-border',
        title: L('边框', 'Border'),
        fields: [
          { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
          { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 6, step: 0.5, suffix: 'px' },
          { kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 32, step: 1, suffix: 'px' },
          {
            kind: 'wSelect',
            key: 'borderType',
            label: L('边框线型', 'Border Style'),
            options: [
              { value: 'solid', label: L('实线', 'Solid') },
              { value: 'dashed', label: L('虚线', 'Dashed') },
              { value: 'dotted', label: L('点线', 'Dotted') },
            ],
          },
          { kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern'), visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
          { kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
        ],
      },
      {
        id: 'image-card-label',
        title: L('标题样式', 'Title Style'),
        fields: [
          { kind: 'color', key: 'textColor', label: L('文字颜色', 'Text Color'), fallback: '#e2e8f0' },
          { kind: 'range', key: 'fontSize', label: L('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' },
          {
            kind: 'select',
            key: 'fontWeight',
            label: L('字重', 'Font Weight'),
            options: [
              { value: 'normal', label: L('常规', 'Normal') },
              { value: 'bold', label: L('加粗', 'Bold') },
            ],
          },
          {
            kind: 'select',
            key: 'textAlign',
            label: L('对齐方式', 'Text Align'),
            options: [
              { value: 'left', label: L('左对齐', 'Left') },
              { value: 'center', label: L('居中', 'Center') },
              { value: 'right', label: L('右对齐', 'Right') },
            ],
          },
          { kind: 'wRange', key: 'inputPadding', label: L('内边距', 'Padding'), min: 0, max: 24, step: 1, fallback: 8, suffix: 'px' },
        ],
      },
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, isGray, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const legacyFit =
      wc.objectFit === 'contain'
        ? 'uniform'
        : wc.objectFit === 'cover'
          ? 'cover'
          : wc.objectFit === 'fill'
            ? 'fill'
            : undefined
    const stretchRaw: string =
      node.stretch ??
      (node.imageStretch === 'center' ? 'centerUniform' : node.imageStretch) ??
      legacyFit ??
      'uniform'
    const fit = (stretchRaw === 'fill' || stretchRaw === 'centerUniform' || stretchRaw === 'cover'
      ? stretchRaw
      : 'uniform') as 'fill' | 'uniform' | 'centerUniform' | 'cover'
    const caption = node.text?.trim() ?? ''
    const captionPos = wc.imageCaptionPos ?? 'bottom'
    const showCaption = Boolean(caption) && captionPos !== 'none'
    const captionH = 26
    const captionPad = Math.max(0, wc.inputPadding ?? 8)
    const bgColor = node.fill || '#ffffff'
    const { dash: borderDash, dashOffset: borderDashOffset } = resolveBorderDash(node, [6, 4], [2, 3])
    const hasImage = Boolean(node.imageUrl)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgColor}
          stroke={effectiveStroke || '#475569'}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={borderDash}
          dashOffset={borderDashOffset}
          {...shapeShadowProps}
        />
        <Group
          clipFunc={(ctx) => {
            const r = Math.min(cr, w / 2, h / 2)
            ctx.beginPath()
            ctx.moveTo(r, 0)
            ctx.arcTo(w, 0, w, h, r)
            ctx.arcTo(w, h, 0, h, r)
            ctx.arcTo(0, h, 0, 0, r)
            ctx.arcTo(0, 0, w, 0, r)
            ctx.closePath()
          }}
          listening={false}
        >
          {hasImage ? (
            <ImageCardMedia
              src={node.imageUrl ?? ''}
              tint={node.blendColor}
              gray={isGray}
              w={w}
              h={h}
              fit={fit}
              pixelPerfect={node.pixelPerfect !== false}
            />
          ) : (
            <Group listening={false}>
              <Circle x={w * 0.36} y={h * 0.36} radius={Math.max(4, Math.min(10, Math.min(w, h) * 0.08))} fill="#38bdf8" opacity={0.45} />
              <Line
                points={[w * 0.16, h * 0.72, w * 0.42, h * 0.46, w * 0.6, h * 0.64, w * 0.74, h * 0.5, w * 0.88, h * 0.72]}
                stroke="#475569"
                strokeWidth={2}
                lineCap="round"
                lineJoin="round"
              />
              <Text
                x={8}
                y={Math.max(4, h * 0.76)}
                width={w - 16}
                align="center"
                text="请在右侧选择图片"
                fill="#64748b"
                fontSize={10}
                ellipsis
                wrap="none"
              />
            </Group>
          )}
          {showCaption ? (
            <Group y={captionPos === 'top' ? 0 : h - captionH} listening={false}>
              <Rect width={w} height={captionH} fill="rgba(15,23,42,0.75)" />
              <Text
                x={captionPad}
                y={0}
                width={Math.max(8, w - captionPad * 2)}
                height={captionH}
                verticalAlign="middle"
                align={node.textAlign ?? 'center'}
                text={caption}
                fill={node.textColor || '#e2e8f0'}
                fontSize={node.fontSize ?? 11}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
            </Group>
          ) : null}
        </Group>
      </Group>
    )
  },
}
