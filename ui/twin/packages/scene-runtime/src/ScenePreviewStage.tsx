import {
  Viewport2D,
  type PreviewingNodeAnimation,
  type RuntimeNodeAnimPlayState,
  type RuntimePanel2DState,
} from '@twin-studio/engine-2d'
import {
  Viewport3D,
  type PerfStats3D,
  type TransformSpace,
  type TransformToolMode,
} from '@twin-studio/engine-3d'
import {
  DEFAULT_ICON_CANVAS,
  type CameraBookmark,
  type Canvas2DSceneEventKey,
  type Node2D,
  type NodeEventTrigger,
  type ResourceAsset,
  type SceneDocument,
  type Transform3D,
  type Vec3,
} from '@twin-studio/schema'
import { X } from 'lucide-react'
import { useEffect } from 'react'

import type { RuntimeDialogState } from './canvas2d-event-runtime'

export type StageCaptureFn = (options?: { width?: number; height?: number }) => string

export interface ScenePreviewStageProps {
  document: SceneDocument
  nodes2d?: Node2D[]
  selectedId: string | null
  selectedIds: string[]
  resourceAssets: ResourceAsset[]
  embeddedScenes: Record<string, SceneDocument>
  sceneDetailErrors?: Record<string, string>
  datasetData: Record<string, unknown>
  optimisticNodePatches?: Record<string, Partial<Node2D>>
  runtimePanels2D?: RuntimePanel2DState[]
  onCloseRuntimePanel2D?: (panelId?: string, autoCloseOnly?: boolean) => void
  runtimeDialog?: RuntimeDialogState | null
  onCloseRuntimeDialog?: () => void
  previewingNodeAnim?: PreviewingNodeAnimation | null
  runtimeNodeAnims?: Record<string, RuntimeNodeAnimPlayState>
  theme?: 'dark' | 'light'
  maskText?: boolean
  aloneShowIds?: string[] | null
  animationPlaying?: boolean
  animationTime?: number
  transformMode?: TransformToolMode
  transformSpace?: TransformSpace
  snapEnabled?: boolean
  roamActive?: boolean
  firstPerson?: boolean
  activeBookmark?: CameraBookmark | null
  onSelect: (id: string | null, multi?: boolean) => void
  onSelectMany?: (ids: string[]) => void
  onUpdateNode2D?: (id: string, patch: Partial<Node2D>) => void
  onTransformChange3D?: (id: string, transform: Transform3D) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  onCanvas2DEvent?: (eventKey: Canvas2DSceneEventKey, eventData?: Record<string, unknown>) => void
  onCaptureReady?: (fn: StageCaptureFn) => void
  onCameraQueryReady?: (fn: () => { position: Vec3; target: Vec3 }) => void
  onPerfStats?: (stats: PerfStats3D) => void
}

/**
 * Unified 2D & 3D preview/runtime visual stage shared 1:1 between Twin Studio (`studioMode === 'preview'`)
 * and Twin Runtime (`/runtime/:publishCode`), guaranteeing identical rendering, bindings, animations,
 * panels, and cross-scene dialog overlays in both environments.
 */
