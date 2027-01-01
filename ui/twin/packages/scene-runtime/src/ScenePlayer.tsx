import {
  collectNode2DAnimations,
  makeRuntimeAnimKey,
  registerComponentEventRuntimeHook,
  resolveNodes2DBindings,
  runNodeComponentEvent,
  type RuntimeNodeAnimPlayState,
  type RuntimePanel2DState,
} from '@twin-studio/engine-2d'
import {
  DEFAULT_CANVAS2D_CONFIG,
  type CameraBookmark,
  type Canvas2DSceneEventKey,
  type Environment3DSpec,
  type Node2D,
  type Node3D,
  type NodeEventTrigger,
  type ResourceAsset,
  type SceneDocument,
  type SceneLayer,
} from '@twin-studio/schema'
import { CircleAlert } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { create, useStore, type StoreApi } from 'zustand'

import type { SceneRuntimeAdapter } from './adapter'
import {
  Canvas2DPreviewSession,
  createNode2DDataProxy,
  createScadaRuntime,
  createView2DProxy,
  detectNode2DValueChange,
  executeCanvas2DDrawingEvent,
  executeCanvas2DNodeTrigger,
  executeCanvas2DSceneEvent,
  extractQueryPayloadRecord,
  type RuntimeDialogState,
  type StudioRuntimeHost,
} from './canvas2d-event-runtime'
import { runConnectionHandlersWithHost } from './connection-handlers'
import {
  collectBoundDatasetIds,
  collectBoundIoTDevicesByDataset,
  collectSceneReferenceIds,
  computeBoundDatasetSessionKey,
} from './data-coordinator'
import { DatasetStreamManager, isStreamingDatasetType } from './dataset-stream'
import { getPreviewResolution, PreviewStageFrame } from './PreviewStageFrame'
import { ScenePreviewStage } from './ScenePreviewStage'

interface RuntimeConfirmRequest {
  title: string
  message: string
  resolve: (confirmed: boolean) => void
}

interface StandaloneRuntimeState {
  document: SceneDocument
  resourceAssets: ResourceAsset[]
  embeddedScenes: Record<string, SceneDocument>
  sceneDetailErrors: Record<string, string>
  selectedId: string | null
  selectedIds: string[]
  roamActive: boolean
  firstPerson: boolean
  activeBookmark: CameraBookmark | null
  animationPlaying: boolean
  animationTime: number
  toastMessage: string | null
  runtimeVariables: Record<string, unknown>
  runtimeQueries: Record<string, unknown>
  runtimeDialog: RuntimeDialogState | null
  runtimePanels2D: RuntimePanel2DState[]
  runtimeConfirm: RuntimeConfirmRequest | null
  sceneHistoryStack: SceneDocument[]
  runtimeNodeAnims: Record<string, RuntimeNodeAnimPlayState>
  previewStartedAtMs: number
  datasetRuntimeData: Record<string, unknown>
  optimisticNodePatches: Record<string, Partial<Node2D>>
  knownDatasetNameMap: Record<string, string>

  setSelectedId: (id: string | null, multi?: boolean) => void
  setSelectedIds: (ids: string[]) => void
  updateNode2D: (id: string, patch: Partial<Node2D>) => void
  updateNode3D: (id: string, patch: Partial<Node3D>) => void
  updateEnvironment3D: (patch: Partial<Environment3DSpec>) => void
  updateCanvas2D: (patch: Record<string, unknown>) => void
  updateLayer: (id: string, patch: Partial<SceneLayer>) => void
  openRuntimePanel2D: (panel: RuntimePanel2DState) => void
  closeRuntimePanel2D: (panelId?: string, autoCloseOnly?: boolean) => void
  closeRuntimeDialog: () => void
  setDatasetRuntimeEntry: (datasetId: string, data: unknown) => void
  clearDatasetRuntimeData: () => void
  registerKnownDatasets: (items: Array<{ id: string; name?: string }>) => void
  rollbackNodeControlValue: (nodeId: string, eventObj: Record<string, unknown>) => void
  controlRuntimeNodeAnimation: (opts: {
    nodeIdOrTag: string
    animNameOrId?: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
    seriesId?: string
  }) => void
  controlRuntimeSeriesAnimation: (opts: {
    seriesId: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
  }) => void
  requestRuntimeConfirm: (title: string, message: string) => Promise<boolean>
  resolveRuntimeConfirm: (confirmed: boolean) => void
  triggerNodeEvents: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  triggerCanvas2DEvent: (eventKey: Canvas2DSceneEventKey, eventData?: Record<string, unknown>) => void
  mergeResourceAssets: (assets: ResourceAsset[]) => void
  registerLoadedScene: (key: string, doc: SceneDocument, assets?: ResourceAsset[]) => void
  recordSceneLoadError: (key: string, errMsg: string) => void
  showToast: (msg: string | null) => void
}

const DEFAULT_LAYER: SceneLayer = {
  id: 'layer-default',
  name: '默认业务层',
  visible: true,
  locked: false,
  selectable: true,
  movable: true,
  editable: true,
  color: '#38bdf8',
}

function normalizeRuntimeSceneLayers(doc: SceneDocument): SceneDocument {
  const baseLayers = doc.layers && doc.layers.length > 0 ? doc.layers : [{ ...DEFAULT_LAYER }]
  const layers = baseLayers.map((layer) => ({
    ...DEFAULT_LAYER,
    ...layer,
    visible: layer.visible !== false,
    locked: Boolean(layer.locked),
    selectable: layer.selectable !== false,
    movable: layer.movable !== false,
    editable: layer.editable !== false,
  }))
  const defaultLayerId = layers[0]?.id ?? DEFAULT_LAYER.id
  const normalizeNodes = <T extends { layerId?: string }>(nodes: T[]): T[] =>
    (nodes ?? []).map((n) => (n.layerId ? n : { ...n, layerId: defaultLayerId }))
  const nodes2d = normalizeNodes(doc.nodes2d ?? []).map((node) =>
    node.type === 'image' &&
    (!node.fill || node.fill.trim().toLowerCase() === '#ffffff')
      ? { ...node, fill: 'transparent' }
      : node,
  )
  return {
    ...doc,
    canvas2d: { ...DEFAULT_CANVAS2D_CONFIG, ...(doc.canvas2d ?? {}) },
    layers,
    nodes2d,
    nodes3d: normalizeNodes(doc.nodes3d ?? []),
  }
}

function nodeReferencesDataset(node: Node2D, datasetId: string): boolean {
  for (const b of node.bindings ?? []) {
    if (b.sourceType !== 'dataset' || !b.datasetConfig) continue
    if (b.datasetConfig.items.some((it) => it.datasetId === datasetId)) return true
  }
  if (node.chartData?.sourceMode === 'datasource' && node.chartData.bindingSlot?.datasetConfig) {
    if (node.chartData.bindingSlot.datasetConfig.items.some((it) => it.datasetId === datasetId)) {
      return true
    }
  }
  return false
}

