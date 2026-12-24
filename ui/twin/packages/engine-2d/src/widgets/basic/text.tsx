import { Group, Line, Rect, Text } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

const TEXT_FONT_STACKS: Record<string, string> = {
  'Microsoft YaHei':
    '"Microsoft YaHei", "微软雅黑", "PingFang SC", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif',
  SimHei: '"SimHei", "黑体", "Heiti SC", "STHeiti", "PingFang SC", "Noto Sans SC", sans-serif',
  SimSun: '"SimSun", "宋体", "Songti SC", "STSong", "Noto Serif SC", serif',
  KaiTi: '"KaiTi", "楷体", "Kaiti SC", "STKaiti", "Noto Serif SC", serif',
  'PingFang SC': '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif',
  'Noto Sans SC': '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif',
  Arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  'Times New Roman': '"Times New Roman", Times, Georgia, serif',
  'Courier New': '"Courier New", Courier, Menlo, monospace',
}

function resolveTextFontFamily(fontFamily?: string): string | undefined {
  if (!fontFamily) return undefined
  return TEXT_FONT_STACKS[fontFamily] ?? fontFamily
}

export const textWidget: WidgetDefinition = {
  type: 'text',
  label: '文本',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M6 7h16M14 7v14M10 21h8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveTextColor, perfectDraw, shapeShadowProps }) => {
    const fontStyle =
      [node.fontStyle === 'italic' ? 'italic' : '', node.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') ||
      'normal'
    const content = node.text ?? node.name
    const fontSize = node.fontSize ?? 14
    const lineHeight = Math.max(0.5, node.lineHeight ?? 1.2)
    const background =
      node.textBackground && node.textBackground !== 'transparent' ? node.textBackground : undefined
    const frameWidth = Math.max(0, node.textFrameWidth ?? 0)
    const frameColor = node.textFrameColor || node.stroke || '#38bdf8'
    const cornerRadius = Math.max(0, node.cornerRadius ?? 0)
    const strokeWidth = Math.max(0, node.textBorderWidth ?? 0)
    const decoration = node.textDecoration ?? 'none'
    const konvaDecoration =
      decoration === 'underline' || decoration === 'line-through' ? decoration : undefined
    const lines = content.split(/\r?\n/)
    const maxChars = Math.max(1, ...lines.map((line) => line.length))
    const totalHeight = lines.length * fontSize * lineHeight
    const verticalAlign = node.verticalAlign ?? 'top'
    const textTop =
      verticalAlign === 'middle' ? (h - totalHeight) / 2 : verticalAlign === 'bottom' ? h - totalHeight : 0
    const overlineWidth = Math.min(w, Math.max(fontSize, maxChars * fontSize * 0.62))
    const textAlign = node.textAlign ?? 'left'
    const overlineX =
      textAlign === 'center' ? (w - overlineWidth) / 2 : textAlign === 'right' ? w - overlineWidth : 0
    const textFillProps = paintToKonvaProps(effectiveTextColor, '#e2e8f0', w, h, 'fill')
    const textStrokeProps = strokeWidth > 0 && node.textBorderColor
      ? paintToKonvaProps(node.textBorderColor, '#38bdf8', w, h, 'stroke')
      : {}
    return (
      <Group {...commonProps}>
        {background || frameWidth > 0 ? (
          <Rect
            width={w}
            height={h}
            {...(background ? paintToKonvaProps(background, 'transparent', w, h, 'fill') : { fill: 'transparent' })}
            {...(frameWidth > 0 ? paintToKonvaProps(frameColor, '#ffffff', w, h, 'stroke') : {})}
            strokeWidth={frameWidth}
            cornerRadius={cornerRadius}
            perfectDrawEnabled={perfectDraw}
            {...shapeShadowProps}
          />
        ) : null}
        <Text
          text={content}
          width={w}
          height={h}
          {...textFillProps}
          fontSize={fontSize}
          fontFamily={resolveTextFontFamily(node.fontFamily)}
          fontStyle={fontStyle}
          align={textAlign}
          verticalAlign={verticalAlign}
          lineHeight={lineHeight}
          letterSpacing={node.letterSpacing ?? 0}
          textDecoration={konvaDecoration}
          {...textStrokeProps}
          strokeWidth={strokeWidth}
          fillAfterStrokeEnabled={strokeWidth > 0}
          wrap="word"
          perfectDrawEnabled={perfectDraw}
          {...shapeShadowProps}
        />
        {decoration === 'overline' ? (
          <Line
            points={[overlineX, textTop - 1, overlineX + overlineWidth, textTop - 1]}
            {...paintToKonvaProps(effectiveTextColor, '#e2e8f0', w, h, 'stroke')}
            strokeWidth={Math.max(1, fontSize * 0.06)}
            listening={false}
            perfectDrawEnabled={false}
          />
        ) : null}
      </Group>
    )
  },
}
