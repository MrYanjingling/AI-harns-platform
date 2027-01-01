import { isDataDrivenNodeAnimation, Viewport2D } from '@twin-studio/engine-2d'
import { Viewport3D, type PerfStats3D } from '@twin-studio/engine-3d'
import {
  collectBoundDatasetIds,
  collectBoundIoTDevicesByDataset,
  computeBoundDatasetSessionKey,
  ScenePreviewStage,
} from '@twin-studio/scene-runtime'
import { createDefaultMaterial, DEFAULT_ICON_CANVAS, resolveIconCanvasConfig, type SceneDocument, type Vec3 } from '@twin-studio/schema'
import { Layers, Package, PanelLeft, PanelRight, SlidersHorizontal, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import {
  AUTH_EXPIRED_EVENT,
  fetchCurrentUser,
  getAuthToken,
  getStoredAuthUser,
  logoutBackend,
  type AuthUserInfo,
} from '@/api/resource-api'
import type { DatasourceType } from '@/api/datasource-api'
import { getAISettings } from '@/api/ai-api'
import { getDataset, testDatasetById } from '@/api/dataset-api'
import { datasetStreamManager, isStreamingDatasetType } from '@/api/dataset-stream'
import { AnimationTimeline } from '@/components/AnimationTimeline'
import { AIAssistantDrawer, clearAssistantSessions } from '@/components/AIAssistantDrawer'
import { ConvertToIconDialog } from '@/components/ConvertToIconDialog'
import { AIModelsPage } from '@/components/AIModelsPage'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ContextMenuPositioner } from '@/components/ContextMenuPositioner'
import { AssetVault } from '@/components/AssetVault'
import { type AssetDragPayload, IconAssetPanel } from '@/components/IconAssetPanel'
import { IconConfigPanel } from '@/components/IconConfigPanel'
import { IconPanelEditor } from '@/components/IconPanelEditor'
import { IconScenePanel } from '@/components/IconScenePanel'
import { LoginPage } from '@/components/LoginPage'
import { NodeMaterialModal } from '@/components/NodeMaterialModal'
import { DatasetManager } from '@/components/DatasetManager'
import { DatasourceManager } from '@/components/DatasourceManager'
import { PlatformShell, type PlatformMenuKey } from '@/components/PlatformShell'
import { getPreviewResolution, PreviewStageFrame, PreviewToolbar } from '@/components/PreviewControls'
import { createDefaultReportSpec, ReportDesigner } from '@/components/ReportDesigner'
import { ResourceHub } from '@/components/ResourceHub'
import { RightInspector } from '@/components/RightInspector'
import { ScenesPage } from '@/components/ScenesPage'
import { AppToaster, toast } from '@/components/ToastHost'
import { TopToolbar } from '@/components/TopToolbar'
import { PublishNodesPage } from '@/components/PublishNodesPage'
import { UserManagementPage } from '@/components/UserManagementPage'
import { WorldOutliner } from '@/components/WorldOutliner'
import { useI18n } from '@/providers/I18nProvider'
import { useTheme } from '@/providers/ThemeProvider'
import {
  clearAssetDesignSession,
  loadAssetDesignSession,
  updateAssetDesignSessionDocument,
} from '@/store/asset-design-session'
import { useResourceStore } from '@/store/resource-store'
import { collectResourceAssetRefs } from '@/utils/resource-refs'
import { runConnectionHandlers } from '@/store/connection-handlers'
import { collectSceneReferenceIds, resolveSceneCategory, useSceneListStore } from '@/store/scene-list-store'
import { createPlacementTemplate3D, normalizeSceneLayers, useStudioStore } from '@/store/studio-store'

type FloatingPanelKey = 'asset' | 'outliner' | 'inspector'
interface FloatingPanelLayout {
  x: number
  y: number
}
const PANEL_KEYS: FloatingPanelKey[] = ['asset', 'outliner', 'inspector']
const DOCKED_PANEL_WIDTH = 288
const FLOATING_PANEL_SIZES: Record<FloatingPanelKey, { width: number; height: number }> = {
  asset: { width: 240, height: 560 },
  outliner: { width: 256, height: 430 },
  inspector: { width: 288, height: 560 },
}
const PANEL_LABELS: Record<FloatingPanelKey, { zh: string; en: string }> = {
  asset: { zh: '素材', en: 'Assets' },
  outliner: { zh: '场景', en: 'Scene' },
  inspector: { zh: '属性', en: 'Properties' },
}
function RuntimeConfirmDialog() {
  const runtimeConfirm = useStudioStore((s) => s.runtimeConfirm)
  const resolveRuntimeConfirm = useStudioStore((s) => s.resolveRuntimeConfirm)
  return (
    <ConfirmDialog
      open={Boolean(runtimeConfirm)}
      title={runtimeConfirm?.title ?? '二次确认'}
      description={runtimeConfirm?.message ?? ''}
      confirmText="确认"
      onClose={() => resolveRuntimeConfirm(false)}
      onConfirm={() => resolveRuntimeConfirm(true)}
    />
  )
}

type WorkspaceView = 'platform' | 'designer'
type CaptureFn = (options?: { width?: number; height?: number }) => string
const WORKSPACE_VIEW_STORAGE_KEY = 'twin-studio:workspace-view:v1'
const ACTIVE_MENU_STORAGE_KEY = 'twin-studio:active-menu:v1'
const PLATFORM_MENU_KEYS: readonly PlatformMenuKey[] = [
  'dashboard',
  'scada',
  'scene3d',
  'resources',
  'datasources',
  'datasets',
  'ai',
  'users',
  'publishNodes',
]

function loadInitialActiveMenu(): PlatformMenuKey {
  try {
    const saved = window.localStorage.getItem(ACTIVE_MENU_STORAGE_KEY)
    if (saved && PLATFORM_MENU_KEYS.includes(saved as PlatformMenuKey)) {
      return saved as PlatformMenuKey
    }
  } catch {
    // ignore storage errors
  }
  return 'dashboard'
}

function loadInitialWorkspaceView(): WorkspaceView {
  try {
    return window.sessionStorage.getItem(WORKSPACE_VIEW_STORAGE_KEY) === 'designer' ? 'designer' : 'platform'
  } catch {
    return 'platform'
  }
}

