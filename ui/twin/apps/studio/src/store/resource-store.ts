import {
  createBlankScene,
  createDefaultMaterial,
  getDefaultResourceStateValue,
  type CustomProperty,
  type Node2D,
  type Node3D,
  type NodeAnimation,
  type ResourceAsset,
  type ResourceLibraryKind,
  type SceneDocument,
} from '@twin-studio/schema'
import { create } from 'zustand'

import {
  ApiError,
  createRemoteAsset,
  deleteRemoteAsset,
  duplicateRemoteAsset,
  getRemoteAssetDetail,
  listRemoteAssets,
  listRemoteCategories,
  mergeRemoteMetaToResourceAsset,
  saveRemoteAssetDesign,
  updateRemoteAsset,
  type RemoteCategory,
} from '@/api/resource-api'

import {
  clearAssetDesignSession,
  loadAssetDesignSession,
  saveAssetDesignSession,
  updateAssetDesignSessionAssetId,
  type AssetDesignOrigin,
} from './asset-design-session'
import { deleteBlobFile, resolveBlobUrl } from './blob-storage'

const RESOURCE_STORAGE_KEY = 'twin-studio:resources:v1'
const ACTIVE_LIBRARY_STORAGE_KEY = 'twin-studio:active-library:v1'
const RESOURCE_LIBRARY_KINDS: readonly ResourceLibraryKind[] = [
  'symbol',
  'panel',
  'model',
  'composite-model',
  'special',
  'component',
  'image',
  'plugin',
  'theme',
]

function loadActiveLibrary(): ResourceLibraryKind {
  try {
    const saved = window.localStorage.getItem(ACTIVE_LIBRARY_STORAGE_KEY)
    if (saved && RESOURCE_LIBRARY_KINDS.includes(saved as ResourceLibraryKind)) {
      return saved as ResourceLibraryKind
    }
  } catch {
    // ignore storage errors
  }
  return 'symbol'
}

function persistActiveLibrary(kind: ResourceLibraryKind) {
  try {
    window.localStorage.setItem(ACTIVE_LIBRARY_STORAGE_KEY, kind)
  } catch {
    // ignore storage errors
  }
}

function nowIso(): string {
  return new Date().toISOString()
}

function makeBaseNode2D(patch: Partial<Node2D> & Pick<Node2D, 'id' | 'name' | 'type'>): Node2D {
  return {
    parentId: null,
    visible: true,
    locked: false,
    x: 40,
    y: 40,
    width: 120,
    height: 80,
    rotation: 0,
    fill: '#0f172a',
    stroke: '#38bdf8',
    strokeWidth: 2,
    opacity: 1,
    cornerRadius: 8,
    fontSize: 13,
    sides: 6,
    value: 68,
    checked: true,
    dashFlow: false,
    ...patch,
  }
}

