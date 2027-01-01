import {
  createBlankScene,
  type SceneCategory,
  type SceneDocument,
} from '@twin-studio/schema'
import { create } from 'zustand'

import {
  createRemoteScene,
  deleteRemoteScene,
  duplicateRemoteScene,
  getRemoteScene,
  listRemoteScenes,
  updateRemoteScene,
  type SceneSummary,
} from '@/api/scene-api'

export function resolveSceneCategory(doc: Pick<SceneDocument, 'mode' | 'sceneCategory'>): SceneCategory {
  if (doc.sceneCategory) return doc.sceneCategory
  return doc.mode === '3d' ? 'scene3d' : 'scada'
}

async function fetchCategorySummaries(category: SceneCategory): Promise<SceneSummary[]> {
  const res = await listRemoteScenes({ category })
  return Array.isArray(res?.list) ? res.list : []
}

function sceneToSummary(doc: SceneDocument, publishStatus = 0): SceneSummary {
  const raw = doc as SceneDocument & {
    createdAt?: string
    createdBy?: string
    updatedBy?: string
  }
  return {
    id: doc.id,
    version: doc.version ?? '1.0.0',
    publishStatus,
    sceneCategory: resolveSceneCategory(doc),
    name: doc.name,
    description: doc.description ?? '',
    mode: doc.mode,
    thumbnailUrl: doc.thumbnailUrl ?? '',
    createdBy: raw.createdBy ?? '',
    updatedBy: raw.updatedBy ?? '',
    createdAt: raw.createdAt ?? doc.updatedAt ?? '',
    updatedAt: doc.updatedAt ?? '',
  }
}

interface SceneListState {
  scenesByCategory: Record<SceneCategory, SceneSummary[]>
  sceneDetails: Record<string, SceneDocument>
  sceneDetailLoading: Record<string, boolean>
  sceneDetailErrors: Record<string, string>
  summariesLoaded: Record<SceneCategory, boolean>
  loading: boolean
  syncFromBackend: () => Promise<void>
  syncCategory: (category: SceneCategory) => Promise<SceneSummary[]>
  ensureSceneSummaries: () => Promise<void>
  loadSceneDetail: (id: string, options?: { force?: boolean }) => Promise<SceneDocument>
  loadSceneDetails: (ids: string[], options?: { force?: boolean }) => Promise<void>
  createScene: (name: string, category: SceneCategory, description?: string) => Promise<SceneDocument>
  updateSceneMeta: (
    id: string,
    category: SceneCategory,
    patch: { name: string; description: string },
  ) => Promise<SceneDocument>
  saveScene: (doc: SceneDocument) => Promise<SceneDocument>
  duplicateScene: (id: string, category: SceneCategory) => Promise<SceneDocument>
  deleteScene: (id: string, category: SceneCategory) => Promise<void>
}

let syncing: Promise<void> | null = null
let summariesPromise: Promise<void> | null = null
const syncingCategories = new Map<SceneCategory, Promise<SceneSummary[]>>()
const loadingDetails = new Map<string, Promise<SceneDocument>>()
const SUMMARY_CATEGORIES: SceneCategory[] = ['dashboard', 'scada', 'scene3d']

const SCENE_REF_KEYS = new Set(['embedSceneId', 'targetSceneId', 'sceneId', 'bannerSceneId'])
const SCENE_URL_ACTION_TYPES = new Set(['switchPage', 'switchScene', 'openDialog'])

export function collectSceneReferenceIds(value: unknown, output = new Set<string>()): Set<string> {
  const seen = new Set<object>()
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    if (seen.has(node)) return
    seen.add(node)
    if (Array.isArray(node)) {
      for (const item of node) walk(item)
      return
    }
    const rec = node as Record<string, unknown>
    const actionType = typeof rec.type === 'string' ? rec.type : ''
    for (const [key, item] of Object.entries(rec)) {
      if (
        (SCENE_REF_KEYS.has(key) || (key === 'sceneURL' && SCENE_URL_ACTION_TYPES.has(actionType))) &&
        typeof item === 'string'
      ) {
        const id = item.trim()
        if (id) output.add(id)
      }
      walk(item)
    }
  }
  walk(value)
  return output
}

