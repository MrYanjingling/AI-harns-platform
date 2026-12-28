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

function sceneToSummary(doc: SceneDocument): SceneSummary {
  const raw = doc as SceneDocument & {
    createdAt?: string
    createdBy?: string
    updatedBy?: string
  }
  return {
    id: doc.id,
    version: doc.version ?? '1.0.0',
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
  loading: boolean
  syncFromBackend: () => Promise<void>
  syncCategory: (category: SceneCategory) => Promise<SceneSummary[]>
  loadSceneDetail: (id: string) => Promise<SceneDocument>
  loadSceneDetails: (ids: string[]) => Promise<void>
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
const syncingCategories = new Map<SceneCategory, Promise<SceneSummary[]>>()
const loadingDetails = new Map<string, Promise<SceneDocument>>()

export const useSceneListStore = create<SceneListState>((set, get) => ({
  scenesByCategory: { dashboard: [], scada: [], scene3d: [] },
  sceneDetails: {},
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

  loadSceneDetail: (id) => {
    const existing = loadingDetails.get(id)
    if (existing) return existing
    const task = getRemoteScene(id)
      .then((doc) => {
        set((state) => ({
          sceneDetails: { ...state.sceneDetails, [id]: doc },
        }))
        return doc
      })
      .finally(() => {
        loadingDetails.delete(id)
      })
    loadingDetails.set(id, task)
    return task
  },

  loadSceneDetails: async (ids) => {
    const unique = Array.from(new Set(ids.filter(Boolean))).filter((id) => !get().sceneDetails[id])
    if (unique.length === 0) return
    await Promise.all(
      unique.map((id) =>
        get()
          .loadSceneDetail(id)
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
    const summary = sceneToSummary(created)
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
    const detail = await get().loadSceneDetail(id)
    const updated = await updateRemoteScene({
      ...structuredClone(detail),
      name: patch.name.trim(),
      description: patch.description.trim(),
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    })
    const summary = sceneToSummary(updated)
    const cur = get().scenesByCategory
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
    const summary = sceneToSummary(updated)
    const prev = get().scenesByCategory
    const list = prev[category]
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
    const summary = sceneToSummary(created)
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
