import {
  createModelNodeFromFile,
  parseDxfToNodes3D,
  parseGeoJsonToNodes3D,
  parseIfcFileToNodes3D,
} from '@twin-studio/importers'
import {
  ArrowLeft,
  Eye,
  Film,
  Globe,
  Grid2x2,
  Magnet,
  Move,
  Play,
  Redo2,
  RotateCw,
  Ruler,
  Save,
  Scale,
  Sparkles,
  Square,
  Undo2,
  Upload,
} from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useStore } from 'zustand'

import { uploadToBackend } from '@/api/upload'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

async function readSvgSize(file: File): Promise<{ width: number; height: number }> {
  try {
    const text = await file.text()
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
    const svg = doc.documentElement
    const viewBox = svg.getAttribute('viewBox')
    if (viewBox) {
      const parts = viewBox.split(/[\s,]+/).map(Number)
      const w = parts[2]
      const h = parts[3]
      if (w && h && Number.isFinite(w) && Number.isFinite(h)) return { width: w, height: h }
    }
    const width = Number.parseFloat(svg.getAttribute('width') ?? '')
    const height = Number.parseFloat(svg.getAttribute('height') ?? '')
    return {
      width: Number.isFinite(width) && width > 0 ? width : 256,
      height: Number.isFinite(height) && height > 0 ? height : 256,
    }
  } catch {
    return { width: 256, height: 256 }
  }
}

export interface TopToolbarProps {
  onSnapshot?: () => void
  onBackToPlatform?: () => void
  onPreviewEnter?: () => void
  onPreviewBack?: () => void
  onSaveAsset?: () => void | Promise<void>
  onSaveScene?: () => void | Promise<void>
  panels: { asset: boolean; outliner: boolean; inspector: boolean }
  onTogglePanel: (key: 'asset' | 'outliner' | 'inspector') => void
  onOpenAssistant?: () => void
  previewToolbar?: ReactNode
}

