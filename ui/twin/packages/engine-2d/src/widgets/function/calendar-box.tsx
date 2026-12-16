import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

function parseYearMonth(raw?: string): { year: number; month: number } {
  const m = raw?.trim().match(/^(\d{4})[-/](\d{1,2})$/)
  if (m) {
    const year = Math.max(1970, Math.min(2100, Number(m[1])))
    const month = Math.max(1, Math.min(12, Number(m[2])))
    return { year, month }
  }
  return { year: 2026, month: 12 }
}

export const calendarBoxWidget: WidgetDefinition = {
  type: 'calendar-box',
  label: '日历面板',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 260, height: 240 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="4" y="6" width="20" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.35" />
      <line x1="9" y1="3.8" x2="9" y2="7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="19" y1="3.8" x2="19" y2="7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="7" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="12.5" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" />
      <rect x="18" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="7" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="12.5" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="18" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
    </svg>
  ),
  /** 参照 CDP Op.drawingCalendar 属性配置（无数据绑定、无重复「基础」分组、无背景图片） */
  getInspectorSections: () => [
    {
      id: 'calendar-box-cdp',
      title: '日历面板',
      badge: 'CDP',
      fields: [
        { kind: 'wText', key: 'calendarYearMonth', label: '显示年月', placeholder: '2026-12' },
        { kind: 'wRange', key: 'calendarSelectedDay', label: '选中日期', min: 1, max: 31, step: 1, fallback: 8, suffix: '日' },
        { kind: 'wBoolean', key: 'weekStartMonday', label: '周一为起始日', fallback: false },
        { kind: 'wBoolean', key: 'firstAndLastVisible', label: '显示年月头部', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'calendar-box-style',
      title: '日期样式',
      fields: [
        { kind: 'wColor', key: 'inactiveColor', label: '头部背景', fallback: '#1e293b' },
        { kind: 'wColor', key: 'focusBgColor', label: '选中高亮色', fallback: '#0284c7' },
        { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
        { kind: 'wColor', key: 'inactiveTextColor', label: '星期文字色', fallback: '#64748b' },
        { kind: 'color', key: 'textColor', label: '日期文字色', fallback: '#cbd5e1' },
        { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 18, step: 1, suffix: 'px' },
      ],
    },
    buildBorderSection('calendar-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const { year, month } = parseYearMonth(wc.calendarYearMonth)
    const daysInMonth = new Date(year, month, 0).getDate()
    const rawFirstDay = new Date(year, month - 1, 1).getDay() // 0=Sun..6=Sat
    const startMonday = Boolean(wc.weekStartMonday)
    const leadingBlanks = startMonday ? (rawFirstDay + 6) % 7 : rawFirstDay
    const selectedDay = Math.max(1, Math.min(daysInMonth, Math.round(wc.calendarSelectedDay ?? 8)))
    const showHeader = wc.firstAndLastVisible ?? true
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const headBg = wc.inactiveColor || '#1e293b'
    const selBg = wc.focusBgColor || '#0284c7'
    const selText = wc.focusTextColor || '#ffffff'
    const weekCol = wc.inactiveTextColor || '#64748b'
    const dayCol = node.textColor || '#cbd5e1'
    const fontSize = Math.max(10, Math.min(18, node.fontSize || 11))

    const headerH = showHeader ? 30 : 0
    const weekH = 22
    const padX = 8
    const padB = 8
    const gridTop = headerH + weekH + 4
    const colW = Math.max(14, (w - padX * 2) / 7)
    const totalCells = leadingBlanks + daysInMonth
    const rowCount = Math.max(4, Math.ceil(totalCells / 7))
    const rowH = Math.max(16, (h - gridTop - padB) / rowCount)
    const weekdays = startMonday ? ['一', '二', '三', '四', '五', '六', '日'] : ['日', '一', '二', '三', '四', '五', '六']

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
        {showHeader && (
          <Group listening={false}>
            <Rect width={w} height={headerH} cornerRadius={[cr, cr, 0, 0]} fill={headBg} />
            <Text x={10} y={0} width={20} height={headerH} align="left" verticalAlign="middle" text="‹" fill="#94a3b8" fontSize={14} />
            <Text
              x={30}
              y={0}
              width={Math.max(40, w - 60)}
              height={headerH}
              align="center"
              verticalAlign="middle"
              text={`${year} 年 ${month} 月`}
              fill="#e2e8f0"
              fontSize={Math.max(11, fontSize + 1)}
              fontStyle="bold"
            />
            <Text x={w - 30} y={0} width={20} height={headerH} align="right" verticalAlign="middle" text="›" fill="#94a3b8" fontSize={14} />
            <Line points={[0, headerH, w, headerH]} stroke="rgba(148,163,184,0.18)" strokeWidth={1} />
          </Group>
        )}
        {weekdays.map((wd, idx) => (
          <Text
            key={wd}
            x={padX + idx * colW}
            y={headerH + 2}
            width={colW}
            height={weekH}
            align="center"
            verticalAlign="middle"
            text={wd}
            fill={weekCol}
            fontSize={Math.max(10, fontSize - 1)}
            listening={false}
          />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1
          const cell = leadingBlanks + idx
          const col = cell % 7
          const row = Math.floor(cell / 7)
          const cx = padX + col * colW
          const cy = gridTop + row * rowH
          const isSel = day === selectedDay
          const radius = Math.max(7, Math.min(colW, rowH) * 0.42)
          return (
            <Group key={day} x={cx} y={cy} listening={false}>
              {isSel && <Circle x={colW / 2} y={rowH / 2} radius={radius} fill={selBg} />}
              <Text
                width={colW}
                height={rowH}
                align="center"
                verticalAlign="middle"
                text={String(day)}
                fill={isSel ? selText : dayCol}
                fontSize={fontSize}
                fontStyle={isSel ? 'bold' : 'normal'}
              />
            </Group>
          )
        })}
      </Group>
    )
  },
}