function makeBaseNode3D(patch: Partial<Node3D> & Pick<Node3D, 'id' | 'name' | 'type'>): Node3D {
  return {
    parentId: null,
    visible: true,
    locked: false,
    castShadow: true,
    receiveShadow: true,
    transform: { position: [0, 1, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    material: createDefaultMaterial({ color: '#38bdf8' }),
    ...patch,
  }
}

function createPumpCabinetAsset(ts: string): ResourceAsset {
  const rowDefs: Array<{
    key: string
    icon: string
    label: string
    val?: string
    numValue?: number
    unit?: string
    y: number
  }> = [
    { key: 'run', icon: 'power-btn', label: '运行状态', val: '运行中', y: 82 },
    { key: 'fault', icon: 'alert-tri', label: '故障', val: '无故障', y: 136 },
    { key: 'curr', icon: 'bolt', label: '电流', numValue: 12.6, unit: 'A', y: 190 },
    { key: 'volt', icon: 'bolt', label: '设备状态', numValue: 12.3, unit: 'V', y: 244 },
  ]

  const rowNodes: Node2D[] = rowDefs.flatMap((row) => [
    makeBaseNode2D({
      id: `cab-row-bg-${row.key}`,
      name: `${row.label}底条`,
      type: 'round-rect',
      x: 20,
      y: row.y,
      width: 340,
      height: 44,
      cornerRadius: 6,
      fill: '#132336',
      stroke: '#3c587a',
      strokeWidth: 1,
      shadowEnabled: true,
      shadowInset: true,
      shadowColor: '#040b15',
      shadowBlur: 10,
      shadowOffsetY: 3,
    }),
    makeBaseNode2D({
      id: `cab-row-hl-${row.key}`,
      name: `${row.label}顶边高光`,
      type: 'line',
      x: 26,
      y: row.y + 1,
      width: 328,
      height: 1,
      points: [
        [26, row.y + 1],
        [354, row.y + 1],
      ],
      stroke: '#7aa2cc',
      strokeWidth: 1,
      opacity: 0.42,
    }),
    makeBaseNode2D({
      id: `cab-row-ico-${row.key}`,
      name: `${row.label}图标`,
      type: 'icon-svg',
      iconName: row.icon,
      text: '',
      x: 26,
      y: row.y + 4,
      width: 36,
      height: 36,
      cornerRadius: 18,
      fill: '#264363',
      stroke: '#e0f2fe',
      strokeWidth: 1.5,
      shadowEnabled: true,
      shadowColor: '#7dd3fc',
      shadowBlur: 10,
    }),
    makeBaseNode2D({
      id: `cab-row-lbl-${row.key}`,
      name: `${row.label}标签`,
      type: 'text',
      x: 74,
      y: row.y + 11,
      width: 120,
      height: 22,
      text: row.label,
      textColor: '#d8e6f5',
      fontSize: 15,
      fontWeight: 'normal',
      textAlign: 'left',
      fill: 'transparent',
      strokeWidth: 0,
    }),
    row.numValue !== undefined
      ? makeBaseNode2D({
          id: `cab-row-val-${row.key}`,
          name: `${row.label}数字牌`,
          type: 'count-card',
          x: 204,
          y: row.y + 4,
          width: 146,
          height: 36,
          value: row.numValue,
          unit: row.unit ?? '',
          text: '',
          textColor: '#bae6fd',
          fontSize: 17,
          fontWeight: 'bold',
          textAlign: 'right',
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 4,
          widgetConfig: {
            decimals: 1,
            inputPadding: 4,
            valueUnitGap: 5,
            unitColor: '#cbd5e1',
            unitFontSize: 14,
          },
        })
      : makeBaseNode2D({
          id: `cab-row-val-${row.key}`,
          name: `${row.label}数值`,
          type: 'text',
          x: 210,
          y: row.y + 10,
          width: 136,
          height: 24,
          text: row.val ?? '',
          textColor: '#bae6fd',
          fontSize: 16,
          fontWeight: 'bold',
          textAlign: 'right',
          fill: 'transparent',
          strokeWidth: 0,
        }),
  ])

  return {
    id: 'res-panel-pump-cabinet',
    name: '水泵/风机控制柜',
    kind: 'panel',
    category: '暖通设备',
    tags: ['水泵', '风机', '控制柜', '远程启停'],
    canvasMode: '2d',
    width: 380,
    height: 364,
    description: '工业水泵/风机控制柜状态监测与远程启停控制面板（含运行状态、故障、电流、电压与双按钮）',
    createdAt: ts,
    updatedAt: ts,
    nodes2d: [
      makeBaseNode2D({
        id: 'cab-bg',
        name: '控制柜主底板',
        type: 'round-rect',
        x: 0,
        y: 0,
        width: 380,
        height: 364,
        cornerRadius: 12,
        fill: '#22354e',
        stroke: '#7ea1c4',
        strokeWidth: 1.5,
        shadowEnabled: true,
        shadowColor: '#020617',
        shadowBlur: 18,
      }),
      makeBaseNode2D({
        id: 'cab-top-bar',
        name: '顶部高光装饰条',
        type: 'round-rect',
        x: 2,
        y: 2,
        width: 376,
        height: 54,
        cornerRadius: 10,
        fill: '#385272',
        opacity: 0.45,
        stroke: 'transparent',
        strokeWidth: 0,
      }),
      makeBaseNode2D({
        id: 'cab-title',
        name: '控制柜标题',
        type: 'text',
        x: 24,
        y: 22,
        width: 260,
        height: 30,
        text: '水泵/风机控制柜',
        textColor: '#ffffff',
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'left',
        fill: 'transparent',
        strokeWidth: 0,
      }),
      makeBaseNode2D({
        id: 'cab-divider',
        name: '标题分割线',
        type: 'line',
        x: 22,
        y: 66,
        width: 336,
        height: 2,
        points: [
          [22, 66],
          [358, 66],
        ],
        stroke: '#93c5fd',
        strokeWidth: 1.5,
        opacity: 0.85,
      }),
      ...rowNodes,
      makeBaseNode2D({
        id: 'cab-btn-start',
        name: '远程启动按钮',
        type: 'button',
        x: 20,
        y: 302,
        width: 162,
        height: 44,
        cornerRadius: 6,
        fill: '#2e4766',
        stroke: '#94b8db',
        strokeWidth: 1.3,
        text: '远程启动',
        textColor: '#ffffff',
        fontSize: 16,
        fontWeight: 'bold',
        shadowEnabled: true,
        shadowColor: '#020617',
        shadowBlur: 12,
        shadowOffsetY: 4,
      }),
      makeBaseNode2D({
        id: 'cab-btn-stop',
        name: '远程停止按钮',
        type: 'button',
        x: 198,
        y: 302,
        width: 162,
        height: 44,
        cornerRadius: 6,
        fill: '#2e4766',
        stroke: '#94b8db',
        strokeWidth: 1.3,
        text: '远程停止',
        textColor: '#ffffff',
        fontSize: 16,
        fontWeight: 'bold',
        shadowEnabled: true,
        shadowColor: '#020617',
        shadowBlur: 12,
        shadowOffsetY: 4,
      }),
    ],
    nodes3d: [],
    states: [
      { id: 'st-run', name: '运行中', description: '设备正常运行' },
      { id: 'st-fault', name: '故障告警', description: '存在过载或异常告警' },
      { id: 'st-stop', name: '已停机', description: '远程停止离线态' },
    ],
    dataBindings: [
      { key: 'running', label: '运行状态', type: 'string', value: '运行中', bindable: true },
      { key: 'fault', label: '故障状态', type: 'string', value: '无故障', bindable: true },
      { key: 'current', label: '电流(A)', type: 'number', value: 12.6, bindable: true },
      { key: 'voltage', label: '电压(V)', type: 'number', value: 12.3, bindable: true },
    ],
    animBindings: [],
  }
}

function createInitialResources(): ResourceAsset[] {
  const ts = nowIso()
  return [
    createPumpCabinetAsset(ts),
    {
      id: 'res-sym-pump',
      name: '变频循环泵图标',
      kind: 'symbol',
      category: '暖通设备',
      tags: ['冷站', '水泵'],
      canvasMode: '2d',
      width: 140,
      height: 140,
      description: '带运行状态与转速数据槽位的 2D 工业循环泵图标',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [
        makeBaseNode2D({
          id: 'sym-pump-1',
          name: '循环液泵主体',
          type: 'symbol',
          symbolId: 'pump',
          x: 60,
          y: 50,
          width: 110,
          height: 110,
          text: '1# 循环泵',
        }),
      ],
      nodes3d: [],
      states: [
        { id: 'st-run', name: '运行中', description: '正常绿/蓝高亮态' },
        { id: 'st-alarm', name: '过载告警', description: '红色闪烁告警态' },
        { id: 'st-stop', name: '停机', description: '灰色离线态' },
      ],
      dataBindings: [
        { key: 'running', label: '运行状态', type: 'boolean', value: true, bindable: true },
        { key: 'freq', label: '运行频率(Hz)', type: 'number', value: 48.5, bindable: true },
      ],
      animBindings: [
        {
          id: 'anim-pump-rot',
          name: '运行旋转',
          type: 'rotation',
          triggerMode: 'expression',
          expression: 'a:running == true',
          durationMs: 1600,
          loop: 'infinite',
          retrace: false,
        },
      ],
    },
    {
      id: 'res-panel-device',
      name: '设备态势悬浮面板',
      kind: 'panel',
      category: '监控弹窗',
      tags: ['KPI', '状态卡'],
      canvasMode: '2d',
      width: 360,
      height: 220,
      description: '用于 3D/2D 点击设备后弹出的实时指标与状态信息面板',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [
        makeBaseNode2D({
          id: 'pnl-bg',
          name: '设备态势底板',
          type: 'panel-status',
          x: 40,
          y: 40,
          width: 320,
          height: 180,
          text: '精密冷机 #01 · 运行正常',
        }),
        makeBaseNode2D({
          id: 'pnl-gauge',
          name: '负载率仪表',
          type: 'ring-progress',
          x: 64,
          y: 96,
          width: 96,
          height: 96,
          value: 74,
          text: '负载',
        }),
      ],
      nodes3d: [],
      states: [
        { id: 'st-normal', name: '正常态' },
        { id: 'st-warn', name: '告警态' },
      ],
      dataBindings: [
        { key: 'title', label: '设备名称', type: 'string', value: '精密冷机 #01', bindable: true },
        { key: 'load', label: '负载率(%)', type: 'number', value: 74, bindable: true },
      ],
      animBindings: [],
    },
    {
      id: 'res-model-rack',
      name: '算力机柜标准模型',
      kind: 'model',
      category: '数据中心',
      tags: ['机柜', '3D模型'],
      canvasMode: '3d',
      width: 300,
      height: 300,
      description: '标准 42U 算力机柜 3D 模型，预留温度与功耗数据属性',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [],
      nodes3d: [
        makeBaseNode3D({
          id: 'mdl-rack-1',
          name: '算力机柜',
          type: 'device3d',
          device3d: { kind: 'server-rack', accentColor: '#38bdf8' },
          transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        }),
      ],
      states: [
        { id: 'st-ok', name: '正常' },
        { id: 'st-hot', name: '高温预警' },
      ],
      dataBindings: [
        { key: 'temp', label: '柜内温度(℃)', type: 'number', value: 26.4, bindable: true },
        { key: 'power', label: '实时功耗(kW)', type: 'number', value: 6.8, bindable: true },
      ],
      animBindings: [],
    },
    {
      id: 'res-comp-chiller',
      name: '冷站双机组合模型',
      kind: 'composite-model',
      category: '暖通装配',
      tags: ['组合模型', '支持爆炸'],
      canvasMode: '3d',
      width: 400,
      height: 320,
      description: '由精密冷机 + 循环冷却塔 + 管道组成的 3D 装配体，内置一键爆炸动画',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [],
      nodes3d: [
        makeBaseNode3D({
          id: 'cmp-ac-1',
          name: '精密冷机',
          type: 'device3d',
          device3d: { kind: 'precision-ac', accentColor: '#38bdf8' },
          transform: { position: [-2.2, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        }),
        makeBaseNode3D({
          id: 'cmp-ct-1',
          name: '循环冷却塔',
          type: 'device3d',
          device3d: { kind: 'cooling-tower', accentColor: '#34d399' },
          transform: { position: [2.2, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        }),
      ],
      states: [
        { id: 'st-assembled', name: '装配态' },
        { id: 'st-exploded', name: '分解态' },
      ],
      dataBindings: [{ key: 'cop', label: '综合能效 COP', type: 'number', value: 5.2, bindable: true }],
      animBindings: [
        {
          id: 'anim-cmp-explode',
          name: '设备一键爆炸',
          type: 'explode',
          triggerMode: 'manual',
          durationMs: 1000,
          loop: 'once',
          retrace: false,
          explodeScope: 2,
          explodeState: 'expand',
        },
      ],
    },
    {
      id: 'res-fx-fire',
      name: '高温火焰告警特效',
      kind: 'special',
      category: '告警特效',
      tags: ['粒子', '火焰'],
      canvasMode: '3d',
      width: 240,
      height: 240,
      description: '3D 粒子火焰告警特效模板，可绑定温度表达式触发',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [],
      nodes3d: [
        makeBaseNode3D({
          id: 'fx-fire-1',
          name: '告警火焰粒子',
          type: 'particle',
          transform: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1.2, 1.2, 1.2] },
          material: createDefaultMaterial({ color: '#f97316' }),
        }),
      ],
      states: [{ id: 'st-active', name: '燃烧态' }],
      dataBindings: [{ key: 'alarm', label: '告警开关', type: 'boolean', value: true, bindable: true }],
      animBindings: [],
    },
    {
      id: 'res-biz-energy',
      name: '园区能效总览业务块',
      kind: 'component',
      category: '大屏业务块',
      tags: ['能效', '趋势图'],
      canvasMode: '2d',
      width: 420,
      height: 260,
      description: '组合了指标卡 + 折线趋势图的可复用 2D 业务组件',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [
        makeBaseNode2D({
          id: 'biz-kpi',
          name: '总用电负荷',
          type: 'panel-kpi',
          x: 40,
          y: 40,
          width: 180,
          height: 92,
          text: '1,284 kW',
        }),
        makeBaseNode2D({
          id: 'biz-chart',
          name: '24h 负荷曲线',
          type: 'chart-area',
          x: 40,
          y: 146,
          width: 340,
          height: 170,
          text: '园区负荷趋势',
          chartSmooth: true,
          chartShowGrid: true,
        }),
      ],
      nodes3d: [],
      states: [{ id: 'st-default', name: '默认' }],
      dataBindings: [{ key: 'totalKw', label: '总负荷(kW)', type: 'number', value: 1284, bindable: true }],
      animBindings: [],
    },
    // 以下两类（插件库、主题库）已完成数据结构与设计器实现，UI 中默认隐藏
    {
      id: 'res-plugin-alarm',
      name: '超温告警判定脚本',
      kind: 'plugin',
      category: '场景脚本',
      tags: ['告警'],
      canvasMode: '2d',
      width: 200,
      height: 120,
      description: '根据设备温度与阈值返回告警等级（当前隐藏）',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [],
      nodes3d: [],
      states: [],
      dataBindings: [],
      animBindings: [],
      plugin: {
        pluginType: 'snippet',
        namespace: 'alarmRules',
        funcName: 'checkTemp',
        params: [
          { name: 'temp', description: '当前温度' },
          { name: 'threshold', description: '告警阈值' },
        ],
        code: 'export function checkTemp(temp, threshold = 80) {\n  return temp > threshold ? "alarm" : "normal"\n}\n',
      },
    },
    {
      id: 'res-theme-cyber',
      name: '深空科技蓝主题',
      kind: 'theme',
      category: '深色主题',
      tags: ['默认'],
      canvasMode: '2d',
      width: 200,
      height: 120,
      description: 'Twin Studio 默认深色工业科技蓝主题色卡（当前隐藏）',
      createdAt: ts,
      updatedAt: ts,
      nodes2d: [],
      nodes3d: [],
      states: [],
      dataBindings: [],
      animBindings: [],
      theme: {
        palette: [
          { id: 'pal-1', name: '主强调蓝', group: '品牌色', sourceColor: '#0284c7', targetColor: '#38bdf8' },
          { id: 'pal-2', name: '运行绿', group: '状态色', sourceColor: '#16a34a', targetColor: '#34d399' },
          { id: 'pal-3', name: '告警琥珀', group: '状态色', sourceColor: '#d97706', targetColor: '#f59e0b' },
        ],
        tokens: {
          canvasBg: '#0b1220',
          surface: '#0f172a',
          primary: '#38bdf8',
          accent: '#34d399',
          text: '#e2e8f0',
          border: '#1e293b',
        },
      },
    },
  ]
}

function loadResources(): ResourceAsset[] {
  try {
    const raw = window.localStorage.getItem(RESOURCE_STORAGE_KEY)
    if (!raw) return createInitialResources()
    const parsed = JSON.parse(raw) as ResourceAsset[]
    if (!Array.isArray(parsed) || parsed.length === 0) return createInitialResources()
    const existingPanelCab = parsed.find((a) => a.id === 'res-panel-pump-cabinet')
    const legacySymCab = parsed.find((a) => a.id === 'res-sym-pump-cabinet')
    const cleaned = legacySymCab ? parsed.filter((a) => a.id !== 'res-sym-pump-cabinet') : parsed
    if (!existingPanelCab) {
      const migrated = legacySymCab
        ? { ...legacySymCab, id: 'res-panel-pump-cabinet', kind: 'panel' as const }
        : createPumpCabinetAsset(nowIso())
      return [migrated, ...cleaned]
    }
    if (!existingPanelCab.nodes2d.some((n) => n.id === 'cab-row-val-curr' && n.type === 'count-card')) {
      const upgraded = createPumpCabinetAsset(nowIso())
      return cleaned.map((a) => (a.id === 'res-panel-pump-cabinet' ? upgraded : a))
    }
    return cleaned
  } catch {
    return createInitialResources()
  }
}

function persistResources(list: ResourceAsset[]) {
  try {
    window.localStorage.setItem(RESOURCE_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // localStorage 不可用或配额不足时静默忽略
  }
}

export type BackendSyncStatus = 'idle' | 'online' | 'unauth' | 'offline'

export interface ResourceStoreState {
  hubOpen: boolean
  activeLibrary: ResourceLibraryKind
  assets: ResourceAsset[]
  categories: RemoteCategory[]
  backendStatus: BackendSyncStatus
  /** 当前正在设计器中编辑的资产 ID（非 null 时进入资产设计模式） */
  editingAssetId: string | null
  /** 进入资产设计模式前备份的主场景文档，退出时自动恢复 */
  savedMainDocument: SceneDocument | null

  setHubOpen: (open: boolean) => void
  setActiveLibrary: (kind: ResourceLibraryKind) => void
  syncFromBackend: () => Promise<BackendSyncStatus>
  syncCategoriesFromBackend: () => Promise<RemoteCategory[]>
  createAssetRemote: (
    kind: ResourceLibraryKind,
    name: string,
    options?: {
      categoryId?: string
      categoryName?: string
      description?: string
      canvasMode?: '2d' | '3d'
      imageFilePath?: string
      imageUrl?: string
      width?: number
      height?: number
    },
  ) => Promise<{ asset: ResourceAsset; synced: boolean }>
  loadAssetForDesign: (assetId: string) => Promise<ResourceAsset | null>
  saveEditingAssetToBackend: (editedDoc: SceneDocument, thumbnailDataUrl?: string | null) => Promise<boolean>
  updateAssetRemote: (
    id: string,
    payload: { name: string; categoryId?: string; categoryName?: string; description: string },
  ) => Promise<boolean>
  duplicateAssetRemote: (id: string) => Promise<boolean>
  deleteAssetRemote: (id: string) => Promise<boolean>
  createAsset: (kind: ResourceLibraryKind, name: string, canvasMode?: '2d' | '3d') => ResourceAsset
  saveAssetFromNodes: (input: {
    kind: ResourceLibraryKind
    name: string
    category?: string
    description?: string
    canvasMode: '2d' | '3d'
    nodes2d?: Node2D[]
    nodes3d?: Node3D[]
    dataBindings?: CustomProperty[]
    animBindings?: NodeAnimation[]
  }) => ResourceAsset
  hydrateAssetBlobs: () => Promise<void>
  updateAsset: (id: string, patch: Partial<ResourceAsset>) => void
  duplicateAsset: (id: string) => void
  deleteAsset: (id: string) => void

  beginAssetDesign: (assetId: string, mainDoc: SceneDocument, origin?: AssetDesignOrigin) => SceneDocument | null
  finishAssetDesign: (save: boolean, editedDoc: SceneDocument) => SceneDocument | null
  /** 图标设计器当前预览状态（null 表示显示全部状态） */
  activeIconState: string | null
  setActiveIconState: (stateValue: string | null) => void
  /** 图标设计器当前实时预览播放的动画 ID（null 表示未播放） */
  playingAnimId: string | null
  setPlayingAnimId: (animId: string | null) => void
}

export const useResourceStore = create<ResourceStoreState>((set, get) => ({
  hubOpen: false,
  activeLibrary: loadActiveLibrary(),
  assets: loadResources(),
  categories: [],
  backendStatus: 'idle',
  editingAssetId: loadAssetDesignSession()?.editingAssetId ?? null,
  savedMainDocument: loadAssetDesignSession()?.savedMainDocument ?? null,
  activeIconState: null,
  playingAnimId: null,

  setHubOpen: (hubOpen) => set({ hubOpen }),
  setActiveLibrary: (activeLibrary) => {
    persistActiveLibrary(activeLibrary)
    set({ activeLibrary })
  },
  setActiveIconState: (activeIconState) => set({ activeIconState }),
  setPlayingAnimId: (playingAnimId) => set({ playingAnimId }),

  syncCategoriesFromBackend: async () => {
    try {
      const page = await listRemoteCategories({ page: 1, pageSize: 100 })
      const items = page?.list ?? []
      set({ categories: items })
      return items
    } catch {
      return get().categories
    }
  },

  syncFromBackend: async () => {
    try {
      const [page] = await Promise.all([
        listRemoteAssets({ page: 1, pageSize: 100 }),
        get().syncCategoriesFromBackend(),
      ])
      const localMap = new Map(get().assets.map((a) => [a.id, a]))
      const remoteAssets = (page?.list ?? []).map((meta) =>
        mergeRemoteMetaToResourceAsset(meta, localMap.get(meta.id)),
      )
      // 若后端面板库尚未保存「水泵/风机控制柜」，保留本地预置面板以便用户直接设计并一键保存至后端
      const hasRemotePumpPanel = remoteAssets.some(
        (a) => a.kind === 'panel' && (a.id === 'res-panel-pump-cabinet' || a.name === '水泵/风机控制柜'),
      )
      const localPumpPanel = localMap.get('res-panel-pump-cabinet') ?? createPumpCabinetAsset(nowIso())
      const mergedAssets = hasRemotePumpPanel ? remoteAssets : [localPumpPanel, ...remoteAssets]
      persistResources(mergedAssets)
      set({ assets: mergedAssets, backendStatus: 'online' })
      return 'online'
    } catch (err) {
      const status: BackendSyncStatus = err instanceof ApiError && err.status === 401 ? 'unauth' : 'offline'
      set({ backendStatus: status })
      return status
    }
  },

  createAssetRemote: async (kind, name, options) => {
    const mode: '2d' | '3d' =
      options?.canvasMode ?? (['model', 'composite-model', 'special'].includes(kind) ? '3d' : '2d')
    const categoryId = options?.categoryId?.trim() || undefined
    const categoryName = options?.categoryName?.trim() || undefined
    try {
      const meta = await createRemoteAsset({
        kind,
        name: name.trim() || `新建${kind}`,
        categoryId,
        categoryName,
        description: options?.description?.trim() ?? '',
        canvasMode: mode,
        imageFilePath: options?.imageFilePath,
      })
      const mergedAsset = mergeRemoteMetaToResourceAsset(meta)
      const asset =
        kind === 'image' && (options?.width || options?.height)
          ? {
              ...mergedAsset,
              ...(options.width ? { width: options.width } : {}),
              ...(options.height ? { height: options.height } : {}),
            }
          : mergedAsset
      const next = [asset, ...get().assets.filter((a) => a.id !== asset.id)]
      persistResources(next)
      set({ assets: next, backendStatus: 'online' })
      if (meta.categoryId && !get().categories.some((c) => c.id === meta.categoryId)) {
        void get().syncCategoriesFromBackend()
      }
      return { asset, synced: true }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      } else {
        set({ backendStatus: 'offline' })
      }
      let local = get().createAsset(kind, name, mode)
      const matchedCat = categoryId ? get().categories.find((c) => c.id === categoryId) : undefined
      const resolvedCatName = matchedCat?.name ?? categoryName
      if (
        options?.description?.trim() ||
        resolvedCatName ||
        options?.imageUrl ||
        options?.width ||
        options?.height
      ) {
        get().updateAsset(local.id, {
          ...(options?.description?.trim() ? { description: options.description.trim() } : {}),
          ...(resolvedCatName ? { category: resolvedCatName } : {}),
          ...(options?.imageUrl ? { imageUrl: options.imageUrl } : {}),
          ...(options?.width ? { width: options.width } : {}),
          ...(options?.height ? { height: options.height } : {}),
        })
        local = get().assets.find((a) => a.id === local.id) ?? local
      }
      return { asset: local, synced: false }
    }
  },

  loadAssetForDesign: async (assetId) => {
    const existing = get().assets.find((a) => a.id === assetId)
    try {
      const detail = await getRemoteAssetDetail(assetId)
      const merged = mergeRemoteMetaToResourceAsset(detail.meta, existing, detail.content)
      const next = get().assets.map((a) => (a.id === assetId ? merged : a))
      if (!existing) next.unshift(merged)
      persistResources(next)
      set({ assets: next, backendStatus: 'online' })
      return merged
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      }
      return existing ?? null
    }
  },

  saveEditingAssetToBackend: async (editedDoc, thumbnailDataUrl) => {
    const { editingAssetId } = get()
    if (!editingAssetId) return false
    const current = get().assets.find((a) => a.id === editingAssetId)
    if (!current) return false

    const updated: ResourceAsset = {
      ...current,
      name: current.name || editedDoc.name,
      nodes2d: current.canvasMode === '2d' ? structuredClone(editedDoc.nodes2d) : current.nodes2d,
      nodes3d:
        current.canvasMode === '3d'
          ? structuredClone(editedDoc.nodes3d.filter((n) => n.type !== 'light'))
          : current.nodes3d,
      thumbnailUrl: thumbnailDataUrl || current.thumbnailUrl,
      updatedAt: nowIso(),
    }
    get().updateAsset(editingAssetId, updated)

    try {
      let targetId = editingAssetId
      let meta
      try {
        meta = await saveRemoteAssetDesign(targetId, updated, thumbnailDataUrl)
      } catch (saveErr) {
        // 本地预置资产或离线新建资产在后端尚无记录（404）时，自动先创建再保存设计与缩略图
        if (saveErr instanceof ApiError && saveErr.status === 404) {
          const matchedCat = get().categories.find((c) => c.name === updated.category)
          const createdMeta = await createRemoteAsset({
            kind: updated.kind,
            name: updated.name,
            categoryId: matchedCat?.id,
            categoryName: matchedCat ? undefined : updated.category,
            description: updated.description,
            canvasMode: updated.canvasMode,
          })
          targetId = createdMeta.id
          meta = await saveRemoteAssetDesign(targetId, { ...updated, id: targetId }, thumbnailDataUrl)
        } else {
          throw saveErr
        }
      }
      const synced = mergeRemoteMetaToResourceAsset(meta, { ...updated, id: targetId }, { ...updated, id: targetId })
      if (synced.thumbnailUrl && !synced.thumbnailUrl.startsWith('data:')) {
        const sep = synced.thumbnailUrl.includes('?') ? '&' : '?'
        synced.thumbnailUrl = `${synced.thumbnailUrl}${sep}t=${Date.now()}`
      }
      const next = get().assets.map((a) => (a.id === editingAssetId ? synced : a))
      persistResources(next)
      updateAssetDesignSessionAssetId(targetId)
      set({ assets: next, editingAssetId: targetId, backendStatus: 'online' })
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      }
      return false
    }
  },

  updateAssetRemote: async (id, payload) => {
    const current = get().assets.find((a) => a.id === id)
    if (!current) return false
    const categoryId = payload.categoryId?.trim() || undefined
    const categoryName = payload.categoryName?.trim() || undefined
    const matchedCat = categoryId ? get().categories.find((c) => c.id === categoryId) : undefined
    const resolvedCatName = matchedCat?.name ?? categoryName ?? current.category
    const trimmedName = payload.name.trim() || current.name
    const trimmedDesc = payload.description.trim()
    try {
      const meta = await updateRemoteAsset(id, {
        name: trimmedName,
        categoryId,
        categoryName,
        description: trimmedDesc,
        tags: current.tags,
        canvasMode: current.canvasMode,
      })
      const synced = mergeRemoteMetaToResourceAsset(meta, {
        ...current,
        name: trimmedName,
        category: resolvedCatName,
        description: trimmedDesc,
        updatedAt: nowIso(),
      })
      const next = get().assets.map((a) => (a.id === id ? synced : a))
      persistResources(next)
      set({ assets: next, backendStatus: 'online' })
      if (meta.categoryId && !get().categories.some((c) => c.id === meta.categoryId)) {
        void get().syncCategoriesFromBackend()
      }
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      }
      get().updateAsset(id, {
        name: trimmedName,
        category: resolvedCatName,
        description: trimmedDesc,
      })
      return false
    }
  },

  duplicateAssetRemote: async (id) => {
    try {
      const meta = await duplicateRemoteAsset(id)
      const src = get().assets.find((a) => a.id === id)
      const copy = mergeRemoteMetaToResourceAsset(meta, undefined, src ? { ...structuredClone(src), id: meta.id, name: meta.name } : undefined)
      const next = [copy, ...get().assets]
      persistResources(next)
      set({ assets: next, backendStatus: 'online' })
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      }
      get().duplicateAsset(id)
      return false
    }
  },

  deleteAssetRemote: async (id) => {
    try {
      await deleteRemoteAsset(id)
      get().deleteAsset(id)
      set({ backendStatus: 'online' })
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      }
      get().deleteAsset(id)
      return false
    }
  },

  createAsset: (kind, name, canvasMode) => {
    const mode: '2d' | '3d' =
      canvasMode ?? (['model', 'composite-model', 'special'].includes(kind) ? '3d' : '2d')
    const id = `res-${kind}-${Date.now().toString(36)}`
    const asset: ResourceAsset = {
      id,
      name: name.trim() || `新建${kind}`,
      kind,
      category: '自定义',
      tags: [],
      canvasMode: mode,
      width: kind === 'symbol' ? 60 : 360,
      height: kind === 'symbol' ? 60 : 240,
      description: '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      nodes2d:
        kind !== 'image' && mode === '2d'
          ? [
              makeBaseNode2D({
                id: `n2-${Date.now().toString(36)}`,
                name: name.trim() || '基础图元',
                type: kind === 'panel' ? 'panel-status' : kind === 'symbol' ? 'symbol' : 'rect',
                x: kind === 'symbol' ? 8 : 60,
                y: kind === 'symbol' ? 8 : 60,
                width: kind === 'symbol' ? 44 : 280,
                height: kind === 'symbol' ? 44 : 160,
                text: name.trim() || '新建资产',
              }),
            ]
          : [],
      nodes3d:
        kind !== 'image' && mode === '3d'
          ? [
              makeBaseNode3D({
                id: `n3-${Date.now().toString(36)}`,
                name: name.trim() || '基础模型',
                type: kind === 'special' ? 'particle' : kind === 'model' ? 'device3d' : 'box',
                ...(kind === 'model' ? { device3d: { kind: 'server-rack', accentColor: '#38bdf8' } } : {}),
              }),
            ]
          : [],
      states: kind === 'image' ? [] : [{ id: 'st-default', name: '默认态' }],
      dataBindings: [],
      animBindings: [],
      ...(kind === 'plugin'
        ? {
            plugin: {
              pluginType: 'snippet',
              namespace: 'customPlugin',
              funcName: 'run',
              params: [],
              code: 'export function run(ctx) {\n  return ctx\n}\n',
            },
          }
        : {}),
      ...(kind === 'theme'
        ? {
            theme: {
              palette: [],
              tokens: {
                canvasBg: '#0b1220',
                surface: '#0f172a',
                primary: '#38bdf8',
                accent: '#34d399',
                text: '#e2e8f0',
                border: '#1e293b',
              },
            },
          }
        : {}),
    }
    const next = [asset, ...get().assets]
    persistResources(next)
    set({ assets: next })
    return asset
  },

  updateAsset: (id, patch) => {
    const next = get().assets.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: nowIso() } : a))
    persistResources(next)
    set({ assets: next })
  },

  saveAssetFromNodes: (input) => {
    const id = `res-${input.kind}-${Date.now().toString(36)}`
    const asset: ResourceAsset = {
      id,
      name: input.name.trim() || '导入资产',
      kind: input.kind,
      category: input.category ?? '导入资源',
      tags: [],
      canvasMode: input.canvasMode,
      width: input.kind === 'symbol' ? 60 : 360,
      height: input.kind === 'symbol' ? 60 : 240,
      description: input.description ?? '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      nodes2d: structuredClone(input.nodes2d ?? []),
      nodes3d: structuredClone((input.nodes3d ?? []).filter((n) => n.type !== 'light')),
      states: [{ id: 'st-default', name: '默认态' }],
      dataBindings: structuredClone(input.dataBindings ?? []),
      animBindings: structuredClone(input.animBindings ?? []),
    }
    const next = [asset, ...get().assets]
    persistResources(next)
    set({ assets: next })
    return asset
  },

  hydrateAssetBlobs: async () => {
    const current = get().assets
    let changed = false
    const hydrated = await Promise.all(
      current.map(async (asset) => {
        let assetChanged = false
        const nodes3d = await Promise.all(
          asset.nodes3d.map(async (n) => {
            const blobKey = typeof n.userData?.blobKey === 'string' ? n.userData.blobKey : null
            if (!blobKey || !n.model) return n
            const url = await resolveBlobUrl(blobKey)
            if (!url || url === n.model.url) return n
            assetChanged = true
            return { ...n, model: { ...n.model, url } }
          }),
        )
        const nodes2d = await Promise.all(
          asset.nodes2d.map(async (n) => {
            const blobKey = n.iconName?.startsWith('idb:') ? n.iconName.slice(4) : null
            if (!blobKey) return n
            const url = await resolveBlobUrl(blobKey)
            if (!url || url === n.imageUrl) return n
            assetChanged = true
            return { ...n, imageUrl: url }
          }),
        )
        if (!assetChanged) return asset
        changed = true
        return { ...asset, nodes3d, nodes2d }
      }),
    )
    if (changed) {
      set({ assets: hydrated })
    }
  },

  duplicateAsset: (id) => {
    const src = get().assets.find((a) => a.id === id)
    if (!src) return
    const copy: ResourceAsset = {
      ...structuredClone(src),
      id: `res-${src.kind}-${Date.now().toString(36)}`,
      name: `${src.name} (副本)`,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    const next = [copy, ...get().assets]
    persistResources(next)
    set({ assets: next })
  },

  deleteAsset: (id) => {
    const target = get().assets.find((a) => a.id === id)
    if (target) {
      for (const n of target.nodes3d) {
        if (typeof n.userData?.blobKey === 'string') {
          void deleteBlobFile(n.userData.blobKey)
        }
      }
      for (const n of target.nodes2d) {
        if (n.iconName?.startsWith('idb:')) {
          void deleteBlobFile(n.iconName.slice(4))
        }
      }
    }
    const next = get().assets.filter((a) => a.id !== id)
    persistResources(next)
    set({ assets: next })
  },

  beginAssetDesign: (assetId, mainDoc, origin = 'platform') => {
    const asset = get().assets.find((a) => a.id === assetId)
    if (!asset || asset.kind === 'plugin' || asset.kind === 'theme') return null
    const base = createBlankScene(asset.canvasMode)
    const designDoc: SceneDocument = {
      ...base,
      id: `asset-design-${asset.id}`,
      name: asset.name,
      mode: asset.canvasMode,
      nodes2d: structuredClone(asset.nodes2d),
      nodes3d:
        asset.canvasMode === '3d'
          ? [
              // 保留基础光照以便 3D 资产设计视口清晰可见
              ...base.nodes3d.filter((n) => n.type === 'light'),
              ...structuredClone(asset.nodes3d.filter((n) => n.type !== 'light')),
            ]
          : [],
    }
    const savedMainDocument = structuredClone(mainDoc)
    set({
      hubOpen: false,
      editingAssetId: asset.id,
      savedMainDocument,
      activeIconState: getDefaultResourceStateValue(asset) ?? null,
      playingAnimId: null,
    })
    saveAssetDesignSession({
      editingAssetId: asset.id,
      savedMainDocument,
      origin,
      designDocument: designDoc,
    })
    return designDoc
  },

  finishAssetDesign: (save, editedDoc) => {
    const { editingAssetId, savedMainDocument } = get()
    if (save && editingAssetId) {
      const asset = get().assets.find((a) => a.id === editingAssetId)
      if (asset) {
        get().updateAsset(editingAssetId, {
          name: asset.name || editedDoc.name,
          nodes2d: asset.canvasMode === '2d' ? structuredClone(editedDoc.nodes2d) : asset.nodes2d,
          nodes3d:
            asset.canvasMode === '3d'
              ? structuredClone(editedDoc.nodes3d.filter((n) => n.type !== 'light'))
              : asset.nodes3d,
        })
      }
    }
    clearAssetDesignSession()
    set({ editingAssetId: null, savedMainDocument: null, activeIconState: null, playingAnimId: null })
    return savedMainDocument
  },
}))
