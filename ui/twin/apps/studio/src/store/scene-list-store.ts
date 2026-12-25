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
  listRemoteScenes,
  updateRemoteScene,
} from '@/api/scene-api'

export function resolveSceneCategory(doc: Pick<SceneDocument, 'mode' | 'sceneCategory'>): SceneCategory {
  if (doc.sceneCategory) return doc.sceneCategory
  return doc.mode === '3d' ? 'scene3d' : 'scada'
}

async function fetchAllCategoryScenes(category: SceneCategory): Promise<SceneDocument[]> {
  const all: SceneDocument[] = []
  let page = 1
  while (true) {
    const res = await listRemoteScenes({ category, page, pageSize: 100 })
    const list = Array.isArray(res?.list) ? res.list : []
    all.push(...list)
    if (list.length === 0 || all.length >= (res?.total ?? 0)) break
    page += 1
  }
  return all
}

interface SceneListState {
  scenesByCategory: Record<SceneCategory, SceneDocument[]>
  loading: boolean
  syncFromBackend: () => Promise<void>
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

export const useSceneListStore = create<SceneListState>((set, get) => ({
  scenesByCategory: { dashboard: [], scada: [], scene3d: [] },
  loading: false,

  syncFromBackend: () => {
    if (syncing) return syncing
    syncing = (async () => {
      set({ loading: true })
      try {
        const [dashboard, scada, scene3d] = await Promise.all([
          fetchAllCategoryScenes('dashboard'),
          fetchAllCategoryScenes('scada'),
          fetchAllCategoryScenes('scene3d'),
        ])
        set({ scenesByCategory: { dashboard, scada, scene3d } })
      } finally {
        set({ loading: false })
        syncing = null
      }
    })()
    return syncing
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
    const prev = get().scenesByCategory
    set({
      scenesByCategory: {
        ...prev,
        [category]: [created, ...prev[category].filter((scene) => scene.id !== created.id)],
      },
    })
    return created
  },

  updateSceneMeta: async (id, category, patch) => {
    const prev = get().scenesByCategory
    const target = prev[category].find((scene) => scene.id === id)
    if (!target) throw new Error('场景不存在')
    const updated = await updateRemoteScene({
      ...structuredClone(target),
      name: patch.name.trim(),
      description: patch.description.trim(),
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    })
    const cur = get().scenesByCategory
    set({
      scenesByCategory: {
        ...cur,
        [category]: cur[category].map((scene) => (scene.id === id ? updated : scene)),
      },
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
    const exists = list.some((scene) => scene.id === updated.id)
    const nextList = exists
      ? list.map((scene) => (scene.id === updated.id ? updated : scene))
      : [updated, ...list]
    set({ scenesByCategory: { ...prev, [category]: nextList } })
    return updated
  },

  duplicateScene: async (id, category) => {
    const created = await duplicateRemoteScene(id)
    const prev = get().scenesByCategory
    set({
      scenesByCategory: {
        ...prev,
        [category]: [created, ...prev[category]],
      },
    })
    return created
  },

  deleteScene: async (id, category) => {
    await deleteRemoteScene(id)
    const prev = get().scenesByCategory
    set({
      scenesByCategory: {
        ...prev,
        [category]: prev[category].filter((scene) => scene.id !== id),
      },
    })
  },
}))
