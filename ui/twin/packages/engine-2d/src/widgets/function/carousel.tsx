import { useEffect, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_SLIDES = ['轮播卡片 1', '轮播卡片 2', '轮播卡片 3']

function CarouselSlideMedia({ src, w, h }: { src: string; w: number; h: number }) {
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
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  return <KonvaImage image={img} x={(w - dw) / 2} y={(h - dh) / 2} width={dw} height={dh} listening={false} />
}

export const carouselWidget: WidgetDefinition = {
  type: 'carousel',
  label: '轮播卡片',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 180 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="5" y="5.5" width="18" height="12.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.2 10.2 1.8 11.75l1.4 1.55M24.8 10.2l1.4 1.55-1.4 1.55" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="22" r="1.5" fill="currentColor" />
      <circle cx="14" cy="22" r="1.4" fill="currentColor" fillOpacity="0.35" />
      <circle cx="18" cy="22" r="1.4" fill="currentColor" fillOpacity="0.35" />
    </svg>
  ),
  /** 参照 CDP Op.drawingCarousel (vR drawingCarouselDataInspector) 属性配置（轮播项名称与背景图在「数据」页签配置） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const slides = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_SLIDES
    return [
      {
        id: 'carousel-cdp',
        title: '轮播卡片',
        badge: 'CDP',
        fields: [
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认展示页',
            options: slides.map((s) => ({ value: s, label: s })),
          },
          { kind: 'wBoolean', key: 'autoSlide', label: '自动轮播', fallback: true },
          { kind: 'wRange', key: 'autoSlideGap', label: '轮播间隔', min: 1000, max: 15000, step: 500, fallback: 3000, suffix: 'ms' },
          { kind: 'wBoolean', key: 'firstAndLastVisible', label: '显示指示点', fallback: true },
          { kind: 'wBoolean', key: 'showLinkLine', label: '显示切换箭头', fallback: true },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'carousel-style',
        title: '卡片样式',
        fields: [
          { kind: 'wColor', key: 'inactiveColor', label: '卡片背景', fallback: '#1e293b' },
          { kind: 'wColor', key: 'activeColor', label: '指示器高亮色', fallback: '#38bdf8' },
          { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#e2e8f0' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 28, step: 1, suffix: 'px' },
        ],
      },
      buildBorderSection('carousel'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const slides = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_SLIDES
    const activeIdx = Math.max(0, slides.indexOf(node.selectedOption ?? slides[0] ?? ''))
    const activeBgImage = wc.frameImages?.[activeIdx] ?? ''
    const showDots = wc.firstAndLastVisible ?? true
    const showArrows = wc.showLinkLine ?? true
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const cardBg = wc.inactiveColor || '#1e293b'
    const activeCol = wc.activeColor || '#38bdf8'
    const textCol = node.textColor || '#e2e8f0'
    const fontSize = Math.max(10, Math.min(28, node.fontSize || 13))

    const pad = 10
    const dotsH = showDots ? 24 : 8
    const cardW = Math.max(24, w - pad * 2)
    const cardH = Math.max(24, h - pad - dotsH)
    const dotStep = 14
    const dotStartX = w / 2 - ((slides.length - 1) * dotStep) / 2

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        <Group x={pad} y={pad} clipX={0} clipY={0} clipWidth={cardW} clipHeight={cardH} listening={false}>
          <Rect
            width={cardW}
            height={cardH}
            cornerRadius={Math.max(2, cr - 2)}
            fill={cardBg}
            stroke="rgba(56,189,248,0.28)"
            strokeWidth={1}
          />
          {activeBgImage ? (
            <CarouselSlideMedia src={activeBgImage} w={cardW} h={cardH} />
          ) : (
            <Text
              x={showArrows ? 24 : 8}
              y={0}
              width={Math.max(20, cardW - (showArrows ? 48 : 16))}
              height={cardH}
              align="center"
              verticalAlign="middle"
              text={`${slides[activeIdx] ?? ''} (${activeIdx + 1} / ${slides.length})`}
              fill={textCol}
              fontSize={fontSize}
              ellipsis
              wrap="none"
            />
          )}
        </Group>
        {showArrows && (
          <>
            <Circle x={pad + 14} y={pad + cardH / 2} radius={10} fill="rgba(15,23,42,0.65)" listening={false} />
            <Text x={pad + 4} y={pad + cardH / 2 - 9} width={20} height={18} align="center" verticalAlign="middle" text="‹" fill="#cbd5e1" fontSize={14} listening={false} />
            <Circle x={pad + cardW - 14} y={pad + cardH / 2} radius={10} fill="rgba(15,23,42,0.65)" listening={false} />
            <Text x={pad + cardW - 24} y={pad + cardH / 2 - 9} width={20} height={18} align="center" verticalAlign="middle" text="›" fill="#cbd5e1" fontSize={14} listening={false} />
          </>
        )}
        {showDots &&
          slides.map((_, idx) => (
            <Circle
              key={idx}
              x={dotStartX + idx * dotStep}
              y={h - 12}
              radius={idx === activeIdx ? 3.5 : 2.8}
              fill={idx === activeIdx ? activeCol : '#475569'}
              listening={false}
            />
          ))}
      </Group>
    )
  },
}
