import { Viewport2D } from '@twin-studio/engine-2d'
import { Viewport3D, type PerfStats3D } from '@twin-studio/engine-3d'
import { createDefaultMaterial, DEFAULT_ICON_CANVAS, type Vec3 } from '@twin-studio/schema'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  AUTH_EXPIRED_EVENT,
  fetchCurrentUser,
  getAuthToken,
  getStoredAuthUser,
  logoutBackend,
  type AuthUserInfo,
} from '@/api/resource-api'
import type { DatasourceType } from '@/api/datasource-api'
import { getDataset, testDatasetById } from '@/api/dataset-api'
import { AnimationTimeline } from '@/components/AnimationTimeline'
import { AssetVault } from '@/components/AssetVault'
import { type AssetDragPayload, IconAssetPanel } from '@/components/IconAssetPanel'
import { IconConfigPanel } from '@/components/IconConfigPanel'
import { IconScenePanel } from '@/components/IconScenePanel'
import { LoginPage } from '@/components/LoginPage'
import { NodeMaterialModal } from '@/components/NodeMaterialModal'
import { DatasetManager } from '@/components/DatasetManager'
import { DatasourceManager } from '@/components/DatasourceManager'
import { PlatformShell, type PlatformMenuKey } from '@/components/PlatformShell'
import { createDefaultReportSpec, ReportDesigner } from '@/components/ReportDesigner'
import { ResourceHub } from '@/components/ResourceHub'
import { RightInspector } from '@/components/RightInspector'
import { ScenesPage } from '@/components/ScenesPage'
import { AppToaster, toast } from '@/components/ToastHost'
import { TopToolbar } from '@/components/TopToolbar'
import { UserManagementPage } from '@/components/UserManagementPage'
import { WorldOutliner } from '@/components/WorldOutliner'
import { useI18n } from '@/providers/I18nProvider'
import { useTheme } from '@/providers/ThemeProvider'
import { useResourceStore } from '@/store/resource-store'
import { resolveSceneCategory, useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

type FloatingPanelKey = 'asset' | 'outliner' | 'inspector'
type FloatingPanelDock = 'left' | 'right' | 'bottom' | null
interface FloatingPanelLayout {
  x: number
  y: number
  docked: FloatingPanelDock
}
const FLOATING_PANEL_SIZES: Record<FloatingPanelKey, { width: number; height: number }> = {
  asset: { width: 240, height: 560 },
  outliner: { width: 256, height: 430 },
  inspector: { width: 288, height: 560 },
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

  const { t } = useI18n()
  const { theme } = useTheme()
  const [signedIn, setSignedIn] = useState<boolean>(() => Boolean(getAuthToken()))
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(() => getStoredAuthUser())
  const [workspaceView, setWorkspaceView] = useState<'platform' | 'designer'>('platform')
  const [activeMenu, setActiveMenu] = useState<PlatformMenuKey>('dashboard')
  const [datasetFilterSourceId, setDatasetFilterSourceId] = useState('')
  const [datasetCreateSource, setDatasetCreateSource] = useState<{
    id: string
    type: DatasourceType
  } | null>(null)
  const [datasetRuntimeData, setDatasetRuntimeData] = useState<Record<string, unknown>>({})

  const assetOriginRef = useRef<'platform' | 'designer'>('platform')

  const captureRef = useRef<(() => string) | null>(null)
  const cameraQueryRef = useRef<(() => { position: Vec3; target: Vec3 }) | null>(null)
  const [perfStats, setPerfStats] = useState<PerfStats3D>({ fps: 60, drawCalls: 0, triangles: 0 })
  const [canvasCtxMenu, setCanvasCtxMenu] = useState<{
    x: number
    y: number
    nodeId: string | null
    canvasPos?: { x: number; y: number }
  } | null>(null)
  const [panels, setPanels] = useState({ asset: true, outliner: true, inspector: true })
  const [outlinerPos, setOutlinerPos] = useState({ x: 16, y: 16 })
  const [panelLayouts, setPanelLayouts] = useState<Record<FloatingPanelKey, FloatingPanelLayout>>({
    asset: { x: 0, y: 0, docked: 'left' },
    outliner: { x: 16, y: 16, docked: null },
    inspector: { x: 0, y: 0, docked: 'right' },
  })
  const [workspaceSize, setWorkspaceSize] = useState({ width: 0, height: 0 })
  const workspaceRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  const togglePanel = useCallback((key: 'asset' | 'outliner' | 'inspector') => {
    setPanels((p) => ({ ...p, [key]: !p[key] }))
  }, [])

  const handleOutlinerDragStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      const startX = e.clientX
      const startY = e.clientY
      const initX = outlinerPos.x
      const initY = outlinerPos.y
      const onMove = (ev: MouseEvent) => {
        const rect = mainRef.current?.getBoundingClientRect()
        const maxX = rect ? Math.max(16, rect.width - 264) : 900
        const maxY = rect ? Math.max(16, rect.height - 120) : 600
        setOutlinerPos({
          x: Math.max(8, Math.min(maxX, initX + (ev.clientX - startX))),
          y: Math.max(8, Math.min(maxY, initY + (ev.clientY - startY))),
        })
      }
      const onUp = () => {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
      }
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [outlinerPos],
  )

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
    let latestX = Math.min(Math.max(rect.left - wsRect.left, 0), maxX)
    let latestY = Math.min(Math.max(rect.top - wsRect.top, 0), maxY)
    setPanelLayouts((prev) => ({ ...prev, [key]: { x: latestX, y: latestY, docked: null } }))
    const onMove = (ev: MouseEvent) => {
      latestX = Math.min(Math.max(ev.clientX - wsRect.left - offsetX, 0), maxX)
      latestY = Math.min(Math.max(ev.clientY - wsRect.top - offsetY, 0), maxY)
      setPanelLayouts((prev) => ({ ...prev, [key]: { x: latestX, y: latestY, docked: null } }))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      const threshold = 40
      const leftDist = latestX
      const rightDist = wsRect.width - (latestX + size.width)
      const bottomDist = wsRect.height - (latestY + size.height)
      let docked: FloatingPanelDock = null
      // 底部优先：从左右贴边状态向下拖拽时，左右距离始终为 0，
      // 若按最近边判断会一直命中左右吸附，导致无法吸附到底部。
      if (bottomDist <= threshold) {
        docked = 'bottom'
      } else if (leftDist <= threshold) {
        docked = 'left'
      } else if (rightDist <= threshold) {
        docked = 'right'
      }
      setPanelLayouts((prev) => ({ ...prev, [key]: { x: latestX, y: latestY, docked } }))
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  const getFloatingPanelStyle = (key: FloatingPanelKey): React.CSSProperties => {
    const size = FLOATING_PANEL_SIZES[key]
    const layout = panelLayouts[key]
    const maxX = Math.max(0, workspaceSize.width - size.width)
    const maxY = Math.max(0, workspaceSize.height - size.height)
    if (layout.docked === 'left') {
      return { left: 0, top: 0, bottom: 0, width: size.width }
    }
    if (layout.docked === 'right') {
      return { right: 0, top: 0, bottom: 0, width: size.width }
    }
    if (layout.docked === 'bottom') {
      return {
        left: workspaceSize.width > 0 ? Math.min(Math.max(layout.x, 0), maxX) : layout.x,
        bottom: 0,
        width: size.width,
        height: size.height,
      }
    }
    return {
      left: workspaceSize.width > 0 ? Math.min(Math.max(layout.x, 0), maxX) : layout.x,
      top: workspaceSize.height > 0 ? Math.min(Math.max(layout.y, 0), maxY) : layout.y,
      width: size.width,
      height: size.height,
    }
  }

  const doc = useStudioStore((s) => s.document)
  const studioMode = useStudioStore((s) => s.studioMode)
  const boundDatasetIds = useMemo(() => {
    if (studioMode !== 'preview') return []
    const ids = new Set<string>()
    for (const node of doc.nodes2d ?? []) {
      for (const binding of node.bindings ?? []) {
        if (binding.sourceType !== 'dataset' || !binding.datasetConfig) continue
        for (const item of binding.datasetConfig.items) {
          if (item.datasetId) ids.add(item.datasetId)
        }
      }
      if (node.chartData?.sourceMode === 'datasource' && node.chartData.bindingSlot?.datasetConfig) {
        for (const item of node.chartData.bindingSlot.datasetConfig.items) {
          if (item.datasetId) ids.add(item.datasetId)
        }
      }
    }
    return Array.from(ids).sort()
  }, [doc.nodes2d, studioMode])
  const boundDatasetKey = boundDatasetIds.join(',')

  useEffect(() => {
    if (studioMode !== 'preview' || boundDatasetIds.length === 0) {
      setDatasetRuntimeData((prev) => (Object.keys(prev).length > 0 ? {} : prev))
      return
    }
    let cancelled = false
    const timers: number[] = []
    const loadOne = async (id: string) => {
      try {
        const res = await testDatasetById(id)
        if (!cancelled && res.ok) {
          setDatasetRuntimeData((prev) => ({ ...prev, [id]: res.data }))
        }
      } catch {
        // 预览态拉取失败时保留上一次的值
      }
    }
    const start = async () => {
      const metas = await Promise.all(
        boundDatasetIds.map(async (id) => {
          try {
            const dataset = await getDataset(id)
            return { id, interval: dataset.refreshIntervalMs ?? 1000 }
          } catch {
            return { id, interval: 1000 }
          }
        }),
      )
      if (cancelled) return
      setDatasetRuntimeData({})
      for (const meta of metas) {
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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioMode, boundDatasetKey])

  const selectedId = useStudioStore((s) => s.selectedId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const copiedStyle = useStudioStore((s) => s.copiedStyle)
  const copiedNodeId = useStudioStore((s) => s.copiedNodeId)
  const copiedNodes2d = useStudioStore((s) => s.copiedNodes2d)
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt)
  const transformMode = useStudioStore((s) => s.transformMode)
  const transformSpace = useStudioStore((s) => s.transformSpace)
  const snapEnabled = useStudioStore((s) => s.snapEnabled)
  const roamActive = useStudioStore((s) => s.roamActive)
  const measureActive = useStudioStore((s) => s.measureActive)
  const measurePoints = useStudioStore((s) => s.measurePoints)
  const activeBookmark = useStudioStore((s) => s.activeBookmark)
  const nodeMaterialOpen = useStudioStore((s) => s.nodeMaterialOpen)
  const animationPlaying = useStudioStore((s) => s.animationPlaying)
  const animationTime = useStudioStore((s) => s.animationTime)
  const triggerNodeEvents = useStudioStore((s) => s.triggerNodeEvents)

  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const setSelectedIds = useStudioStore((s) => s.setSelectedIds)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const ungroupSelected = useStudioStore((s) => s.ungroupSelected)
  const copySelectedNode = useStudioStore((s) => s.copySelectedNode)
  const pasteCopiedNode = useStudioStore((s) => s.pasteCopiedNode)
  const focusSelectedNode = useStudioStore((s) => s.focusSelectedNode)
  const reorderNode2D = useStudioStore((s) => s.reorderNode2D)
  const copyStyle = useStudioStore((s) => s.copyStyle)
  const pasteStyle = useStudioStore((s) => s.pasteStyle)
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
  const beginAssetDesign = useResourceStore((s) => s.beginAssetDesign)
  const finishAssetDesign = useResourceStore((s) => s.finishAssetDesign)
  const saveEditingAssetToBackend = useResourceStore((s) => s.saveEditingAssetToBackend)
  const setHubOpen = useResourceStore((s) => s.setHubOpen)
  const hydrateAssetBlobs = useResourceStore((s) => s.hydrateAssetBlobs)
  const resourceAssets = useResourceStore((s) => s.assets)
  const loadAssetForDesign = useResourceStore((s) => s.loadAssetForDesign)
  const editingAsset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const activeLibrary = useResourceStore((s) => s.activeLibrary)
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const playingAnimId = useResourceStore((s) => s.playingAnimId)
  const saveSceneToCatalog = useSceneListStore((s) => s.saveScene)
  const isIconDesign = editingAsset?.kind === 'symbol' || editingAsset?.kind === 'panel'
  const iconCanvas = { ...DEFAULT_ICON_CANVAS, ...(editingAsset?.iconCanvas ?? {}) }
  const activeIconAnimations =
    isIconDesign && editingAsset
      ? playingAnimId
        ? editingAsset.animBindings.filter((a) => a.id === playingAnimId)
        : studioMode === 'preview'
          ? editingAsset.animBindings.filter((a) => a.enabled !== false && a.triggerMode === 'auto')
          : []
      : undefined

  const hydratedResourceIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    void hydrateAssetBlobs()
  }, [hydrateAssetBlobs])

  useEffect(() => {
    if (doc.mode !== '2d') return
    const missingIds = new Set<string>()
    for (const n of doc.nodes2d) {
      if (n.type !== 'resource-instance' || !n.resourceAssetId) continue
      if (hydratedResourceIdsRef.current.has(n.resourceAssetId)) continue
      const found = resourceAssets.find((a) => a.id === n.resourceAssetId)
      if (!found || found.nodes2d.length === 0) {
        missingIds.add(n.resourceAssetId)
      }
    }
    if (missingIds.size === 0) return
    missingIds.forEach((id) => {
      hydratedResourceIdsRef.current.add(id)
      void loadAssetForDesign(id)
    })
  }, [doc.mode, doc.nodes2d, resourceAssets, loadAssetForDesign])

  const selected3d = doc.nodes3d.find((n) => n.id === selectedId)

  const handleCaptureReady = useCallback((fn: () => string) => {
    captureRef.current = fn
  }, [])

  const handleCameraQueryReady = useCallback((fn: () => { position: Vec3; target: Vec3 }) => {
    cameraQueryRef.current = fn
  }, [])

  const handleSnapshot = useCallback(() => {
    const dataUrl = captureRef.current?.()
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `${doc.id}-thumb.png`
    a.click()
  }, [doc.id])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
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
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a' && doc.mode === '2d' && studioMode === 'edit') {
        event.preventDefault()
        const allIds = doc.nodes2d.filter((n) => n.visible && n.selectable !== false && n.type !== 'edge2d').map((n) => n.id)
        setSelectedIds(allIds)
        return
      }
      if (studioMode !== 'edit') return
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
  ])

  useEffect(() => {
    const onExpired = () => {
      setSignedIn(false)
      setAuthUser(null)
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
                const designDoc = beginAssetDesign(asset.id, doc)
                if (designDoc) {
                  replaceDocument(designDoc)
                  setWorkspaceView('designer')
                  toast.info(`进入「${asset.name}」设计模式`)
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
          ) : activeMenu === 'users' ? (
            <UserManagementPage />
          ) : (
            <ScenesPage
              category={activeMenu}
              onDesignScene={(scene) => {
                replaceDocument(structuredClone(scene))
                setWorkspaceView('designer')
              }}
            />
          )}
        </PlatformShell>
      </>
    )
  }

  return (
    <div className="designer-shell flex h-dvh w-screen flex-col overflow-hidden bg-bg text-fg">
      <AppToaster />
      <TopToolbar
        onSnapshot={handleSnapshot}
        onBackToPlatform={() => {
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
          saveSceneToCatalog(snapshot ? { ...doc, thumbnailUrl: snapshot } : doc)
          setActiveMenu(resolveSceneCategory(doc))
          setWorkspaceView('platform')
        }}
        onSaveScene={() => {
          const snapshot = captureRef.current?.() ?? undefined
          const nextDoc = snapshot ? { ...doc, thumbnailUrl: snapshot } : doc
          useStudioStore.getState().saveDraftNow(true)
          saveSceneToCatalog(nextDoc)
          toast.success('保存成功')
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
      />
      <ResourceHub
        onDesignAsset={(asset) => {
          assetOriginRef.current = 'designer'
          const designDoc = beginAssetDesign(asset.id, doc)
          if (designDoc) {
            replaceDocument(designDoc)
            toast.info(`进入「${asset.name}」设计模式`)
          }
        }}
        onInsertAsset={(asset) => {
          instantiateResourceAsset(asset)
          setHubOpen(false)
        }}
      />
      <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        {studioMode === 'edit' && doc.mode !== 'report' && panels.asset && isIconDesign ? (
          <IconAssetPanel onClose={() => togglePanel('asset')} />
        ) : null}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main ref={mainRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            {doc.mode === '3d' ? (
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
                  roamPath={doc.roamPath}
                  activeBookmark={activeBookmark}
                  measureActive={measureActive}
                  measurePoints={measurePoints}
                  onMeasurePoint={addMeasurePoint}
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
              </>
            ) : doc.mode === '2d' ? (
              <Viewport2D
                nodes={doc.nodes2d}
                selectedId={selectedId}
                selectedIds={selectedIds}
                layers={doc.layers}
                customSymbols={doc.customSymbols}
                resourceAssets={resourceAssets}
                backgroundColor={isIconDesign ? iconCanvas.backgroundColor : doc.canvas2d?.backgroundColor}
                gridVisible={isIconDesign ? iconCanvas.showGrid : (doc.canvas2d?.showGrid ?? true)}
                gridSize={isIconDesign ? iconCanvas.gridSize : (doc.canvas2d?.gridSize ?? 28)}
                iconCanvas={
                  isIconDesign
                    ? iconCanvas
                    : doc.canvas2d
                      ? {
                          ...DEFAULT_ICON_CANVAS,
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
                sceneProperties={isIconDesign && editingAsset ? editingAsset.dataBindings : []}
                datasetData={datasetRuntimeData}
                theme={theme}
                mode={studioMode}
                onSelect={setSelectedId}
                onSelectMany={setSelectedIds}
                onUpdateNode={updateNode2D}
                onAlign={alignNodes2D}
                onAutoLayout={autoLayout2D}
                onNodeEvent={triggerNodeEvents}
                onNodeContextMenu={(nodeId, x, y) => {
                  if (!selectedIds.includes(nodeId)) setSelectedId(nodeId)
                  setCanvasCtxMenu({ nodeId, x, y })
                }}
                onCanvasContextMenu={(x, y, canvasPos) => {
                  setCanvasCtxMenu({ nodeId: null, x, y, canvasPos })
                }}
                onDropAsset={handleDropAsset2D}
                onCaptureReady={handleCaptureReady}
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
            {/* 浮动可拖拽空间大纲面板（图标设计器内置于画布） */}
            {studioMode === 'edit' && doc.mode !== 'report' && panels.outliner && isIconDesign ? (
              <div
                style={{ left: outlinerPos.x, top: outlinerPos.y }}
                className="absolute z-30 flex h-[430px] w-64 flex-col overflow-hidden rounded-xl border border-slate-700/90 shadow-2xl backdrop-blur-md"
              >
                <IconScenePanel
                  onClose={() => togglePanel('outliner')}
                  onDragHeaderMouseDown={handleOutlinerDragStart}
                />
              </div>
            ) : null}
          </main>
          <AnimationTimeline />
        </div>
        {studioMode === 'edit' && doc.mode !== 'report' && panels.inspector && isIconDesign ? (
          <IconConfigPanel onClose={() => togglePanel('inspector')} />
        ) : null}
        {studioMode === 'edit' && doc.mode !== 'report' && !isIconDesign ? (
          <>
            {panels.asset ? (
              <div
                data-floating-panel
                style={getFloatingPanelStyle('asset')}
                className="absolute z-40 flex flex-col overflow-hidden rounded-xl border border-slate-700/90 shadow-2xl backdrop-blur-md"
              >
                <AssetVault
                  onClose={() => togglePanel('asset')}
                  onDragHeaderMouseDown={(e) => handleFloatingPanelDragStart('asset', e)}
                />
              </div>
            ) : null}
            {panels.outliner ? (
              <div
                data-floating-panel
                style={getFloatingPanelStyle('outliner')}
                className="absolute z-40 flex flex-col overflow-hidden rounded-xl border border-slate-700/90 shadow-2xl backdrop-blur-md"
              >
                <WorldOutliner
                  onGetLiveCamera={() => cameraQueryRef.current?.() ?? null}
                  onClose={() => togglePanel('outliner')}
                  onDragHeaderMouseDown={(e) => handleFloatingPanelDragStart('outliner', e)}
                />
              </div>
            ) : null}
            {panels.inspector ? (
              <div
                data-floating-panel
                style={getFloatingPanelStyle('inspector')}
                className="absolute z-40 flex flex-col overflow-hidden rounded-xl border border-slate-700/90 shadow-2xl backdrop-blur-md"
              >
                <RightInspector
                  onGetLiveCamera={() => cameraQueryRef.current?.() ?? null}
                  onClose={() => togglePanel('inspector')}
                  onDragHeaderMouseDown={(e) => handleFloatingPanelDragStart('inspector', e)}
                />
              </div>
            ) : null}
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
            <div
              style={{ left: canvasCtxMenu.x, top: canvasCtxMenu.y }}
              className="fixed z-50 w-44 rounded-lg border border-slate-700 bg-slate-900 py-1 text-xs text-slate-200 shadow-2xl"
            >
              {ctxNode ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      copySelectedNode()
                      setCanvasCtxMenu(null)
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800"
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
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
                  >
                    <span>粘贴</span>
                    <span className="text-[10px] text-slate-500">Ctrl+V</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    disabled={!canGroup}
                    onClick={() => {
                      groupSelected()
                      setCanvasCtxMenu(null)
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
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
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
                  >
                    <span>解组合</span>
                    <span className="text-[10px] text-slate-500">Ctrl+Shift+G</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      reorderNode2D(ctxNode.id, 'front')
                      setCanvasCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    置于顶层
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reorderNode2D(ctxNode.id, 'back')
                      setCanvasCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    置于底层
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      copyStyle(ctxNode.id)
                      setCanvasCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    复制样式
                  </button>
                  <button
                    type="button"
                    disabled={!copiedStyle}
                    onClick={() => {
                      pasteStyle(ctxNode.id)
                      setCanvasCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
                  >
                    粘贴样式
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextLocked = !ctxNode.locked
                      activeIds.forEach((id) => updateNode2D(id, { locked: nextLocked }))
                      setCanvasCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    {ctxNode.locked ? '解锁节点' : '锁定节点'}
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      activeIds.forEach((id) => deleteNode2D(id))
                      setCanvasCtxMenu(null)
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-red-400 hover:bg-slate-800"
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
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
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
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    <span>全选节点</span>
                    <span className="text-[10px] text-slate-500">Ctrl+A</span>
                  </button>
                </>
              )}
            </div>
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
    </div>
  )
}
