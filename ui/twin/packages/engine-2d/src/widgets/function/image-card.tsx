import { useEffect, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

function ImageCardMedia({
  src,
  w,
  h,
  fit,
}: {
  src: string
  w: number
  h: number
  fit: 'fill' | 'contain' | 'cover'
}) {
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

  if (!img || !img.naturalWidth || !img.naturalHeight) return null

  const iw = img.naturalWidth
  const ih = img.naturalHeight
  let dx = 0
  let dy = 0
  let dw = w
  let dh = h

  if (fit === 'contain') {
    const scale = Math.min(w / iw, h / ih)
    dw = iw * scale
    dh = ih * scale
    dx = (w - dw) / 2
    dy = (h - dh) / 2
  } else if (fit === 'cover') {
    const scale = Math.max(w / iw, h / ih)
    dw = iw * scale
    dh = ih * scale
    dx = (w - dw) / 2
    dy = (h - dh) / 2
  }

  return <KonvaImage image={img} x={dx} y={dy} width={dw} height={dh} listening={false} />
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
  /** 参照 CDP image 节点属性（无重复「基础」分组） */
  getInspectorSections: (node) => {
    const wc = node.widgetConfig ?? {}
    const showCaption = Boolean(node.text?.trim()) && wc.imageCaptionPos !== 'none'
    return [
      {
        id: 'image-card-cdp',
        title: '图像',
        badge: 'CDP',
        fields: [
          { kind: 'imageUpload', key: 'imageUrl', label: '上传 / 更换图片' },
          { kind: 'text', key: 'imageUrl', label: '图片地址 (URL)', placeholder: 'https://.../photo.png' },
          {
            kind: 'wSelect',
            key: 'objectFit',
            label: '填充方式',
            options: [
              { value: 'contain', label: '等比完整 (contain)' },
              { value: 'cover', label: '等比裁切铺满 (cover)' },
              { value: 'fill', label: '拉伸填充 (fill)' },
            ],
          },
          { kind: 'color', key: 'fill', label: '背景色', fallback: '#0f172a' },
          { kind: 'text', key: 'text', label: '图片标题（可选）', placeholder: '留空则不显示标题条' },
          {
            kind: 'wSelect',
            key: 'imageCaptionPos',
            label: '标题位置',
            options: [
              { value: 'bottom', label: '底部' },
              { value: 'top', label: '顶部' },
              { value: 'none', label: '隐藏' },
            ],
          },
        ],
      },
      buildBorderSection('image-card'),
      ...(showCaption ? [buildLabelSection('image-card')] : []),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const fit = wc.objectFit ?? 'contain'
    const caption = node.text?.trim() ?? ''
    const captionPos = wc.imageCaptionPos ?? 'bottom'
    const showCaption = Boolean(caption) && captionPos !== 'none'
    const captionH = 26

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill || '#0f172a'}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={wc.borderType === 'dashed' ? [6, 4] : wc.borderType === 'dotted' ? [2, 3] : undefined}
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
          {node.imageUrl ? (
            <ImageCardMedia src={node.imageUrl} w={w} h={h} fit={fit} />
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
                text="请在右侧上传图片"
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
                x={8}
                y={0}
                width={w - 16}
                height={captionH}
                verticalAlign="middle"
                align={node.textAlign ?? 'center'}
                text={caption}
                fill={effectiveTextColor}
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