function nodeHasAnyDatasetBinding(node: Node2D): boolean {
  for (const b of node.bindings ?? []) {
    if (b.sourceType === 'dataset' && (b.datasetConfig?.items?.length ?? 0) > 0) return true
  }
  if (
    node.chartData?.sourceMode === 'datasource' &&
    (node.chartData.bindingSlot?.datasetConfig?.items?.length ?? 0) > 0
  ) {
    return true
  }
  return false
}

function buildMergedRuntimeData(state: StandaloneRuntimeState): Record<string, unknown> {
  return {
    ...state.datasetRuntimeData,
    ...state.runtimeQueries,
    ...state.runtimeVariables,
    variables: state.runtimeVariables,
    queries: state.runtimeQueries,
  }
}

function resolveEffectiveNode(node: Node2D, state: StandaloneRuntimeState): Node2D {
  const bound = resolveNodes2DBindings([node], [], buildMergedRuntimeData(state))[0] ?? node
  const optimistic = state.optimisticNodePatches[node.id]
  return optimistic ? { ...bound, ...optimistic } : bound
}

function resolveConnOrDatasetIds(state: StandaloneRuntimeState, rawKey: string): string[] {
  const trimmed = (rawKey || '').trim()
  const connections = state.document.connections ?? []
  if (!trimmed) {
    const def = connections.find((c) => c.isDefault && c.datasetId)
    if (def?.datasetId) return [def.datasetId]
    if (connections.length === 1 && connections[0]?.datasetId) return [connections[0].datasetId]
    return []
  }
  const matched = connections
    .filter((c) => c.id === trimmed || c.name === trimmed || c.datasetId === trimmed)
    .map((c) => (c.datasetId || '').trim())
    .filter(Boolean)
  if (matched.length > 0) return Array.from(new Set(matched))
  const mappedId = state.knownDatasetNameMap[trimmed]
  return [mappedId || trimmed]
}

interface StandaloneRuntimeController {
  store: StoreApi<StandaloneRuntimeState>
  host: StudioRuntimeHost
  previewSession: Canvas2DPreviewSession
  streamManager: DatasetStreamManager
  ensureSceneLoaded: (sceneIdOrName: string) => Promise<SceneDocument | undefined>
}