export function TopToolbar({
  onBackToPlatform,
  onPreviewEnter,
  onPreviewBack,
  onSaveAsset,
  onSaveScene,
  panels,
  onTogglePanel,
  onOpenAssistant,
  previewToolbar,
}: TopToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const lastSaveAtRef = useRef(0)

  const doc = useStudioStore((s) => s.document)
  const studioMode = useStudioStore((s) => s.studioMode)
  const transformMode = useStudioStore((s) => s.transformMode)
  const transformSpace = useStudioStore((s) => s.transformSpace)
  const snapEnabled = useStudioStore((s) => s.snapEnabled)
  const roamActive = useStudioStore((s) => s.roamActive)
  const measureActive = useStudioStore((s) => s.measureActive)
  const animationOpen = useStudioStore((s) => s.animationOpen)
  const setAnimationOpen = useStudioStore((s) => s.setAnimationOpen)

  const setStudioMode = useStudioStore((s) => s.setStudioMode)
  const setTransformMode = useStudioStore((s) => s.setTransformMode)
  const setTransformSpace = useStudioStore((s) => s.setTransformSpace)
  const toggleSnap = useStudioStore((s) => s.toggleSnap)
  const toggleRoam = useStudioStore((s) => s.toggleRoam)
  const toggleMeasure = useStudioStore((s) => s.toggleMeasure)
  const addNode3D = useStudioStore((s) => s.addNode3D)
  const addNodes3D = useStudioStore((s) => s.addNodes3D)
  const addImage2D = useStudioStore((s) => s.addImage2D)
  const importDocument = useStudioStore((s) => s.importDocument)
  const saveDraftNow = useStudioStore((s) => s.saveDraftNow)
  const updateCamera3D = useStudioStore((s) => s.updateCamera3D)
  const editingAssetId = useResourceStore((s) => s.editingAssetId)
  const editingAsset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const isPanelDesign = editingAsset?.kind === 'panel'
  const isIconDesign = editingAsset?.kind === 'symbol' || isPanelDesign

  const undo = useStore(useStudioStore.temporal, (s) => s.undo)
  const redo = useStore(useStudioStore.temporal, (s) => s.redo)
  const canUndo = useStore(useStudioStore.temporal, (s) => s.pastStates.length > 0)
  const canRedo = useStore(useStudioStore.temporal, (s) => s.futureStates.length > 0)

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-800 bg-slate-900/95 px-3 text-xs">
      <div className="flex shrink-0 items-center gap-2">
        {onBackToPlatform || studioMode === 'preview' ? (
          <button
            type="button"
            onClick={() => {
              if (studioMode === 'preview') {
                if (onPreviewBack) onPreviewBack()
                else setStudioMode('edit')
                return
              }
              onBackToPlatform?.()
            }}
            title={
              studioMode === 'preview'
                ? '返回设计态'
                : editingAssetId
                  ? '返回资源库/主场景'
                  : '返回平台'
            }
            className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 transition-colors hover:border-sky-500 hover:text-sky-300"
          >
            <ArrowLeft className="size-3.5" />
            返回
          </button>
        ) : null}

        <div className="mx-1 h-5 w-px bg-slate-800" />

        {isIconDesign ? (
          <span className="rounded border border-amber-500/40 bg-amber-950/40 px-2 py-1 text-[11px] font-medium text-amber-300">
            {isPanelDesign ? '面板编辑器' : '图标编辑器'} · {editingAsset?.name}
          </span>
        ) : (
          <span
            title={doc.description || doc.name}
            className="rounded border border-sky-500/40 bg-sky-950/40 px-2 py-1 text-[11px] font-medium text-sky-300"
          >
            {doc.sceneCategory === 'dashboard'
              ? '数据大屏编辑器'
              : doc.sceneCategory === 'scada' || doc.mode === '2d'
                ? '工业组态编辑器'
                : '三维场景编辑器'}{' '}
            · {doc.name}
          </span>
        )}
      </div>

      {studioMode === 'preview' && previewToolbar ? (
        <div className="flex min-w-0 flex-1 items-center justify-center overflow-x-auto">{previewToolbar}</div>
      ) : null}

      {studioMode === 'edit' && doc.mode === '3d' ? (
        <div className="flex shrink-0 items-center gap-1">
          {(
            [
              ['translate', '移动 (W)', Move],
              ['rotate', '旋转 (E)', RotateCw],
              ['scale', '缩放 (R)', Scale],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              type="button"
              title={label}
              onClick={() => setTransformMode(m)}
              className={`flex items-center gap-1 rounded px-2 py-1 ${
                transformMode === m ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="size-3.5" />
              <span className="hidden 2xl:inline">{label.split(' ')[0]}</span>
            </button>
          ))}

          <button
            type="button"
            title="切换局部 / 世界坐标系"
            onClick={() => setTransformSpace(transformSpace === 'world' ? 'local' : 'world')}
            className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:bg-slate-800"
          >
            <Globe className="size-3.5" />
            {transformSpace === 'world' ? '世界' : '局部'}
          </button>

          <button
            type="button"
            title="切换透视 / 正交"
            onClick={() =>
              updateCamera3D({
                projection: doc.camera3d.projection === 'perspective' ? 'orthographic' : 'perspective',
              })
            }
            className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:bg-slate-800"
          >
            <Grid2x2 className="size-3.5" />
            {doc.camera3d.projection === 'perspective' ? '透视' : '正交'}
          </button>

          <button
            type="button"
            title="网格吸附（0.5m / 15° 步进对齐）"
            onClick={toggleSnap}
            className={`flex items-center gap-1 rounded px-2 py-1 ${
              snapEnabled ? 'bg-amber-500 text-slate-950 font-medium' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Magnet className="size-3.5" /> 吸附
          </button>

          <button
            type="button"
            title="3D 空间测距（点击模型表面标点）"
            onClick={toggleMeasure}
            className={`flex items-center gap-1 rounded px-2 py-1 ${
              measureActive ? 'bg-amber-500 text-slate-950 font-medium' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Ruler className="size-3.5" /> 测距
          </button>

          {doc.roamPath.length >= 2 ? (
            <button
              type="button"
              title="路径漫游动画"
              onClick={toggleRoam}
              className={`flex items-center gap-1 rounded px-2 py-1 ${
                roamActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {roamActive ? <Square className="size-3" /> : <Play className="size-3" />} 漫游
            </button>
          ) : null}

              <button
                type="button"
                title="动画时间轴与一键爆炸"
                onClick={() => setAnimationOpen(!animationOpen)}
                className={`flex items-center gap-1 rounded px-2 py-1 ${
                  animationOpen ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Film className="size-3.5" /> 动画
              </button>
        </div>
      ) : null}

      <div className="flex shrink-0 items-center gap-1.5">
        <input
          ref={fileRef}
          type="file"
          accept={isIconDesign ? '.svg,image/svg+xml' : '.glb,.gltf,.obj,.fbx,.ply,.splat,.dxf,.ifc,.geojson,.json'}
          multiple={isIconDesign}
          className="hidden"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? [])
            if (files.length === 0) return
            if (isIconDesign) {
              for (const file of files) {
                if (!file.name.toLowerCase().endsWith('.svg') && file.type !== 'image/svg+xml') continue
                const url = await uploadToBackend(file, 'icon')
                if (!url) continue
                const size = await readSvgSize(file)
                addImage2D(file.name.replace(/\.svg$/i, ''), url, undefined, size)
              }
              e.target.value = ''
              return
            }
            const file = files[0]!
            const lower = file.name.toLowerCase()
            if (lower.endsWith('.json') && !lower.endsWith('.geojson')) {
              try {
                importDocument(JSON.parse(await file.text()))
              } catch {
                // ignore malformed JSON
              }
            } else if (lower.endsWith('.dxf')) {
              const nodes = parseDxfToNodes3D(await file.text())
              if (nodes.length) addNodes3D(nodes)
            } else if (lower.endsWith('.ifc')) {
              const nodes = await parseIfcFileToNodes3D(file)
              if (nodes.length) addNodes3D(nodes)
            } else if (lower.endsWith('.geojson')) {
              const nodes = parseGeoJsonToNodes3D(JSON.parse(await file.text()))
              if (nodes.length) addNodes3D(nodes)
            } else if (lower.endsWith('.splat')) {
              addNode3D({
                id: `splat-${Date.now().toString(36)}`,
                name: file.name.replace(/\.splat$/i, ''),
                type: 'splat',
                parentId: null,
                visible: true,
                locked: false,
                castShadow: false,
                receiveShadow: false,
                transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
                splat: { url: URL.createObjectURL(file), alphaTest: 0.1 },
              })
            } else {
              const node = createModelNodeFromFile(file)
              if (node) addNode3D(node)
            }
            e.target.value = ''
          }}
        />

        {studioMode === 'edit' ? (
          <>
            {(doc.mode === '2d' || doc.mode === '3d') && onOpenAssistant ? (
              <button
                type="button"
                title="AI 助手"
                aria-label="AI 助手"
                onClick={onOpenAssistant}
                className="flex items-center justify-center rounded border border-slate-700 bg-slate-800 p-1.5 text-sky-300 transition-colors hover:border-sky-500 hover:bg-slate-700 hover:text-sky-200"
              >
                <Sparkles className="size-3.5" />
              </button>
            ) : null}
            <div className="flex rounded border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
              {(
                [
                  ['asset', '素材'],
                  ['outliner', '场景'],
                  ['inspector', '属性'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  title={`显示/隐藏${label}面板`}
                  onClick={() => onTogglePanel(k)}
                  className={`rounded px-1.5 py-0.5 ${
                    panels[k] ? 'bg-slate-700 text-sky-300' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {!isIconDesign ? (
              <button
                type="button"
                title="导入 3D 模型 (.glb/.gltf/.obj/.fbx/.ply) / 3DGS (.splat) / CAD (.dxf) / BIM (.ifc) / GeoJSON / 场景 JSON"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700"
              >
                <Upload className="size-3.5" /> 导入
              </button>
            ) : null}
            <div className="mx-0.5 h-4 w-px bg-slate-800" />
            <button
              type="button"
              title="撤销 (Ctrl/Cmd+Z)"
              disabled={!canUndo}
              onClick={() => undo()}
              className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="size-3.5" /> 撤销
            </button>
            <button
              type="button"
              title="取消撤销 / 重做 (Ctrl/Cmd+Shift+Z / Ctrl+Y)"
              disabled={!canRedo}
              onClick={() => redo()}
              className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="size-3.5" /> 重做
            </button>
            <button
              type="button"
              disabled={saving}
              title={editingAssetId ? '保存当前资产' : '保存当前场景'}
              onClick={async () => {
                const now = Date.now()
                if (saving || now - lastSaveAtRef.current < 500) return
                lastSaveAtRef.current = now
                if (editingAssetId && onSaveAsset) {
                  setSaving(true)
                  try {
                    await onSaveAsset()
                  } finally {
                    setSaving(false)
                  }
                } else if (onSaveScene) {
                  setSaving(true)
                  try {
                    await onSaveScene()
                  } finally {
                    setSaving(false)
                  }
                } else {
                  saveDraftNow()
                  void useSceneListStore.getState().saveScene(doc).catch(() => undefined)
                }
              }}
              className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="size-3.5" /> {saving ? '保存中…' : '保存'}
            </button>
          </>
        ) : null}

        {studioMode === 'edit' ? (
          <button
            type="button"
            onClick={() => {
              onPreviewEnter?.()
              setStudioMode('preview')
            }}
            className="flex items-center gap-1 rounded bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500"
          >
            <Eye className="size-3.5" /> 预览
          </button>
        ) : null}
      </div>
    </header>
  )
}
