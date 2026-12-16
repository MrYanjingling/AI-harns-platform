import {
  createBlankScene,
  createFactoryDemoScene,
  createGisDemoScene,
  createParkDemoScene,
  type SceneCategory,
  type SceneDocument,
} from '@twin-studio/schema'
import { create } from 'zustand'

const LEGACY_SCENES_KEY = 'twin-studio:scenes:v1'

const CATEGORY_STORAGE_KEYS: Record<SceneCategory, string> = {
  dashboard: 'twin-studio:scenes:dashboard:v1',
  scada: 'twin-studio:scenes:scada:v1',
  scene3d: 'twin-studio:scenes:scene3d:v1',
}

export function resolveSceneCategory(doc: Pick<SceneDocument, 'mode' | 'sceneCategory'>): SceneCategory {
  if (doc.sceneCategory) return doc.sceneCategory
  return doc.mode === '3d' ? 'scene3d' : 'scada'
}

function createDefaultScenesFor(category: SceneCategory): SceneDocument[] {
  const now = new Date().toISOString()
  if (category === 'scene3d') {
    return [
      { ...createParkDemoScene(), sceneCategory: 'scene3d', updatedAt: now },
      { ...createFactoryDemoScene(), sceneCategory: 'scene3d', updatedAt: now },
      { ...createGisDemoScene(), sceneCategory: 'scene3d', updatedAt: now },
    ]
  }
  return []
}

function loadCategoryFromStorage(category: SceneCategory): SceneDocument[] | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CATEGORY_STORAGE_KEYS[category])
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return (parsed as SceneDocument[]).map((s) => ({ ...s, sceneCategory: category }))
    }
  } catch {
    return null
  }
  return null
}

function persistCategory(category: SceneCategory, list: SceneDocument[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CATEGORY_STORAGE_KEYS[category], JSON.stringify(list))
  } catch {
    // ignore quota errors
  }
}

function loadAllCategories(): Record<SceneCategory, SceneDocument[]> {
  const storedDashboard = loadCategoryFromStorage('dashboard')
  const storedScada = loadCategoryFromStorage('scada')
  const stored3d = loadCategoryFromStorage('scene3d')

  if (storedDashboard !== null || storedScada !== null || stored3d !== null) {
    return {
      dashboard: storedDashboard ?? [],
      scada: storedScada ?? [],
      scene3d: stored3d ?? createDefaultScenesFor('scene3d'),
    }
  }

  // 首次升级：从旧版单列表迁移至三类独立存储
  const migrated: Record<SceneCategory, SceneDocument[]> = {
    dashboard: [],
    scada: [],
    scene3d: [],
  }
  if (typeof window !== 'undefined') {
    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_SCENES_KEY)
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as unknown
        if (Array.isArray(parsed) && parsed.length > 0) {
          for (const item of parsed as SceneDocument[]) {
            const cat = resolveSceneCategory(item)
            migrated[cat].push({ ...item, sceneCategory: cat })
          }
          persistCategory('dashboard', migrated.dashboard)
          persistCategory('scada', migrated.scada)
          persistCategory('scene3d', migrated.scene3d)
          return migrated
        }
      }
    } catch {
      // ignore malformed legacy data
    }
  }

  return {
    dashboard: createDefaultScenesFor('dashboard'),
    scada: createDefaultScenesFor('scada'),
    scene3d: createDefaultScenesFor('scene3d'),
  }
}

interface SceneListState {
  scenesByCategory: Record<SceneCategory, SceneDocument[]>
  createScene: (name: string, category: SceneCategory, description?: string) => SceneDocument
  updateSceneMeta: (id: string, category: SceneCategory, patch: { name: string; description: string }) => void
  saveScene: (doc: SceneDocument) => void
  duplicateScene: (id: string, category: SceneCategory) => void
  deleteScene: (id: string, category: SceneCategory) => void
}

export const useSceneListStore = create<SceneListState>((set, get) => ({
  scenesByCategory: loadAllCategories(),

  createScene: (name, category, description) => {
    const mode: '3d' | '2d' = category === 'scene3d' ? '3d' : '2d'
    const base = createBlankScene(mode)
    const defaultTitle =
      category === 'dashboard'
        ? '未命名数据大屏'
        : category === 'scada'
          ? '未命名工业组态'
          : '未命名三维场景'
    const created: SceneDocument = {
      ...base,
      id: `scene-${category}-${Date.now().toString(36)}`,
      name: name.trim() || defaultTitle,
      description: description?.trim() ?? '',
      mode,
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    }
    const prev = get().scenesByCategory
    const nextList = [created, ...prev[category]]
    persistCategory(category, nextList)
    set({ scenesByCategory: { ...prev, [category]: nextList } })
    return created
  },

  updateSceneMeta: (id, category, patch) => {
    const prev = get().scenesByCategory
    const nextList = prev[category].map((s) =>
      s.id === id
        ? {
            ...s,
            name: patch.name.trim() || s.name,
            description: patch.description.trim(),
            updatedAt: new Date().toISOString(),
          }
        : s,
    )
    persistCategory(category, nextList)
    set({ scenesByCategory: { ...prev, [category]: nextList } })
  },

  saveScene: (doc) => {
    const category = resolveSceneCategory(doc)
    const updated: SceneDocument = {
      ...structuredClone(doc),
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    }
    const prev = get().scenesByCategory
    const curList = prev[category]
    const exists = curList.some((s) => s.id === doc.id)
    const nextList = exists
      ? curList.map((s) => (s.id === doc.id ? updated : s))
      : [updated, ...curList]
    persistCategory(category, nextList)
    set({ scenesByCategory: { ...prev, [category]: nextList } })
  },

  duplicateScene: (id, category) => {
    const prev = get().scenesByCategory
    const src = prev[category].find((s) => s.id === id)
    if (!src) return
    const copy: SceneDocument = {
      ...structuredClone(src),
      id: `scene-${category}-${Date.now().toString(36)}`,
      name: `${src.name} (副本)`,
      sceneCategory: category,
      updatedAt: new Date().toISOString(),
    }
    const nextList = [copy, ...prev[category]]
    persistCategory(category, nextList)
    set({ scenesByCategory: { ...prev, [category]: nextList } })
  },

  deleteScene: (id, category) => {
    const prev = get().scenesByCategory
    const nextList = prev[category].filter((s) => s.id !== id)
    persistCategory(category, nextList)
    set({ scenesByCategory: { ...prev, [category]: nextList } })
  },
}))
