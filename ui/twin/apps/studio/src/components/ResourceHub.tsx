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
  Film,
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

import type { RemoteCategory } from '@/api/resource-api'
import { DefaultCardThumbnail, Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { GatewaySelect } from '@/components/GatewaySelect'
import { PluginDesignerModal, ThemeDesignerModal } from '@/components/PluginThemeDesigners'
import { toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'
import { saveBlobFile } from '@/store/blob-storage'
import { useResourceStore } from '@/store/resource-store'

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
}

/** 可搜索、可手动输入新建的分类下拉选择框（对齐 Gateway SearchSelect，选项居中） */
function CategoryCombobox({
  categories,
  categoryId,
  categoryName,
  onChange,
}: {
  categories: RemoteCategory[]
  categoryId: string
  categoryName: string
  onChange: (next: { categoryId: string; categoryName: string }) => void
}) {
  return (
    <GatewaySelect
      value={categoryId}
      inputText={categoryName}
      options={categories.map((c) => ({ value: c.id, label: c.name }))}
      onChange={(nextId, nextName) => onChange({ categoryId: nextId, categoryName: nextName })}
      placeholder="搜索或直接输入新分类名称…"
      ariaLabel="所属分类"
      emptyText="暂无分类，可直接输入名称自动创建"
      searchable
      allowCreate
      createPrefix="新建分类"
    />
  )
}

export function ResourceHub({
  mode = 'modal',
  onDesignAsset,
  onInsertAsset,
}: {
  mode?: 'modal' | 'page'
  onDesignAsset: (asset: ResourceAsset) => void
  onInsertAsset?: (asset: ResourceAsset) => void
}) {
  const { t } = useI18n()
  const hubOpen = useResourceStore((s) => s.hubOpen)
  const activeLibrary = useResourceStore((s) => s.activeLibrary)
  const assets = useResourceStore((s) => s.assets)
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

  useEffect(() => {
    void syncFromBackend()
  }, [syncFromBackend])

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

  const visibleLibraries = RESOURCE_LIBRARY_META.filter((m) => SHOW_HIDDEN_LIBRARIES || !m.hidden)
  const currentMeta = visibleLibraries.find((m) => m.kind === activeLibrary) ?? visibleLibraries[0]!
  const libLabel = (kind: ResourceLibraryKind, fallback: string) => {
    const key = `lib.${kind}`
    const translated = t(key)
    return translated === key ? fallback : translated
  }
  const list = assets.filter(
    (a) =>
      a.kind === currentMeta.kind &&
      (!query.trim() ||
        a.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        a.category.toLowerCase().includes(query.trim().toLowerCase())),
  )

  const openCreateModal = () => {
    setNewName('')
    setNewCategoryId('')
    setNewCategoryName('')
    setNewDesc('')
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
      const { asset: created, synced } = await createAssetRemote(currentMeta.kind, title, {
        categoryId: newCategoryId || undefined,
        categoryName: trimmedCatName || undefined,
        description: newDesc.trim(),
        canvasMode: currentMeta.kind === 'component' ? compMode : currentMeta.defaultMode,
      })
      setNewName('')
      setNewCategoryId('')
      setNewCategoryName('')
      setNewDesc('')
      setCreateModalOpen(false)
      if (synced) {
        toast.success(`创建成功「${created.name}」`)
      } else {
        toast.warning(`已本地创建「${created.name}」，后端未同步`)
      }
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
      const synced = await updateAssetRemote(editTarget.id, {
        name: editName.trim(),
        categoryId: editCategoryId || undefined,
        categoryName: trimmedCatName || undefined,
        description: editDesc.trim(),
      })
      setEditTarget(null)
      if (synced) {
        toast.success('修改成功')
      } else {
        toast.warning('已本地修改，后端未同步')
      }
    } finally {
      setSavingEdit(false)
    }
  }

  const handleOpenDesign = async (asset: ResourceAsset) => {
    if (asset.kind === 'plugin' || asset.kind === 'theme') {
      setModalAsset(asset)
      return
    }
    const loaded = await loadAssetForDesign(asset.id)
    onDesignAsset(loaded ?? asset)
  }

  const handleImportFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const baseName = file.name.replace(/\.[^.]+$/, '')

    if (currentMeta.kind === 'symbol') {
      if (lower.endsWith('.dxf')) {
        const nodes2d = parseDxfToNodes2D(await file.text())
        if (nodes2d.length === 0) {
          toast.warning('DXF 文件中未检测到可解析的 2D 线条或圆')
          return
        }
        saveAssetFromNodes({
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
      const blobKey = `img-${Date.now().toString(36)}`
      const url = await saveBlobFile(blobKey, file)
      saveAssetFromNodes({
        kind: 'symbol',
        name: baseName,
        category: '导入图片/SVG',
        description: `由 ${file.name} 导入并持久化至本地 IndexedDB`,
        canvasMode: '2d',
        nodes2d: [
          {
            id: `sym-img-${Date.now().toString(36)}`,
            name: baseName,
            type: 'image',
            parentId: null,
            visible: true,
            locked: false,
            x: 40,
            y: 40,
            width: 140,
            height: 140,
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
            iconName: `idb:${blobKey}`,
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
      saveAssetFromNodes({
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
      saveAssetFromNodes({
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
    const blobKey = `mdl-${Date.now().toString(36)}`
    const persistedUrl = await saveBlobFile(blobKey, file)
    saveAssetFromNodes({
      kind: targetKind,
      name: baseName,
      category: `${modelNode.model.format.toUpperCase()} 模型`,
      description: `由 ${file.name} 导入并持久化至本地 IndexedDB，刷新不丢失`,
      canvasMode: '3d',
      nodes3d: [
        {
          ...modelNode,
          model: { ...modelNode.model, url: persistedUrl },
          userData: { ...(modelNode.userData ?? {}), blobKey },
        },
      ],
    })
    toast.success(`已将模型「${baseName}」存入${currentMeta.label}`)
  }

  const canImportCurrent = ['model', 'composite-model', 'symbol'].includes(currentMeta.kind)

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
            const count = assets.filter((a) => a.kind === lib.kind).length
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
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    active ? 'bg-white/20 text-primary-fg' : 'bg-surface-2 text-muted'
                  }`}
                >
                  {count}
                </span>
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
                查询
              </button>
            </div>
            <button
              type="button"
              onClick={resetSearch}
              className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
            >
              重置
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              <Plus className="size-3.5" /> 新建
            </button>
            {canImportCurrent ? (
              <>
                <input
                  ref={importRef}
                  type="file"
                  accept={
                    currentMeta.kind === 'symbol'
                      ? '.dxf,.svg,.png,.jpg,.jpeg,.webp'
                      : '.glb,.gltf,.obj,.fbx,.ply,.ifc,.dxf'
                  }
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
                  {currentMeta.kind === 'symbol' ? t('resources.importSymbol') : t('resources.importModel')}
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {list.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">暂无数据</div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((asset) => (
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
                      {asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.name}
                          className="h-44 w-full bg-[#0b1220] object-contain p-1.5"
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

                    <div className="mt-auto flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        <span className="flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-muted">
                          <Layers className="size-2.5 text-amber-500" /> {asset.states.length} {t('resources.states')}
                        </span>
                        <span className="flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-muted">
                          <Database className="size-2.5 text-emerald-500" /> {asset.dataBindings.length} {t('resources.data')}
                        </span>
                        <span className="flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-muted">
                          <Film className="size-2.5 text-sky-500" /> {asset.animBindings.length} {t('resources.anims')}
                        </span>
                      </div>

                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="更多"
                          onClick={() => setOpenMenuId((cur) => (cur === asset.id ? null : asset.id))}
                          className={`flex items-center justify-center rounded-md border px-1.5 py-1 text-muted transition ${
                            openMenuId === asset.id
                              ? 'border-primary/60 bg-surface-2 text-fg'
                              : 'border-transparent hover:border-border hover:bg-surface-2 hover:text-fg'
                          }`}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </button>
                        {openMenuId === asset.id ? (
                          <div className="absolute right-0 bottom-full z-20 mb-1.5 w-28 rounded-lg border border-border bg-surface p-1 text-xs shadow-xl">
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
                            {onInsertAsset ? (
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
                                const synced = await duplicateAssetRemote(asset.id)
                                if (synced) toast.success('复制成功')
                                else toast.warning('已本地复制，后端未同步')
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
                                const synced = await deleteAssetRemote(asset.id)
                                if (synced) toast.success('删除成功')
                                else toast.warning('已本地删除，后端未同步')
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                            >
                              <Trash2 className="size-3" />
                              <span>删除</span>
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {createModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setCreateModalOpen(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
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
                <span className="text-[11px] font-medium text-fg">资源名称</span>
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
                <span className="text-[11px] font-medium text-fg">描述（可选）</span>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="输入资源用途或备注说明…"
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
                取消
              </button>
              <button
                type="button"
                disabled={savingCreate}
                onClick={() => void handleCreate()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {savingCreate ? '保存中…' : '保存'}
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
            className="w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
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
                  资源名称 <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveEdit()
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder="请输入资源名称"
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
                <span className="text-[11px] font-medium text-fg">描述（可选）</span>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="输入资源用途或备注说明…"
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
                取消
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveEdit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {savingEdit ? '保存中…' : '保存'}
              </button>
            </div>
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
    </div>
  )

  if (mode === 'page') return content

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
      {content}
    </div>
  )
}