function createStandaloneController(
  initialDoc: SceneDocument,
  initialAssets: ResourceAsset[],
  initialVariables: Record<string, unknown>,
  adapterRef: { current: SceneRuntimeAdapter },
  onToast?: (message: string) => void,
): StandaloneRuntimeController {
  const previewSession = new Canvas2DPreviewSession()
  const streamManager = new DatasetStreamManager({
    buildStreamUrl: (datasetId, deviceKeys) => adapterRef.current.buildStreamUrl(datasetId, deviceKeys),
    controlHttpFallback: (datasetId, actions) => {
      if (adapterRef.current.controlDatasetHttpFallback) {
        return adapterRef.current.controlDatasetHttpFallback(datasetId, actions)
      }
      return Promise.reject(new Error('当前运行环境未配置 HTTP 反控回退接口'))
    },
  })

  const inflightScenes = new Map<string, Promise<SceneDocument | undefined>>()
  let suppressValueChangeEmit = false
  let hostRef: StudioRuntimeHost | null = null

  const normalizedEntry = normalizeRuntimeSceneLayers(structuredClone(initialDoc))
  const initialEmbedded: Record<string, SceneDocument> = {
    [normalizedEntry.id]: normalizedEntry,
  }

  const ensureSceneLoaded = async (sceneIdOrName: string): Promise<SceneDocument | undefined> => {
    const key = sceneIdOrName.trim()
    if (!key) return undefined
    const curState = store.getState()
    if (curState.embeddedScenes[key]) return curState.embeddedScenes[key]
    for (const sc of Object.values(curState.embeddedScenes)) {
      if (sc.id === key || sc.name === key) return sc
    }
    if (!adapterRef.current.loadScene) return undefined
    const existingPromise = inflightScenes.get(key)
    if (existingPromise) return existingPromise

    const promise = adapterRef.current
      .loadScene(key)
      .then((bundle) => {
        if (!bundle || !bundle.scene) {
          store.getState().recordSceneLoadError(key, '目标场景未授权或不存在')
          return undefined
        }
        const normalized = normalizeRuntimeSceneLayers(bundle.scene)
        store.getState().registerLoadedScene(key, normalized, bundle.resources)
        return normalized
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err)
        store.getState().recordSceneLoadError(key, msg)
        return undefined
      })
      .finally(() => {
        inflightScenes.delete(key)
      })
    inflightScenes.set(key, promise)
    return promise
  }

  const store = create<StandaloneRuntimeState>()((set, get) => {
    const buildHost = (): StudioRuntimeHost => ({
      getDocument: () => get().document,
      getStudioMode: () => 'preview',
      getSelectedIds: () => get().selectedIds,
      setSelectedIds: (ids) => get().setSelectedIds(ids),
      updateNode2D: (id, patch) => get().updateNode2D(id, patch),
      updateCanvas2D: (patch) => get().updateCanvas2D(patch),
      updateLayer: (id, patch) => get().updateLayer(id, patch),
      replaceDocumentInCurrentMode: (doc) =>
        set({
          document: normalizeRuntimeSceneLayers(doc),
          selectedId: null,
          selectedIds: [],
          runtimePanels2D: [],
          runtimeDialog: null,
        }),
      setAnimationPlaying: (playing) => set({ animationPlaying: playing }),
      getAnimationPlaying: () => get().animationPlaying,
      showToast: (msg) => get().showToast(msg),
      getVariables: () => get().runtimeVariables,
      setVariableValue: (key, value) =>
        set((s) => ({
          runtimeVariables: { ...s.runtimeVariables, [key]: value },
        })),
      getQueriesCache: () => get().runtimeQueries,
      setQueryCacheValue: (key, value) =>
        set((s) => ({
          runtimeQueries: { ...s.runtimeQueries, [key]: value },
        })),
      openRuntimeDialog: (dialog) => {
        set({ runtimeDialog: { ...dialog, open: true } })
        if (dialog.sceneId) {
          void ensureSceneLoaded(dialog.sceneId)
        }
      },
      closeRuntimeDialog: () => set({ runtimeDialog: null }),
      getRuntimePanels2D: () => get().runtimePanels2D,
      openRuntimePanel2D: (panel) => get().openRuntimePanel2D(panel),
      closeRuntimePanel2D: (panelId, autoCloseOnly) => get().closeRuntimePanel2D(panelId, autoCloseOnly),
      getDatasetRuntimeData: () => get().datasetRuntimeData,
      resolvePanelQueryData: async (queryOrDatasetKey) => {
        const key = queryOrDatasetKey.trim()
        if (!key) return null
        const state = get()
        const mappedIds = resolveConnOrDatasetIds(state, key)
        const dsId = mappedIds[0] || key
        if (state.datasetRuntimeData[dsId] !== undefined) {
          return extractQueryPayloadRecord(state.datasetRuntimeData[dsId])
        }
        if (state.runtimeQueries[key] !== undefined) {
          return extractQueryPayloadRecord(state.runtimeQueries[key])
        }
        try {
          const res = await adapterRef.current.executeDataset(dsId)
          if (res.ok && res.data !== undefined) {
            get().setDatasetRuntimeEntry(dsId, res.data)
            return extractQueryPayloadRecord(res.data)
          }
        } catch {
          // keep null on transient failure
        }
        return null
      },
      executeDatasetQuery: async (datasetKey, params, isControl) => {
        if (isControl && adapterRef.current.allowControl === false) {
          throw new Error('当前访问链接为只读模式，已禁用反控下发')
        }
        const ids = resolveConnOrDatasetIds(get(), datasetKey)
        const dsId = ids[0] || datasetKey.trim()
        const strParams: Record<string, string> = {}
        if (params && typeof params === 'object') {
          for (const [k, v] of Object.entries(params)) {
            if (v !== undefined && v !== null) {
              strParams[k] = typeof v === 'object' ? JSON.stringify(v) : String(v)
            }
          }
        }
        const res = await adapterRef.current.executeDataset(dsId, strParams, isControl)
        if (!res.ok) {
          throw new Error(res.message || '数据集执行失败')
        }
        if (!isControl && res.data !== undefined) {
          get().setDatasetRuntimeEntry(dsId, res.data)
        }
        return res.data
      },
      resolveTargetScene: (sceneIdOrName) => {
        const trimmed = sceneIdOrName.trim()
        if (!trimmed) return undefined
        const cur = get().embeddedScenes
        if (cur[trimmed]) return cur[trimmed]
        for (const sc of Object.values(cur)) {
          if (sc.id === trimmed || sc.name === trimmed) return sc
        }
        return ensureSceneLoaded(trimmed)
      },
      requestConfirm: (title, message) => get().requestRuntimeConfirm(title, message),
      pushSceneHistory: (doc) =>
        set((s) => ({
          sceneHistoryStack: [...s.sceneHistoryStack.slice(-19), structuredClone(doc)],
        })),
      popSceneHistory: () => {
        const stack = get().sceneHistoryStack
        if (stack.length === 0) return undefined
        const last = stack[stack.length - 1]
        set({ sceneHistoryStack: stack.slice(0, -1) })
        return last
      },
      getResourceAssets: () => get().resourceAssets,
      getRuntimeNodeAnims: () => get().runtimeNodeAnims,
      controlRuntimeNodeAnimation: (opts) => get().controlRuntimeNodeAnimation(opts),
      controlRuntimeSeriesAnimation: (opts) => get().controlRuntimeSeriesAnimation(opts),
      connectDatasetStream: (connectionNameOrDatasetId) => {
        const ids = resolveConnOrDatasetIds(get(), connectionNameOrDatasetId)
        let ok = false
        for (const id of ids) {
          if (streamManager.connect(id)) ok = true
        }
        return ok
      },
      disconnectDatasetStream: (connectionNameOrDatasetId) => {
        const ids = resolveConnOrDatasetIds(get(), connectionNameOrDatasetId)
        let ok = false
        for (const id of ids) {
          if (streamManager.disconnect(id)) ok = true
        }
        return ok
      },
      sendConnectionMessage: async (connectionNameOrDatasetId, params) => {
        if (adapterRef.current.allowControl === false) {
          throw new Error('当前访问链接为只读模式，已禁用反控下发')
        }
        const ids = resolveConnOrDatasetIds(get(), connectionNameOrDatasetId)
        const targetId = ids[0] || connectionNameOrDatasetId.trim()
        if (!targetId) throw new Error('未找到可发送消息的连接')
        await streamManager.sendMessage(targetId, params)
      },
      controlGatewayDataset: async (datasetIdOrName, actions) => {
        if (adapterRef.current.allowControl === false) {
          throw new Error('当前访问链接为只读模式，已禁用反控下发')
        }
        const ids = resolveConnOrDatasetIds(get(), datasetIdOrName)
        const targetId = ids[0] || datasetIdOrName.trim()
        return streamManager.sendControl(targetId, actions, 10000, adapterRef.current.sessionId)
      },
      rollbackNodeControlValue: (nodeId, eventObj) => get().rollbackNodeControlValue(nodeId, eventObj),
      schedulePreviewTimeout: (fn, delayMs) => previewSession.registerTimeout(fn, delayMs),
      restartPreviewSession: () => {
        if (hostRef) previewSession.start(hostRef)
      },
    })

    hostRef = buildHost()

    return {
      document: normalizedEntry,
      resourceAssets: [...initialAssets],
      embeddedScenes: initialEmbedded,
      sceneDetailErrors: {},
      selectedId: null,
      selectedIds: [],
      roamActive: false,
      firstPerson: false,
      activeBookmark: null,
      animationPlaying: false,
      animationTime: 0,
      toastMessage: null,
      runtimeVariables: { ...initialVariables },
      runtimeQueries: {},
      runtimeDialog: null,
      runtimePanels2D: [],
      runtimeConfirm: null,
      sceneHistoryStack: [],
      runtimeNodeAnims: {},
      previewStartedAtMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      datasetRuntimeData: {},
      optimisticNodePatches: {},
      knownDatasetNameMap: {},

      showToast: (msg) => {
        if (!msg) {
          set({ toastMessage: null })
          return
        }
        if (onToast) {
          onToast(String(msg))
          return
        }
        set({ toastMessage: String(msg) })
      },

      mergeResourceAssets: (assets) => {
        if (!assets || assets.length === 0) return
        set((state) => {
          const byId = new Map(state.resourceAssets.map((a) => [a.id, a]))
          let changed = false
          for (const asset of assets) {
            if (asset && asset.id && !byId.has(asset.id)) {
              byId.set(asset.id, asset)
              changed = true
            }
          }
          return changed ? { resourceAssets: Array.from(byId.values()) } : state
        })
      },

      registerLoadedScene: (key, doc, assets) => {
        if (assets && assets.length > 0) {
          get().mergeResourceAssets(assets)
        }
        set((state) => {
          const nextErrors = { ...state.sceneDetailErrors }
          delete nextErrors[key]
          delete nextErrors[doc.id]
          return {
            embeddedScenes: {
              ...state.embeddedScenes,
              [doc.id]: doc,
              ...(key !== doc.id ? { [key]: doc } : {}),
            },
            sceneDetailErrors: nextErrors,
          }
        })
      },

      recordSceneLoadError: (key, errMsg) =>
        set((state) => ({
          sceneDetailErrors: { ...state.sceneDetailErrors, [key]: errMsg },
        })),

      setDatasetRuntimeEntry: (datasetId, data) =>
        set((state) => {
          let nextOptimistic = state.optimisticNodePatches
          if (Object.keys(nextOptimistic).length > 0) {
            const copy = { ...nextOptimistic }
            let changed = false
            for (const n of state.document.nodes2d) {
              if (copy[n.id] && nodeReferencesDataset(n, datasetId)) {
                delete copy[n.id]
                changed = true
              }
            }
            if (changed) nextOptimistic = copy
          }
          return {
            datasetRuntimeData: { ...state.datasetRuntimeData, [datasetId]: data },
            optimisticNodePatches: nextOptimistic,
          }
        }),

      clearDatasetRuntimeData: () =>
        set({
          datasetRuntimeData: {},
          optimisticNodePatches: {},
        }),

      registerKnownDatasets: (items) =>
        set((state) => {
          const nextMap = { ...state.knownDatasetNameMap }
          let changed = false
          for (const it of items) {
            const id = (it.id || '').trim()
            const name = (it.name || '').trim()
            if (id && name && nextMap[name] !== id) {
              nextMap[name] = id
              changed = true
            }
          }
          return changed ? { knownDatasetNameMap: nextMap } : state
        }),

      rollbackNodeControlValue: (nodeId, eventObj) => {
        const state = get()
        const node = state.document.nodes2d.find((n) => n.id === nodeId)
        if (!node) return
        if (state.optimisticNodePatches[nodeId]) {
          const nextOpt = { ...state.optimisticNodePatches }
          delete nextOpt[nodeId]
          set({ optimisticNodePatches: nextOpt })
        }
        if (eventObj.oldValue === undefined) return
        const prop = String(eventObj.property ?? '')
        const oldVal = eventObj.oldValue
        const restorePatch: Partial<Node2D> = {}
        if (prop === 'checked' || node.type === 'switch' || node.type === 'toggle-button') {
          restorePatch.checked = Boolean(oldVal)
        } else if (prop === 'selectedOption' || node.type === 'select' || node.type === 'area-select') {
          restorePatch.selectedOption = String(oldVal ?? '')
        } else if (prop === 'text') {
          restorePatch.text = String(oldVal ?? '')
        } else if (prop === 'value') {
          const num = Number(oldVal)
          if (Number.isFinite(num)) restorePatch.value = num
        }
        if (Object.keys(restorePatch).length > 0) {
          suppressValueChangeEmit = true
          try {
            get().updateNode2D(nodeId, restorePatch)
          } finally {
            suppressValueChangeEmit = false
          }
        }
      },

      setSelectedId: (id, multi = false) => {
        const prevState = get()
        const prevIds =
          prevState.selectedIds.length > 0
            ? prevState.selectedIds
            : prevState.selectedId
              ? [prevState.selectedId]
              : []
        set((state) => {
          if (!id) return { selectedId: null, selectedIds: [] }
          if (!multi) return { selectedId: id, selectedIds: [id] }
          const exists = state.selectedIds.includes(id)
          const nextIds = exists
            ? state.selectedIds.filter((x) => x !== id)
            : [...state.selectedIds, id]
          return {
            selectedIds: nextIds,
            selectedId: nextIds[nextIds.length - 1] ?? null,
          }
        })
        const afterState = get()
        const nextIds =
          afterState.selectedIds.length > 0
            ? afterState.selectedIds
            : afterState.selectedId
              ? [afterState.selectedId]
              : []
        const prevSet = new Set(prevIds)
        const nextSet = new Set(nextIds)
        for (const removedId of prevIds) {
          if (!nextSet.has(removedId)) {
            get().triggerNodeEvents(removedId, 'removeSelect', { selected: false, selectedIds: nextIds })
          }
        }
        for (const addedId of nextIds) {
          if (!prevSet.has(addedId)) {
            get().triggerNodeEvents(addedId, 'addSelect', { selected: true, selectedIds: nextIds })
          }
        }
      },

      setSelectedIds: (ids) => {
        const prevState = get()
        const prevIds =
          prevState.selectedIds.length > 0
            ? prevState.selectedIds
            : prevState.selectedId
              ? [prevState.selectedId]
              : []
        const cleanIds = Array.from(new Set(ids.filter(Boolean)))
        set({
          selectedIds: cleanIds,
          selectedId: cleanIds[cleanIds.length - 1] ?? null,
        })
        const prevSet = new Set(prevIds)
        const nextSet = new Set(cleanIds)
        for (const removedId of prevIds) {
          if (!nextSet.has(removedId)) {
            get().triggerNodeEvents(removedId, 'removeSelect', { selected: false, selectedIds: cleanIds })
          }
        }
        for (const addedId of cleanIds) {
          if (!prevSet.has(addedId)) {
            get().triggerNodeEvents(addedId, 'addSelect', { selected: true, selectedIds: cleanIds })
          }
        }
      },

      updateNode2D: (id, patch) => {
        const prevState = get()
        const prevNode = prevState.document.nodes2d.find((n) => n.id === id)
        const effectivePrevNode = prevNode ? resolveEffectiveNode(prevNode, prevState) : prevNode
        const valueDiff =
          !suppressValueChangeEmit && effectivePrevNode
            ? detectNode2DValueChange(effectivePrevNode, patch)
            : null

        set((state) => {
          let optimisticUpdate: Partial<Pick<StandaloneRuntimeState, 'optimisticNodePatches'>> = {}
          if (!suppressValueChangeEmit && valueDiff && prevNode && nodeHasAnyDatasetBinding(prevNode)) {
            const optPatch: Partial<Node2D> = { ...(state.optimisticNodePatches[id] ?? {}) }
            if (patch.checked !== undefined) optPatch.checked = patch.checked
            if (patch.value !== undefined) optPatch.value = patch.value
            if (patch.selectedOption !== undefined) optPatch.selectedOption = patch.selectedOption
            if (patch.text !== undefined) optPatch.text = patch.text
            if (Object.keys(optPatch).length > 0) {
              optimisticUpdate = {
                optimisticNodePatches: {
                  ...state.optimisticNodePatches,
                  [id]: optPatch,
                },
              }
            }
          }

          const nodes = state.document.nodes2d
          const target = nodes.find((n) => n.id === id)
          if (!target || target.type !== 'group2d') {
            return {
              ...optimisticUpdate,
              document: {
                ...state.document,
                nodes2d: nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
              },
            }
          }
          const descIds = new Set<string>()
          let added = true
          while (added) {
            added = false
            for (const n of nodes) {
              if (n.parentId && (n.parentId === id || descIds.has(n.parentId)) && !descIds.has(n.id)) {
                descIds.add(n.id)
                added = true
              }
            }
          }
          const oldX = target.x
          const oldY = target.y
          const oldW = Math.max(1, target.width)
          const oldH = Math.max(1, target.height)
          const newX = patch.x ?? oldX
          const newY = patch.y ?? oldY
          const newW = patch.width ?? oldW
          const newH = patch.height ?? oldH
          const dx = newX - oldX
          const dy = newY - oldY
          const sx = newW / oldW
          const sy = newH / oldH
          const hasGeomChange = dx !== 0 || dy !== 0 || sx !== 1 || sy !== 1

          return {
            ...optimisticUpdate,
            document: {
              ...state.document,
              nodes2d: nodes.map((n) => {
                if (n.id === id) return { ...n, ...patch }
                if (!descIds.has(n.id)) return n
                const next: Node2D = { ...n }
                if (hasGeomChange) {
                  next.x = Math.round((newX + (n.x - oldX) * sx) * 100) / 100
                  next.y = Math.round((newY + (n.y - oldY) * sy) * 100) / 100
                  if (sx !== 1) next.width = Math.max(4, Math.round(n.width * sx * 100) / 100)
                  if (sy !== 1) next.height = Math.max(4, Math.round(n.height * sy * 100) / 100)
                }
                if (patch.layerId !== undefined) next.layerId = patch.layerId
                if (patch.visible !== undefined) next.visible = patch.visible
                if (patch.locked !== undefined) next.locked = patch.locked
                return next
              }),
            },
          }
        })

        if (valueDiff && prevNode) {
          suppressValueChangeEmit = true
          try {
            get().triggerNodeEvents(id, 'valueChange', {
              kind: 'change',
              type: 'change',
              property: valueDiff.property,
              oldValue: valueDiff.oldValue,
              newValue: valueDiff.newValue,
              value: valueDiff.newValue,
            })
          } finally {
            suppressValueChangeEmit = false
          }
        }
      },

      updateNode3D: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            nodes3d: state.document.nodes3d.map((n) => (n.id === id ? { ...n, ...patch } : n)),
          },
        })),

      updateEnvironment3D: (patch) =>
        set((state) => ({
          document: {
            ...state.document,
            environment3d: { ...state.document.environment3d, ...patch },
          },
        })),

      updateCanvas2D: (patch) =>
        set((state) => ({
          document: {
            ...state.document,
            canvas2d: { ...DEFAULT_CANVAS2D_CONFIG, ...(state.document.canvas2d ?? {}), ...patch },
          },
        })),

      updateLayer: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            layers: (state.document.layers ?? []).map((l) => (l.id === id ? { ...l, ...patch } : l)),
          },
        })),

      closeRuntimeDialog: () => set({ runtimeDialog: null }),

      openRuntimePanel2D: (panel) => {
        const displaced: RuntimePanel2DState[] = []
        set((state) => {
          const filtered = state.runtimePanels2D.filter((existing) => {
            if (existing.id === panel.id) return false
            if (panel.autoClose && existing.autoClose) {
              displaced.push(existing)
              return false
            }
            return true
          })
          return { runtimePanels2D: [...filtered, panel] }
        })
        for (const old of displaced) {
          if (old.managedNodeId) {
            get().updateNode2D(old.managedNodeId, {
              visible: old.nodeOriginalRect?.visible ?? false,
              ...(old.nodeOriginalRect ? { x: old.nodeOriginalRect.x, y: old.nodeOriginalRect.y } : {}),
            })
          }
        }
      },

      closeRuntimePanel2D: (panelId, autoCloseOnly = false) => {
        const toClose: RuntimePanel2DState[] = []
        set((state) => {
          const remaining = state.runtimePanels2D.filter((p) => {
            const matchId = !panelId || p.id === panelId || p.panelAssetId === panelId || p.managedNodeId === panelId
            const shouldClose = matchId && (!autoCloseOnly || p.autoClose)
            if (shouldClose) {
              toClose.push(p)
              return false
            }
            return true
          })
          return remaining.length === state.runtimePanels2D.length ? state : { runtimePanels2D: remaining }
        })
        for (const item of toClose) {
          if (item.managedNodeId) {
            get().updateNode2D(item.managedNodeId, {
              visible: item.nodeOriginalRect?.visible ?? false,
              ...(item.nodeOriginalRect ? { x: item.nodeOriginalRect.x, y: item.nodeOriginalRect.y } : {}),
            })
          }
        }
      },

      requestRuntimeConfirm: (title, message) => {
        const pending = get().runtimeConfirm
        if (pending) pending.resolve(false)
        return new Promise<boolean>((resolve) => {
          set({
            runtimeConfirm: {
              title: title.trim(),
              message: message.trim(),
              resolve,
            },
          })
        })
      },

      resolveRuntimeConfirm: (confirmed) => {
        const current = get().runtimeConfirm
        if (!current) return
        set({ runtimeConfirm: null })
        current.resolve(confirmed)
      },

      controlRuntimeNodeAnimation: ({
        nodeIdOrTag,
        animNameOrId,
        status,
        speed,
        seekToEnd,
        seriesId,
      }) => {
        const keyTrimmed = (nodeIdOrTag || '').trim()
        if (!keyTrimmed) return
        const state = get()
        const hitNode = state.document.nodes2d.find((n) => {
          if (n.id === keyTrimmed || n.name === keyTrimmed) return true
          const tag = (n.widgetConfig as Record<string, unknown> | undefined)?.tag
          return typeof tag === 'string' && tag.trim() === keyTrimmed
        })
        if (!hitNode) return
        const allAnims = collectNode2DAnimations(hitNode, state.resourceAssets, true)
        const nameKey = animNameOrId?.trim() ?? ''
        const matched = nameKey
          ? allAnims.filter((a) => a.id === nameKey || a.name.trim() === nameKey)
          : allAnims
        if (matched.length === 0) return

        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const nextMap: Record<string, RuntimeNodeAnimPlayState> = { ...state.runtimeNodeAnims }

        for (const anim of matched) {
          const mapKey = makeRuntimeAnimKey(hitNode.id, anim.id)
          const existing = nextMap[mapKey]
          const autoRunningElapsed =
            !existing && anim.enabled !== false && anim.triggerMode === 'auto' && state.previewStartedAtMs > 0
              ? Math.max(0, now - state.previewStartedAtMs)
              : 0
          const currentElapsed = existing
            ? existing.status === 'playing'
              ? existing.accumulatedMs + Math.max(0, now - existing.startedAtMs) * existing.speed
              : existing.accumulatedMs
            : autoRunningElapsed

          if (status === 'play' || status === 'backward') {
            const isBackward = status === 'backward'
            const resumeFromPause = existing?.status === 'paused' && existing.backward === isBackward
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'playing',
              startedAtMs: now,
              accumulatedMs: resumeFromPause ? existing.accumulatedMs : 0,
              speed: existing?.speed ?? 1,
              backward: isBackward,
              seekToEnd: false,
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'pause') {
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'paused',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: existing?.speed ?? 1,
              backward: existing?.backward ?? false,
              seekToEnd: false,
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'stop') {
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'stopped',
              startedAtMs: now,
              accumulatedMs: 0,
              speed: existing?.speed ?? 1,
              backward: existing?.backward ?? false,
              seekToEnd: Boolean(seekToEnd),
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'speed') {
            const nextSpeed = Math.max(0.05, speed ?? 1)
            const wasPlaying = existing
              ? existing.status === 'playing'
              : anim.enabled !== false && anim.triggerMode === 'auto'
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: wasPlaying ? 'playing' : existing?.status ?? 'stopped',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: nextSpeed,
              backward: existing?.backward ?? false,
              seekToEnd: existing?.seekToEnd,
              seriesId: seriesId ?? existing?.seriesId,
            }
          }
        }
        set({ runtimeNodeAnims: nextMap })
      },

      controlRuntimeSeriesAnimation: ({ seriesId, status, speed, seekToEnd }) => {
        const sid = seriesId.trim()
        if (!sid) return
        const state = get()
        const entries = Object.values(state.runtimeNodeAnims).filter((st) => st.seriesId === sid)
        if (entries.length === 0) return
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const nextMap: Record<string, RuntimeNodeAnimPlayState> = { ...state.runtimeNodeAnims }
        for (const existing of entries) {
          const mapKey = makeRuntimeAnimKey(existing.nodeId, existing.animId)
          const currentElapsed =
            existing.status === 'playing'
              ? existing.accumulatedMs + Math.max(0, now - existing.startedAtMs) * existing.speed
              : existing.accumulatedMs
          if (status === 'play' || status === 'backward') {
            const isBackward = status === 'backward'
            const resumeFromPause = existing.status === 'paused' && existing.backward === isBackward
            nextMap[mapKey] = {
              ...existing,
              status: 'playing',
              startedAtMs: now,
              accumulatedMs: resumeFromPause ? existing.accumulatedMs : 0,
              backward: isBackward,
              seekToEnd: false,
            }
          } else if (status === 'pause') {
            nextMap[mapKey] = {
              ...existing,
              status: 'paused',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
            }
          } else if (status === 'stop') {
            nextMap[mapKey] = {
              ...existing,
              status: 'stopped',
              startedAtMs: now,
              accumulatedMs: 0,
              seekToEnd: Boolean(seekToEnd),
            }
          } else if (status === 'speed') {
            nextMap[mapKey] = {
              ...existing,
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: Math.max(0.05, speed ?? existing.speed),
            }
          }
        }
        set({ runtimeNodeAnims: nextMap })
      },

      triggerCanvas2DEvent: (eventKey, eventData) => {
        if (hostRef) executeCanvas2DSceneEvent(hostRef, eventKey, eventData)
      },

      triggerNodeEvents: (nodeId, trigger, eventData) => {
        const state = get()
        const host = hostRef
        if (!host) return
        const is2D = state.document.mode === '2d'
        const node = is2D
          ? state.document.nodes2d.find((n) => n.id === nodeId)
          : state.document.nodes3d.find((n) => n.id === nodeId)
        if (!node) return

        const triggerCode = node.eventHandlers?.[trigger]
        const width = 'width' in node ? node.width : 0
        const height = 'height' in node ? node.height : 0
        const viewInfo = is2D
          ? createView2DProxy(host, node as Node2D)
          : { id: node.id, name: node.name, type: node.type, width, height }
        const dataArg = is2D ? createNode2DDataProxy(node as Node2D, host) : node
        const activeEvent: Record<string, unknown> = {
          ...(eventData ?? {}),
          trigger,
          kind:
            (eventData?.kind as string | undefined) ??
            (node.type === 'area-select' && !eventData?.type ? 'change' : trigger),
          type:
            (eventData?.type as string | undefined) ??
            (node.type === 'area-select' && !eventData?.kind ? 'change' : trigger),
          ...('selectedOption' in node && eventData?.selectedOption === undefined && eventData?.value === undefined
            ? { newValue: node.selectedOption, value: node.selectedOption }
            : {}),
        }

        if (triggerCode) {
          try {
            const handler = new Function('event', 'data', 'view', 'point', 'width', 'height', triggerCode)
            handler(activeEvent, dataArg, viewInfo, undefined, width, height)
          } catch (err) {
            get().showToast(`事件处理异常：${err instanceof Error ? err.message : String(err)}`)
          }
        }

        const DRAWING_SUB_TRIGGERS = new Set<NodeEventTrigger>([
          'valueChange',
          'init',
          'clickData',
          'doubleClickData',
          'clickCell',
          'clickHead',
          'clickButton',
          'enterData',
          'leaveData',
          'selectionChange',
          'scrollToTop',
          'scrollToBottom',
          'expand',
          'collapse',
        ])
        if (
          is2D &&
          (DRAWING_SUB_TRIGGERS.has(trigger) ||
            node.type === 'area-select' ||
            node.type === 'v-box' ||
            node.type === 'h-box' ||
            node.type === 'flow-box' ||
            node.type === 'collapse-panel')
        ) {
          runNodeComponentEvent(node as Node2D, activeEvent)
        }

        if (is2D) {
          executeCanvas2DNodeTrigger(host, node as Node2D, trigger, activeEvent)
        }

        const matched = (node.events ?? []).filter(
          (e) => e.trigger === trigger || (trigger === 'mouseenter' && e.trigger === 'hover'),
        )
        if (matched.length === 0) return
        const rt = is2D ? createScadaRuntime(host) : null
        for (const ev of matched) {
          if (ev.dbCheck) {
            const title = ev.title?.trim() || '二次确认'
            const message = ev.message?.trim() || '确定执行该操作吗？'
            if (!window.confirm(`${title}\n\n${message}`)) continue
          }
          if (ev.action === 'alert') {
            get().showToast(ev.value || `触发事件：${node.name}`)
          } else if (ev.action === 'openDialog') {
            get().showToast(`弹窗：${ev.value || node.name || '信息详情'}`)
          } else if (ev.action === 'openLink' && ev.value) {
            window.open(ev.value, '_blank', 'noopener,noreferrer')
          } else if (ev.action === 'toggleExplode') {
            const cur = get().document.environment3d.explodeFactor ?? 0
            const scope = ev.explodeScope ?? 0.75
            get().updateEnvironment3D({ explodeFactor: cur > 0.1 ? 0 : scope })
          } else if (ev.action === 'floorAnim') {
            const cur = get().document.environment3d.floorExpand
            const gap = ev.floorGap ?? 0.8
            get().updateEnvironment3D({ floorExpand: cur > 0.1 ? 0 : gap })
          } else if (ev.action === 'toggleRoam') {
            set((s) => ({ roamActive: !s.roamActive }))
          } else if (ev.action === 'playAnimation') {
            set((s) => ({ animationPlaying: !s.animationPlaying }))
          } else if (ev.action === 'playNodeAnimation') {
            const nextStatus = ev.value === 'pause' || ev.value === 'stop' ? ev.value : 'play'
            get().controlRuntimeNodeAnimation({
              nodeIdOrTag: ev.targetId || nodeId,
              animNameOrId: ev.animationName,
              status: nextStatus,
            })
          } else if (ev.action === 'toggleLayer' && ev.targetId) {
            const layer = (get().document.layers ?? []).find((l) => l.id === ev.targetId)
            if (layer) get().updateLayer(layer.id, { visible: !layer.visible })
          } else if (ev.action === 'toggleVisible' && ev.targetId) {
            const n3 = get().document.nodes3d.find((n) => n.id === ev.targetId)
            if (n3) get().updateNode3D(n3.id, { visible: !n3.visible })
            const n2 = get().document.nodes2d.find((n) => n.id === ev.targetId)
            if (n2) get().updateNode2D(n2.id, { visible: !n2.visible })
          } else if (ev.action === 'setProperty' && ev.propertyName) {
            const targetId = ev.targetId || nodeId
            const n2 = get().document.nodes2d.find((n) => n.id === targetId)
            if (n2) {
              const prop = ev.propertyName
              if (prop === 'text' || prop === 'fill' || prop === 'stroke') {
                get().updateNode2D(n2.id, { [prop]: ev.value ?? '' })
              } else if (prop === 'value' || prop === 'opacity') {
                get().updateNode2D(n2.id, { [prop]: Number(ev.value ?? 0) })
              }
            }
          } else if (ev.action === 'focusNode') {
            const target = get().document.nodes3d.find((n) => n.id === (ev.targetId || nodeId))
            if (target) {
              const [x, y, z] = target.transform.position
              set({
                activeBookmark: {
                  id: `focus-${target.id}`,
                  name: `聚焦 ${target.name}`,
                  position: [x + 8, y + 6, z + 8],
                  target: [x, y, z],
                },
                roamActive: false,
              })
            }
          } else if (ev.action === 'flyTo') {
            const bm =
              get().document.cameraBookmarks.find((b) => b.id === ev.targetId) ??
              get().document.cameraBookmarks[0]
            if (bm) set({ activeBookmark: { ...bm }, roamActive: false })
          } else if (ev.action === 'script' && ev.value) {
            try {
              const fn = new Function('node', 'doc', 'notify', ev.value)
              fn(node, get().document, (msg: string) => get().showToast(String(msg)))
            } catch (err) {
              get().showToast(`脚本执行异常：${err instanceof Error ? err.message : String(err)}`)
            }
          }
          if (ev.actionFunction) {
            try {
              const fn = new Function('rt', 'view', 'data', 'event', ev.actionFunction)
              fn(rt, viewInfo, dataArg, activeEvent)
            } catch (err) {
              get().showToast(`动作函数执行异常：${err instanceof Error ? err.message : String(err)}`)
            }
          }
        }
      },
    }
  })

  return {
    store,
    host: hostRef!,
    previewSession,
    streamManager,
    ensureSceneLoaded,
  }
}