export function ScenePreviewStage({
  document: doc,
  nodes2d,
  selectedId,
  selectedIds,
  resourceAssets,
  embeddedScenes,
  sceneDetailErrors = {},
  datasetData,
  optimisticNodePatches,
  runtimePanels2D,
  onCloseRuntimePanel2D,
  runtimeDialog,
  onCloseRuntimeDialog,
  previewingNodeAnim,
  runtimeNodeAnims,
  theme = 'dark',
  maskText = false,
  aloneShowIds,
  animationPlaying = false,
  animationTime = 0,
  transformMode = 'translate',
  transformSpace = 'world',
  snapEnabled = false,
  roamActive = false,
  firstPerson = false,
  activeBookmark = null,
  onSelect,
  onSelectMany,
  onUpdateNode2D,
  onTransformChange3D,
  onNodeEvent,
  onCanvas2DEvent,
  onCaptureReady,
  onCameraQueryReady,
  onPerfStats,
}: ScenePreviewStageProps) {
  useEffect(() => {
    if (doc.mode !== '3d' || !maskText || typeof CanvasRenderingContext2D === 'undefined') return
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
  }, [doc.mode, maskText])

  return (
    <>
      {doc.mode === '3d' ? (
        <Viewport3D
          nodes={doc.nodes3d}
          camera={doc.camera3d}
          environment={doc.environment3d}
          mode="preview"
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
          firstPerson={firstPerson}
          roamPath={doc.roamPath}
          activeBookmark={activeBookmark}
          measureActive={false}
          measurePoints={[]}
          onMeasurePoint={() => undefined}
          onSelect={onSelect}
          onTransformChange={onTransformChange3D ?? (() => undefined)}
          onNodeEvent={onNodeEvent}
          onCaptureReady={onCaptureReady}
          onCameraQueryReady={onCameraQueryReady}
          onPerfStats={onPerfStats}
        />
      ) : (
        <Viewport2D
          nodes={nodes2d ?? doc.nodes2d}
          selectedId={selectedId}
          selectedIds={selectedIds}
          layers={doc.layers}
          customSymbols={doc.customSymbols}
          resourceAssets={resourceAssets}
          backgroundColor={doc.canvas2d?.backgroundColor ?? '#ffffff'}
          gridVisible={doc.canvas2d?.showGrid ?? false}
          gridSize={doc.canvas2d?.gridSize ?? 28}
          iconCanvas={
            doc.canvas2d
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
          canvas2d={doc.canvas2d}
          artboardSize={{
            width: doc.canvas2d?.width ?? 1920,
            height: doc.canvas2d?.height ?? 1080,
          }}
          previewingNodeAnim={previewingNodeAnim ?? null}
          runtimeNodeAnims={runtimeNodeAnims}
          sceneProperties={[]}
          datasetData={datasetData}
          optimisticNodePatches={optimisticNodePatches}
          runtimePanels={runtimePanels2D}
          onCloseRuntimePanel={onCloseRuntimePanel2D}
          mode="preview"
          maskText={maskText}
          aloneShowIds={aloneShowIds ?? null}
          onSelect={onSelect}
          onSelectMany={onSelectMany}
          onUpdateNode={onUpdateNode2D}
          onNodeEvent={onNodeEvent}
          onCanvasEvent={onCanvas2DEvent}
          onCaptureReady={onCaptureReady}
          embeddedScenes={embeddedScenes}
        />
      )}

      {runtimeDialog?.open ? (
        <RuntimeDialogOverlay
          dialog={runtimeDialog}
          embeddedScenes={embeddedScenes}
          resourceAssets={resourceAssets}
          sceneDetailErrors={sceneDetailErrors}
          datasetData={datasetData}
          theme={theme}
          onClose={onCloseRuntimeDialog ?? (() => undefined)}
        />
      ) : null}
    </>
  )
}

export function RuntimeDialogOverlay({
  dialog,
  embeddedScenes,
  resourceAssets,
  sceneDetailErrors = {},
  datasetData,
  theme = 'dark',
  onClose,
}: {
  dialog: RuntimeDialogState
  embeddedScenes: Record<string, SceneDocument>
  resourceAssets: ResourceAsset[]
  sceneDetailErrors?: Record<string, string>
  datasetData: Record<string, unknown>
  theme?: 'dark' | 'light'
  onClose: () => void
}) {
  const isLight = theme === 'light'
  const resolveScene = (key?: string): SceneDocument | undefined => {
    if (!key) return undefined
    if (embeddedScenes[key]) return embeddedScenes[key]
    for (const sc of Object.values(embeddedScenes)) {
      if (sc.id === key || sc.name === key) return sc
    }
    return undefined
  }
  const dialogScene = resolveScene(dialog.sceneId)
  const panelAsset = dialog.panelAssetId
    ? resourceAssets.find((a) => a.id === dialog.panelAssetId || a.name === dialog.panelAssetId)
    : undefined

  return (
    <div
      className={`absolute inset-0 z-30 flex items-center justify-center p-4 backdrop-blur-xs ${isLight ? 'bg-slate-300/65' : 'bg-slate-950/65'}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: Math.max(260, dialog.width || 640),
          height: Math.max(180, dialog.height || 420),
          maxWidth: '94%',
          maxHeight: '92%',
          background: dialog.background || (isLight ? '#ffffff' : '#0f172a'),
        }}
        className={`flex flex-col overflow-hidden rounded-xl border shadow-2xl ${isLight ? 'border-slate-300' : 'border-slate-700'}`}
      >
        <div
          style={{
            background: dialog.titleBackground || (isLight ? '#f8fafc' : '#1e293b'),
          }}
          className={`flex h-9 shrink-0 items-center justify-between border-b px-3 text-xs font-medium ${isLight ? 'border-slate-300 text-slate-900' : 'border-slate-700/80 text-slate-100'}`}
        >
          <span className="truncate">{dialog.title || '弹窗'}</span>
          <button
            type="button"
            onClick={onClose}
            className={`rounded p-0.5 ${isLight ? 'text-slate-500 hover:bg-slate-200 hover:text-slate-900' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {dialog.url ? (
            <iframe
              src={dialog.url}
              title={dialog.title || '弹窗'}
              className="h-full w-full border-0 bg-white"
            />
          ) : dialogScene && dialogScene.mode === '3d' ? (
            <Viewport3D
              nodes={dialogScene.nodes3d}
              camera={dialogScene.camera3d}
              environment={dialogScene.environment3d}
              mode="preview"
              selectedId={null}
              selectedIds={[]}
              layers={dialogScene.layers}
              animations={dialogScene.animations}
              animationPlaying={false}
              animationTime={0}
              transformMode="translate"
              transformSpace="world"
              snapEnabled={false}
              roamActive={false}
              roamPath={dialogScene.roamPath}
              activeBookmark={null}
              measureActive={false}
              measurePoints={[]}
              onMeasurePoint={() => undefined}
              onSelect={() => undefined}
              onTransformChange={() => undefined}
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
              mode="preview"
              onSelect={() => undefined}
              embeddedScenes={embeddedScenes}
            />
          ) : dialog.sceneId ? (
            <div className={`flex h-full w-full items-center justify-center px-4 text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {sceneDetailErrors[dialog.sceneId]
                ? `场景加载失败：${sceneDetailErrors[dialog.sceneId]}`
                : '场景加载中…'}
            </div>
          ) : (
            <div className={`flex h-full w-full items-center justify-center px-4 text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {dialog.title || '弹窗内容已打开'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
