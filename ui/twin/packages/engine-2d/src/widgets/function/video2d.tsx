import type { Node2D } from '@twin-studio/schema'
import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { ComponentStyleSection, WidgetCanvasContext, WidgetDefinition } from '../types'

interface VideoCellRect {
  index: number
  x: number
  y: number
  w: number
  h: number
}

function computeVideoCells(
  w: number,
  h: number,
  rows: number,
  cols: number,
  layout: 'grid' | 'focus-left' | 'focus-top',
): VideoCellRect[] {
  const total = rows * cols
  if (total <= 1) {
    return [{ index: 0, x: 0, y: 0, w, h }]
  }
  if (layout === 'focus-left') {
    const mainW = w * 0.68
    const sideW = w - mainW
    const sideCount = total - 1
    const sideH = h / sideCount
    return [
      { index: 0, x: 0, y: 0, w: mainW, h },
      ...Array.from({ length: sideCount }, (_, i) => ({
        index: i + 1,
        x: mainW,
        y: i * sideH,
        w: sideW,
        h: sideH,
      })),
    ]
  }
  if (layout === 'focus-top') {
    const mainH = h * 0.68
    const sideH = h - mainH
    const sideCount = total - 1
    const sideW = w / sideCount
    return [
      { index: 0, x: 0, y: 0, w, h: mainH },
      ...Array.from({ length: sideCount }, (_, i) => ({
        index: i + 1,
        x: i * sideW,
        y: mainH,
        w: sideW,
        h: sideH,
      })),
    ]
  }
  const cellW = w / cols
  const cellH = h / rows
  const cells: VideoCellRect[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ index: r * cols + c, x: c * cellW, y: r * cellH, w: cellW, h: cellH })
    }
  }
  return cells
}