function persistWorkspaceView(view: WorkspaceView) {
  try {
    if (view === 'designer') window.sessionStorage.setItem(WORKSPACE_VIEW_STORAGE_KEY, 'designer')
    else window.sessionStorage.removeItem(WORKSPACE_VIEW_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}


const PLACEMENT_FOOTPRINT_TYPES = new Set([
  'box', 'wall', 'floor', 'plane', 'clipbox', 'bim-storey', 'water', 'gis-flood', 'heatmap3d',
  'zone-region', 'geo-wall', 'window', 'door', 'stairs', 'roof', 'rect', 'rounded-rect', 'star',
  'triangle', 'right-triangle', 'parallelogram', 'trapezoid', 'shape-polygon', 'point-cloud',
])
const PLACEMENT_RADIAL_TYPES = new Set(['sphere', 'cylinder', 'cone', 'torus', 'capsule'])
const PLACEMENT_LINE_TYPES = new Set(['pipe', 'trail-path', 'flow-light', 'polyline', 'gis-flyline'])
const PLACEMENT_PATH_TYPES = new Set(['wall', 'geo-wall', 'window', 'door', 'road', 'fence'])

function placementBannerText(name: string, type: string): string {
  if (PLACEMENT_PATH_TYPES.has(type)) {
    return `${name}：在场景中多次点击绘制路径，双击结束`
  }
  return `${name}：在场景中点击放置；按住拖动可按组件类型调整${placementAdjustHint(type)}`
}

function placementAdjustHint(type: string): string {
  if (PLACEMENT_FOOTPRINT_TYPES.has(type)) return '长宽尺寸'
  if (PLACEMENT_RADIAL_TYPES.has(type)) return '半径大小'
  if (PLACEMENT_LINE_TYPES.has(type)) return '长度与方向'
  if (type === 'vegetation') return '覆盖范围'
  if (type === 'cloner') return '阵列间距'
  if (type === 'space-orbit') return '轨道半径'
  if (type === 'light') return '照射距离'
  return '缩放大小'
}

export function App() {
  const handleDropAsset2D = useCallback((rawPayload: string, pos: { x: number; y: number }) => {
    try {
      const data = JSON.parse(rawPayload) as AssetDragPayload
      const studio = useStudioStore.getState()
      if (data.kind === 'node2d') {
        studio.addNode2D(data.type, data.symbolId as Parameters<typeof studio.addNode2D>[1], pos)
      } else if (data.kind === 'vector-icon') {
        studio.addVectorIcon2D(data.iconId, data.label, pos)
      } else if (data.kind === 'image') {
        studio.addImage2D(data.name, data.imageUrl, data.blobKey, { width: data.width, height: data.height }, pos)
      } else if (data.kind === 'custom-symbol') {
        studio.addCustomSymbolInstance(data.customSymbolId, pos)
      } else if (data.kind === 'resource-asset') {
        const resStore = useResourceStore.getState()
        const asset = resStore.assets.find((a) => a.id === data.assetId)
        if (!asset) return
        if (asset.canvasMode === '2d' && asset.nodes2d.length === 0) {
          void resStore.loadAssetForDesign(asset.id).then((loaded) => {
            if (loaded && loaded.nodes2d.length > 0) {
              useStudioStore.getState().instantiateResourceAsset(loaded, pos)
            }
          })
        } else {
          studio.instantiateResourceAsset(asset, pos)
        }
      }
    } catch {
      // ignore malformed drag payload
    }
  }, [])

  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const [signedIn, setSignedIn] = useState<boolean>(() => Boolean(getAuthToken()))
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(() => getStoredAuthUser())
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [workspaceView, setWorkspaceViewState] = useState<WorkspaceView>(loadInitialWorkspaceView)
  const setWorkspaceView = useCallback((view: WorkspaceView) => {
    setAssistantOpen(false)
    persistWorkspaceView(view)
    setWorkspaceViewState(view)
  }, [])
  const [activeMenu, setActiveMenu] = useState<PlatformMenuKey>(loadInitialActiveMenu)
  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVE_MENU_STORAGE_KEY, activeMenu)
    } catch {
      // ignore storage errors
    }
  }, [activeMenu])
  const [datasetFilterSourceId, setDatasetFilterSourceId] = useState('')
  const [datasetCreateSource, setDatasetCreateSource] = useState<{
    id: string
    type: DatasourceType
  } | null>(null)
  const datasetRuntimeData = useStudioStore((s) => s.datasetRuntimeData)
  const optimisticNodePatches = useStudioStore((s) => s.optimisticNodePatches)
  const setDatasetRuntimeEntry = useStudioStore((s) => s.setDatasetRuntimeEntry)
  const clearDatasetRuntimeData = useStudioStore((s) => s.clearDatasetRuntimeData)
  const registerKnownDatasets = useStudioStore((s) => s.registerKnownDatasets)

  const assetOriginRef = useRef<'platform' | 'designer'>(loadAssetDesignSession()?.origin ?? 'platform')
  const previewOriginRef = useRef<'platform' | 'designer'>('designer')
  const assetDesignRestoredRef = useRef(false)

  const captureRef = useRef<CaptureFn | null>(null)
  const previewAreaRef = useRef<HTMLElement | null>(null)
  const [previewResolution, setPreviewResolution] = useState('fit')
  const [previewFullscreen, setPreviewFullscreen] = useState(false)
  const [previewScale, setPreviewScale] = useState(1)
  const [showPreviewDebug, setShowPreviewDebug] = useState(false)
  const [maskPreviewText, setMaskPreviewText] = useState(false)
  const [previewDataOpen, setPreviewDataOpen] = useState(false)
  const [firstPerson, setFirstPerson] = useState(false)
  const cameraQueryRef = useRef<(() => { position: Vec3; target: Vec3 }) | null>(null)
  const [perfStats, setPerfStats] = useState<PerfStats3D>({ fps: 60, drawCalls: 0, triangles: 0 })
  const [canvasCtxMenu, setCanvasCtxMenu] = useState<{
    x: number
    y: number
    nodeId: string | null
    canvasPos?: { x: number; y: number }
  } | null>(null)
  const [convertToIconOpen, setConvertToIconOpen] = useState(false)
  const [aiAssistantEnabled, setAiAssistantEnabled] = useState(false)
  const [panels, setPanels] = useState({ asset: true, outliner: true, inspector: true })
  const [dockedTabs, setDockedTabs] = useState<FloatingPanelKey[]>(['asset', 'outliner', 'inspector'])
  const [rightDockedTabs, setRightDockedTabs] = useState<FloatingPanelKey[]>([])
  const [activeDockTab, setActiveDockTab] = useState<FloatingPanelKey>('asset')
  const [activeRightDockTab, setActiveRightDockTab] = useState<FloatingPanelKey>('inspector')
  const [floatingOrder, setFloatingOrder] = useState<FloatingPanelKey[]>([])
  const [dockDragHint, setDockDragHint] = useState<'left' | 'right' | null>(null)
  const [panelLayouts, setPanelLayouts] = useState<Record<FloatingPanelKey, FloatingPanelLayout>>({
    asset: { x: 0, y: 0 },
    outliner: { x: 16, y: 16 },
    inspector: { x: 0, y: 0 },
  })
  const [workspaceSize, setWorkspaceSize] = useState({ width: 0, height: 0 })
  const workspaceRef = useRef<HTMLDivElement>(null)

  const togglePanel = useCallback(
    (key: FloatingPanelKey) => {
      const nextVisible = !panels[key]
      setPanels((prev) => ({ ...prev, [key]: nextVisible }))
      if (nextVisible) {
        if (rightDockedTabs.includes(key)) {
          setActiveRightDockTab(key)
        } else if (dockedTabs.includes(key)) {
          setActiveDockTab(key)
        } else {
          setRightDockedTabs((prev) => prev.filter((k) => k !== key))
          setDockedTabs((prev) => (prev.includes(key) ? prev : [...prev, key]))
          setActiveDockTab(key)
        }
        setFloatingOrder((prev) => prev.filter((k) => k !== key))
      }
    },
    [dockedTabs, panels, rightDockedTabs],
  )

  const dockPanel = useCallback((key: FloatingPanelKey, side: 'left' | 'right') => {
    if (side === 'right') {
      setDockedTabs((prev) => prev.filter((k) => k !== key))
      setRightDockedTabs((prev) => (prev.includes(key) ? prev : [...prev, key]))
      setActiveRightDockTab(key)
    } else {
      setRightDockedTabs((prev) => prev.filter((k) => k !== key))
      setDockedTabs((prev) => (prev.includes(key) ? prev : [...prev, key]))
      setActiveDockTab(key)
    }
    setPanels((prev) => ({ ...prev, [key]: true }))
    setFloatingOrder((prev) => prev.filter((k) => k !== key))
    setDockDragHint(null)
  }, [])

  const detectDockDropSide = useCallback(
    (clientX: number, clientY: number): 'left' | 'right' | null => {
      const workspaceEl = workspaceRef.current
      if (!workspaceEl) return null
      const rect = workspaceEl.getBoundingClientRect()
      if (clientY < rect.top || clientY > rect.bottom) return null
      const x = clientX - rect.left
      if (x <= DOCKED_PANEL_WIDTH + 24) return 'left'
      if (x >= rect.width - DOCKED_PANEL_WIDTH - 24) return 'right'
      return null
    },
    [],
  )

  const bringPanelToFront = useCallback((key: FloatingPanelKey) => {
    setFloatingOrder((prev) => (prev[prev.length - 1] === key ? prev : [...prev.filter((k) => k !== key), key]))
  }, [])

  const handleDockTabMouseDown = useCallback((key: FloatingPanelKey, side: 'left' | 'right', e: React.MouseEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const workspaceEl = workspaceRef.current
    if (!workspaceEl) return
    const wsRect = workspaceEl.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const size = FLOATING_PANEL_SIZES[key]
    let detached = false
    const moveTo = (clientX: number, clientY: number) => {
      const maxX = Math.max(0, wsRect.width - size.width)
      const maxY = Math.max(0, wsRect.height - size.height)
      const x = Math.min(Math.max(clientX - wsRect.left - 32, 0), maxX)
      const y = Math.min(Math.max(clientY - wsRect.top - 18, 0), maxY)
      setPanelLayouts((prev) => ({ ...prev, [key]: { x, y } }))
    }
    const onMove = (ev: MouseEvent) => {
      if (!detached) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8) return
        detached = true
        if (side === 'right') setRightDockedTabs((prev) => prev.filter((k) => k !== key))
        else setDockedTabs((prev) => prev.filter((k) => k !== key))
        setPanels((prev) => ({ ...prev, [key]: true }))
        setFloatingOrder((prev) => [...prev.filter((k) => k !== key), key])
      }
      setDockDragHint(detectDockDropSide(ev.clientX, ev.clientY))
      moveTo(ev.clientX, ev.clientY)
    }
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      setDockDragHint(null)
      if (!detached) {
        if (side === 'right') setActiveRightDockTab(key)
        else setActiveDockTab(key)
        return
      }
      const dropSide = detectDockDropSide(ev.clientX, ev.clientY)
      if (dropSide) dockPanel(key, dropSide)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [detectDockDropSide, dockPanel])

  useEffect(() => {
    if (!signedIn || workspaceView !== 'designer') return
    const flushDraft = () => useStudioStore.getState().saveDraftNow(true)
    window.addEventListener('pagehide', flushDraft)
    window.addEventListener('beforeunload', flushDraft)
    return () => {
      window.removeEventListener('pagehide', flushDraft)
      window.removeEventListener('beforeunload', flushDraft)
    }
  }, [signedIn, workspaceView])

  useEffect(() => {
    if (!signedIn || workspaceView !== 'designer') return
    const el = workspaceRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setWorkspaceSize({ width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [signedIn, workspaceView])

  const handleFloatingPanelDragStart = useCallback((key: FloatingPanelKey, e: React.MouseEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const workspaceEl = workspaceRef.current
    const panelEl = (e.currentTarget as HTMLElement).closest('[data-floating-panel]') as HTMLElement | null
    if (!workspaceEl || !panelEl) return
    const wsRect = workspaceEl.getBoundingClientRect()
    const rect = panelEl.getBoundingClientRect()
    const size = FLOATING_PANEL_SIZES[key]
    const offsetX = e.clientX - rect.left
    const offsetY = e.clientY - rect.top
    const maxX = Math.max(0, wsRect.width - size.width)
    const maxY = Math.max(0, wsRect.height - size.height)
    const startX = e.clientX
    const startY = e.clientY
    let moved = false
    const onMove = (ev: MouseEvent) => {
      if (!moved) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return
        moved = true
      }
      setDockDragHint(detectDockDropSide(ev.clientX, ev.clientY))
      const x = Math.min(Math.max(ev.clientX - wsRect.left - offsetX, 0), maxX)
      const y = Math.min(Math.max(ev.clientY - wsRect.top - offsetY, 0), maxY)
      setPanelLayouts((prev) => ({ ...prev, [key]: { x, y } }))
    }
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      setDockDragHint(null)
      if (!moved) return
      const dropSide = detectDockDropSide(ev.clientX, ev.clientY)
      if (dropSide) dockPanel(key, dropSide)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [detectDockDropSide, dockPanel])

  const getFloatingPanelStyle = (key: FloatingPanelKey): React.CSSProperties => {
    const size = FLOATING_PANEL_SIZES[key]
    const layout = panelLayouts[key]
    const maxX = Math.max(0, workspaceSize.width - size.width)
    const maxY = Math.max(0, workspaceSize.height - size.height)
    return {
      left: workspaceSize.width > 0 ? Math.min(Math.max(layout.x, 0), maxX) : layout.x,
      top: workspaceSize.height > 0 ? Math.min(Math.max(layout.y, 0), maxY) : layout.y,
      width: size.width,
      height: size.height,
      zIndex: 41 + Math.max(0, floatingOrder.indexOf(key)),
    }
  }

  const doc = useStudioStore((s) => s.document)
  const studioMode = useStudioStore((s) => s.studioMode)
  useEffect(() => {
    if (studioMode !== 'edit' || (doc.mode !== '2d' && doc.mode !== '3d') || !aiAssistantEnabled) setAssistantOpen(false)
  }, [studioMode, doc.mode, aiAssistantEnabled])
  const [aiSettingsLoaded, setAiSettingsLoaded] = useState(false)
  useEffect(() => {
    if (!signedIn) {
      setAiAssistantEnabled(false)
      setAssistantOpen(false)
      setAiSettingsLoaded(false)
      return
    }
    const onAISettingsChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ assistantEnabled?: boolean }>).detail
      if (typeof detail?.assistantEnabled === 'boolean') {
        setAiAssistantEnabled(detail.assistantEnabled)
        setAiSettingsLoaded(true)
        if (!detail.assistantEnabled) setAssistantOpen(false)
      }
    }
    window.addEventListener('twin-studio:ai-settings-changed', onAISettingsChanged)
    return () => {
      window.removeEventListener('twin-studio:ai-settings-changed', onAISettingsChanged)
    }
  }, [signedIn])
  useEffect(() => {
    if (!signedIn || workspaceView !== 'designer' || aiSettingsLoaded) return
    let cancelled = false
    void getAISettings()
      .then((settings) => {
        if (!cancelled) {
          setAiAssistantEnabled(Boolean(settings.assistantEnabled))
          setAiSettingsLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAiAssistantEnabled(false)
          setAiSettingsLoaded(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [signedIn, workspaceView, aiSettingsLoaded])
  const runtimeVariables = useStudioStore((s) => s.runtimeVariables)
  const runtimeQueries = useStudioStore((s) => s.runtimeQueries)
  const runtimeDialog = useStudioStore((s) => s.runtimeDialog)
  const closeRuntimeDialog = useStudioStore((s) => s.closeRuntimeDialog)
  const runtimePanels2D = useStudioStore((s) => s.runtimePanels2D)
  const closeRuntimePanel2D = useStudioStore((s) => s.closeRuntimePanel2D)

  const boundIoTDevicesByDataset = useMemo(() => {
    if (studioMode !== 'preview') return new Map<string, Set<string>>()
    return collectBoundIoTDevicesByDataset(doc, runtimeVariables)
  }, [doc, runtimeVariables, studioMode])

  const boundDatasetIds = useMemo(() => {
    if (studioMode !== 'preview') return []
    return collectBoundDatasetIds(doc)
  }, [doc, studioMode])
  const boundDatasetKey = useMemo(
    () => computeBoundDatasetSessionKey(doc, boundDatasetIds),
    [boundDatasetIds, doc],
  )

  useEffect(() => {
    if (studioMode !== 'preview') {
      datasetStreamManager.stopSession()
      clearDatasetRuntimeData()
      return
    }

    let cancelled = false
    const timers: number[] = []

    datasetStreamManager.startSession({
      onOpen: (datasetId) => {
        if (!cancelled) runConnectionHandlers(datasetId, 'open', { datasetId })
      },
      onData: (datasetId, data) => {
        if (cancelled) return
        setDatasetRuntimeEntry(datasetId, data)
        runConnectionHandlers(datasetId, 'message', data)
      },
      onClose: (datasetId) => {
        if (!cancelled) runConnectionHandlers(datasetId, 'close', { datasetId })
      },
    })

    if (boundDatasetIds.length === 0) {
      clearDatasetRuntimeData()
      return () => {
        cancelled = true
        datasetStreamManager.stopSession()
      }
    }

    const loadOne = async (id: string) => {
      try {
        const res = await testDatasetById(id)
        if (!cancelled && res.ok) {
          setDatasetRuntimeEntry(id, res.data)
        }
      } catch {
        // 预览态拉取失败时保留上一次的值
      }
    }

    const shouldAutoConnectStream = (datasetId: string): boolean => {
      const matchingConns = (doc.connections ?? []).filter((c) => c.datasetId === datasetId)
      if (matchingConns.length === 0) return true
      // 若场景连接配置了该数据集，仅在存在非手动（manual !== true）连接时进入预览态自动建连
      return matchingConns.some((c) => !c.manual)
    }

    const start = async () => {
      const metas = await Promise.all(
        boundDatasetIds.map(async (id) => {
          try {
            const dataset = await getDataset(id)
            return {
              id,
              name: dataset.name,
              type: dataset.type,
              purpose: Number(dataset.purpose) || 0,
              interval: dataset.refreshIntervalMs ?? 1000,
            }
          } catch {
            return { id, name: '', type: '', purpose: 0, interval: 1000 }
          }
        }),
      )
      if (cancelled) return
      registerKnownDatasets(metas.filter((m) => m.name))
      clearDatasetRuntimeData()

      for (const meta of metas) {
        if (isStreamingDatasetType(meta.type)) {
          if (shouldAutoConnectStream(meta.id)) {
            const iotKeys = boundIoTDevicesByDataset.get(meta.id)
            datasetStreamManager.connect(meta.id, iotKeys ? Array.from(iotKeys) : undefined)
          }
          continue
        }
        if (meta.purpose === 2) continue
        void loadOne(meta.id)
        const interval = meta.interval > 0 ? Math.max(50, meta.interval) : 0
        if (interval > 0) {
          timers.push(window.setInterval(() => void loadOne(meta.id), interval))
        }
      }
    }
    void start()
    return () => {
      cancelled = true
      timers.forEach((timer) => window.clearInterval(timer))
      datasetStreamManager.stopSession()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioMode, boundDatasetKey])

  useEffect(() => {
    if (studioMode !== 'preview' || !datasetStreamManager.isSessionActive()) return
    for (const [datasetId, keySet] of boundIoTDevicesByDataset.entries()) {
      if (datasetStreamManager.isConnected(datasetId)) {
        datasetStreamManager.connect(datasetId, Array.from(keySet))
      }
    }
  }, [studioMode, boundIoTDevicesByDataset])

  const selectedId = useStudioStore((s) => s.selectedId)
  const activeLayerId = useStudioStore((s) => s.activeLayerId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const copiedStyle = useStudioStore((s) => s.copiedStyle)
  const copiedNodeId = useStudioStore((s) => s.copiedNodeId)
  const copiedNodes2d = useStudioStore((s) => s.copiedNodes2d)
  const maskText = useStudioStore((s) => s.maskText)
  const aloneShowIds = useStudioStore((s) => s.aloneShowIds)
  const frozenOtherIds = useStudioStore((s) => s.frozenOtherIds)
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt)
  const transformMode = useStudioStore((s) => s.transformMode)
  const transformSpace = useStudioStore((s) => s.transformSpace)
  const snapEnabled = useStudioStore((s) => s.snapEnabled)
  const roamActive = useStudioStore((s) => s.roamActive)
  const measureActive = useStudioStore((s) => s.measureActive)
  const measurePoints = useStudioStore((s) => s.measurePoints)
  const placement3D = useStudioStore((s) => s.placement3D)
  const cancelPlace3D = useStudioStore((s) => s.cancelPlace3D)
  const addPlacedNode3D = useStudioStore((s) => s.addPlacedNode3D)
  const placementTemplate = useMemo(
    () => (placement3D && doc.mode === '3d' ? createPlacementTemplate3D(placement3D, doc.nodes3d.length) : null),
    [placement3D, doc.mode, doc.nodes3d.length],
  )
  const handlePathPointsChange = useCallback((id: string, points: Array<[number, number, number]>) => {
    const studio = useStudioStore.getState()
    const node = studio.document.nodes3d.find((item) => item.id === id)
    if (!node) return
    studio.updateNode3D(id, { geometry: { ...(node.geometry ?? {}), points } })
  }, [])
  const activeBookmark = useStudioStore((s) => s.activeBookmark)
  const nodeMaterialOpen = useStudioStore((s) => s.nodeMaterialOpen)
  const animationPlaying = useStudioStore((s) => s.animationPlaying)
  const animationTime = useStudioStore((s) => s.animationTime)
  const triggerNodeEvents = useStudioStore((s) => s.triggerNodeEvents)
  const triggerCanvas2DEvent = useStudioStore((s) => s.triggerCanvas2DEvent)
  const mergedDatasetRuntimeData = useMemo(
    () => ({
      ...datasetRuntimeData,
      ...runtimeQueries,
      ...runtimeVariables,
      variables: runtimeVariables,
      queries: runtimeQueries,
    }),
    [datasetRuntimeData, runtimeQueries, runtimeVariables],
  )

  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const setActiveLayerId = useStudioStore((s) => s.setActiveLayerId)
  const setSelectedIds = useStudioStore((s) => s.setSelectedIds)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const ungroupSelected = useStudioStore((s) => s.ungroupSelected)
  const copySelectedNode = useStudioStore((s) => s.copySelectedNode)
  const pasteCopiedNode = useStudioStore((s) => s.pasteCopiedNode)
  const focusSelectedNode = useStudioStore((s) => s.focusSelectedNode)
  const reorderNode2D = useStudioStore((s) => s.reorderNode2D)
  const copyStyle = useStudioStore((s) => s.copyStyle)
  const pasteStyle = useStudioStore((s) => s.pasteStyle)
  const toggleTextMask = useStudioStore((s) => s.toggleTextMask)
  const toggleAloneShow = useStudioStore((s) => s.toggleAloneShow)
  const toggleFreezeOthers = useStudioStore((s) => s.toggleFreezeOthers)
  const invertSelection = useStudioStore((s) => s.invertSelection)
  const extractVariable = useStudioStore((s) => s.extractVariable)
  const setTransformMode = useStudioStore((s) => s.setTransformMode)
  const updateNodeTransform = useStudioStore((s) => s.updateNodeTransform)
  const updateNodeMaterial = useStudioStore((s) => s.updateNodeMaterial)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)
  const drawing2DType = useStudioStore((s) => s.drawing2DType)
  const setDrawing2DType = useStudioStore((s) => s.setDrawing2DType)
  const addDrawnNode2D = useStudioStore((s) => s.addDrawnNode2D)
  const addEdgeConnection2D = useStudioStore((s) => s.addEdgeConnection2D)
  const alignNodes2D = useStudioStore((s) => s.alignNodes2D)
  const autoLayout2D = useStudioStore((s) => s.autoLayout2D)
  const updateReport = useStudioStore((s) => s.updateReport)
  const deleteNode3D = useStudioStore((s) => s.deleteNode3D)
  const deleteNode2D = useStudioStore((s) => s.deleteNode2D)
  const addMeasurePoint = useStudioStore((s) => s.addMeasurePoint)
  const clearMeasure = useStudioStore((s) => s.clearMeasure)
  const setNodeMaterialOpen = useStudioStore((s) => s.setNodeMaterialOpen)
  const replaceDocument = useStudioStore((s) => s.replaceDocument)
  const instantiateResourceAsset = useStudioStore((s) => s.instantiateResourceAsset)
  const previewingNodeAnim = useStudioStore((s) => s.previewingNodeAnim)
  const runtimeNodeAnims = useStudioStore((s) => s.runtimeNodeAnims)
  const beginAssetDesign = useResourceStore((s) => s.beginAssetDesign)
  const finishAssetDesign = useResourceStore((s) => s.finishAssetDesign)
  const saveEditingAssetToBackend = useResourceStore((s) => s.saveEditingAssetToBackend)
  const setHubOpen = useResourceStore((s) => s.setHubOpen)
  const hydrateAssetBlobs = useResourceStore((s) => s.hydrateAssetBlobs)
  const resourceAssets = useResourceStore((s) => s.assets)
  const loadAssetForDesign = useResourceStore((s) => s.loadAssetForDesign)
  const ensureAssetDetails = useResourceStore((s) => s.ensureAssetDetails)
  const editingAsset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const assistantSessionScope =
    editingAsset?.kind === 'panel'
      ? `panel:${editingAsset.id}`
      : editingAsset?.kind === 'symbol'
        ? `icon:${editingAsset.id}`
        : `${doc.mode === '3d' ? 'scene3d' : 'scene'}:${doc.id}`
  const assistantCanvasIdentity = `${workspaceView}:${assistantSessionScope}`
  const assistantCanvasIdentityRef = useRef(assistantCanvasIdentity)
  if (assistantCanvasIdentityRef.current !== assistantCanvasIdentity) {
    assistantCanvasIdentityRef.current = assistantCanvasIdentity
    clearAssistantSessions()
  }
  useEffect(() => {
    setAssistantOpen(false)
  }, [assistantSessionScope, workspaceView])
  const activeLibrary = useResourceStore((s) => s.activeLibrary)
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const playingAnimId = useResourceStore((s) => s.playingAnimId)
  const saveSceneToCatalog = useSceneListStore((s) => s.saveScene)
  const sceneDetails = useSceneListStore((s) => s.sceneDetails)
  const sceneDetailErrors = useSceneListStore((s) => s.sceneDetailErrors)
  const loadSceneDetail = useSceneListStore((s) => s.loadSceneDetail)
  const loadSceneDetails = useSceneListStore((s) => s.loadSceneDetails)
  const embeddedScenes = useMemo(() => {
    const map: Record<string, SceneDocument> = {}
    for (const scene of Object.values(sceneDetails)) map[scene.id] = normalizeSceneLayers(scene)
    return map
  }, [sceneDetails])
  const isIconDesign = editingAsset?.kind === 'symbol' || editingAsset?.kind === 'panel'
  const viewportNodes = useMemo(() => {
    if (!frozenOtherIds) return doc.nodes2d
    const allowed = new Set(frozenOtherIds)
    let changed = true
    while (changed) {
      changed = false
      for (const n of doc.nodes2d) {
        if (n.parentId && allowed.has(n.parentId) && !allowed.has(n.id)) {
          allowed.add(n.id)
          changed = true
        }
      }
    }
    return doc.nodes2d.map((n) =>
      allowed.has(n.id) ? n : { ...n, selectable: false, locked: true },
    )
  }, [doc.nodes2d, frozenOtherIds])
  const panelLabel = (key: FloatingPanelKey) => (locale === 'en-US' ? PANEL_LABELS[key].en : PANEL_LABELS[key].zh)
  const renderPanelIcon = (key: FloatingPanelKey) => {
    if (key === 'asset') return <Package className="size-3.5 shrink-0" />
    if (key === 'outliner') return <Layers className="size-3.5 shrink-0" />
    return <SlidersHorizontal className="size-3.5 shrink-0" />
  }
  const renderPanelContent = (key: FloatingPanelKey) => {
    if (isIconDesign) {
      if (key === 'asset') return <IconAssetPanel embedded />
      if (key === 'outliner') return <IconScenePanel embedded />
      return <IconConfigPanel embedded />
    }
    if (key === 'asset') return <AssetVault embedded />
    if (key === 'outliner') {
      return <WorldOutliner embedded onGetLiveCamera={() => cameraQueryRef.current?.() ?? null} />
    }
    return <RightInspector embedded onGetLiveCamera={() => cameraQueryRef.current?.() ?? null} />
  }
  const renderDockPanel = (
    side: 'left' | 'right',
    tabs: FloatingPanelKey[],
    active: FloatingPanelKey | undefined,
    onActivate: (key: FloatingPanelKey) => void,
  ) => {
    if (!active) return null
    return (
      <aside
        style={{ width: DOCKED_PANEL_WIDTH }}
        className={`absolute top-0 bottom-0 z-40 flex flex-col overflow-hidden bg-slate-900/95 shadow-2xl ${
          side === 'left' ? 'left-0 border-r border-slate-700/90' : 'right-0 border-l border-slate-700/90'
        }`}
      >
        <div className="flex h-9 shrink-0 items-stretch border-b border-slate-800 bg-slate-950/95 select-none">
          {tabs.map((key) => {
            const isActive = active === key
            return (
              <button
                key={key}
                type="button"
                draggable={false}
                title={`${panelLabel(key)}（拖动可拆出）`}
                onMouseDown={(e) => handleDockTabMouseDown(key, side, e)}
                onClick={() => onActivate(key)}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1 border-b-2 px-2 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'border-sky-500 bg-slate-900 text-sky-300'
                    : 'border-transparent text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                {renderPanelIcon(key)}
                <span className="truncate">{panelLabel(key)}</span>
              </button>
            )
          })}
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">{renderPanelContent(active)}</div>
      </aside>
    )
  }
  const visibleDockedTabs = dockedTabs.filter((key) => panels[key])
  const visibleRightDockedTabs = rightDockedTabs.filter((key) => panels[key])
  const activeDocking = visibleDockedTabs.includes(activeDockTab) ? activeDockTab : visibleDockedTabs[0]
  const activeRightDocking = visibleRightDockedTabs.includes(activeRightDockTab)
    ? activeRightDockTab
    : visibleRightDockedTabs[0]
  const floatingTabs = PANEL_KEYS.filter(
    (key) => panels[key] && !dockedTabs.includes(key) && !rightDockedTabs.includes(key),
  )
  const iconCanvas = resolveIconCanvasConfig(editingAsset?.iconCanvas)
  const activeIconAnimations =
    isIconDesign && editingAsset
      ? (() => {
          if (playingAnimId) {
            return editingAsset.animBindings.filter((a) => a.id === playingAnimId)
          }
          if (studioMode === 'preview') {
            return editingAsset.animBindings.filter(
              (a) =>
                a.enabled !== false &&
                (a.triggerMode === 'auto' || isDataDrivenNodeAnimation(a)),
            )
          }
          return []
        })()
      : undefined

  const referencedSceneIds = useMemo(() => {
    const ids = new Set<string>()
    collectSceneReferenceIds(doc.nodes2d, ids)
    collectSceneReferenceIds(doc.nodes3d, ids)
    collectSceneReferenceIds(doc.canvas2d, ids)
    collectSceneReferenceIds(doc.connections, ids)
    collectSceneReferenceIds(doc.customSymbols, ids)
    for (const detail of Object.values(sceneDetails)) {
      collectSceneReferenceIds(detail, ids)
    }
    return [...ids]
  }, [doc.nodes2d, doc.nodes3d, doc.canvas2d, doc.connections, doc.customSymbols, sceneDetails])

  useEffect(() => {
    if (!signedIn) return
    if (workspaceView !== 'designer' && !editingAsset) return
    if (referencedSceneIds.length === 0) return
    void loadSceneDetails(referencedSceneIds)
  }, [signedIn, workspaceView, editingAsset, referencedSceneIds, loadSceneDetails])

  useEffect(() => {
    if (!runtimeDialog?.open) return
    if (runtimeDialog.sceneId) {
      void loadSceneDetail(runtimeDialog.sceneId).catch(() => undefined)
    }
    if (runtimeDialog.panelAssetId) {
      void ensureAssetDetails([runtimeDialog.panelAssetId])
    }
  }, [runtimeDialog?.open, runtimeDialog?.sceneId, runtimeDialog?.panelAssetId, loadSceneDetail, ensureAssetDetails])

  useEffect(() => {
    const layers =
      doc.layers && doc.layers.length > 0
        ? doc.layers
        : [{ id: 'layer-default', name: '默认业务层', visible: true, locked: false, color: '#38bdf8' }]
    if (!layers.some((layer) => layer.id === activeLayerId)) {
      setActiveLayerId(layers[0]?.id ?? 'layer-default')
    }
  }, [doc.layers, activeLayerId, setActiveLayerId])

  useEffect(() => {
    void hydrateAssetBlobs()
  }, [hydrateAssetBlobs])

  useLayoutEffect(() => {
    if (assetDesignRestoredRef.current) return
    if (workspaceView !== 'designer') return
    const session = loadAssetDesignSession()
    if (!session) return
    assetDesignRestoredRef.current = true
    assetOriginRef.current = session.origin
    const hasAsset = useResourceStore.getState().assets.some((a) => a.id === session.editingAssetId)
    if (!hasAsset) {
      void loadAssetForDesign(session.editingAssetId)
    }
    if (session.designDocument) {
      replaceDocument(session.designDocument)
    }
  }, [workspaceView, loadAssetForDesign, replaceDocument])

  useEffect(() => {
    if (workspaceView !== 'designer' || !editingAsset) return
    if (!doc.id.startsWith('asset-design-')) return
    updateAssetDesignSessionDocument(doc)
  }, [workspaceView, editingAsset, doc])

  useEffect(() => {
    if (workspaceView !== 'platform') return
    if (!useResourceStore.getState().editingAssetId) return
    clearAssetDesignSession()
    useResourceStore.setState({ editingAssetId: null, savedMainDocument: null })
  }, [workspaceView])

  const previewResourceRefs = useMemo(() => {
    const ids = new Set<string>()
    collectResourceAssetRefs(doc, ids)
    for (const scene of Object.values(embeddedScenes)) {
      collectResourceAssetRefs(scene, ids)
    }
    if (editingAsset) collectResourceAssetRefs(editingAsset, ids)
    return Array.from(ids)
  }, [doc, embeddedScenes, editingAsset])

  useEffect(() => {
    if (!signedIn) return
    if (workspaceView !== 'designer' && !editingAsset) return
    if (previewResourceRefs.length === 0) return
    void ensureAssetDetails(previewResourceRefs)
  }, [signedIn, workspaceView, editingAsset, previewResourceRefs, resourceAssets, ensureAssetDetails])

  const selected3d = doc.nodes3d.find((n) => n.id === selectedId)

  const handleCaptureReady = useCallback((fn: CaptureFn) => {
    captureRef.current = fn
  }, [])

  const handleCameraQueryReady = useCallback((fn: () => { position: Vec3; target: Vec3 }) => {
    cameraQueryRef.current = fn
  }, [])

  const handleSnapshot = useCallback(() => {
    const resolution = getPreviewResolution(previewResolution)
    const dataUrl = captureRef.current?.(
      resolution ? { width: resolution.width, height: resolution.height } : undefined,
    )
    if (!dataUrl) {
      toast.warning(locale === 'en-US' ? 'Screenshot is not available for this view' : '当前视图暂不支持截图')
      return
    }
    const a = document.createElement('a')
    a.href = dataUrl
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    a.download = `${doc.id}${resolution ? `-${resolution.width}x${resolution.height}` : ''}-${stamp}.png`
    a.click()
    toast.success(locale === 'en-US' ? 'Screenshot saved' : '截图已保存')
  }, [doc.id, locale, previewResolution])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (studioMode !== 'edit') {
        if (studioMode === 'preview' && doc.mode === '2d') {
          triggerCanvas2DEvent('keyboard', {
            key: event.key,
            code: event.code,
            ctrlKey: event.ctrlKey,
            altKey: event.altKey,
            shiftKey: event.shiftKey,
            metaKey: event.metaKey,
          })
        }
        return
      }
      if (event.key === 'Escape' && placement3D) {
        event.preventDefault()
        cancelPlace3D()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        const temporal = useStudioStore.temporal.getState()
        if (event.shiftKey) temporal.redo()
        else temporal.undo()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        useStudioStore.temporal.getState().redo()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'c') {
        event.preventDefault()
        copySelectedNode()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'v') {
        event.preventDefault()
        pasteCopiedNode()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'g') {
        event.preventDefault()
        if (event.shiftKey) ungroupSelected()
        else groupSelected()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a' && doc.mode === '2d') {
        event.preventDefault()
        const allIds = doc.nodes2d.filter((n) => n.visible && n.selectable !== false && n.type !== 'edge2d').map((n) => n.id)
        setSelectedIds(allIds)
        return
      }
      if (event.key.toLowerCase() === 'w') setTransformMode('translate')
      if (event.key.toLowerCase() === 'e') setTransformMode('rotate')
      if (event.key.toLowerCase() === 'r') setTransformMode('scale')
      if (event.key.toLowerCase() === 'f') focusSelectedNode()
      if ((event.key === 'Delete' || event.key === 'Backspace') && (selectedIds.length > 0 || selectedId)) {
        if (doc.mode === '3d' && selectedId) deleteNode3D(selectedId)
        else if (doc.mode === '2d') {
          const targets = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []
          targets.forEach((id) => deleteNode2D(id))
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    studioMode,
    selectedId,
    selectedIds,
    doc.mode,
    doc.nodes2d,
    setTransformMode,
    setSelectedIds,
    deleteNode3D,
    deleteNode2D,
    copySelectedNode,
    pasteCopiedNode,
    groupSelected,
    ungroupSelected,
    focusSelectedNode,
    triggerCanvas2DEvent,
    placement3D,
    cancelPlace3D,
  ])

  useEffect(() => {
    const onChange = () => setPreviewFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const togglePreviewFullscreen = useCallback(() => {
    const el = previewAreaRef.current
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined)
      return
    }
    if (typeof el.requestFullscreen !== 'function') {
      toast.warning(locale === 'en-US' ? 'Fullscreen is not supported by this browser' : '当前浏览器不支持全屏')
      return
    }
    void el.requestFullscreen().catch(() => {
      toast.warning(locale === 'en-US' ? 'Unable to enter fullscreen' : '无法进入全屏模式')
    })
  }, [locale])

  useEffect(() => {
    if (studioMode === 'preview') return
    setFirstPerson(false)
    setMaskPreviewText(false)
    setPreviewDataOpen(false)
    setShowPreviewDebug(false)
  }, [studioMode])

  useEffect(() => {
    if (studioMode !== 'preview' || doc.mode !== '3d' || !maskPreviewText || typeof CanvasRenderingContext2D === 'undefined') return
    const proto = CanvasRenderingContext2D.prototype
    const original = proto.fillText
    proto.fillText = function (text: string, x: number, y: number, maxWidth?: number) {
      const masked = String(text).replace(/[^\s]/g, '*')
      if (maxWidth !== undefined) return original.call(this, masked, x, y, maxWidth)
      return original.call(this, masked, x, y)
    }
    return () => {
      proto.fillText = original
    }
  }, [doc.mode, maskPreviewText, studioMode])

  useEffect(() => {
    const onExpired = () => {
      setSignedIn(false)
      setAuthUser(null)
      clearAssetDesignSession()
      useResourceStore.setState({ editingAssetId: null, savedMainDocument: null })
      setWorkspaceView('platform')
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  useEffect(() => {
    if (!signedIn) return
    let active = true
    void fetchCurrentUser()
      .then((user) => {
        if (active && user) setAuthUser(user)
      })
      .catch(() => {
        // 401 已由 requestJson 统一清理 token 并触发 AUTH_EXPIRED_EVENT 跳转登录页
      })
    return () => {
      active = false
    }
  }, [signedIn])

  const handleLogout = useCallback(async () => {
    await logoutBackend()
    setSignedIn(false)
    setAuthUser(null)
    clearAssetDesignSession()
    useResourceStore.setState({ editingAssetId: null, savedMainDocument: null })
    setWorkspaceView('platform')
    toast.success('已退出登录')
  }, [])

  if (!signedIn) {
    return (
      <>
        <AppToaster />
        <LoginPage
          onLoginSuccess={(result) => {
            setSignedIn(true)
            setAuthUser(result.user ?? getStoredAuthUser())
            void useResourceStore.getState().syncFromBackend()
          }}
        />
      </>
    )
  }

  if (workspaceView === 'platform') {
    const libKey = `lib.${activeLibrary}`
    const libLabel = t(libKey) === libKey ? undefined : t(libKey)
    const displayName = authUser?.nickName || authUser?.userName || authUser?.username
    return (
      <>
        <AppToaster />
        <PlatformShell
          activeMenu={activeMenu}
          onSelectMenu={setActiveMenu}
          breadcrumbSub={activeMenu === 'resources' ? libLabel : undefined}
          userName={displayName}
          onLogout={() => void handleLogout()}
        >
          {activeMenu === 'resources' ? (
            <ResourceHub
              mode="page"
              onDesignAsset={(asset) => {
                assetOriginRef.current = 'platform'
                const designDoc = beginAssetDesign(asset.id, doc, assetOriginRef.current)
                if (designDoc) {
                  replaceDocument(designDoc)
                  setWorkspaceView('designer')
                  toast.info(`进入「${asset.name}」设计模式`)
                }
              }}
              onPreviewAsset={(asset) => {
                assetOriginRef.current = 'platform'
                previewOriginRef.current = 'platform'
                const designDoc = beginAssetDesign(asset.id, doc, assetOriginRef.current)
                if (designDoc) {
                  replaceDocument(designDoc)
                  setWorkspaceView('designer')
                  useStudioStore.getState().setStudioMode('preview')
                }
              }}
            />
          ) : activeMenu === 'datasources' ? (
            <DatasourceManager
              onOpenDatasets={(datasourceId) => {
                setDatasetFilterSourceId(datasourceId)
                setActiveMenu('datasets')
              }}
              onCreateDataset={(datasourceId, datasourceType) => {
                setDatasetFilterSourceId(datasourceId)
                setDatasetCreateSource({ id: datasourceId, type: datasourceType })
                setActiveMenu('datasets')
              }}
            />
          ) : activeMenu === 'datasets' ? (
            <DatasetManager
              initialDatasourceId={datasetFilterSourceId}
              initialCreateDatasource={datasetCreateSource}
              onInitialCreateConsumed={() => setDatasetCreateSource(null)}
            />
          ) : activeMenu === 'ai' ? (
            <AIModelsPage />
          ) : activeMenu === 'users' ? (
            <UserManagementPage />
          ) : activeMenu === 'publishNodes' ? (
            <PublishNodesPage />
          ) : (
            <ScenesPage
              category={activeMenu}
              onDesignScene={(scene) => {
                replaceDocument(structuredClone(scene))
                setWorkspaceView('designer')
              }}
              onPreviewScene={(scene) => {
                previewOriginRef.current = 'platform'
                replaceDocument(structuredClone(scene))
                setWorkspaceView('designer')
                useStudioStore.getState().setStudioMode('preview')
              }}
            />
          )}
        </PlatformShell>
      </>
    )
  }

  if (editingAsset && (editingAsset.kind === 'symbol' || editingAsset.kind === 'panel')) {
    return (
      <>
        <IconPanelEditor
          onDropAsset={handleDropAsset2D}
          datasetData={mergedDatasetRuntimeData}
          assistantOpen={assistantOpen}
          onOpenAssistant={aiAssistantEnabled ? () => setAssistantOpen(true) : undefined}
          onCloseAssistant={() => setAssistantOpen(false)}
          onExit={() => {
            setAssistantOpen(false)
            const restored = finishAssetDesign(false, doc)
            if (restored) replaceDocument(restored)
            if (assetOriginRef.current === 'platform') {
              setActiveMenu('resources')
              setWorkspaceView('platform')
            } else {
              toast.info('已退出资产设计模式')
            }
          }}
        />
        <RuntimeConfirmDialog />
      </>
    )
  }

  return (
    <div className="designer-shell flex h-dvh w-screen flex-col overflow-hidden bg-bg text-fg">
      <AppToaster />
      <RuntimeConfirmDialog />
      <AIAssistantDrawer
        key={assistantSessionScope}
        sessionScope={assistantSessionScope}
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
      <TopToolbar
        onSnapshot={handleSnapshot}
        onOpenAssistant={aiAssistantEnabled ? () => setAssistantOpen(true) : undefined}
        onPreviewEnter={() => {
          previewOriginRef.current = 'designer'
        }}
        onPreviewBack={() => {
          setAssistantOpen(false)
          useStudioStore.getState().setStudioMode('edit')
          if (previewOriginRef.current === 'platform') {
            previewOriginRef.current = 'designer'
            setWorkspaceView('platform')
          }
        }}
        onBackToPlatform={() => {
          setAssistantOpen(false)
          if (editingAsset) {
            const restored = finishAssetDesign(false, doc)
            if (restored) {
              replaceDocument(restored)
            }
            if (assetOriginRef.current === 'platform') {
              setActiveMenu('resources')
              setWorkspaceView('platform')
            } else {
              toast.info('已退出资产设计模式')
            }
            return
          }
          const snapshot = captureRef.current?.() ?? undefined
          const sceneToSave = snapshot ? { ...doc, thumbnailUrl: snapshot } : doc
          void (async () => {
            try {
              await saveSceneToCatalog(sceneToSave)
            } catch (err) {
              toast.warning(err instanceof Error ? err.message : '保存场景失败')
            }
            setActiveMenu(resolveSceneCategory(sceneToSave))
            setWorkspaceView('platform')
          })()
        }}
        onSaveScene={async () => {
          const snapshot = captureRef.current?.() ?? undefined
          const nextDoc = snapshot ? { ...doc, thumbnailUrl: snapshot } : doc
          useStudioStore.getState().saveDraftNow(true)
          try {
            await saveSceneToCatalog(nextDoc)
            toast.success('保存成功')
          } catch (err) {
            toast.warning(err instanceof Error ? err.message : '保存场景失败')
          }
        }}
        onSaveAsset={async () => {
          const snapshot = captureRef.current?.() ?? null
          const synced = await saveEditingAssetToBackend(doc, snapshot)
          if (synced) {
            toast.success('保存成功')
          } else {
            toast.warning('已保存至本地，后端同步失败')
          }
        }}
        panels={panels}
        onTogglePanel={togglePanel}
        previewToolbar={
          studioMode === 'preview' ? (
            <PreviewToolbar
              locale={locale}
              resolution={previewResolution}
              onResolutionChange={setPreviewResolution}
              scalePercent={previewScale * 100}
              onFillScreen={() => setPreviewResolution('fit')}
              onScreenshot={handleSnapshot}
              isFullscreen={previewFullscreen}
              onToggleFullscreen={togglePreviewFullscreen}
              showDebug={showPreviewDebug}
              onToggleDebug={() => setShowPreviewDebug((v) => !v)}
              maskText={maskPreviewText}
              onToggleMaskText={() => setMaskPreviewText((v) => !v)}
              dataOpen={previewDataOpen}
              onToggleData={() => setPreviewDataOpen((v) => !v)}
              showFirstPerson={doc.mode === '3d'}
              firstPerson={firstPerson}
              onToggleFirstPerson={() => setFirstPerson((v) => !v)}
            />
          ) : undefined
        }
      />
      <ResourceHub
        onDesignAsset={(asset) => {
          setAssistantOpen(false)
          assetOriginRef.current = 'designer'
          const designDoc = beginAssetDesign(asset.id, doc, assetOriginRef.current)
          if (designDoc) {
            replaceDocument(designDoc)
            toast.info(`进入「${asset.name}」设计模式`)
          }
        }}
        onPreviewAsset={(asset) => {
          setAssistantOpen(false)
          assetOriginRef.current = 'designer'
          previewOriginRef.current = 'designer'
          const designDoc = beginAssetDesign(asset.id, doc, assetOriginRef.current)
          if (designDoc) {
            replaceDocument(designDoc)
            useStudioStore.getState().setStudioMode('preview')
          }
          useResourceStore.getState().setHubOpen(false)
        }}
        onInsertAsset={(asset) => {
          instantiateResourceAsset(asset)
          setHubOpen(false)
        }}
      />
      <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main ref={previewAreaRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            <PreviewStageFrame enabled={studioMode === 'preview'} resolution={getPreviewResolution(previewResolution)} onScaleChange={setPreviewScale} theme={theme}>
            {studioMode === 'preview' && !isIconDesign && doc.mode !== 'report' ? (
              <ScenePreviewStage
                document={doc}
                nodes2d={viewportNodes}
                selectedId={selectedId}
                selectedIds={selectedIds}
                resourceAssets={resourceAssets}
                embeddedScenes={embeddedScenes}
                sceneDetailErrors={sceneDetailErrors}
                datasetData={mergedDatasetRuntimeData}
                optimisticNodePatches={optimisticNodePatches}
                runtimePanels2D={runtimePanels2D}
                onCloseRuntimePanel2D={closeRuntimePanel2D}
                runtimeDialog={runtimeDialog}
                onCloseRuntimeDialog={closeRuntimeDialog}
                previewingNodeAnim={previewingNodeAnim}
                runtimeNodeAnims={runtimeNodeAnims}
                theme={theme}
                maskText={maskPreviewText}
                aloneShowIds={aloneShowIds}
                animationPlaying={animationPlaying}
                animationTime={animationTime}
                transformMode={transformMode}
                transformSpace={transformSpace}
                snapEnabled={snapEnabled}
                roamActive={roamActive}
                firstPerson={firstPerson}
                activeBookmark={activeBookmark}
                onSelect={setSelectedId}
                onSelectMany={setSelectedIds}
                onUpdateNode2D={updateNode2D}
                onTransformChange3D={updateNodeTransform}
                onNodeEvent={triggerNodeEvents}
                onCanvas2DEvent={triggerCanvas2DEvent}
                onCaptureReady={handleCaptureReady}
                onCameraQueryReady={handleCameraQueryReady}
                onPerfStats={setPerfStats}
              />
            ) : doc.mode === '3d' ? (
              <>
                <Viewport3D
                  nodes={doc.nodes3d}
                  camera={doc.camera3d}
                  environment={doc.environment3d}
                  mode={studioMode}
                  selectedId={selectedId}
                  selectedIds={selectedIds}
                  layers={doc.layers}
                  animations={doc.animations}
                  animationPlaying={animationPlaying}
                  animationTime={animationTime}
                  transformMode={transformMode}
                  transformSpace={transformSpace}
                  snapEnabled={snapEnabled}
                  roamActive={roamActive}
                  firstPerson={studioMode === 'preview' && firstPerson}
                  roamPath={doc.roamPath}
                  activeBookmark={activeBookmark}
                  measureActive={measureActive}
                  measurePoints={measurePoints}
                  onMeasurePoint={addMeasurePoint}
                  placementTemplate={placementTemplate}
                  onPlace3D={addPlacedNode3D}
                  onCancelPlace3D={cancelPlace3D}
                  onPathPointsChange={handlePathPointsChange}
                  onSelect={setSelectedId}
                  onTransformChange={updateNodeTransform}
                  onNodeEvent={triggerNodeEvents}
                  onCaptureReady={handleCaptureReady}
                  onCameraQueryReady={handleCameraQueryReady}
                  onPerfStats={setPerfStats}
                />
                {measureActive ? (
                  <div className="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-amber-500/60 bg-slate-900/90 px-3 py-1.5 text-xs text-amber-300 shadow-lg backdrop-blur">
                    <span>测距/测面模式：点击 3D 模型表面添加测量点（已选 {measurePoints.length} 点，≥3 点自动算面积）</span>
                    <button
                      type="button"
                      onClick={clearMeasure}
                      className="rounded bg-amber-500 px-2 py-0.5 font-medium text-slate-950"
                    >
                      清空
                    </button>
                  </div>
                ) : null}
                {placement3D && placementTemplate ? (
                  <div className="pointer-events-none absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-sky-500/60 bg-slate-900/90 px-3 py-1.5 text-xs text-sky-200 shadow-lg backdrop-blur">
                    <span>{placementBannerText(placementTemplate.name, placementTemplate.type)}</span>
                    <button
                      type="button"
                      onClick={cancelPlace3D}
                      className="pointer-events-auto rounded bg-sky-500 px-2 py-0.5 font-medium text-slate-950"
                    >
                      取消 (Esc)
                    </button>
                  </div>
                ) : null}
              </>
            ) : doc.mode === '2d' ? (
              <Viewport2D
                nodes={viewportNodes}
                selectedId={selectedId}
                selectedIds={selectedIds}
                layers={doc.layers}
                customSymbols={doc.customSymbols}
                resourceAssets={resourceAssets}
                backgroundColor={isIconDesign ? iconCanvas.backgroundColor : (doc.canvas2d?.backgroundColor ?? '#ffffff')}
                gridVisible={isIconDesign ? iconCanvas.showGrid : (doc.canvas2d?.showGrid ?? false)}
                gridSize={isIconDesign ? iconCanvas.gridSize : (doc.canvas2d?.gridSize ?? 28)}
                iconCanvas={
                  isIconDesign
                    ? iconCanvas
                    : doc.canvas2d
                      ? {
                          ...DEFAULT_ICON_CANVAS,
                          interactive: true,
                          backgroundColor: doc.canvas2d.backgroundColor,
                          showGrid: doc.canvas2d.showGrid,
                          gridSize: doc.canvas2d.gridSize,
                          gridThickLinesEvery: doc.canvas2d.gridThickLinesEvery,
                          gridLightColor: doc.canvas2d.gridLightColor,
                          gridThickColor: doc.canvas2d.gridThickColor,
                          gridAngle: doc.canvas2d.gridAngle,
                          gridRotation: doc.canvas2d.gridRotation,
                          alignmentGuideEnabled: doc.canvas2d.alignmentGuideEnabled,
                          alignmentGuideColor: doc.canvas2d.alignmentGuideColor,
                          xAlignmentGuides: doc.canvas2d.xAlignmentGuides,
                          yAlignmentGuides: doc.canvas2d.yAlignmentGuides,
                          pixelPerfect: doc.canvas2d.pixelPerfect,
                        }
                      : undefined
                }
                canvas2d={isIconDesign ? undefined : doc.canvas2d}
                artboardSize={
                  isIconDesign && editingAsset
                    ? { width: editingAsset.width, height: editingAsset.height }
                    : { width: doc.canvas2d?.width ?? 1920, height: doc.canvas2d?.height ?? 1080 }
                }
                activeState={isIconDesign ? activeIconState : undefined}
                activeAnimations={activeIconAnimations}
                previewingNodeAnim={previewingNodeAnim}
                runtimeNodeAnims={runtimeNodeAnims}
                sceneProperties={isIconDesign && editingAsset ? editingAsset.dataBindings : []}
                datasetData={mergedDatasetRuntimeData}
                optimisticNodePatches={optimisticNodePatches}
                runtimePanels={runtimePanels2D}
                onCloseRuntimePanel={closeRuntimePanel2D}
                mode={studioMode}
                maskText={studioMode === 'preview' ? maskPreviewText : maskText}
                aloneShowIds={aloneShowIds}
                onSelect={setSelectedId}
                onSelectMany={setSelectedIds}
                onUpdateNode={updateNode2D}
                onAlign={alignNodes2D}
                onAutoLayout={autoLayout2D}
                onNodeEvent={triggerNodeEvents}
                onCanvasEvent={triggerCanvas2DEvent}
                onNodeContextMenu={(nodeId, x, y) => {
                  if (frozenOtherIds && !frozenOtherIds.includes(nodeId)) return
                  if (!selectedIds.includes(nodeId)) setSelectedId(nodeId)
                  setCanvasCtxMenu({ nodeId, x, y })
                }}
                onCanvasContextMenu={(x, y, canvasPos) => {
                  setCanvasCtxMenu({ nodeId: null, x, y, canvasPos })
                }}
                onDropAsset={handleDropAsset2D}
                onCaptureReady={handleCaptureReady}
                embeddedScenes={embeddedScenes}
                drawing2DType={drawing2DType}
                onFinishDraw2D={addDrawnNode2D}
                onCreateEdge2D={addEdgeConnection2D}
                onCancelDraw2D={() => setDrawing2DType(null)}
              />
            ) : (
              <ReportDesigner
                spec={doc.report ?? createDefaultReportSpec()}
                mode={studioMode}
                onChange={updateReport}
              />
            )}
            </PreviewStageFrame>
            {studioMode === 'preview' && showPreviewDebug ? (
              <div className="pointer-events-none absolute bottom-3 left-3 z-20 space-y-0.5 rounded-lg border border-slate-700/70 bg-slate-950/85 px-3 py-2 font-mono text-[10px] leading-4 text-slate-200 shadow-xl backdrop-blur">
                <div>
                  {locale === 'en-US' ? 'View' : '视图'}: {doc.mode}
                  {' · '}
                  {locale === 'en-US' ? 'Resolution' : '分辨率'}:{' '}
                  {(() => {
                    const res = getPreviewResolution(previewResolution)
                    return res ? `${res.width} × ${res.height}` : locale === 'en-US' ? 'Fit' : '满屏/自适应'
                  })()}
                </div>
                <div>
                  {locale === 'en-US' ? 'Scale' : '缩放'}: {Math.round(previewScale * 100)}% ·{' '}
                  {locale === 'en-US' ? 'Nodes' : '节点'}:{' '}
                  {doc.mode === '3d' ? doc.nodes3d.length : doc.mode === '2d' ? doc.nodes2d.length : 0}
                </div>
                {doc.mode === '3d' ? (
                  <div>
                    FPS: {perfStats.fps} · DrawCalls: {perfStats.drawCalls} · Triangles:{' '}
                    {perfStats.triangles.toLocaleString()}
                  </div>
                ) : null}
              </div>
            ) : null}
            {studioMode === 'preview' && previewDataOpen ? (
              <div className="absolute top-3 right-3 z-20 flex max-h-[60%] w-80 flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/92 text-[11px] text-slate-200 shadow-2xl backdrop-blur">
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-2.5 py-1.5 font-medium text-slate-300">
                  <span>{locale === 'en-US' ? 'Realtime Data' : '实时数据'}</span>
                  <button
                    type="button"
                    onClick={() => setPreviewDataOpen(false)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 space-y-1.5 overflow-auto p-2">
                  {Object.keys(datasetRuntimeData).length === 0 ? (
                    <div className="py-4 text-center text-[10px] text-slate-500">
                      {locale === 'en-US' ? 'No bound runtime data' : '暂无绑定实时数据'}
                    </div>
                  ) : (
                    Object.entries(datasetRuntimeData).map(([id, data]) => (
                      <div key={id} className="rounded border border-slate-800 bg-slate-900/60">
                        <div className="truncate border-b border-slate-800 px-2 py-1 font-mono text-[10px] text-sky-300" title={id}>
                          {id}
                        </div>
                        <pre className="max-h-44 overflow-auto p-2 font-mono text-[10px] leading-4 text-slate-300">
                          {JSON.stringify(data, null, 2)}
                        </pre>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
            {studioMode === 'preview' && (isIconDesign || doc.mode === 'report') && runtimeDialog?.open ? (() => {
              const dialogScene = runtimeDialog.sceneId ? embeddedScenes[runtimeDialog.sceneId] : undefined
              const panelAsset = runtimeDialog.panelAssetId
                ? resourceAssets.find((a) => a.id === runtimeDialog.panelAssetId)
                : undefined
              return (
                <div
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
                  onClick={closeRuntimeDialog}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: Math.max(260, runtimeDialog.width || 640),
                      height: Math.max(180, runtimeDialog.height || 420),
                      maxWidth: '94%',
                      maxHeight: '92%',
                      background: runtimeDialog.background || '#0f172a',
                    }}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-700 shadow-2xl"
                  >
                    <div
                      style={{
                        background: runtimeDialog.titleBackground || '#1e293b',
                      }}
                      className="flex h-9 shrink-0 items-center justify-between border-b border-slate-700/80 px-3 text-xs font-medium text-slate-100"
                    >
                      <span className="truncate">{runtimeDialog.title || '弹窗'}</span>
                      <button
                        type="button"
                        onClick={closeRuntimeDialog}
                        className="rounded p-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                    <div className="relative min-h-0 flex-1 overflow-hidden">
                      {runtimeDialog.url ? (
                        <iframe
                          src={runtimeDialog.url}
                          title={runtimeDialog.title || '弹窗'}
                          className="h-full w-full border-0 bg-white"
                        />
                      ) : dialogScene && dialogScene.mode === '2d' ? (
                        <Viewport2D
                          nodes={dialogScene.nodes2d}
                          selectedId={null}
                          layers={dialogScene.layers}
                          customSymbols={dialogScene.customSymbols}
                          resourceAssets={resourceAssets}
                          canvas2d={dialogScene.canvas2d}
                          artboardSize={{
                            width: dialogScene.canvas2d?.width ?? 1920,
                            height: dialogScene.canvas2d?.height ?? 1080,
                          }}
                          datasetData={mergedDatasetRuntimeData}
                                    mode="preview"
                          onSelect={() => undefined}
                          embeddedScenes={embeddedScenes}
                        />
                      ) : panelAsset && panelAsset.nodes2d.length > 0 ? (
                        <Viewport2D
                          nodes={panelAsset.nodes2d}
                          selectedId={null}
                          resourceAssets={resourceAssets}
                          artboardSize={{ width: panelAsset.width, height: panelAsset.height }}
                          sceneProperties={panelAsset.dataBindings}
                          datasetData={mergedDatasetRuntimeData}
                                    mode="preview"
                          onSelect={() => undefined}
                          embeddedScenes={embeddedScenes}
                        />
                      ) : runtimeDialog.sceneId ? (
                        <div className="flex h-full w-full items-center justify-center px-4 text-xs text-slate-400">
                          {sceneDetailErrors[runtimeDialog.sceneId]
                            ? `场景加载失败：${sceneDetailErrors[runtimeDialog.sceneId]}`
                            : '场景加载中…'}
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center px-4 text-xs text-slate-400">
                          {runtimeDialog.title || '弹窗内容已打开'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })() : null}
          </main>
          <AnimationTimeline />
        </div>
        {studioMode === 'edit' && doc.mode !== 'report' ? (
          <>
            {dockDragHint ? (
              <div
                style={{ width: DOCKED_PANEL_WIDTH }}
                className={`pointer-events-none absolute top-0 bottom-0 z-[45] flex justify-center border-2 border-sky-400/80 bg-sky-500/15 px-2 pt-2.5 text-[11px] font-medium text-sky-200 ${
                  dockDragHint === 'left' ? 'left-0 rounded-r-lg border-l-0' : 'right-0 rounded-l-lg border-r-0'
                }`}
              >
                {locale === 'en-US' ? 'Drop to merge' : '松开合并到面板'}
              </div>
            ) : null}
            {renderDockPanel('left', visibleDockedTabs, activeDocking, setActiveDockTab)}
            {renderDockPanel('right', visibleRightDockedTabs, activeRightDocking, setActiveRightDockTab)}
            {floatingTabs.map((key) => (
              <div
                key={key}
                data-floating-panel
                style={getFloatingPanelStyle(key)}
                onMouseDownCapture={() => bringPanelToFront(key)}
                className="absolute flex flex-col overflow-hidden rounded-xl border border-slate-700/90 shadow-2xl backdrop-blur-md"
              >
                <div
                  onMouseDown={(e) => handleFloatingPanelDragStart(key, e)}
                  className="flex h-9 shrink-0 cursor-move items-center justify-between gap-1.5 border-b border-slate-800 bg-slate-950/85 px-3 text-xs font-medium text-slate-200 select-none"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="text-sky-400">{renderPanelIcon(key)}</span>
                    <span className="truncate">{panelLabel(key)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title={locale === 'en-US' ? 'Dock to left panel' : '吸附到左侧面板'}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => dockPanel(key, 'left')}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                    >
                      <PanelLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      title={locale === 'en-US' ? 'Dock to right panel' : '吸附到右侧面板'}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => dockPanel(key, 'right')}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                    >
                      <PanelRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      title={locale === 'en-US' ? `Close ${panelLabel(key)}` : `关闭${panelLabel(key)}`}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => togglePanel(key)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                </div>
                <div className="min-h-0 flex-1 overflow-hidden">{renderPanelContent(key)}</div>
              </div>
            ))}
          </>
        ) : null}
      </div>

      {/* 底部性能监控 HUD 与状态栏 */}
      <footer className="flex h-6 shrink-0 items-center justify-between border-t border-slate-800 bg-slate-900 px-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-3 tabular-nums">
          {doc.mode === '3d' ? (
            <>
              <span className="text-emerald-400">FPS: {perfStats.fps}</span>
              <span>DrawCalls: {perfStats.drawCalls}</span>
              <span>Triangles: {perfStats.triangles.toLocaleString()}</span>
            </>
          ) : (
            <span>{isIconDesign ? '节点' : '2D 节点'}: {doc.nodes2d.length}</span>
          )}
          <span>已选: {selectedIds.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-slate-500 md:inline">
            W/E/R 变换 · F 聚焦 · Ctrl+C/V 复制粘贴 · Ctrl/Shift+点击多选 · Ctrl+G 组合
          </span>
          <span className="text-sky-400">{lastSavedAt ? `草稿已自动保存 ${lastSavedAt}` : '自动保存已就绪'}</span>
        </div>
      </footer>

      {/* 2D 画布右键菜单（支持节点右键与空白画布右键：复制/粘贴/组合/解组合/层级/样式/锁定/删除） */}
      {canvasCtxMenu ? (() => {
        const hasClipboard = Boolean(copiedNodeId || copiedNodes2d.length > 0)
        const ctxNode = canvasCtxMenu.nodeId ? doc.nodes2d.find((n) => n.id === canvasCtxMenu.nodeId) : undefined
        const activeIds = selectedIds.length > 0 ? selectedIds : ctxNode ? [ctxNode.id] : []
        const canGroup = activeIds.length >= 2
        const canUngroup = Boolean(
          ctxNode &&
          (ctxNode.type === 'group2d' ||
            Boolean(ctxNode.parentId) ||
            activeIds.some((id) => {
              const n = doc.nodes2d.find((item) => item.id === id)
              return Boolean(n && (n.type === 'group2d' || n.parentId))
            })),
        )
        const reorderSelection = (dir: 'up' | 'down' | 'front' | 'back') => {
          const ids = activeIds.length > 0 ? activeIds : ctxNode ? [ctxNode.id] : []
          for (const id of ids) reorderNode2D(id, dir)
          setCanvasCtxMenu(null)
        }
        const itemClass =
          'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-40'
        return (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setCanvasCtxMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault()
                setCanvasCtxMenu(null)
              }}
            />
            <ContextMenuPositioner
              key={`${canvasCtxMenu.nodeId ?? 'canvas'}:${canvasCtxMenu.x}:${canvasCtxMenu.y}`}
              x={canvasCtxMenu.x}
              y={canvasCtxMenu.y}
              className="fixed z-50 w-52 rounded-lg border border-slate-700 bg-slate-900 py-1 text-xs text-slate-200 shadow-2xl"
            >
              {ctxNode ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      copySelectedNode()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>复制{activeIds.length > 1 ? ` (${activeIds.length})` : ''}</span>
                    <span className="text-[10px] text-slate-500">Ctrl+C</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasClipboard}
                    onClick={() => {
                      pasteCopiedNode()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>粘贴</span>
                    <span className="text-[10px] text-slate-500">Ctrl+V</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <div className="px-3 pb-0.5 pt-1 text-[10px] text-slate-500">层级</div>
                  <button type="button" onClick={() => reorderSelection('up')} className={`${itemClass} pl-5`}>
                    <span>上移一层</span>
                  </button>
                  <button type="button" onClick={() => reorderSelection('down')} className={`${itemClass} pl-5`}>
                    <span>下移一层</span>
                  </button>
                  <button type="button" onClick={() => reorderSelection('front')} className={`${itemClass} pl-5`}>
                    <span>移至顶层</span>
                  </button>
                  <button type="button" onClick={() => reorderSelection('back')} className={`${itemClass} pl-5`}>
                    <span>移至底层</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      copyStyle(ctxNode.id)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>复制样式</span>
                  </button>
                  <button
                    type="button"
                    disabled={!copiedStyle}
                    onClick={() => {
                      pasteStyle(ctxNode.id)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>粘贴样式</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    disabled={!canGroup}
                    onClick={() => {
                      groupSelected()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>组合</span>
                    <span className="text-[10px] text-slate-500">Ctrl+G</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canUngroup}
                    onClick={() => {
                      ungroupSelected()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>解组合</span>
                    <span className="text-[10px] text-slate-500">Ctrl+Shift+G</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeIds.length === 0}
                    onClick={() => {
                      setConvertToIconOpen(true)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>转为图标</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      toggleTextMask()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>{maskText ? '恢复文本' : '文本脱敏'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      extractVariable()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>提取变量</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleAloneShow(activeIds)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>{aloneShowIds ? '恢复显示' : '独立显示'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFreezeOthers(activeIds)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>{frozenOtherIds ? '冻结还原' : '冻结其他'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      invertSelection()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>反选</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      const nextLocked = !ctxNode.locked
                      activeIds.forEach((id) => updateNode2D(id, { locked: nextLocked }))
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>{ctxNode.locked ? '解锁节点' : '锁定节点'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      activeIds.forEach((id) => deleteNode2D(id))
                      setCanvasCtxMenu(null)
                    }}
                    className={`${itemClass} text-red-400`}
                  >
                    <span>删除{activeIds.length > 1 ? ` (${activeIds.length})` : '节点'}</span>
                    <span className="text-[10px] text-red-400/70">Del</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!hasClipboard}
                    onClick={() => {
                      pasteCopiedNode(canvasCtxMenu.canvasPos)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>粘贴到此位置</span>
                    <span className="text-[10px] text-slate-500">Ctrl+V</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = doc.nodes2d
                        .filter((n) => n.visible && n.selectable !== false && n.type !== 'edge2d')
                        .map((n) => n.id)
                      setSelectedIds(allIds)
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>全选节点</span>
                    <span className="text-[10px] text-slate-500">Ctrl+A</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      invertSelection()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>反选</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      toggleTextMask()
                      setCanvasCtxMenu(null)
                    }}
                    className={itemClass}
                  >
                    <span>{maskText ? '恢复文本' : '文本脱敏'}</span>
                  </button>
                  {aloneShowIds ? (
                    <button
                      type="button"
                      onClick={() => {
                        toggleAloneShow()
                        setCanvasCtxMenu(null)
                      }}
                      className={itemClass}
                    >
                      <span>恢复显示</span>
                    </button>
                  ) : null}
                  {frozenOtherIds ? (
                    <button
                      type="button"
                      onClick={() => {
                        toggleFreezeOthers()
                        setCanvasCtxMenu(null)
                      }}
                      className={itemClass}
                    >
                      <span>冻结还原</span>
                    </button>
                  ) : null}
                </>
              )}
            </ContextMenuPositioner>
          </>
        )
      })() : null}

      {selected3d ? (
        <NodeMaterialModal
          key={selected3d.id}
          open={nodeMaterialOpen}
          nodeName={selected3d.name}
          material={selected3d.material ?? createDefaultMaterial()}
          onClose={() => setNodeMaterialOpen(false)}
          onApply={(patch) => updateNodeMaterial(selected3d.id, patch)}
        />
      ) : null}
      <ConvertToIconDialog open={convertToIconOpen} onClose={() => setConvertToIconOpen(false)} />
    </div>
  )
}
