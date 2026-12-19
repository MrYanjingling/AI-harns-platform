import type { Node2D } from '@twin-studio/schema'
import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { resolveVideoWallGrid, resolveVideoWallSources } from '../../videoWallModel'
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
  _node: Node2D,
  defaultGrid = 2,
  locale = 'zh-CN',
): ComponentStyleSection[] {
  const L = (zh: string, en: string) => (locale === 'en-US' ? en : zh)
  const resolutionOptions = [
    { value: '', label: L('自动', 'Auto') },
    { value: '-2:480', label: '480P' },
    { value: '-2:720', label: '720P' },
    { value: '-2:1080', label: '1080P' },
  ]
  return [
    {
      id: 'video-layout',
      title: L('视频墙', 'Video Wall'),
      fields: [
        { kind: 'wRange', key: 'videoSpecsRow', label: L('视频行', 'Video Row'), min: 1, max: 4, step: 1, fallback: defaultGrid },
        { kind: 'wRange', key: 'videoSpecsColumn', label: L('视频列', 'Video Column'), min: 1, max: 4, step: 1, fallback: defaultGrid },
        { kind: 'wRange', key: 'videoColumnWidth', label: L('行线宽', 'Line width'), min: 0, max: 8, step: 1, fallback: 0, suffix: 'px' },
        { kind: 'wRange', key: 'videoRowWidth', label: L('列线宽', 'Column line width'), min: 0, max: 8, step: 1, fallback: 0, suffix: 'px' },
        { kind: 'wColor', key: 'videoColumnColor', label: L('行线颜色', 'Line color'), fallback: 'rgba(255,0,0)' },
        { kind: 'wColor', key: 'videoRowColor', label: L('列线颜色', 'Column line color'), fallback: 'rgba(255,0,0)' },
        { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#020617' },
      ],
    },
    {
      id: 'video-url',
      title: L('视频地址配置', 'Video URL Configuration'),
      fields: [
        { kind: 'wVideoUrlList', key: 'videosURL', label: L('视频地址列表', 'Video URL List') },
      ],
    },
    {
      id: 'video-device',
      title: L('设备 ID 配置', 'Device ID Configuration'),
      fields: [
        { kind: 'wVideoDeviceList', key: 'videosId', label: L('设备与通道列表', 'Device & Channel List') },
      ],
    },
    {
      id: 'video-playback',
      title: L('播放与调试', 'Playback & Debug'),
      fields: [
        { kind: 'wBoolean', key: 'debugMode', label: L('调试 (debug)', 'Debug (debug)'), fallback: true },
        { kind: 'wBoolean', key: 'isLive', label: L('直播 / 实时 (isLive)', 'Live / Real time (isLive)'), fallback: true },
        { kind: 'wBoolean', key: 'autoPlay', label: L('自动播放 (autoplay)', 'Auto play (autoplay)'), fallback: true },
        { kind: 'wBoolean', key: 'muted', label: L('静音 (muted)', 'Mute (muted)'), fallback: true },
        { kind: 'wBoolean', key: 'useTransform', label: L('变换布局 (useTransform)', 'Transform Layout (useTransform)'), fallback: true },
        { kind: 'wBoolean', key: 'videoPlay', label: L('播放 (videoPlay)', 'Play (videoPlay)'), fallback: true },
        { kind: 'wBoolean', key: 'hasAudio', label: L('有声视频 (hasAudio)', 'Has Audio (hasAudio)'), fallback: true },
        { kind: 'wNumber', key: 'maxReconnCount', label: L('重连次数 (maxReconnCount)', 'Reconnect Count (maxReconnCount)'), min: 0, max: 100, step: 1, fallback: 10 },
      ],
    },
    {
      id: 'video-backend',
      title: L('后端配置', 'Backend Configuration'),
      fields: [
        { kind: 'wText', key: 'videoServiceNode', label: L('视频服务节点 (videoServiceNodeUuid)', 'Video service node (videoServiceNodeUuid)'), placeholder: 'node-01 / zlm-edge' },
        { kind: 'wBoolean', key: 'videoCopyCodec', label: L('使用原始编码 (copyCodec)', 'Use original encoding (copyCodec)'), fallback: true },
        { kind: 'wSelect', key: 'videoResolution', label: L('视频分辨率 (resolution)', 'Video resolution (resolution)'), options: resolutionOptions },
      ],
    },
    buildBorderSection('video-wall2d'),
  ]
}

export function renderUnifiedVideoCanvas(ctx: WidgetCanvasContext, defaultGrid = 1) {
  const { node, w, h, commonProps, effectiveFill, strokeProps } = ctx
  const wc = node.widgetConfig ?? {}
  const grid = resolveVideoWallGrid(node, defaultGrid)
  const { rows, cols, total, rowLineWidth: rowLW, rowLineColor: rowLC, colLineWidth: colLW, colLineColor: colLC } = grid
  const layout = wc.transformLayout ?? 'grid'
  const channels = resolveVideoWallSources(node, total)
  const isLive = wc.isLive !== false
  const cr = node.cornerRadius ?? (defaultGrid > 1 ? 0 : 8)

  if (total === 1) {
    const ch0 = channels[0]
    const deviceId = ch0?.deviceId || wc.videoDeviceId || ''
    const channelId = ch0?.channelId || wc.videoChannelId || ''
    const videoUrl = ch0?.url || node.mediaUrl || ''
    const hasAudio = wc.hasAudio !== false
    const muted = wc.muted !== false
    const autoPlay = wc.autoPlay !== false
    const isPlaying = wc.videoPlay !== false
    const useTransform = wc.useTransform !== false
    const debug = wc.debugMode !== false
    const live = wc.isLive !== false
    const maxReconn = wc.maxReconnCount ?? 0
    const copyCodec = wc.videoCopyCodec !== false
    const resolutionText = (() => {
      const raw = wc.videoResolution ?? ''
      if (!raw) return 'AUTO'
      if (raw === '-2:480') return '480P'
      if (raw === '-2:720') return '720P'
      if (raw === '-2:1080') return '1080P'
      if (raw.includes('x')) return `${raw.split('x')[1]}P`
      return raw.toUpperCase()
    })()
    const serviceNode = wc.videoServiceNode ?? 'default'
    const subLabel = videoUrl
      ? videoUrl
      : deviceId
        ? `设备ID: ${deviceId}${channelId ? ` / 通道ID: ${channelId}` : ''}`
        : '请配置视频地址或设备/通道'
    const backendText = `${serviceNode} · ${copyCodec ? '原始编码' : '转码'} · ${resolutionText} · ${useTransform ? '变换布局' : '原始布局'}`
    const cx = w / 2
    const cy = h / 2
    const controlY = h - 24
    const trackX = 76
    const trackW = Math.max(24, w - 188)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#ffffff'} {...strokeProps} />
        <Rect x={0} y={0} width={w} height={26} cornerRadius={[cr, cr, 0, 0]} fill="#1e293b" listening={false} />
        {debug ? (
          <Group x={w - (live ? 98 : 50)} y={5} listening={false}>
            <Rect width={40} height={16} cornerRadius={8} fill="#d97706" />
            <Text x={0} y={3} width={40} align="center" text="DBG" fill="#ffffff" fontSize={9} fontStyle="bold" />
            <Text
              x={-10}
              y={22}
              width={Math.max(140, w - 20)}
              align="right"
              text={`${backendText} · 重连${maxReconn}次`}
              fill="#d97706"
              fontSize={9}
              ellipsis
              wrap="none"
            />
          </Group>
        ) : null}
        {live ? (
          <Group x={w - 52} y={5} listening={false}>
            <Rect width={44} height={16} cornerRadius={8} fill="#dc2626" />
            <Text x={0} y={3} width={44} align="center" text="LIVE" fill="#ffffff" fontSize={9} fontStyle="bold" />
          </Group>
        ) : null}
        <Circle x={cx} y={cy} radius={20} fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth={1.6} listening={false} />
        {isPlaying ? (
          <>
            <Rect x={cx - 6} y={cy - 8} width={4} height={16} fill="#38bdf8" listening={false} />
            <Rect x={cx + 2} y={cy - 8} width={4} height={16} fill="#38bdf8" listening={false} />
          </>
        ) : (
          <Line points={[cx - 5, cy - 8, cx + 9, cy, cx - 5, cy + 8]} closed fill="#38bdf8" listening={false} />
        )}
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
        <Text
          x={12}
          y={cy + 42}
          width={w - 24}
          align="center"
          text={backendText}
          fill="#94a3b8"
          fontSize={9}
          ellipsis
          wrap="none"
          listening={false}
        />
        <Group y={controlY} listening={false}>
          <Rect width={w} height={24} cornerRadius={[0, 0, cr, cr]} fill="rgba(15,23,42,0.85)" />
          <Text
            x={10}
            y={6}
            text={`${autoPlay ? '▶' : '⏸'} ${isPlaying ? '播放' : '暂停'}  ${muted || !hasAudio ? '🔇' : '🔊'}`}
            fill="#94a3b8"
            fontSize={10}
          />
          <Rect x={trackX} y={10} width={trackW} height={4} cornerRadius={2} fill="#334155" />
          <Rect x={trackX} y={10} width={Math.max(12, trackW * (isPlaying ? 0.35 : 0.08))} height={4} cornerRadius={2} fill="#38bdf8" />
          <Text
            x={w - 150}
            y={6}
            width={140}
            align="right"
            text={`${resolutionText}${copyCodec ? ' · 原始编码' : ' · 转码'}${maxReconn > 0 ? ` · 重连${maxReconn}` : ''}`}
            fill="#64748b"
            fontSize={9}
            ellipsis
            wrap="none"
          />
        </Group>
      </Group>
    )
  }

  const cells = computeVideoCells(w, h, rows, cols, layout)
  const wallBackground = effectiveFill || '#020617'

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={cr} fill={wallBackground} {...strokeProps} />
      {cells.map((cell) => {
        const ch = channels[cell.index]
        const title = ch?.label?.trim() || `CAM-${String(cell.index + 1).padStart(2, '0')}`
        const detail = ch?.url
          ? ch.url
          : ch?.deviceId
            ? `${ch.deviceId}${ch.channelId ? `:${ch.channelId}` : ''}`
            : '未配置视频源'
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
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="6" width="22" height="16" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" /><polygon points="12,10 19,14 12,18" fill="currentColor" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => renderUnifiedVideoCanvas(ctx, 1),
}