export interface ScenePlayerProps {
  initialScene: SceneDocument
  initialResources?: ResourceAsset[]
  initialVariables?: Record<string, unknown>
  adapter: SceneRuntimeAdapter
  resolution?: string
  theme?: 'dark' | 'light'
  maskText?: boolean
  locale?: 'zh-CN' | 'en-US'
  onToast?: (message: string) => void
}

/**
 * Self-contained visitor digital twin player mounted at `/runtime/:publishCode`.
 * Uses the exact same `<PreviewStageFrame>` + `<ScenePreviewStage>` + 2D/3D interaction
 * and data-binding engine as Twin Studio's preview mode.
 */
export function ScenePlayer({
  initialScene,
  initialResources = [],
  initialVariables = {},
  adapter,
  resolution = 'fit',
  theme = 'dark',
  maskText = false,
  locale = 'zh-CN',
  onToast,
}: ScenePlayerProps) {
  const isEn = locale === 'en-US'
  const adapterRef = useRef<SceneRuntimeAdapter>(adapter)
  adapterRef.current = adapter

  const controllerRef = useRef<StandaloneRuntimeController | null>(null)
  if (!controllerRef.current) {
    controllerRef.current = createStandaloneController(
      initialScene,
      initialResources,
      initialVariables,
      adapterRef,
      onToast,
    )
  }
  const controller = controllerRef.current

  const doc = useStore(controller.store, (s) => s.document)
  const resourceAssets = useStore(controller.store, (s) => s.resourceAssets)
  const embeddedScenes = useStore(controller.store, (s) => s.embeddedScenes)
  const sceneDetailErrors = useStore(controller.store, (s) => s.sceneDetailErrors)
  const selectedId = useStore(controller.store, (s) => s.selectedId)
  const selectedIds = useStore(controller.store, (s) => s.selectedIds)
  const roamActive = useStore(controller.store, (s) => s.roamActive)
  const firstPerson = useStore(controller.store, (s) => s.firstPerson)
  const activeBookmark = useStore(controller.store, (s) => s.activeBookmark)
  const animationPlaying = useStore(controller.store, (s) => s.animationPlaying)
  const animationTime = useStore(controller.store, (s) => s.animationTime)
  const toastMessage = useStore(controller.store, (s) => s.toastMessage)
  const runtimeVariables = useStore(controller.store, (s) => s.runtimeVariables)
  const runtimeQueries = useStore(controller.store, (s) => s.runtimeQueries)
  const runtimeDialog = useStore(controller.store, (s) => s.runtimeDialog)
  const runtimePanels2D = useStore(controller.store, (s) => s.runtimePanels2D)
  const runtimeConfirm = useStore(controller.store, (s) => s.runtimeConfirm)
  const runtimeNodeAnims = useStore(controller.store, (s) => s.runtimeNodeAnims)
  const datasetRuntimeData = useStore(controller.store, (s) => s.datasetRuntimeData)
  const optimisticNodePatches = useStore(controller.store, (s) => s.optimisticNodePatches)

  // Register unified 2D functional widget component event hook for this runtime player.
  useEffect(() => {
    registerComponentEventRuntimeHook((node, eventPayload, code, fallbackView) => {
      executeCanvas2DDrawingEvent(controller.host, node, eventPayload, code, fallbackView)
    })
  }, [controller])

  // Start/stop 2D timer, scene enter/leave, and multi-screen storage session.
  useEffect(() => {
    controller.previewSession.start(controller.host)
    return () => {
      controller.previewSession.stop(controller.host, true)
    }
  }, [controller])

  // Keyboard shortcut handler for 2D scenes.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (controller.store.getState().document.mode === '2d') {
        controller.store.getState().triggerCanvas2DEvent('keyboard', {
          key: event.key,
          code: event.code,
          ctrlKey: event.ctrlKey,
          altKey: event.altKey,
          shiftKey: event.shiftKey,
          metaKey: event.metaKey,
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [controller])

  // Auto-dismiss toast banner after 3 seconds.
  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => {
      controller.store.getState().showToast(null)
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [controller, toastMessage])

  // Preload embedded sub-scenes (`embedSceneId`, `bannerSceneId`) referenced by the active document.
  const referencedSceneIds = useMemo(() => {
    const ids = new Set<string>()
    collectSceneReferenceIds(doc.nodes2d, ids)
    collectSceneReferenceIds(doc.nodes3d, ids)
    collectSceneReferenceIds(doc.canvas2d, ids)
    collectSceneReferenceIds(doc.connections, ids)
    collectSceneReferenceIds(doc.customSymbols, ids)
    return Array.from(ids).filter((id) => id !== doc.id)
  }, [doc.id, doc.nodes2d, doc.nodes3d, doc.canvas2d, doc.connections, doc.customSymbols])

  useEffect(() => {
    for (const refId of referencedSceneIds) {
      if (!embeddedScenes[refId] && !sceneDetailErrors[refId]) {
        void controller.ensureSceneLoaded(refId)
      }
    }
  }, [controller, embeddedScenes, referencedSceneIds, sceneDetailErrors])

  // Dataset stream & polling coordinator (identical semantics to Studio App.tsx preview mode).
  const boundIoTDevicesByDataset = useMemo(
    () => collectBoundIoTDevicesByDataset(doc, runtimeVariables),
    [doc, runtimeVariables],
  )
  const boundDatasetIds = useMemo(() => collectBoundDatasetIds(doc), [doc])
  const boundDatasetKey = useMemo(
    () => computeBoundDatasetSessionKey(doc, boundDatasetIds),
    [doc, boundDatasetIds],
  )

  useEffect(() => {
    let cancelled = false
    const timers: number[] = []
    const storeState = controller.store.getState()

    controller.streamManager.startSession({
      onOpen: (datasetId) => {
        if (!cancelled) runConnectionHandlersWithHost(controller.host, datasetId, 'open', { datasetId })
      },
      onData: (datasetId, data) => {
        if (cancelled) return
        controller.store.getState().setDatasetRuntimeEntry(datasetId, data)
        runConnectionHandlersWithHost(controller.host, datasetId, 'message', data)
      },
      onClose: (datasetId) => {
        if (!cancelled) runConnectionHandlersWithHost(controller.host, datasetId, 'close', { datasetId })
      },
    })

    if (boundDatasetIds.length === 0) {
      storeState.clearDatasetRuntimeData()
      return () => {
        cancelled = true
        controller.streamManager.stopSession()
      }
    }

    const loadOne = async (id: string) => {
      try {
        const res = await adapterRef.current.executeDataset(id)
        if (!cancelled && res.ok) {
          controller.store.getState().setDatasetRuntimeEntry(id, res.data)
        }
      } catch {
        // retain last value on transient pull failure
      }
    }

    const shouldAutoConnectStream = (datasetId: string): boolean => {
      const matchingConns = (doc.connections ?? []).filter((c) => c.datasetId === datasetId)
      if (matchingConns.length === 0) return true
      return matchingConns.some((c) => !c.manual)
    }

    const start = async () => {
      const metas = await Promise.all(
        boundDatasetIds.map(async (id) => {
          try {
            const meta = await adapterRef.current.getDatasetMeta(id)
            return {
              id,
              name: meta.name,
              type: meta.type,
              purpose: Number(meta.purpose) || 0,
              interval: meta.refreshIntervalMs ?? 1000,
            }
          } catch {
            return { id, name: '', type: '', purpose: 0, interval: 1000 }
          }
        }),
      )
      if (cancelled) return
      controller.store.getState().registerKnownDatasets(metas.filter((m) => m.name))
      controller.store.getState().clearDatasetRuntimeData()

      for (const meta of metas) {
        if (isStreamingDatasetType(meta.type)) {
          if (shouldAutoConnectStream(meta.id)) {
            const iotKeys = boundIoTDevicesByDataset.get(meta.id)
            controller.streamManager.connect(meta.id, iotKeys ? Array.from(iotKeys) : undefined)
          }
          continue
        }
        if (meta.purpose === 2) continue
        void loadOne(meta.id)
        const interval = meta.interval > 0 ? Math.max(50, meta.interval) : 0
        if (interval > 0) {
          timers.push(window.setInterval(() => void loadOne(meta.id), interval))
        }
      }
    }

    void start()
    return () => {
      cancelled = true
      timers.forEach((timer) => window.clearInterval(timer))
      controller.streamManager.stopSession()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controller, boundDatasetKey])

  useEffect(() => {
    if (!controller.streamManager.isSessionActive()) return
    for (const [datasetId, keySet] of boundIoTDevicesByDataset.entries()) {
      if (controller.streamManager.isConnected(datasetId)) {
        controller.streamManager.connect(datasetId, Array.from(keySet))
      }
    }
  }, [controller, boundIoTDevicesByDataset])

  const mergedDatasetRuntimeData = useMemo(
    () => ({
      ...datasetRuntimeData,
      ...runtimeQueries,
      ...runtimeVariables,
      variables: runtimeVariables,
      queries: runtimeQueries,
    }),
    [datasetRuntimeData, runtimeQueries, runtimeVariables],
  )

  return (
    <div
      className={`relative h-dvh w-screen overflow-hidden select-none ${theme === 'light' ? 'bg-slate-100 text-slate-900' : 'bg-slate-950 text-slate-100'}`}
    >
      <PreviewStageFrame enabled resolution={getPreviewResolution(resolution)} theme={theme}>
        <ScenePreviewStage
          document={doc}
          selectedId={selectedId}
          selectedIds={selectedIds}
          resourceAssets={resourceAssets}
          embeddedScenes={embeddedScenes}
          sceneDetailErrors={sceneDetailErrors}
          datasetData={mergedDatasetRuntimeData}
          optimisticNodePatches={optimisticNodePatches}
          runtimePanels2D={runtimePanels2D}
          onCloseRuntimePanel2D={(id, autoOnly) =>
            controller.store.getState().closeRuntimePanel2D(id, autoOnly)
          }
          runtimeDialog={runtimeDialog}
          onCloseRuntimeDialog={() => controller.store.getState().closeRuntimeDialog()}
          runtimeNodeAnims={runtimeNodeAnims}
          theme={theme}
          maskText={maskText}
          animationPlaying={animationPlaying}
          animationTime={animationTime}
          roamActive={roamActive}
          firstPerson={firstPerson}
          activeBookmark={activeBookmark}
          onSelect={(id, multi) => controller.store.getState().setSelectedId(id, multi)}
          onSelectMany={(ids) => controller.store.getState().setSelectedIds(ids)}
          onUpdateNode2D={(id, patch) => controller.store.getState().updateNode2D(id, patch)}
          onNodeEvent={(nodeId, trigger, data) =>
            controller.store.getState().triggerNodeEvents(nodeId, trigger, data)
          }
          onCanvas2DEvent={(eventKey, data) =>
            controller.store.getState().triggerCanvas2DEvent(eventKey, data)
          }
        />
      </PreviewStageFrame>

      {toastMessage ? (
        <div className="pointer-events-none fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-border bg-surface/95 px-4 py-2 text-xs text-fg shadow-2xl backdrop-blur">
          {toastMessage}
        </div>
      ) : null}

      {runtimeConfirm ? (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => controller.store.getState().resolveRuntimeConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[420px] overflow-hidden rounded-lg border border-border bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-7 pt-4 pb-0">
              <CircleAlert className="size-7 shrink-0 text-danger" />
              <span className="text-base font-medium text-fg">
                {runtimeConfirm.title || (isEn ? 'Confirmation' : '二次确认')}
              </span>
            </div>
            {runtimeConfirm.message ? (
              <p className="px-7 pt-2 pb-4 text-[13.5px] leading-relaxed text-muted">
                {runtimeConfirm.message}
              </p>
            ) : null}
            <div className="flex items-center justify-end gap-3 px-7 pt-0 pb-5">
              <button
                type="button"
                onClick={() => controller.store.getState().resolveRuntimeConfirm(false)}
                className="inline-flex h-7 items-center justify-center rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2"
              >
                {isEn ? 'Cancel' : '取消'}
              </button>
              <button
                type="button"
                onClick={() => controller.store.getState().resolveRuntimeConfirm(true)}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-danger px-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                {isEn ? 'Confirm' : '确认'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
