import type { Node2D } from '@twin-studio/schema'

export interface VideoWallCellSource {
  url: string
  deviceId: string
  channelId: string
  label: string
}

export interface VideoWallGrid {
  rows: number
  cols: number
  total: number
  rowLineWidth: number
  rowLineColor: string
  colLineWidth: number
  colLineColor: string
}

function clampGridCount(value: unknown, fallback: number) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(1, Math.min(6, Math.round(numeric)))
}

function clampLineWidth(value: unknown, fallback: number) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(0, Math.min(8, numeric))
}

export function resolveVideoWallGrid(node: Node2D, defaultGrid = 2): VideoWallGrid {
  const wc = node.widgetConfig ?? {}
  const rows = clampGridCount(wc.videoSpecsRow ?? wc.videoRows, defaultGrid)
  const cols = clampGridCount(wc.videoSpecsColumn ?? wc.videoCols, defaultGrid)
  const isWall = defaultGrid > 1 || rows > 1 || cols > 1
  const fallbackLineWidth = isWall ? 0 : 2
  const fallbackLineColor = isWall ? 'rgba(255,0,0)' : '#334155'
  return {
    rows,
    cols,
    total: rows * cols,
    rowLineWidth: clampLineWidth(wc.videoColumnWidth ?? wc.rowLineWidth, fallbackLineWidth),
    rowLineColor: wc.videoColumnColor ?? wc.rowLineColor ?? fallbackLineColor,
    colLineWidth: clampLineWidth(wc.videoRowWidth ?? wc.colLineWidth, fallbackLineWidth),
    colLineColor: wc.videoRowColor ?? wc.colLineColor ?? fallbackLineColor,
  }
}

export function resolveVideoWallSources(node: Node2D, count: number): VideoWallCellSource[] {
  const wc = node.widgetConfig ?? {}
  const urls = Array.isArray(wc.videosURL) ? wc.videosURL : []
  const deviceIds = Array.isArray(wc.videosId) ? wc.videosId : []
  const channels = Array.isArray(wc.GBChannel) ? wc.GBChannel : []
  const legacy = wc.videoChannels ?? []
  const hasCdpArrays = urls.length > 0 || deviceIds.length > 0 || channels.length > 0
  return Array.from({ length: count }, (_, i) => {
    const legacyCell = legacy[i]
    if (hasCdpArrays) {
      return {
        url: urls[i] || legacyCell?.url || (i === 0 ? (node.mediaUrl ?? '') : ''),
        deviceId: deviceIds[i] || legacyCell?.deviceId || (i === 0 ? (wc.videoDeviceId ?? '') : ''),
        channelId: channels[i] || legacyCell?.channelId || (i === 0 ? (wc.videoChannelId ?? '') : ''),
        label: legacyCell?.label ?? '',
      }
    }
    if (legacyCell) {
      return {
        url: legacyCell.url || (i === 0 ? (node.mediaUrl ?? '') : ''),
        deviceId: legacyCell.deviceId || (i === 0 ? (wc.videoDeviceId ?? '') : ''),
        channelId: legacyCell.channelId || (i === 0 ? (wc.videoChannelId ?? '') : ''),
        label: legacyCell.label ?? '',
      }
    }
    return {
      url: i === 0 ? (node.mediaUrl ?? '') : '',
      deviceId: i === 0 ? (wc.videoDeviceId ?? '') : '',
      channelId: i === 0 ? (wc.videoChannelId ?? '') : '',
      label: '',
    }
  })
}
