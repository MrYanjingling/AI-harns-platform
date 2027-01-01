import {
  createBlankScene,
  diffIconCanvasConfig,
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

import { collectResourceAssetRefs } from '@/utils/resource-refs'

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
  'file',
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

function loadResources(): ResourceAsset[] {
  try {
    window.localStorage.removeItem(RESOURCE_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
  return []
}

function persistResources(_list: ResourceAsset[]) {
  try {
    window.localStorage.removeItem(RESOURCE_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}

export type BackendSyncStatus = 'idle' | 'online' | 'unauth' | 'offline'

export interface ResourceStoreState {
  hubOpen: boolean
  activeLibrary: ResourceLibraryKind
  assets: ResourceAsset[]
  assetsLoading: boolean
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
  ensureAssetDetails: (assetIds: Iterable<string | null | undefined>) => Promise<void>
  saveEditingAssetToBackend: (editedDoc: SceneDocument, thumbnailDataUrl?: string | null) => Promise<boolean>
  updateAssetRemote: (
    id: string,
    payload: { name: string; categoryId?: string; categoryName?: string; description: string },
  ) => Promise<boolean>
  duplicateAssetRemote: (id: string) => Promise<boolean>
  deleteAssetRemote: (id: string) => Promise<boolean>
  saveAssetFromNodes: (input: {
    kind: ResourceLibraryKind
    name: string
    categoryId?: string
    category?: string
    description?: string
    canvasMode: '2d' | '3d'
    width?: number
    height?: number
    nodes2d?: Node2D[]
    nodes3d?: Node3D[]
    dataBindings?: CustomProperty[]
    animBindings?: NodeAnimation[]
  }) => Promise<ResourceAsset>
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

let syncingResources: Promise<BackendSyncStatus> | null = null
const loadedResourceDetailIds = new Set<string>()
const loadingResourceDetailPromises = new Map<string, Promise<ResourceAsset | null>>()

function resolveResourceRefId(rawRef: string, assets: ResourceAsset[]): string {
  const trimmed = rawRef.trim()
  if (!trimmed) return ''
  const clean = trimmed.startsWith('panel:') ? trimmed.slice(6).trim() : trimmed
  if (!clean) return ''
  const byId = assets.find((asset) => asset.id === clean)
  if (byId) return byId.id
  const byName = assets.find((asset) => asset.name === clean)
  if (byName) return byName.id
  return clean
}

export const useResourceStore = create<ResourceStoreState>((set, get) => ({
  hubOpen: false,
  activeLibrary: loadActiveLibrary(),
  assets: loadResources(),
  assetsLoading: false,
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
      const page = await listRemoteCategories()
      const items = page?.list ?? []
      set({ categories: items })
      return items
    } catch {
      return get().categories
    }
  },

  syncFromBackend: async () => {
    if (syncingResources) return syncingResources
    set({
      assetsLoading: true,
      backendStatus: 'idle',
    })
    syncingResources = (async () => {
      try {
        const [page] = await Promise.all([
          listRemoteAssets(),
          get().syncCategoriesFromBackend(),
        ])
        const currentById = new Map(get().assets.map((asset) => [asset.id, asset]))
        const remoteAssets = (page?.list ?? []).map((meta) =>
          mergeRemoteMetaToResourceAsset(meta, currentById.get(meta.id)),
        )
        persistResources(remoteAssets)
        set({ assets: remoteAssets, assetsLoading: false, backendStatus: 'online' })
        return 'online'
      } catch (err) {
        const status: BackendSyncStatus = err instanceof ApiError && err.status === 401 ? 'unauth' : 'offline'
        set({ assetsLoading: false, backendStatus: status })
        return status
      } finally {
        syncingResources = null
      }
    })()
    return syncingResources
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
      throw err
    }
  },

  loadAssetForDesign: (assetId) => {
    const pending = loadingResourceDetailPromises.get(assetId)
    if (pending) return pending
    const task = (async () => {
      const existing = get().assets.find((a) => a.id === assetId)
      try {
        const detail = await getRemoteAssetDetail(assetId)
        const merged = mergeRemoteMetaToResourceAsset(detail.meta, existing, detail.content)
        const next = get().assets.map((a) => (a.id === assetId ? merged : a))
        if (!existing) next.unshift(merged)
        persistResources(next)
        loadedResourceDetailIds.add(assetId)
        set({ assets: next, backendStatus: 'online' })
        const nested = collectResourceAssetRefs(merged)
        nested.delete(assetId)
        if (nested.size > 0) void get().ensureAssetDetails(Array.from(nested))
        return merged
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          set({ backendStatus: 'unauth' })
        }
        return existing ?? null
      }
    })()
    loadingResourceDetailPromises.set(assetId, task)
    void task.finally(() => {
      if (loadingResourceDetailPromises.get(assetId) === task) {
        loadingResourceDetailPromises.delete(assetId)
      }
    })
    return task
  },

  ensureAssetDetails: async (assetIds) => {
    const queue = Array.from(assetIds)
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
    const visited = new Set<string>()
    while (queue.length > 0) {
      const rawRef = queue.shift()!
      const id = resolveResourceRefId(rawRef, get().assets)
      if (!id || visited.has(id)) continue
      visited.add(id)
      if (loadedResourceDetailIds.has(id)) {
        const existing = get().assets.find((asset) => asset.id === id)
        if (existing) {
          for (const ref of collectResourceAssetRefs(existing)) {
            if (ref !== id && !visited.has(resolveResourceRefId(ref, get().assets))) queue.push(ref)
          }
        }
        continue
      }
      const loaded = await get().loadAssetForDesign(id)
      if (!loaded) continue
      const nested = collectResourceAssetRefs(loaded)
      nested.delete(id)
      for (const ref of nested) {
        if (!visited.has(resolveResourceRefId(ref, get().assets))) queue.push(ref)
      }
    }
  },

  saveEditingAssetToBackend: async (editedDoc, thumbnailDataUrl) => {
    const { editingAssetId } = get()
    if (!editingAssetId) return false
    const current = get().assets.find((a) => a.id === editingAssetId)
    if (!current) return false

    const updated: ResourceAsset = {
      ...current,
      iconCanvas: diffIconCanvasConfig(current.iconCanvas),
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
      loadedResourceDetailIds.add(targetId)
      if (targetId !== editingAssetId) loadedResourceDetailIds.delete(editingAssetId)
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
      } else {
        set({ backendStatus: 'offline' })
      }
      throw err
    }
  },

  duplicateAssetRemote: async (id) => {
    try {
      const meta = await duplicateRemoteAsset(id)
      const src = get().assets.find((a) => a.id === id)
      const copy = mergeRemoteMetaToResourceAsset(meta, undefined, src ? { ...structuredClone(src), id: meta.id, name: meta.name } : undefined)
      const next = [copy, ...get().assets]
      persistResources(next)
      if (src && loadedResourceDetailIds.has(src.id)) loadedResourceDetailIds.add(copy.id)
      set({ assets: next, backendStatus: 'online' })
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ backendStatus: 'unauth' })
      } else {
        set({ backendStatus: 'offline' })
      }
      throw err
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
      } else {
        set({ backendStatus: 'offline' })
      }
      throw err
    }
  },

  updateAsset: (id, patch) => {
    const next = get().assets.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: nowIso() } : a))
    persistResources(next)
    set({ assets: next })
  },

  saveAssetFromNodes: async (input) => {
    const name = input.name.trim() || '导入资产'
    const category = input.category ?? '导入资源'
    const description = input.description ?? ''
    const { asset: created } = await get().createAssetRemote(input.kind, name, {
      categoryId: input.categoryId,
      categoryName: input.categoryId ? undefined : category,
      description,
      canvasMode: input.canvasMode,
    })
    const draft: ResourceAsset = {
      ...created,
      name,
      kind: input.kind,
      category: created.category || category,
      canvasMode: input.canvasMode,
      width: input.width ?? (input.kind === 'symbol' ? 60 : 360),
      height: input.height ?? (input.kind === 'symbol' ? 60 : 240),
      description,
      nodes2d: structuredClone(input.nodes2d ?? []),
      nodes3d: structuredClone((input.nodes3d ?? []).filter((n) => n.type !== 'light')),
      states: input.kind === 'image' ? [] : [{ id: 'st-default', name: '默认态' }],
      dataBindings: structuredClone(input.dataBindings ?? []),
      animBindings: structuredClone(input.animBindings ?? []),
    }
    try {
      const meta = await saveRemoteAssetDesign(created.id, draft)
      const synced = mergeRemoteMetaToResourceAsset(meta, draft, draft)
      const next = get().assets.map((a) => (a.id === created.id ? synced : a))
      persistResources(next)
      loadedResourceDetailIds.add(created.id)
      set({ assets: next, backendStatus: 'online' })
      return synced
    } catch (err) {
      void deleteRemoteAsset(created.id).catch(() => undefined)
      const next = get().assets.filter((a) => a.id !== created.id)
      persistResources(next)
      set({ assets: next })
      throw err
    }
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
    loadedResourceDetailIds.delete(id)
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
