import { Viewport2D } from '@twin-studio/engine-2d'
import { DEFAULT_ICON_CANVAS, type SceneDocument } from '@twin-studio/schema'
import { Layers, Package, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'

import { AppToaster, toast } from '@/components/ToastHost'
import { IconAssetPanel } from '@/components/IconAssetPanel'
import { IconConfigPanel } from '@/components/IconConfigPanel'
import { IconScenePanel } from '@/components/IconScenePanel'
import { TopToolbar } from '@/components/TopToolbar'
import { useTheme } from '@/providers/ThemeProvider'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

type EditorPanel = 'asset' | 'outliner' | 'inspector'
type LeftPanelTab = 'asset' | 'outliner'
type CaptureFn = (options?: { width?: number; height?: number }) => string

export interface IconPanelEditorProps {
  onExit: () => void
  onDropAsset?: (rawPayload: string, pos: { x: number; y: number }) => void
  datasetData?: Record<string, unknown>
}

/** 图标/面板专用设计器（独立于 2D 场景编辑器的工作台，复用 Viewport2D 与组件属性系统） */
export function IconPanelEditor({ onExit, onDropAsset, datasetData = {} }: IconPanelEditorProps) {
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

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const playingAnimId = useResourceStore((s) => s.playingAnimId)
  const saveEditingAssetToBackend = useResourceStore((s) => s.saveEditingAssetToBackend)
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const resourceAssets = useResourceStore((s) => s.assets)
  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const { theme } = useTheme()

  const [panels, setPanels] = useState<Record<EditorPanel, boolean>>({ asset: true, outliner: true, inspector: true })
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('asset')
  const [capture, setCapture] = useState<CaptureFn | null>(null)
  const captureRef = useRef<CaptureFn | null>(null)
  captureRef.current = capture

  const handleCaptureReady = useCallback((fn: CaptureFn) => {
    setCapture(() => fn)
  }, [])

  const embeddedScenes = useMemo(() => {
    const map: Record<string, SceneDocument> = {}
    for (const list of Object.values(scenesByCategory)) {
      for (const scene of list) map[scene.id] = scene
    }
    return map
  }, [scenesByCategory])

  if (!asset) return null

  const iconCanvas = { ...DEFAULT_ICON_CANVAS, ...(asset.iconCanvas ?? {}) }
  const activeAnimations = playingAnimId
    ? asset.animBindings.filter((a) => a.id === playingAnimId)
    : studioMode === 'preview'
      ? asset.animBindings.filter((a) => a.enabled !== false && a.triggerMode === 'auto')
      : []

  const saveAsset = async () => {
    const snapshot = captureRef.current?.() ?? null
    const synced = await saveEditingAssetToBackend(doc, snapshot)
    if (synced) toast.success('保存成功')
    else toast.warning('已保存至本地，后端同步失败')
  }


  const leftVisible = panels.asset || panels.outliner
  const visibleLeftTabs: LeftPanelTab[] = [
    ...(panels.asset ? (['asset'] as const) : []),
    ...(panels.outliner ? (['outliner'] as const) : []),
  ]
  const activeLeftTab: LeftPanelTab = visibleLeftTabs.includes(leftTab) ? leftTab : visibleLeftTabs[0] ?? 'asset'

  const renderLeftPanel = (key: LeftPanelTab): ReactNode => {
    if (key === 'asset') return <IconAssetPanel embedded />
    return <IconScenePanel embedded />
  }

  return (
    <div className="designer-shell flex h-dvh w-screen flex-col overflow-hidden bg-bg text-fg">
      <AppToaster />
      <TopToolbar
        onBackToPlatform={onExit}
        onSaveAsset={saveAsset}
        panels={panels}
        onTogglePanel={(key) => setPanels((prev) => ({ ...prev, [key]: !prev[key] }))}
        previewToolbar={
          studioMode === 'preview' ? (
            <span className="rounded border border-sky-500/40 bg-sky-950/40 px-2 py-0.5 text-[10px] text-sky-300">
              {asset.kind === 'panel' ? '面板预览' : '图标预览'}
            </span>
          ) : undefined
        }
      />
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {leftVisible ? (
          <aside className="flex w-72 shrink-0 flex-col overflow-hidden border-r border-border bg-surface">
            <div className="flex h-9 shrink-0 items-center border-b border-border">
              {visibleLeftTabs.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLeftTab(key)}
                  className={`flex flex-1 items-center justify-center gap-1 border-b-2 px-2 text-[11px] font-medium ${
                    activeLeftTab === key
                      ? 'border-primary bg-surface text-primary'
                      : 'border-transparent text-muted hover:bg-surface-hover hover:text-fg'
                  }`}
                >
                  {key === 'asset' ? <Package className="size-3.5" /> : <Layers className="size-3.5" />}
                  {key === 'asset' ? '素材' : '场景'}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{renderLeftPanel(activeLeftTab)}</div>
          </aside>
        ) : null}
        <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-bg">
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
            theme={theme}
            mode={studioMode}
            maskText={maskText}
            onSelect={setSelectedId}
            onSelectMany={setSelectedIds}
            onUpdateNode={updateNode2D}
            onAlign={alignNodes2D}
            onAutoLayout={autoLayout2D}
            onNodeEvent={triggerNodeEvents}
            onCanvasEvent={triggerCanvas2DEvent}
            onDropAsset={onDropAsset}
            onCaptureReady={handleCaptureReady}
            embeddedScenes={embeddedScenes}
            drawing2DType={drawing2DType}
            onFinishDraw2D={addDrawnNode2D}
            onCreateEdge2D={addEdgeConnection2D}
            onCancelDraw2D={() => setDrawing2DType(null)}
          />
        </main>
        {panels.inspector ? (
          <aside className="flex w-80 shrink-0 flex-col overflow-hidden border-l border-border bg-surface">
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-border px-2 text-[11px] font-medium text-fg">
              <span>{asset.kind === 'panel' ? '面板属性' : '图标属性'}</span>
              <button
                type="button"
                title="隐藏属性面板"
                onClick={() => setPanels((prev) => ({ ...prev, inspector: false }))}
                className="rounded p-0.5 text-muted hover:bg-surface-hover hover:text-fg"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <IconConfigPanel embedded />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  )
}
