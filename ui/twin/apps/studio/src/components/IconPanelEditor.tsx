import { isDataDrivenNodeAnimation, Viewport2D } from '@twin-studio/engine-2d'
import {
  DEFAULT_ICON_CANVAS,
  getDefaultResourceStateValue,
  getResourceStateValue,
  type SceneDocument,
} from '@twin-studio/schema'
import { Layers, Package, PanelLeft, PanelRight, SlidersHorizontal, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'

import { AIAssistantDrawer } from '@/components/AIAssistantDrawer'
import { HueSaturationDialog } from '@/components/HueSaturationDialog'
import { IconAssetPanel } from '@/components/IconAssetPanel'
import { IconCanvasContextMenu, type IconCanvasContextMenuState } from '@/components/IconCanvasContextMenu'
import { IconConfigPanel } from '@/components/IconConfigPanel'
import { IconScenePanel } from '@/components/IconScenePanel'
import { getPreviewResolution, PreviewStageFrame, PreviewToolbar } from '@/components/PreviewControls'
import { AppToaster, toast } from '@/components/ToastHost'
import { TopToolbar } from '@/components/TopToolbar'
import { useI18n } from '@/providers/I18nProvider'
import { useTheme } from '@/providers/ThemeProvider'
import { useResourceStore } from '@/store/resource-store'
import { collectSceneReferenceIds, useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

type EditorPanel = 'asset' | 'outliner' | 'inspector'
interface FloatingPanelLayout {
  x: number
  y: number
}
type CaptureFn = (options?: { width?: number; height?: number }) => string

const PANEL_KEYS: EditorPanel[] = ['asset', 'outliner', 'inspector']
const DOCKED_PANEL_WIDTH = 288
const FLOATING_PANEL_SIZES: Record<EditorPanel, { width: number; height: number }> = {
  asset: { width: 240, height: 560 },
  outliner: { width: 256, height: 430 },
  inspector: { width: 288, height: 560 },
}
const PANEL_LABELS: Record<EditorPanel, { zh: string; en: string }> = {
  asset: { zh: '素材', en: 'Assets' },
  outliner: { zh: '场景', en: 'Scene' },
  inspector: { zh: '属性', en: 'Properties' },
}

export interface IconPanelEditorProps {
  onExit: () => void
  onDropAsset?: (rawPayload: string, pos: { x: number; y: number }) => void
  datasetData?: Record<string, unknown>
  assistantOpen?: boolean
  onOpenAssistant?: () => void
  onCloseAssistant?: () => void
}

/** 图标/面板专用设计器（独立于 2D 场景编辑器的工作台，复用 Viewport2D 与组件属性系统） */
export function IconPanelEditor({
  onExit,
  onDropAsset,
  datasetData = {},
  assistantOpen = false,
  onOpenAssistant,
  onCloseAssistant,
}: IconPanelEditorProps) {
  const doc = useStudioStore((s) => s.document)
  const studioMode = useStudioStore((s) => s.studioMode)
  const selectedId = useStudioStore((s) => s.selectedId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const maskText = useStudioStore((s) => s.maskText)
  const previewingNodeAnim = useStudioStore((s) => s.previewingNodeAnim)
  const runtimeNodeAnims = useStudioStore((s) => s.runtimeNodeAnims)
  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const setSelectedIds = useStudioStore((s) => s.setSelectedIds)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)
  const alignNodes2D = useStudioStore((s) => s.alignNodes2D)
  const autoLayout2D = useStudioStore((s) => s.autoLayout2D)
  const triggerNodeEvents = useStudioStore((s) => s.triggerNodeEvents)
  const triggerCanvas2DEvent = useStudioStore((s) => s.triggerCanvas2DEvent)
  const drawing2DType = useStudioStore((s) => s.drawing2DType)
  const setDrawing2DType = useStudioStore((s) => s.setDrawing2DType)
  const addDrawnNode2D = useStudioStore((s) => s.addDrawnNode2D)
  const addEdgeConnection2D = useStudioStore((s) => s.addEdgeConnection2D)
  const adjustNodesColors2D = useStudioStore((s) => s.adjustNodesColors2D)
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt)
  const runtimeDialog = useStudioStore((s) => s.runtimeDialog)
  const closeRuntimeDialog = useStudioStore((s) => s.closeRuntimeDialog)
  const runtimePanels2D = useStudioStore((s) => s.runtimePanels2D)
  const closeRuntimePanel2D = useStudioStore((s) => s.closeRuntimePanel2D)

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const setActiveIconState = useResourceStore((s) => s.setActiveIconState)
  const playingAnimId = useResourceStore((s) => s.playingAnimId)
  const saveEditingAssetToBackend = useResourceStore((s) => s.saveEditingAssetToBackend)
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const resourceAssets = useResourceStore((s) => s.assets)
  const sceneDetails = useSceneListStore((s) => s.sceneDetails)
  const sceneDetailErrors = useSceneListStore((s) => s.sceneDetailErrors)
  const loadSceneDetail = useSceneListStore((s) => s.loadSceneDetail)
  const loadSceneDetails = useSceneListStore((s) => s.loadSceneDetails)
  const { locale } = useI18n()
  const { theme } = useTheme()

  const [panels, setPanels] = useState<Record<EditorPanel, boolean>>({ asset: true, outliner: true, inspector: true })
  const [dockedTabs, setDockedTabs] = useState<EditorPanel[]>(['asset', 'outliner'])
  const [rightDockedTabs, setRightDockedTabs] = useState<EditorPanel[]>(['inspector'])
  const [activeDockTab, setActiveDockTab] = useState<EditorPanel>('asset')
  const [activeRightDockTab, setActiveRightDockTab] = useState<EditorPanel>('inspector')
  const [floatingOrder, setFloatingOrder] = useState<EditorPanel[]>([])
  const [dockDragHint, setDockDragHint] = useState<'left' | 'right' | null>(null)
  const [panelLayouts, setPanelLayouts] = useState<Record<EditorPanel, FloatingPanelLayout>>({
    asset: { x: 0, y: 0 },
    outliner: { x: 16, y: 16 },
    inspector: { x: 0, y: 0 },
  })
  const [workspaceSize, setWorkspaceSize] = useState({ width: 0, height: 0 })
  const workspaceRef = useRef<HTMLDivElement>(null)
  const [contextMenu, setContextMenu] = useState<IconCanvasContextMenuState | null>(null)
  const [hueTargetIds, setHueTargetIds] = useState<string[] | null>(null)
  const [capture, setCapture] = useState<CaptureFn | null>(null)
  const captureRef = useRef<CaptureFn | null>(null)
  captureRef.current = capture
  const previewAreaRef = useRef<HTMLElement | null>(null)
  const [previewResolution, setPreviewResolution] = useState('fit')
  const [previewFullscreen, setPreviewFullscreen] = useState(false)
  const [previewScale, setPreviewScale] = useState(1)
  const [showPreviewDebug, setShowPreviewDebug] = useState(false)
  const [previewMaskText, setPreviewMaskText] = useState(false)
  const [previewDataOpen, setPreviewDataOpen] = useState(false)

  const handleCaptureReady = useCallback((fn: CaptureFn) => {
    setCapture(() => fn)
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
    const onChange = () => setPreviewFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    if (studioMode === 'preview') return
    setPreviewMaskText(false)
    setPreviewDataOpen(false)
    setShowPreviewDebug(false)
  }, [studioMode])

  useEffect(() => {
    if (!asset) return
    if (asset.states.length === 0) {
      if (activeIconState !== null) setActiveIconState(null)
      return
    }
    const valid = asset.states.some((state) => getResourceStateValue(state) === activeIconState)
    if (!valid) setActiveIconState(getDefaultResourceStateValue(asset) ?? null)
  }, [asset, activeIconState, setActiveIconState])

  const embeddedScenes = useMemo(() => {
    const map: Record<string, SceneDocument> = {}
    for (const scene of Object.values(sceneDetails)) map[scene.id] = scene
    return map
  }, [sceneDetails])

  const referencedSceneIds = useMemo(() => {
    const ids = new Set<string>()
    collectSceneReferenceIds(doc.nodes2d, ids)
    collectSceneReferenceIds(doc.canvas2d, ids)
    collectSceneReferenceIds(doc.connections, ids)
    for (const detail of Object.values(sceneDetails)) collectSceneReferenceIds(detail, ids)
    return [...ids]
  }, [doc.nodes2d, doc.canvas2d, doc.connections, sceneDetails])

  useEffect(() => {
    if (referencedSceneIds.length === 0) return
    void loadSceneDetails(referencedSceneIds)
  }, [referencedSceneIds, loadSceneDetails])

  useEffect(() => {
    if (!runtimeDialog?.open || !runtimeDialog.sceneId) return
    void loadSceneDetail(runtimeDialog.sceneId).catch(() => undefined)
  }, [runtimeDialog?.open, runtimeDialog?.sceneId, loadSceneDetail])

  useEffect(() => {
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
  }, [asset])

  if (!asset) return null

  const assistantSessionScope = `${asset.kind === 'panel' ? 'panel' : 'icon'}:${asset.id}`
  const iconCanvas = { ...DEFAULT_ICON_CANVAS, ...(asset.iconCanvas ?? {}) }
  const activeAnimations = (() => {
    if (studioMode === 'preview') {
      return asset.animBindings.filter(
        (a) =>
          a.enabled !== false &&
          (a.triggerMode === 'auto' || isDataDrivenNodeAnimation(a)),
      )
    }
    if (playingAnimId) {
      return asset.animBindings.filter((a) => a.id === playingAnimId)
    }
    return []
  })()

  const saveAsset = async () => {
    const snapshot = captureRef.current?.() ?? null
    const synced = await saveEditingAssetToBackend(doc, snapshot)
    if (synced) toast.success('保存成功')
    else toast.warning('已保存至本地，后端同步失败')
  }


  const isPreview = studioMode === 'preview'
  const panelLabel = (key: EditorPanel) => (locale === 'en-US' ? PANEL_LABELS[key].en : PANEL_LABELS[key].zh)
  const renderPanelIcon = (key: EditorPanel) => {
    if (key === 'asset') return <Package className="size-3.5 shrink-0" />
    if (key === 'outliner') return <Layers className="size-3.5 shrink-0" />
    return <SlidersHorizontal className="size-3.5 shrink-0" />
  }
  const renderPanelContent = (key: EditorPanel): ReactNode => {
    if (key === 'asset') return <IconAssetPanel embedded />
    if (key === 'outliner') return <IconScenePanel embedded />
    return <IconConfigPanel embedded />
  }

  const togglePanel = (key: EditorPanel) => {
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
  }

  const dockPanel = (key: EditorPanel, side: 'left' | 'right') => {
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
  }

  const detectDockDropSide = (clientX: number, clientY: number): 'left' | 'right' | null => {
    const workspaceEl = workspaceRef.current
    if (!workspaceEl) return null
    const rect = workspaceEl.getBoundingClientRect()
    if (clientY < rect.top || clientY > rect.bottom) return null
    const x = clientX - rect.left
    if (x <= DOCKED_PANEL_WIDTH + 24) return 'left'
    if (x >= rect.width - DOCKED_PANEL_WIDTH - 24) return 'right'
    return null
  }

  const bringPanelToFront = (key: EditorPanel) => {
    setFloatingOrder((prev) => (prev[prev.length - 1] === key ? prev : [...prev.filter((k) => k !== key), key]))
  }

  const handleDockTabMouseDown = (key: EditorPanel, side: 'left' | 'right', e: ReactMouseEvent) => {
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
  }

  const handleFloatingPanelDragStart = (key: EditorPanel, e: ReactMouseEvent) => {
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
  }

  const getFloatingPanelStyle = (key: EditorPanel): React.CSSProperties => {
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

  const renderDockPanel = (
    side: 'left' | 'right',
    tabs: EditorPanel[],
    active: EditorPanel | undefined,
    onActivate: (key: EditorPanel) => void,
  ) => {
    if (!active) return null
    return (
      <aside
        style={{ width: DOCKED_PANEL_WIDTH }}
        className={`relative z-40 flex shrink-0 flex-col overflow-hidden bg-surface ${
          side === 'left' ? 'border-r border-border' : 'border-l border-border'
        }`}
      >
        <div className="flex h-9 shrink-0 items-stretch border-b border-border bg-surface-2 select-none">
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
                    ? 'border-primary bg-surface text-primary'
                    : 'border-transparent text-muted hover:bg-surface hover:text-fg'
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

  return (
    <div className="designer-shell flex h-dvh w-screen flex-col overflow-hidden bg-bg text-fg">
      <AppToaster />
      <TopToolbar
        onBackToPlatform={onExit}
        onSaveAsset={saveAsset}
        panels={panels}
        onOpenAssistant={!isPreview ? onOpenAssistant : undefined}
        onTogglePanel={togglePanel}
        previewToolbar={
          isPreview ? (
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
              maskText={previewMaskText}
              onToggleMaskText={() => setPreviewMaskText((v) => !v)}
              dataOpen={previewDataOpen}
              onToggleData={() => setPreviewDataOpen((v) => !v)}
            />
          ) : undefined
        }
      />
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <div ref={workspaceRef} className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
          {!isPreview ? (
            <>
              {dockDragHint ? (
                <div
                  style={{ width: DOCKED_PANEL_WIDTH }}
                  className={`pointer-events-none absolute top-0 bottom-0 z-[45] flex justify-center border-2 border-primary/80 bg-primary/15 px-2 pt-2.5 text-[11px] font-medium text-primary ${
                    dockDragHint === 'left' ? 'left-0 rounded-r-lg border-l-0' : 'right-0 rounded-l-lg border-r-0'
                  }`}
                >
                  {locale === 'en-US' ? 'Drop to merge' : '松开合并到面板'}
                </div>
              ) : null}
              {renderDockPanel('left', visibleDockedTabs, activeDocking, setActiveDockTab)}
            </>
          ) : null}
          <main ref={previewAreaRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-bg">
          <PreviewStageFrame
            enabled={isPreview}
            resolution={getPreviewResolution(previewResolution)}
            onScaleChange={setPreviewScale}
          >
            <Viewport2D
              nodes={doc.nodes2d}
              selectedId={selectedId}
              selectedIds={selectedIds}
              layers={doc.layers}
              customSymbols={doc.customSymbols}
              resourceAssets={resourceAssets}
              backgroundColor={iconCanvas.backgroundColor}
              gridVisible={iconCanvas.showGrid}
              gridSize={iconCanvas.gridSize}
              iconCanvas={iconCanvas}
              artboardSize={{ width: asset.width, height: asset.height }}
              onUpdateIconCanvas={(patch) => updateAsset(asset.id, { iconCanvas: { ...iconCanvas, ...patch } })}
              activeState={activeIconState}
              activeAnimations={activeAnimations}
              previewingNodeAnim={previewingNodeAnim}
              runtimeNodeAnims={runtimeNodeAnims}
              sceneProperties={asset.dataBindings}
              datasetData={datasetData}
              runtimePanels={runtimePanels2D}
              onCloseRuntimePanel={closeRuntimePanel2D}
              theme={theme}
              mode={studioMode}
              maskText={isPreview ? previewMaskText : maskText}
              onSelect={setSelectedId}
              onSelectMany={setSelectedIds}
              onUpdateNode={updateNode2D}
              onAlign={alignNodes2D}
              onAutoLayout={autoLayout2D}
              onNodeEvent={triggerNodeEvents}
              onCanvasEvent={triggerCanvas2DEvent}
              onNodeContextMenu={(nodeId, x, y) => {
                if (!selectedIds.includes(nodeId)) setSelectedId(nodeId)
                setContextMenu({ nodeId, x, y })
              }}
              onCanvasContextMenu={(x, y, canvasPos) => {
                setContextMenu({ nodeId: null, x, y, canvasPos })
              }}
              onDropAsset={onDropAsset}
              onCaptureReady={handleCaptureReady}
              embeddedScenes={embeddedScenes}
              drawing2DType={drawing2DType}
              onFinishDraw2D={addDrawnNode2D}
              onCreateEdge2D={addEdgeConnection2D}
              onCancelDraw2D={() => setDrawing2DType(null)}
            />
          </PreviewStageFrame>
          {isPreview && showPreviewDebug ? (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 space-y-0.5 rounded-lg border border-slate-700/70 bg-slate-950/85 px-3 py-2 font-mono text-[10px] leading-4 text-slate-200 shadow-xl backdrop-blur">
              <div>
                {locale === 'en-US' ? 'View' : '视图'}: 2d
                {' · '}
                {locale === 'en-US' ? 'Resolution' : '分辨率'}:{' '}
                {(() => {
                  const res = getPreviewResolution(previewResolution)
                  return res ? `${res.width} × ${res.height}` : locale === 'en-US' ? 'Fit' : '满屏/自适应'
                })()}
              </div>
              <div>
                {locale === 'en-US' ? 'Scale' : '缩放'}: {Math.round(previewScale * 100)}% ·{' '}
                {locale === 'en-US' ? 'Nodes' : '节点'}: {doc.nodes2d.length}
              </div>
            </div>
          ) : null}
          {isPreview && previewDataOpen ? (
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
                {Object.keys(datasetData).length === 0 ? (
                  <div className="py-4 text-center text-[10px] text-slate-500">
                    {locale === 'en-US' ? 'No bound runtime data' : '暂无绑定实时数据'}
                  </div>
                ) : (
                  Object.entries(datasetData).map(([id, data]) => (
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
          {isPreview && runtimeDialog?.open ? (() => {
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
                        datasetData={datasetData}
                        theme={theme}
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
                        datasetData={datasetData}
                        theme={theme}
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
          {!isPreview ? (
            <>
              {renderDockPanel('right', visibleRightDockedTabs, activeRightDocking, setActiveRightDockTab)}
              {floatingTabs.map((key) => (
                <div
                  key={key}
                  data-floating-panel
                  style={getFloatingPanelStyle(key)}
                  onMouseDownCapture={() => bringPanelToFront(key)}
                  className="absolute flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl"
                >
                  <div
                    onMouseDown={(e) => handleFloatingPanelDragStart(key, e)}
                    className="flex h-9 shrink-0 cursor-move items-center justify-between gap-1.5 border-b border-border bg-surface-2 px-3 text-xs font-medium text-fg select-none"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="text-primary">{renderPanelIcon(key)}</span>
                      <span className="truncate">{panelLabel(key)}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        title={locale === 'en-US' ? 'Dock to left panel' : '吸附到左侧面板'}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => dockPanel(key, 'left')}
                        className="rounded p-0.5 text-muted hover:bg-surface hover:text-primary"
                      >
                        <PanelLeft className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title={locale === 'en-US' ? 'Dock to right panel' : '吸附到右侧面板'}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => dockPanel(key, 'right')}
                        className="rounded p-0.5 text-muted hover:bg-surface hover:text-primary"
                      >
                        <PanelRight className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title={locale === 'en-US' ? `Close ${panelLabel(key)}` : `关闭${panelLabel(key)}`}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => togglePanel(key)}
                        className="rounded p-0.5 text-muted hover:bg-surface hover:text-fg"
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
        {!isPreview && onOpenAssistant ? (
          <AIAssistantDrawer
            key={assistantSessionScope}
            sessionScope={assistantSessionScope}
            inline
            open={assistantOpen}
            onClose={() => onCloseAssistant?.()}
          />
        ) : null}
      </div>
      {isPreview ? (
        <footer className="flex h-6 shrink-0 items-center justify-between border-t border-slate-800 bg-slate-900 px-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-3 tabular-nums">
            <span>2D 节点: {doc.nodes2d.length}</span>
            <span>已选: {selectedIds.length}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-slate-500 md:inline">
              W/E/R 变换 · F 聚焦 · Ctrl+C/V 复制粘贴 · Ctrl/Shift+点击多选 · Ctrl+G 组合
            </span>
            <span className="text-sky-400">{lastSavedAt ? `草稿已自动保存 ${lastSavedAt}` : '自动保存已就绪'}</span>
          </div>
        </footer>
      ) : null}
      {contextMenu ? (
        <IconCanvasContextMenu
          menu={contextMenu}
          onClose={() => setContextMenu(null)}
          onOpenHueSaturation={(ids) => setHueTargetIds(ids)}
        />
      ) : null}
      {hueTargetIds ? (
        <HueSaturationDialog
          key={hueTargetIds.join(',')}
          nodeCount={hueTargetIds.length}
          onClose={() => setHueTargetIds(null)}
          onApply={(adjustment) => adjustNodesColors2D(hueTargetIds, adjustment)}
        />
      ) : null}
    </div>
  )
}
