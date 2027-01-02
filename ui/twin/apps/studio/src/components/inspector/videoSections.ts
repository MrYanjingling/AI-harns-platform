import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

interface OptionRow {
  value: string
  zh: string
  en: string
}

const SERVICE_NODES: OptionRow[] = [
  { value: 'default', zh: '默认视频服务节点', en: 'Default Video Service Node' },
  { value: 'zlm-edge', zh: 'zlm-edge 边缘节点', en: 'zlm-edge Edge Node' },
  { value: 'zlm-cloud', zh: 'zlm-cloud 云端节点', en: 'zlm-cloud Cloud Node' },
]

const DEVICE_ROWS: Record<string, OptionRow[]> = {
  default: [
    { value: '34020000001320000001', zh: '1# 冷冻机房摄像头', en: '1# Chiller Room Camera' },
    { value: '34020000001320000002', zh: '2# 高压配电室摄像头', en: '2# HV Distribution Room Camera' },
    { value: '34020000001320000003', zh: '3# 水泵房摄像头', en: '3# Pump Room Camera' },
  ],
  'zlm-edge': [
    { value: 'edge-cam-01', zh: '边缘摄像头 01', en: 'Edge Camera 01' },
    { value: 'edge-cam-02', zh: '边缘摄像头 02', en: 'Edge Camera 02' },
  ],
  'zlm-cloud': [
    { value: 'cloud-cam-01', zh: '云端摄像头 01', en: 'Cloud Camera 01' },
    { value: 'cloud-cam-02', zh: '云端摄像头 02', en: 'Cloud Camera 02' },
  ],
}

const CHANNEL_ROWS: OptionRow[] = [
  { value: 'main', zh: '主码流', en: 'Main Stream' },
  { value: 'sub', zh: '辅码流', en: 'Sub Stream' },
]

function optionList(rows: OptionRow[], current: string | undefined, en: boolean, fallbackLabel?: string) {
  const list = rows.map((r) => ({ value: r.value, label: en ? r.en : r.zh }))
  if (current && !list.some((o) => o.value === current)) {
    list.push({ value: current, label: current || (fallbackLabel ?? '') })
  }
  return list
}

export function getVideoServiceNodeOptions(node: Node2D, locale: string = 'zh-CN') {
  const en = locale === 'en-US'
  return optionList(SERVICE_NODES, node.widgetConfig?.videoServiceNode, en)
}

export function getVideoDeviceOptions(node: Node2D, locale: string = 'zh-CN') {
  const en = locale === 'en-US'
  const nodeKey = node.widgetConfig?.videoServiceNode ?? 'default'
  const rows = DEVICE_ROWS[nodeKey] ?? DEVICE_ROWS.default ?? []
  return optionList(rows, node.widgetConfig?.videoDeviceId, en)
}

export function getVideoChannelOptions(node: Node2D, locale: string = 'zh-CN') {
  const en = locale === 'en-US'
  return optionList(CHANNEL_ROWS, node.widgetConfig?.videoChannelId, en)
}

export function getVideoSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'video-base',
      title: L('视频', 'Video'),
      fields: [
        {
          kind: 'videoUpload',
          key: 'mediaUrl',
          label: L('视频地址', 'Video address'),
          placeholder: 'https://.../stream.m3u8',
        },
        {
          kind: 'wSelect',
          key: 'videoDeviceId',
          label: L('设备ID', 'Device ID'),
          options: getVideoDeviceOptions(node, locale),
        },
        {
          kind: 'wSelect',
          key: 'videoChannelId',
          label: L('通道ID', 'Channel ID'),
          options: getVideoChannelOptions(node, locale),
        },
        { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
        { kind: 'wBoolean', key: 'debugMode', label: L('调试', 'Debug'), fallback: false },
        { kind: 'wBoolean', key: 'isLive', label: L('直播/实时', 'Live/Real time'), fallback: true },
        { kind: 'wBoolean', key: 'autoPlay', label: L('自动播放', 'Auto play'), fallback: true },
        { kind: 'wBoolean', key: 'loop', label: L('循环播放', 'Loop'), fallback: false },
        { kind: 'wBoolean', key: 'muted', label: L('静音', 'Mute'), fallback: true },
        { kind: 'wBoolean', key: 'useTransform', label: L('变换布局', 'Transform Layout'), fallback: true },
        { kind: 'wBoolean', key: 'videoPlay', label: L('播放', 'Play'), fallback: true },
        { kind: 'wBoolean', key: 'hasAudio', label: L('有声视频', 'Has Audio'), fallback: true },
        {
          kind: 'wNumber',
          key: 'maxReconnCount',
          label: L('重连次数', 'Reconnect Count'),
          min: 0,
          max: 100,
          step: 1,
          fallback: 0,
        },
      ],
    },
    {
      id: 'video-backend',
      title: L('后端配置', 'Backend Configuration'),
      fields: [
        {
          kind: 'wSelect',
          key: 'videoServiceNode',
          label: L('视频服务节点', 'Video service node'),
          options: getVideoServiceNodeOptions(node, locale),
        },
        { kind: 'wBoolean', key: 'videoCopyCodec', label: L('使用原始编码', 'Use original encoding'), fallback: true },
        {
          kind: 'wSelect',
          key: 'videoResolution',
          label: L('视频分辨率', 'Video resolution'),
          options: [
            { value: '', label: L('自动', 'Auto') },
            { value: '-2:480', label: '480P' },
            { value: '-2:720', label: '720P' },
            { value: '-2:1080', label: '1080P' },
          ],
        },
      ],
    },
  ]
}