export function buildUnifiedVideoInspectorSections(
  node: Node2D,
  defaultGrid = 1,
): ComponentStyleSection[] {
  const wc = node.widgetConfig ?? {}
  const rows = Math.max(1, Math.min(6, Math.round(wc.videoRows ?? defaultGrid)))
  const cols = Math.max(1, Math.min(6, Math.round(wc.videoCols ?? defaultGrid)))
  const total = rows * cols
  const isWall = total > 1

  return [
    {
      id: 'video-layout',
      title: '画面与布局',
      badge: isWall ? `${rows}×${cols} 视频墙` : '单画面',
      fields: [
        { kind: 'text', key: 'text', label: '视频标题', placeholder: '主通道监控画面' },
        { kind: 'wRange', key: 'videoRows', label: '视频行数', min: 1, max: 6, step: 1, fallback: defaultGrid },
        { kind: 'wRange', key: 'videoCols', label: '视频列数', min: 1, max: 6, step: 1, fallback: defaultGrid },
        ...(isWall
          ? [
              {
                kind: 'wSelect' as const,
                key: 'transformLayout' as const,
                label: '变换布局',
                options: [
                  { value: 'grid', label: '均分网格' },
                  { value: 'focus-left', label: '左主右辅' },
                  { value: 'focus-top', label: '上主下辅' },
                ],
              },
              { kind: 'wRange' as const, key: 'rowLineWidth' as const, label: '行线宽', min: 0, max: 6, step: 1, fallback: 2, suffix: 'px' },
              { kind: 'wColor' as const, key: 'rowLineColor' as const, label: '行线颜色', fallback: '#334155' },
              { kind: 'wRange' as const, key: 'colLineWidth' as const, label: '列线宽', min: 0, max: 6, step: 1, fallback: 2, suffix: 'px' },
              { kind: 'wColor' as const, key: 'colLineColor' as const, label: '列线颜色', fallback: '#334155' },
            ]
          : []),
        {
          kind: 'wSelect',
          key: 'objectFit',
          label: '画面填充方式',
          options: [
            { value: 'contain', label: '等比完整显示 (contain)' },
            { value: 'cover', label: '等比裁切铺满 (cover)' },
            { value: 'fill', label: '拉伸填充 (fill)' },
          ],
        },
        { kind: 'color', key: 'fill', label: '背景色', fallback: '#020617' },
      ],
    },
    {
      id: 'video-source',
      title: '视频源配置',
      badge: `${total} 路`,
      fields: [
        {
          kind: 'wSelect',
          key: 'videoSourceMode',
          label: '接入方式',
          options: [
            { value: 'url', label: '视频地址配置' },
            { value: 'device', label: '设备 ID 配置' },
          ],
        },
        {
          kind: 'wVideoChannels',
          key: 'videoChannels',
          label: wc.videoSourceMode === 'device' ? '设备与通道列表' : '视频地址列表',
        },
      ],
    },
    {
      id: 'video-playback',
      title: '播放与调试',
      fields: [
        { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
        { kind: 'wBoolean', key: 'isLive', label: '直播 / 实时', fallback: true },
        { kind: 'wBoolean', key: 'muted', label: '静音', fallback: true },
        { kind: 'wBoolean', key: 'hasAudio', label: '有声视频', fallback: false },
        { kind: 'wBoolean', key: 'debugMode', label: '调试', fallback: false },
        { kind: 'wBoolean', key: 'showControls', label: '显示控制条', fallback: true },
        { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: true },
        { kind: 'wNumber', key: 'playCount', label: '播放次数 (0=无限)', min: 0, max: 999, step: 1, fallback: 0 },
      ],
    },
    {
      id: 'video-backend',
      title: '后端配置',
      fields: [
        { kind: 'wText', key: 'videoBackendUrl', label: '后端地址', placeholder: 'https://media.example.com' },
        { kind: 'wText', key: 'videoServiceNode', label: '视频服务节点', placeholder: 'node-01 / zlm-edge' },
        { kind: 'wBoolean', key: 'videoCopyCodec', label: '使用原始编码', fallback: true },
        {
          kind: 'wSelect',
          key: 'videoResolution',
          label: '视频分辨率',
          options: [
            { value: 'auto', label: '自动适应' },
            { value: '3840x2160', label: '4K (3840×2160)' },
            { value: '2560x1440', label: '2K (2560×1440)' },
            { value: '1920x1080', label: '1080P (1920×1080)' },
            { value: '1280x720', label: '720P (1280×720)' },
            { value: '640x360', label: '标清 (640×360)' },
          ],
        },
      ],
    },
    buildBorderSection('video2d'),
  ]
}

export function renderUnifiedVideoCanvas(ctx: WidgetCanvasContext, defaultGrid = 1) {
  const { node, w, h, commonProps, effectiveFill, strokeProps } = ctx
  const wc = node.widgetConfig ?? {}
  const rows = Math.max(1, Math.min(6, Math.round(wc.videoRows ?? defaultGrid)))
  const cols = Math.max(1, Math.min(6, Math.round(wc.videoCols ?? defaultGrid)))
  const total = rows * cols
  const layout = wc.transformLayout ?? 'grid'
  const sourceMode = wc.videoSourceMode ?? 'url'
  const channels = wc.videoChannels ?? []
  const isLive = wc.isLive !== false
  const isDebug = Boolean(wc.debugMode)
  const showControls = wc.showControls !== false
  const cr = node.cornerRadius ?? 8

  if (total === 1) {
    const ch0 = channels[0]
    const subLabel =
      sourceMode === 'device'
        ? ch0?.deviceId
          ? `设备: ${ch0.deviceId}${ch0.channelId ? ` / 通道: ${ch0.channelId}` : ''}`
          : '请配置设备 ID 与通道 ID'
        : ch0?.url || node.mediaUrl || '请配置视频地址 (HLS/RTSP/MP4)'
    const cx = w / 2
    const cy = h / 2

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#020617'} {...strokeProps} />
        <Rect x={0} y={0} width={w} height={26} cornerRadius={[cr, cr, 0, 0]} fill="#1e293b" listening={false} />
        <Text
          x={10}
          y={7}
          width={Math.max(40, w - 110)}
          text={node.text || '视频'}
          fill="#e2e8f0"
          fontSize={11}
          fontStyle="bold"
          ellipsis
          wrap="none"
          listening={false}
        />
        {isDebug ? (
          <Group x={w - (isLive ? 98 : 50)} y={5} listening={false}>
            <Rect width={40} height={16} cornerRadius={8} fill="#d97706" />
            <Text x={0} y={3} width={40} align="center" text="DBG" fill="#ffffff" fontSize={9} fontStyle="bold" />
          </Group>
        ) : null}
        {isLive ? (
          <Group x={w - 52} y={5} listening={false}>
            <Rect width={44} height={16} cornerRadius={8} fill="#dc2626" />
            <Text x={0} y={3} width={44} align="center" text="LIVE" fill="#ffffff" fontSize={9} fontStyle="bold" />
          </Group>
        ) : null}
        <Circle x={cx} y={cy} radius={20} fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth={1.6} listening={false} />
        <Line points={[cx - 5, cy - 8, cx + 9, cy, cx - 5, cy + 8]} closed fill="#38bdf8" listening={false} />
        <Text
          x={12}
          y={cy + 26}
          width={w - 24}
          align="center"
          text={subLabel}
          fill="#64748b"
          fontSize={10}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showControls ? (
          <Group y={h - 24} listening={false}>
            <Rect width={w} height={24} cornerRadius={[0, 0, cr, cr]} fill="rgba(15,23,42,0.85)" />
            <Text x={10} y={6} text={wc.muted !== false && !wc.hasAudio ? '▶  🔇' : '▶  🔊'} fill="#94a3b8" fontSize={10} />
            <Rect x={56} y={10} width={Math.max(24, w - 110)} height={4} cornerRadius={2} fill="#334155" />
            <Rect x={56} y={10} width={Math.max(12, (w - 110) * 0.35)} height={4} cornerRadius={2} fill="#38bdf8" />
            <Text
              x={w - 48}
              y={6}
              width={40}
              align="right"
              text={wc.videoResolution && wc.videoResolution !== 'auto' ? wc.videoResolution.split('x')[1] + 'P' : 'AUTO'}
              fill="#64748b"
              fontSize={9}
            />
          </Group>
        ) : null}
      </Group>
    )
  }

  const cells = computeVideoCells(w, h, rows, cols, layout)
  const rowLW = wc.rowLineWidth ?? 2
  const rowLC = wc.rowLineColor ?? '#334155'
  const colLW = wc.colLineWidth ?? 2
  const colLC = wc.colLineColor ?? '#334155'

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#020617'} {...strokeProps} />
      {cells.map((cell) => {
        const ch = channels[cell.index]
        const title = ch?.label?.trim() || `CAM-${String(cell.index + 1).padStart(2, '0')}`
        const detail =
          sourceMode === 'device'
            ? ch?.deviceId
              ? `${ch.deviceId}${ch.channelId ? `:${ch.channelId}` : ''}`
              : '未绑定设备'
            : ch?.url || (cell.index === 0 ? node.mediaUrl : undefined) || '未配置地址'
        return (
          <Group key={cell.index} x={cell.x} y={cell.y} listening={false}>
            <Rect
              x={3}
              y={3}
              width={Math.max(8, cell.w - 6)}
              height={Math.max(8, cell.h - 6)}
              cornerRadius={4}
              fill="#0f172a"
            />
            <Text
              x={8}
              y={7}
              width={Math.max(12, cell.w - 16)}
              text={title}
              fill="#38bdf8"
              fontSize={Math.max(9, Math.min(11, cell.h * 0.16))}
              fontStyle="bold"
              ellipsis
              wrap="none"
            />
            <Text
              x={6}
              y={Math.max(18, cell.h / 2 - 10)}
              width={Math.max(12, cell.w - 12)}
              align="center"
              text={isLive ? '▶ LIVE' : '▶'}
              fill="#94a3b8"
              fontSize={Math.max(9, Math.min(11, cell.h * 0.16))}
            />
            <Text
              x={8}
              y={Math.max(28, cell.h - 18)}
              width={Math.max(12, cell.w - 16)}
              align="center"
              text={detail}
              fill="#64748b"
              fontSize={9}
              ellipsis
              wrap="none"
            />
          </Group>
        )
      })}
      {layout === 'grid' && rowLW > 0
        ? Array.from({ length: rows - 1 }).map((_, r) => (
            <Line
              key={`rl-${r}`}
              points={[0, ((r + 1) * h) / rows, w, ((r + 1) * h) / rows]}
              stroke={rowLC}
              strokeWidth={rowLW}
              listening={false}
            />
          ))
        : null}
      {layout === 'grid' && colLW > 0
        ? Array.from({ length: cols - 1 }).map((_, c) => (
            <Line
              key={`cl-${c}`}
              points={[((c + 1) * w) / cols, 0, ((c + 1) * w) / cols, h]}
              stroke={colLC}
              strokeWidth={colLW}
              listening={false}
            />
          ))
        : null}
    </Group>
  )
}

export const video2dWidget: WidgetDefinition = {
  type: 'video2d',
  label: '视频',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 360, height: 220 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="6" width="22" height="16" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" /><polygon points="12,10 19,14 12,18" fill="currentColor" /></svg>
  ),
  getInspectorSections: (node) => buildUnifiedVideoInspectorSections(node, 1),
  renderCanvas: (ctx) => renderUnifiedVideoCanvas(ctx, 1),
}
