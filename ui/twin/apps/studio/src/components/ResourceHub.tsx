import {
  createModelNodeFromFile,
  parseDxfToNodes2D,
  parseDxfToNodes3D,
  parseIfcFileToNodes3D,
} from '@twin-studio/importers'
import {
  Box,
  Boxes,
  Copy,
  Database,
  Download,
  Eye,
  Film,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Shapes,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { listRemoteAssets, mergeRemoteMetaToResourceAsset } from '@/api/resource-api'
import { PopoverMenu, anchorFromEvent, type PopoverAnchor } from '@/components/PopoverMenu'
import { DefaultCardThumbnail, Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { FileLibraryPanel } from '@/components/FileLibraryPanel'
import { ImageCreateModal } from '@/components/ImageCreateModal'
import { PluginDesignerModal, ThemeDesignerModal } from '@/components/PluginThemeDesigners'
import { Pagination } from '@harns/core/pagination'
import { CategoryCombobox } from '@/components/ResourceCategoryCombobox'
import { toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'
import { uploadToBackend } from '@/api/upload'
import { useResourceStore } from '@/store/resource-store'
import { formatDateTime } from '@/utils/date-format'

import { RESOURCE_LIBRARY_META, type ResourceAsset, type ResourceLibraryKind } from '@twin-studio/schema'

/** 按用户要求：插件库、主题库代码完整保留但当前在 UI 中隐藏 */
const SHOW_HIDDEN_LIBRARIES = false

const LIB_ICONS: Partial<Record<ResourceLibraryKind, typeof Box>> = {
  symbol: Shapes,
  panel: LayoutGrid,
  model: Box,
  'composite-model': Boxes,
  special: Sparkles,
  component: Layers,
  image: ImageIcon,
  file: FileText,
}

function formatUpdatedAt(value?: string | number | Date | null): string {
  const full = formatDateTime(value)
  return full ? full.slice(5, 16) : ''
}

export function ResourceHub({
  mode = 'modal',
  onDesignAsset,
  onPreviewAsset,
  onInsertAsset,
}: {
  mode?: 'modal' | 'page'
  onDesignAsset: (asset: ResourceAsset) => void
  onPreviewAsset?: (asset: ResourceAsset) => void
  onInsertAsset?: (asset: ResourceAsset) => void
}) {
  const { t, locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const hubOpen = useResourceStore((s) => s.hubOpen)
  const activeLibrary = useResourceStore((s) => s.activeLibrary)
  const assets = useResourceStore((s) => s.assets)
  const assetsLoading = useResourceStore((s) => s.assetsLoading)
  const categories = useResourceStore((s) => s.categories)
  const setHubOpen = useResourceStore((s) => s.setHubOpen)
  const setActiveLibrary = useResourceStore((s) => s.setActiveLibrary)
  const syncFromBackend = useResourceStore((s) => s.syncFromBackend)
  const syncCategoriesFromBackend = useResourceStore((s) => s.syncCategoriesFromBackend)
  const createAssetRemote = useResourceStore((s) => s.createAssetRemote)
  const loadAssetForDesign = useResourceStore((s) => s.loadAssetForDesign)
  const saveAssetFromNodes = useResourceStore((s) => s.saveAssetFromNodes)
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const updateAssetRemote = useResourceStore((s) => s.updateAssetRemote)
  const duplicateAssetRemote = useResourceStore((s) => s.duplicateAssetRemote)
  const deleteAssetRemote = useResourceStore((s) => s.deleteAssetRemote)

  const importRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [queryInput, setQueryInput] = useState('')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategoryId, setNewCategoryId] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [previewAsset, setPreviewAsset] = useState<ResourceAsset | null>(null)
  const [remoteImageResults, setRemoteImageResults] = useState<ResourceAsset[] | null>(null)
  const [compMode, setCompMode] = useState<'2d' | '3d'>('2d')
  const [savingCreate, setSavingCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<ResourceAsset | null>(null)
  const [editName, setEditName] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [editCategoryName, setEditCategoryName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [modalAsset, setModalAsset] = useState<ResourceAsset | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<PopoverAnchor | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const visibleLibraries = RESOURCE_LIBRARY_META.filter((m) => SHOW_HIDDEN_LIBRARIES || !m.hidden)
  const currentMeta = visibleLibraries.find((m) => m.kind === activeLibrary) ?? visibleLibraries[0]!

  useEffect(() => {
    void syncFromBackend()
  }, [syncFromBackend])

  useEffect(() => {
    const keyword = query.trim()
    if (!keyword || currentMeta.kind !== 'image') {
      setRemoteImageResults(null)
      return
    }
    let cancelled = false
    setRemoteImageResults(null)
    void listRemoteAssets({ kind: 'image', keyword })
      .then((page) => {
        if (cancelled) return
        const localMap = new Map(assets.map((a) => [a.id, a]))
        setRemoteImageResults((page?.list ?? []).map((meta) => mergeRemoteMetaToResourceAsset(meta, localMap.get(meta.id))))
      })
      .catch(() => {
        if (!cancelled) setRemoteImageResults(null)
      })
    return () => {
      cancelled = true
    }
  }, [query, currentMeta.kind, assets])

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const applySearch = () => setQuery(queryInput.trim())
  const resetSearch = () => {
    setQueryInput('')
    setQuery('')
  }

  if (mode === 'modal' && !hubOpen) return null

  const libLabel = (kind: ResourceLibraryKind, fallback: string) => {
    const key = `lib.${kind}`
    const translated = t(key)
    return translated === key ? fallback : translated
  }
  const sourceAssets = currentMeta.kind === 'image' && query.trim() && remoteImageResults ? remoteImageResults : assets
  const list = sourceAssets.filter(
    (a) =>
      a.kind === currentMeta.kind &&
      (!query.trim() ||
        a.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        a.category.toLowerCase().includes(query.trim().toLowerCase())),
  )
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const pagedList = list.slice((safePage - 1) * pageSize, safePage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [activeLibrary, query, pageSize])

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  const resetCreateForm = () => {
    setNewName('')
    setNewCategoryId('')
    setNewCategoryName('')
    setNewDesc('')
    setCompMode('2d')
  }

  const openCreateModal = () => {
    resetCreateForm()
    setCreateModalOpen(true)
    void syncCategoriesFromBackend()
  }

  const handleCreate = async () => {
    if (savingCreate) return
    const trimmedCatName = newCategoryName.trim()
    if (!newCategoryId && !trimmedCatName) {
      toast.warning('请选择或输入所属分类')
      return
    }
    setSavingCreate(true)
    try {
      const title = newName.trim() || `新建${currentMeta.shortLabel} ${list.length + 1}`
      const { asset: created } = await createAssetRemote(currentMeta.kind, title, {
        categoryId: newCategoryId || undefined,
        categoryName: trimmedCatName || undefined,
        description: newDesc.trim(),
        canvasMode: currentMeta.kind === 'component' ? compMode : currentMeta.defaultMode,
      })
      resetCreateForm()
      setCreateModalOpen(false)
      toast.success(`创建成功「${created.name}」`)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '创建失败')
    } finally {
      setSavingCreate(false)
    }
  }

  const openEditModal = (asset: ResourceAsset) => {
    setEditTarget(asset)
    setEditName(asset.name)
    setEditDesc(asset.description ?? '')
    const matched = categories.find((c) => c.name === asset.category)
    setEditCategoryId(matched?.id ?? '')
    setEditCategoryName(matched?.name ?? asset.category ?? '')
    void syncCategoriesFromBackend().then((cats) => {
      if (!matched) {
        const found = cats.find((c) => c.name === asset.category)
        if (found) {
          setEditCategoryId(found.id)
          setEditCategoryName(found.name)
        }
      }
    })
  }

  const handleSaveEdit = async () => {
    if (!editTarget || savingEdit) return
    if (!editName.trim()) {
      toast.warning('请输入资源名称')
      return
    }
    const trimmedCatName = editCategoryName.trim()
    if (!editCategoryId && !trimmedCatName) {
      toast.warning('请选择或输入所属分类')
      return
    }
    setSavingEdit(true)
    try {
      await updateAssetRemote(editTarget.id, {
        name: editName.trim(),
        categoryId: editCategoryId || undefined,
        categoryName: trimmedCatName || undefined,
        description: editDesc.trim(),
      })
      setEditTarget(null)
      toast.success('修改成功')
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '修改失败')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleOpenDesign = async (asset: ResourceAsset) => {
    if (asset.kind === 'image') {
      setPreviewAsset(asset)
      return
    }
    if (asset.kind === 'plugin' || asset.kind === 'theme') {
      setModalAsset(asset)
      return
    }
    const loaded = await loadAssetForDesign(asset.id)
    onDesignAsset(loaded ?? asset)
  }

  const handlePreviewAsset = async (asset: ResourceAsset) => {
    if (asset.kind === 'image' || asset.kind === 'plugin' || asset.kind === 'theme') {
      await handleOpenDesign(asset)
      return
    }
    if (!onPreviewAsset) return
    const loaded = await loadAssetForDesign(asset.id)
    onPreviewAsset(loaded ?? asset)
  }

  const handleImportFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const baseName = file.name.replace(/\.[^.]+$/, '')
    try {
    if (currentMeta.kind === 'symbol') {
      if (lower.endsWith('.dxf')) {
        const nodes2d = parseDxfToNodes2D(await file.text())
        if (nodes2d.length === 0) {
          toast.warning('DXF 文件中未检测到可解析的 2D 线条或圆')
          return
        }
        await saveAssetFromNodes({
          kind: 'symbol',
          name: baseName,
          category: 'CAD 2D 图纸',
          description: `由 ${file.name} 导入，共 ${nodes2d.length} 个 2D 矢量图元`,
          canvasMode: '2d',
          nodes2d,
        })
        toast.success(`已将 CAD「${baseName}」存入图标库（${nodes2d.length} 图元）`)
        return
      }
      const url = await uploadToBackend(file, 'icon')
      if (!url) return
      await saveAssetFromNodes({
        kind: 'symbol',
        name: baseName,
        category: '导入图片/SVG',
        description: `由 ${file.name} 导入并上传至服务端存储`,
        canvasMode: '2d',
        nodes2d: [
          {
            id: `sym-img-${Date.now().toString(36)}`,
            name: baseName,
            type: 'image',
            parentId: null,
            visible: true,
            locked: false,
            x: 8,
            y: 8,
            width: 44,
            height: 44,
            rotation: 0,
            fill: 'transparent',
            stroke: '#38bdf8',
            strokeWidth: 0,
            opacity: 1,
            cornerRadius: 4,
            fontSize: 12,
            sides: 6,
            value: 0,
            checked: false,
            dashFlow: false,
            imageUrl: url,
          },
        ],
      })
      toast.success(`已将「${baseName}」存入图标库`)
      return
    }

    // 模型库 / 组合模型：支持 GLB/GLTF/OBJ/FBX/PLY + IFC (BIM) + DXF (CAD 3D)
    const targetKind: ResourceLibraryKind = currentMeta.kind === 'composite-model' ? 'composite-model' : 'model'
    if (lower.endsWith('.ifc')) {
      const nodes3d = await parseIfcFileToNodes3D(file)
      if (nodes3d.length === 0) {
        toast.warning('IFC 文件未解析出有效 3D 构件')
        return
      }
      await saveAssetFromNodes({
        kind: targetKind,
        name: baseName,
        category: 'BIM 模型',
        description: `由 ${file.name} 导入，含 ${nodes3d.length} 个 BIM 构件节点`,
        canvasMode: '3d',
        nodes3d,
      })
      toast.success(`已将 BIM「${baseName}」存入${currentMeta.label}`)
      return
    }
    if (lower.endsWith('.dxf')) {
      const nodes3d = parseDxfToNodes3D(await file.text())
      if (nodes3d.length === 0) {
        toast.warning('DXF 文件未解析出有效 3D 建筑轮廓')
        return
      }
      await saveAssetFromNodes({
        kind: targetKind,
        name: baseName,
        category: 'CAD 3D 建筑',
        description: `由 ${file.name} 自动拉伸生成，含 ${nodes3d.length} 个建筑构件`,
        canvasMode: '3d',
        nodes3d,
      })
      toast.success(`已将 CAD 3D 建筑「${baseName}」存入${currentMeta.label}`)
      return
    }
    const modelNode = createModelNodeFromFile(file)
    if (!modelNode || !modelNode.model) {
      toast.warning('暂不支持该文件格式，请选择 GLB / GLTF / OBJ / FBX / PLY / IFC / DXF')
      return
    }
    const persistedUrl = await uploadToBackend(file, 'resource')
    if (!persistedUrl) return
    await saveAssetFromNodes({
      kind: targetKind,
      name: baseName,
      category: `${modelNode.model.format.toUpperCase()} 模型`,
      description: `由 ${file.name} 导入并上传至服务端存储`,
      canvasMode: '3d',
      nodes3d: [
        {
          ...modelNode,
          model: { ...modelNode.model, url: persistedUrl },
        },
      ],
    })
    toast.success(`已将模型「${baseName}」存入${currentMeta.label}`)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '保存资产失败')
    }
  }

  const canImportCurrent = ['model', 'composite-model'].includes(currentMeta.kind)

  const content = (
    <div
      className={
        mode === 'page'
          ? 'flex h-full w-full flex-col overflow-hidden bg-bg text-xs text-fg'
          : 'flex h-[84vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-surface text-xs text-fg shadow-2xl'
      }
    >
      {/* 顶部横向资源库分类导航（仅设计器弹窗模式使用；页面模式由左侧资源管理二级菜单切换） */}
      {mode === 'modal' ? (
        <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-2.5">
        <nav className="flex flex-wrap items-center gap-1.5">
          {visibleLibraries.map((lib) => {
            const Icon = LIB_ICONS[lib.kind] ?? Box
            const count = lib.kind === 'file' ? null : assets.filter((a) => a.kind === lib.kind).length
            const active = currentMeta.kind === lib.kind
            return (
              <button
                key={lib.kind}
                type="button"
                onClick={() => setActiveLibrary(lib.kind)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
                  active
                    ? 'bg-primary text-primary-fg shadow-sm'
                    : 'text-muted hover:bg-surface-2 hover:text-fg'
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{libLabel(lib.kind, lib.label)}</span>
                {count !== null ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      active ? 'bg-white/20 text-primary-fg' : 'bg-surface-2 text-muted'
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>

        {mode === 'modal' ? (
          <button
            type="button"
            onClick={() => setHubOpen(false)}
            className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        ) : null}
        </div>
      ) : null}

      {currentMeta.kind === 'file' ? (
        <FileLibraryPanel />
      ) : (
        <>
      {/* 数据区（工具栏 + 资源卡片网格） */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/70 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex w-[280px]">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
                <input
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applySearch()
                  }}
                  placeholder={t('resources.search')}
                  className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
                />
              </div>
              <button
                type="button"
                onClick={applySearch}
                className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
              >
                {L('查询', 'Search')}
              </button>
            </div>
            <button
              type="button"
              onClick={resetSearch}
              className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
            >
              {L('重置', 'Reset')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              <Plus className="size-3.5" /> {L('新建', 'New')}
            </button>
            {canImportCurrent ? (
              <>
                <input
                  ref={importRef}
                  type="file"
                  accept=".glb,.gltf,.obj,.fbx,.ply,.ifc,.dxf" 
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleImportFile(file)
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-emerald-600/50 bg-emerald-600/15 px-3.5 text-[13px] font-medium text-emerald-600 transition-colors hover:bg-emerald-600/25 dark:text-emerald-300"
                >
                  <Upload className="size-3.5" />
                  {t('resources.importModel')}
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {assetsLoading ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">加载中…</div>
          ) : list.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">暂无数据</div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {pagedList.map((asset) => (
                <div
                  key={asset.id}
                  title={asset.description || undefined}
                  className="flex flex-col justify-between rounded-xl border border-border bg-surface p-2.5 transition hover:border-primary/60"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <div className="flex flex-1 flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 truncate font-semibold text-fg">{asset.name}</div>
                      <span
                        title={asset.category?.trim() || '未分类'}
                        className="max-w-[100px] shrink-0 truncate rounded bg-primary-soft px-1.5 py-0.5 text-[10px] text-primary"
                      >
                        {asset.category?.trim() || '未分类'}
                      </span>
                    </div>

                    <div
                      onClick={() => void handleOpenDesign(asset)}
                      className="group relative mb-2 cursor-pointer overflow-hidden rounded-lg border border-border"
                    >
                      {asset.kind === 'image' && (asset.imageUrl || asset.thumbnailUrl) ? (
                        <img
                          src={asset.imageUrl || asset.thumbnailUrl}
                          alt={asset.name}
                          style={{ backgroundColor: '#ffffff' }}
                          className="h-44 w-full object-contain p-1.5"
                        />
                      ) : asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.name}
                          style={{ backgroundColor: '#ffffff' }}
                          className="h-44 w-full object-contain p-1.5"
                        />
                      ) : asset.canvasMode === '2d' && asset.nodes2d.length > 0 ? (
                        <Nodes2DThumbnail
                          nodes={asset.nodes2d}
                          width={asset.width}
                          height={asset.height}
                          backgroundColor={asset.iconCanvas?.backgroundColor ?? '#0b1220'}
                          className="h-44 w-full"
                        />
                      ) : (
                        <DefaultCardThumbnail kind={asset.kind} className="h-44 w-full" />
                      )}
                      {asset.description ? (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 bg-slate-950/85 px-2.5 py-1.5 text-[11px] leading-snug text-slate-100 opacity-0 backdrop-blur-xs transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                          {asset.description}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-auto flex min-w-0 items-center gap-1.5 pt-0.5">
                      {asset.kind === 'image' ? (
                        <div className="flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap text-[10px] text-muted">
                          <span className="shrink-0">图片素材</span>
                          <span
                            className="ml-auto min-w-0 truncate tabular-nums"
                            title={`最近更新时间: ${formatDateTime(asset.updatedAt)}`}
                          >
                            {formatUpdatedAt(asset.updatedAt)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-hidden whitespace-nowrap text-[9px] text-muted">
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-surface-2 px-1 py-0.5">
                            <Layers className="size-2.5 shrink-0 text-amber-500" /> {asset.states.length} {t('resources.states')}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-surface-2 px-1 py-0.5">
                            <Database className="size-2.5 shrink-0 text-emerald-500" /> {asset.dataBindings.length} {t('resources.data')}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-surface-2 px-1 py-0.5">
                            <Film className="size-2.5 shrink-0 text-sky-500" /> {asset.animBindings.length} {t('resources.anims')}
                          </span>
                          <span
                            className="ml-auto min-w-0 flex-1 truncate rounded bg-surface-2 px-1 py-0.5 text-right tabular-nums"
                            title={`最近更新时间: ${formatDateTime(asset.updatedAt)}`}
                          >
                            {formatUpdatedAt(asset.updatedAt)}
                          </span>
                        </div>
                      )}

                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="更多"
                          onClick={(e) => {
                            e.stopPropagation()
                            setMenuAnchor(anchorFromEvent(e))
                            setOpenMenuId((cur) => (cur === asset.id ? null : asset.id))
                          }}
                          className={`flex items-center justify-center rounded-md border px-1.5 py-1 text-muted transition ${
                            openMenuId === asset.id
                              ? 'border-primary/60 bg-surface-2 text-fg'
                              : 'border-transparent hover:border-border hover:bg-surface-2 hover:text-fg'
                          }`}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </button>
                        <PopoverMenu
                          open={openMenuId === asset.id}
                          anchor={menuAnchor}
                          width={112}
                          onClose={() => setOpenMenuId(null)}
                        >

                            {asset.kind === 'image' || asset.kind === 'plugin' || asset.kind === 'theme' || onPreviewAsset ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  void handlePreviewAsset(asset)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                              >
                                <Eye className="size-3 text-sky-500" />
                                <span>预览</span>
                              </button>
                            ) : null}
                            {asset.kind !== 'image' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  void handleOpenDesign(asset)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                              >
                                <Pencil className="size-3 text-primary" />
                                <span>设计</span>
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                openEditModal(asset)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Pencil className="size-3 text-muted" />
                              <span>修改</span>
                            </button>
                            {onInsertAsset && asset.kind !== 'image' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  onInsertAsset(asset)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-emerald-600 transition hover:bg-surface-2 dark:text-emerald-300"
                              >
                                <Download className="size-3" />
                                <span>插入</span>
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null)
                                try {
                                  await duplicateAssetRemote(asset.id)
                                  toast.success('复制成功')
                                } catch (err) {
                                  toast.warning(err instanceof Error ? err.message : '复制失败')
                                }
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Copy className="size-3 text-muted" />
                              <span>复制</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null)
                                try {
                                  await deleteAssetRemote(asset.id)
                                  toast.success('删除成功')
                                } catch (err) {
                                  toast.warning(err instanceof Error ? err.message : '删除失败')
                                }
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                            >
                              <Trash2 className="size-3" />
                              <span>删除</span>
                            </button>
                                                  </PopoverMenu>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-end border-t border-border bg-surface px-5 py-2">
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={list.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
        </div>
      </div>

      {createModalOpen && currentMeta.kind === 'image' ? (
        <ImageCreateModal
          open
          onClose={() => setCreateModalOpen(false)}
        />
      ) : null}

      {createModalOpen && currentMeta.kind !== 'image' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setCreateModalOpen(false)}
        >
          <div
            className="modal-form-surface w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
              <div className="text-sm font-semibold text-fg">
                新建{libLabel(currentMeta.kind, currentMeta.label)}
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('资源名称', 'Resource name')}</span>
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreate()
                    if (e.key === 'Escape') setCreateModalOpen(false)
                  }}
                  placeholder={`例如：新建${currentMeta.shortLabel} ${list.length + 1}`}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  所属分类 <span className="text-danger">*</span>
                </span>
                <CategoryCombobox
                  categories={categories}
                  categoryId={newCategoryId}
                  categoryName={newCategoryName}
                  onChange={({ categoryId, categoryName }) => {
                    setNewCategoryId(categoryId)
                    setNewCategoryName(categoryName)
                  }}
                />
              </div>

              {currentMeta.kind === 'component' ? (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-fg">组件模式</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['2d', '3d'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCompMode(m)}
                        className={`rounded-lg border px-3 py-1.5 font-medium transition ${
                          compMode === m
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-border bg-bg text-muted hover:text-fg'
                        }`}
                      >
                        {m.toUpperCase()} 组件
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('描述（可选）', 'Description (optional)')}</span>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={L('输入资源用途或备注说明…', 'Enter resource usage or remarks…')}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pb-4 pt-1">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={savingCreate}
                onClick={() => void handleCreate()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {savingCreate ? L('保存中…', 'Saving…') : L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="modal-form-surface w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
              <div className="text-sm font-semibold text-fg">修改资源</div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">
                  {L('资源名称', 'Resource name')} <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveEdit()
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder={L('请输入资源名称', 'Enter resource name')}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  所属分类 <span className="text-danger">*</span>
                </span>
                <CategoryCombobox
                  categories={categories}
                  categoryId={editCategoryId}
                  categoryName={editCategoryName}
                  onChange={({ categoryId, categoryName }) => {
                    setEditCategoryId(categoryId)
                    setEditCategoryName(categoryName)
                  }}
                />
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('描述（可选）', 'Description (optional)')}</span>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder={L('输入资源用途或备注说明…', 'Enter resource usage or remarks…')}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveEdit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {savingEdit ? L('保存中…', 'Saving…') : L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewAsset?.kind === 'image' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-fg">{previewAsset.name}</div>
                <div className="mt-0.5 truncate text-[11px] text-muted">{previewAsset.category?.trim() || '未分类'}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex max-h-[70vh] items-center justify-center bg-surface-2 p-4">
              {previewAsset.imageUrl || previewAsset.thumbnailUrl ? (
                <img
                  src={previewAsset.imageUrl || previewAsset.thumbnailUrl}
                  alt={previewAsset.name}
                  className="max-h-[64vh] max-w-full object-contain"
                />
              ) : (
                <div className="py-16 text-muted">暂无图片</div>
              )}
            </div>
            {previewAsset.description ? (
              <div className="border-t border-border px-4 py-2.5 text-[11px] leading-relaxed text-muted">{previewAsset.description}</div>
            ) : null}
          </div>
        </div>
      ) : null}

      {modalAsset?.kind === 'plugin' ? (
        <PluginDesignerModal
          asset={modalAsset}
          onSave={(patch) => updateAsset(modalAsset.id, patch)}
          onClose={() => setModalAsset(null)}
        />
      ) : null}

      {modalAsset?.kind === 'theme' ? (
        <ThemeDesignerModal
          asset={modalAsset}
          onSave={(patch) => updateAsset(modalAsset.id, patch)}
          onClose={() => setModalAsset(null)}
        />
      ) : null}
        </>
      )}
    </div>
  )

  if (mode === 'page') return content

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
      {content}
    </div>
  )
}