export const useSceneListStore = create<SceneListState>((set, get) => ({
  scenesByCategory: { dashboard: [], scada: [], scene3d: [] },
  sceneDetails: {},
  sceneDetailLoading: {},
  sceneDetailErrors: {},
  summariesLoaded: { dashboard: false, scada: false, scene3d: false },
  loading: false,

  syncCategory: (category) => {
    const existing = syncingCategories.get(category)
    if (existing) return existing
    set((state) => ({
      loading: true,
      scenesByCategory: { ...state.scenesByCategory, [category]: [] },
      sceneDetails: Object.fromEntries(
        Object.entries(state.sceneDetails).filter(
          ([, detail]) => resolveSceneCategory(detail) !== category,
        ),
      ),
    }))
    const task = fetchCategorySummaries(category)
      .then((list) => {
        set((state) => ({
          scenesByCategory: { ...state.scenesByCategory, [category]: list },
          summariesLoaded: { ...state.summariesLoaded, [category]: true },
        }))
        return list
      })
      .finally(() => {
        syncingCategories.delete(category)
        if (syncingCategories.size === 0) set({ loading: false })
      })
    syncingCategories.set(category, task)
    return task
  },

  ensureSceneSummaries: () => {
    const missing = SUMMARY_CATEGORIES.filter((category) => !get().summariesLoaded[category])
    if (missing.length === 0) return Promise.resolve()
    if (summariesPromise) return summariesPromise
    set({ loading: true })
    summariesPromise = Promise.all(
      missing.map((category) =>
        fetchCategorySummaries(category)
          .then((list) => {
            set((state) => ({
              scenesByCategory: { ...state.scenesByCategory, [category]: list },
              summariesLoaded: { ...state.summariesLoaded, [category]: true },
            }))
          })
          .catch(() => undefined),
      ),
    )
      .then(() => undefined)
      .finally(() => {
        set({ loading: false })
        summariesPromise = null
      })
    return summariesPromise
  },

  syncFromBackend: () => {
    if (syncing) return syncing
    syncing = (async () => {
      set({
        loading: true,
        scenesByCategory: { dashboard: [], scada: [], scene3d: [] },
        sceneDetails: {},
      })
      try {
        const [dashboard, scada, scene3d] = await Promise.all([
          fetchCategorySummaries('dashboard'),
          fetchCategorySummaries('scada'),
          fetchCategorySummaries('scene3d'),
        ])
        set({ scenesByCategory: { dashboard, scada, scene3d } })
      } finally {
        set({ loading: false })
        syncing = null
      }
    })()
    return syncing
  },

  loadSceneDetail: (id, options) => {
    const cached = get().sceneDetails[id]
    if (!options?.force && cached) return Promise.resolve(cached)
    const existing = loadingDetails.get(id)
    if (existing) return existing
    set((state) => {
      const errors = { ...state.sceneDetailErrors }
      delete errors[id]
      return {
        sceneDetailLoading: { ...state.sceneDetailLoading, [id]: true },
        sceneDetailErrors: errors,
      }
    })
    const task = getRemoteScene(id)
      .then((doc) => {
        set((state) => {
          const loading = { ...state.sceneDetailLoading }
          delete loading[id]
          const errors = { ...state.sceneDetailErrors }
          delete errors[id]
          return {
            sceneDetails: { ...state.sceneDetails, [id]: doc },
            sceneDetailLoading: loading,
            sceneDetailErrors: errors,
          }
        })
        return doc
      })
      .catch((error) => {
        set((state) => {
          const loading = { ...state.sceneDetailLoading }
          delete loading[id]
          return {
            sceneDetailLoading: loading,
            sceneDetailErrors: {
              ...state.sceneDetailErrors,
              [id]: error instanceof Error ? error.message : '加载场景详情失败',
            },
          }
        })
        throw error
      })
      .finally(() => {
        loadingDetails.delete(id)
      })
    loadingDetails.set(id, task)
    return task
  },

  loadSceneDetails: async (ids, options) => {
    const unique = Array.from(new Set(ids.filter(Boolean))).filter(
      (id) => options?.force || !get().sceneDetails[id],
    )
    if (unique.length === 0) return
    await Promise.all(
      unique.map((id) =>
        get()
          .loadSceneDetail(id, options)
          .catch(() => undefined),
      ),
    )
  },

  createScene: async (name, category, description) => {
    const mode: '3d' | '2d' = category === 'scene3d' ? '3d' : '2d'
    const base = createBlankScene(mode)
    const defaultTitle =
      category === 'dashboard'
        ? '未命名数据大屏'
        : category === 'scada'
          ? '未命名工业组态'
          : '未命名三维场景'
    const draft: SceneDocument = {
      ...base,
      name: name.trim() || defaultTitle,
      description: description?.trim() ?? '',
      mode,
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    }
    const created = await createRemoteScene(draft)
    const summary = sceneToSummary(created, 0)
    const prev = get().scenesByCategory
    set({
      scenesByCategory: {
        ...prev,
        [category]: [summary, ...prev[category].filter((scene) => scene.id !== summary.id)],
      },
      sceneDetails: { ...get().sceneDetails, [created.id]: created },
    })
    return created
  },

  updateSceneMeta: async (id, category, patch) => {
    const detail = await get().loadSceneDetail(id, { force: true })
    const updated = await updateRemoteScene({
      ...structuredClone(detail),
      name: patch.name.trim(),
      description: patch.description.trim(),
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    })
    const cur = get().scenesByCategory
    const prevSummary = cur[category].find((scene) => scene.id === id)
    const summary = sceneToSummary(updated, prevSummary?.publishStatus ?? 0)
    summary.publishNodes = prevSummary?.publishNodes
    const exists = cur[category].some((scene) => scene.id === id)
    set({
      scenesByCategory: {
        ...cur,
        [category]: exists
          ? cur[category].map((scene) => (scene.id === id ? summary : scene))
          : [summary, ...cur[category]],
      },
      sceneDetails: { ...get().sceneDetails, [id]: updated },
    })
    return updated
  },

  saveScene: async (doc) => {
    const category = resolveSceneCategory(doc)
    const updatedDraft: SceneDocument = {
      ...structuredClone(doc),
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    }
    const updated = await updateRemoteScene(updatedDraft)
    const prev = get().scenesByCategory
    const list = prev[category]
    const prevSummary = list.find((scene) => scene.id === updated.id)
    const summary = sceneToSummary(updated, prevSummary?.publishStatus ?? 0)
    summary.publishNodes = prevSummary?.publishNodes
    const exists = list.some((scene) => scene.id === updated.id)
    const nextList = exists
      ? list.map((scene) => (scene.id === updated.id ? summary : scene))
      : [summary, ...list]
    set({
      scenesByCategory: { ...prev, [category]: nextList },
      sceneDetails: { ...get().sceneDetails, [updated.id]: updated },
    })
    return updated
  },

  duplicateScene: async (id, category) => {
    const created = await duplicateRemoteScene(id)
    const summary = sceneToSummary(created, 0)
    const prev = get().scenesByCategory
    set({
      scenesByCategory: {
        ...prev,
        [category]: [summary, ...prev[category]],
      },
      sceneDetails: { ...get().sceneDetails, [created.id]: created },
    })
    return created
  },

  deleteScene: async (id, category) => {
    await deleteRemoteScene(id)
    const prev = get().scenesByCategory
    const nextDetails = { ...get().sceneDetails }
    delete nextDetails[id]
    set({
      scenesByCategory: {
        ...prev,
        [category]: prev[category].filter((scene) => scene.id !== id),
      },
      sceneDetails: nextDetails,
    })
  },
}))
