import {
  collectNode2DAnimations,
  invokeFlexibleComponentScript,
  makeRuntimeAnimKey,
  type RuntimeNodeAnimPlayState,
  type RuntimePanel2DState,
} from '@twin-studio/engine-2d'
import {
  NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY,
  NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY,
  type Canvas2DEventAction,
  type Canvas2DEventActionType,
  type Canvas2DSceneEventKey,
  type Node2D,
  type NodeAnimation,
  type NodeEventTrigger,
  type ResourceAsset,
  type SceneDocument,
  type SceneLayer,
} from '@twin-studio/schema'

export type CanonicalActionType = Exclude<Canvas2DEventActionType, 'nodeControl' | 'apiCall' | 'fireEvent'>

export function normalizeActionType(t: Canvas2DEventActionType): CanonicalActionType {
  if (t === 'nodeControl') return 'dataControl'
  if (t === 'apiCall') return 'queryControl'
  if (t === 'fireEvent') return 'notifierFire'
  return t
}

export interface RuntimeDialogState {
  open: boolean
  title: string
  width: number
  height: number
  background?: string
  titleBackground?: string
  sceneId?: string
  url?: string
  panelAssetId?: string
}

export interface StudioRuntimeHost {
  getDocument: () => SceneDocument
  getStudioMode: () => 'edit' | 'preview'
  getSelectedIds: () => string[]
  setSelectedIds: (ids: string[]) => void
  updateNode2D: (id: string, patch: Partial<Node2D>) => void
  updateCanvas2D: (patch: Record<string, unknown>) => void
  updateLayer: (id: string, patch: Partial<SceneLayer>) => void
  replaceDocumentInCurrentMode: (doc: SceneDocument) => void
  /** 预览态切页/返回后重启预览会话（重新注册定时器与多屏监听） */
  restartPreviewSession?: () => void
  setAnimationPlaying: (playing: boolean) => void
  getAnimationPlaying: () => boolean
  showToast: (msg: string) => void
  getVariables: () => Record<string, unknown>
  setVariableValue: (key: string, value: unknown) => void
  getQueriesCache: () => Record<string, unknown>
  setQueryCacheValue: (key: string, value: unknown) => void
  openRuntimeDialog: (dialog: Omit<RuntimeDialogState, 'open'>) => void
  closeRuntimeDialog: () => void
  getRuntimePanels2D?: () => RuntimePanel2DState[]
  openRuntimePanel2D?: (panel: RuntimePanel2DState) => void
  closeRuntimePanel2D?: (panelId?: string, autoCloseOnly?: boolean) => void
  resolvePanelQueryData?: (queryOrDatasetKey: string) => Promise<Record<string, unknown> | null>
  getDatasetRuntimeData?: () => Record<string, unknown>
  pushSceneHistory: (doc: SceneDocument) => void
  popSceneHistory: () => SceneDocument | undefined
  getResourceAssets?: () => ResourceAsset[]
  getRuntimeNodeAnims?: () => Record<string, RuntimeNodeAnimPlayState>
  controlRuntimeNodeAnimation?: (opts: {
    nodeIdOrTag: string
    animNameOrId?: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
    seriesId?: string
  }) => void
  controlRuntimeSeriesAnimation?: (opts: {
    seriesId: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
  }) => void
  connectDatasetStream?: (connectionNameOrDatasetId: string) => boolean
  disconnectDatasetStream?: (connectionNameOrDatasetId: string) => boolean
  sendConnectionMessage?: (connectionNameOrDatasetId: string, params: unknown) => Promise<void>
  controlGatewayDataset?: (
    datasetIdOrName: string,
    actions: Array<{ name: string; value: unknown }>,
  ) => Promise<{ accepted: number }>
  requestConfirm?: (title: string, message: string) => Promise<boolean>
  rollbackNodeControlValue?: (nodeId: string, eventObj: Record<string, unknown>) => void
  schedulePreviewTimeout?: (fn: () => void, delayMs: number) => void
  /** Resolves a target scene by ID or Name synchronously or asynchronously (for cross-scene switchPage). */
  resolveTargetScene?: (
    sceneIdOrName: string,
  ) => SceneDocument | Promise<SceneDocument | undefined> | undefined
  /** Executes a bound dataset query or HTTP reverse-control query via the active host/runtime adapter. */
  executeDatasetQuery?: (
    datasetKey: string,
    params?: Record<string, unknown>,
    isControl?: boolean,
  ) => Promise<unknown>
}

function getNodeTag(node: Node2D): string {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  if (typeof wc.tag === 'string' && wc.tag.trim()) return wc.tag.trim()
  return node.name || node.id
}

function matchNodeByKey(node: Node2D, key: string): boolean {
  const trimmed = key.trim()
  if (!trimmed) return false
  if (node.id === trimmed || node.name === trimmed) return true
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  return typeof wc.tag === 'string' && wc.tag.trim() === trimmed
}

function readNodeAttr(node: Node2D, key: string): unknown {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  if (key in wc) return wc[key]
  const custom = (node.customProperties ?? []).find((p) => p.key === key)
  if (custom) return custom.value
  return (node as unknown as Record<string, unknown>)[key]
}

function buildNodeAttrPatch(node: Node2D, key: string, value: unknown): Partial<Node2D> {
  const topLevelKeys = new Set([
    'text',
    'value',
    'checked',
    'selectedOption',
    'visible',
    'disabled',
    'opacity',
    'fill',
    'stroke',
    'strokeWidth',
    'blendColor',
    'x',
    'y',
    'width',
    'height',
    'rotation',
    'scaleX',
    'scaleY',
    'state',
    'mediaUrl',
    'imageUrl',
    'dashFlow',
  ])
  if (topLevelKeys.has(key)) {
    return { [key]: value } as Partial<Node2D>
  }
  const existingCustomIdx = (node.customProperties ?? []).findIndex((p) => p.key === key)
  const nextWc = { ...(node.widgetConfig ?? {}), [key]: value } as Node2D['widgetConfig']
  if (existingCustomIdx >= 0) {
    const nextProps = [...(node.customProperties ?? [])]
    const cur = nextProps[existingCustomIdx]!
    nextProps[existingCustomIdx] = {
      ...cur,
      value:
        cur.type === 'number'
          ? Number(value) || 0
          : cur.type === 'boolean'
            ? Boolean(value)
            : String(value ?? ''),
    }
    return { customProperties: nextProps, widgetConfig: nextWc }
  }
  return { widgetConfig: nextWc }
}

function buildNodeStylePatch(node: Node2D, key: string, value: unknown): Partial<Node2D> {
  if (key === '2d.visible' || key === 'visible') return { visible: Boolean(value) }
  if (key === 'opacity' || key === 'shape.opacity') return { opacity: Math.max(0, Math.min(1, Number(value) || 0)) }
  if (key === 'body.color' || key === 'blendColor') return { blendColor: String(value ?? '') }
  if (key === 'background' || key === 'shape.background' || key === 'fill') return { fill: String(value ?? '') }
  if (key === 'borderColor' || key === 'shape.border.color' || key === 'stroke') return { stroke: String(value ?? '') }
  if (key === 'flow' || key === 'dashFlow') return { dashFlow: Boolean(value) }
  if (key === '2d.gray' || key === 'gray') return { gray: Boolean(value) }
  if (key === 'state') return { state: String(value ?? '') }
  return buildNodeAttrPatch(node, key, value)
}

export function createNode2DDataProxy(node: Node2D, host: StudioRuntimeHost): Record<string, unknown> {
  const getFresh = (): Node2D => host.getDocument().nodes2d.find((n) => n.id === node.id) ?? node
  return new Proxy(node as unknown as Record<string, unknown>, {
    get(_target, prop) {
      const cur = getFresh()
      if (prop === 'getId') return () => cur.id
      if (prop === 'getName') return () => cur.name
      if (prop === 'getDisplayName') return () => cur.text || cur.name
      if (prop === 'getTag') return () => getNodeTag(cur)
      if (prop === 'setTag') {
        return (tag: string) => {
          host.updateNode2D(cur.id, {
            widgetConfig: { ...(cur.widgetConfig ?? {}), tag } as Node2D['widgetConfig'],
          })
        }
      }
      if (prop === 'iv') return () => undefined
      if (prop === 'getRotation') return () => ((cur.rotation ?? 0) * Math.PI) / 180
      if (prop === 'setRotation') {
        return (rad: number) => {
          const deg = (Number(rad) * 180) / Math.PI
          if (Number.isFinite(deg)) host.updateNode2D(cur.id, { rotation: deg })
        }
      }
      if (prop === 'getX') return () => cur.x
      if (prop === 'setX') return (nx: number) => host.updateNode2D(cur.id, { x: Number(nx) || 0 })
      if (prop === 'getY') return () => cur.y
      if (prop === 'setY') return (ny: number) => host.updateNode2D(cur.id, { y: Number(ny) || 0 })
      if (prop === 'p') {
        return (nx?: number | { x: number; y: number }, ny?: number) => {
          if (nx === undefined) return { x: cur.x, y: cur.y }
          if (typeof nx === 'object' && nx !== null) {
            host.updateNode2D(cur.id, { x: Number(nx.x) || 0, y: Number(nx.y) || 0 })
            return undefined
          }
          host.updateNode2D(cur.id, { x: Number(nx) || 0, y: Number(ny ?? cur.y) || 0 })
          return undefined
        }
      }
      if (prop === 'getScaleX') return () => cur.scaleX ?? 1
      if (prop === 'setScaleX') return (sx: number) => host.updateNode2D(cur.id, { scaleX: Number(sx) || 1 })
      if (prop === 'getScaleY') return () => cur.scaleY ?? 1
      if (prop === 'setScaleY') return (sy: number) => host.updateNode2D(cur.id, { scaleY: Number(sy) || 1 })
      if (prop === '_anims' || prop === '_symbolAnims') {
        const assets = host.getResourceAssets?.() ?? []
        const ownAnims = cur.animations ?? []
        const allMerged = collectNode2DAnimations(cur, assets, true)
        const ownIds = new Set(ownAnims.map((a) => a.id))
        const list: NodeAnimation[] =
          prop === '_anims' ? ownAnims : allMerged.filter((a) => !ownIds.has(a.id))
        return list.map((anim) => {
          const invoke = (
            status: 'play' | 'pause' | 'stop' | 'backward' | 'speed',
            speed?: number,
          ) => {
            if (host.controlRuntimeNodeAnimation) {
              host.controlRuntimeNodeAnimation({
                nodeIdOrTag: cur.id,
                animNameOrId: anim.id,
                status,
                speed,
              })
            } else {
              const nextAnims = (cur.animations ?? []).map((a) =>
                a.id === anim.id ? { ...a, enabled: status === 'play' || status === 'backward' } : a,
              )
              host.updateNode2D(cur.id, { animations: nextAnims })
            }
          }
          return {
            id: anim.id,
            name: anim.name,
            animType: anim.type,
            type: anim.type,
            get isRunning() {
              const states = host.getRuntimeNodeAnims?.()
              const st = states?.[makeRuntimeAnimKey(cur.id, anim.id)]
              if (st) return st.status === 'playing'
              return anim.enabled !== false && anim.triggerMode === 'auto'
            },
            play: () => invoke('play'),
            clear: () => invoke('stop'),
            stop: () => invoke('stop'),
            pause: () => invoke('pause'),
            backward: () => invoke('backward'),
            setSpeed: (spd: number) => invoke('speed', Number(spd) || 1),
          }
        })
      }
      if (prop === 'a' || prop === 'ca') {
        return (key?: string | Record<string, unknown>, val?: unknown) => {
          const latest = getFresh()
          if (key === undefined) return latest.widgetConfig ?? {}
          if (typeof key === 'object' && key !== null) {
            let merged: Partial<Node2D> = {}
            for (const [k, v] of Object.entries(key)) {
              const patch = buildNodeAttrPatch({ ...latest, ...merged } as Node2D, k, v)
              merged = {
                ...merged,
                ...patch,
                ...(patch.widgetConfig ? { widgetConfig: { ...(merged.widgetConfig ?? {}), ...patch.widgetConfig } } : {}),
              }
            }
            host.updateNode2D(latest.id, merged)
            return undefined
          }
          if (val !== undefined) {
            host.updateNode2D(latest.id, buildNodeAttrPatch(latest, key, val))
            return undefined
          }
          return readNodeAttr(latest, key)
        }
      }
      if (prop === 's') {
        return (key?: string | Record<string, unknown>, val?: unknown) => {
          const latest = getFresh()
          if (key === undefined) return latest
          if (typeof key === 'object' && key !== null) {
            let merged: Partial<Node2D> = {}
            for (const [k, v] of Object.entries(key)) {
              merged = { ...merged, ...buildNodeStylePatch({ ...latest, ...merged } as Node2D, k, v) }
            }
            host.updateNode2D(latest.id, merged)
            return undefined
          }
          if (val !== undefined) {
            host.updateNode2D(latest.id, buildNodeStylePatch(latest, key, val))
            return undefined
          }
          if (key === '2d.visible') return latest.visible
          if (key === 'body.color') return latest.blendColor
          return (latest as unknown as Record<string, unknown>)[key]
        }
      }
      return (cur as unknown as Record<string, unknown>)[prop as string]
    },
    set(_target, prop, value) {
      if (typeof prop === 'string') {
        const cur = getFresh()
        host.updateNode2D(cur.id, buildNodeAttrPatch(cur, prop, value))
        return true
      }
      return false
    },
  })
}

function wrapDataList(items: Array<Record<string, unknown>>) {
  return Object.assign([...items], {
    toArray: () => [...items],
    size: () => items.length,
    get: (idx: number) => items[idx],
    each: (cb: (item: Record<string, unknown>, idx: number) => void) => items.forEach(cb),
  })
}

export function createDataModel2DProxy(host: StudioRuntimeHost) {
  const getProxies = () => host.getDocument().nodes2d.map((n) => createNode2DDataProxy(n, host))
  return {
    size: () => host.getDocument().nodes2d.length,
    getDatas: () => wrapDataList(getProxies()),
    toDatas: (filterFn?: (data: Record<string, unknown>) => boolean) => {
      const all = getProxies()
      return wrapDataList(filterFn ? all.filter((d) => Boolean(filterFn(d))) : all)
    },
    each: (cb: (data: Record<string, unknown>, index: number) => void) => {
      getProxies().forEach(cb)
    },
    getDataById: (id: string) => {
      const found = host.getDocument().nodes2d.find((n) => n.id === id)
      return found ? createNode2DDataProxy(found, host) : null
    },
    getDataByTag: (tag: string) => {
      const found = host.getDocument().nodes2d.find((n) => matchNodeByKey(n, tag))
      return found ? createNode2DDataProxy(found, host) : null
    },
    contains: (dataOrId: unknown) => {
      const id =
        typeof dataOrId === 'string'
          ? dataOrId
          : dataOrId && typeof dataOrId === 'object' && 'id' in dataOrId
            ? String((dataOrId as { id: unknown }).id)
            : ''
      return host.getDocument().nodes2d.some((n) => n.id === id)
    },
    sm: () => ({
      getSelection: () => {
        const sel = new Set(host.getSelectedIds())
        return wrapDataList(
          host
            .getDocument()
            .nodes2d.filter((n) => sel.has(n.id))
            .map((n) => createNode2DDataProxy(n, host)),
        )
      },
      ss: (target: unknown) => {
        if (!target) {
          host.setSelectedIds([])
          return
        }
        const list = Array.isArray(target) ? target : [target]
        const ids = list
          .map((item) =>
            typeof item === 'string'
              ? item
              : item && typeof item === 'object' && 'id' in item
                ? String((item as { id: unknown }).id)
                : '',
          )
          .filter(Boolean)
        host.setSelectedIds(ids)
      },
      cs: () => host.setSelectedIds([]),
    }),
  }
}

export function createView2DProxy(host: StudioRuntimeHost, node?: Node2D) {
  const dm = createDataModel2DProxy(host)
  const doc = host.getDocument()
  return {
    id: node?.id ?? doc.id,
    name: node?.name ?? doc.name,
    type: node?.type ?? 'canvas2d',
    width: node?.width ?? doc.canvas2d?.width ?? 1920,
    height: node?.height ?? doc.canvas2d?.height ?? 1080,
    dm: () => dm,
    getDataModel: () => dm,
    getZoom: () => 1,
    redraw: () => undefined,
    iv: () => undefined,
  }
}

function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function resolveActiveEventNode(host: StudioRuntimeHost, activeData: unknown): Node2D | undefined {
  if (!isJsonRecord(activeData)) return undefined
  const nodes = host.getDocument().nodes2d
  for (const key of ['id', 'nodeId', 'tag', 'name']) {
    const raw = activeData[key]
    if (typeof raw !== 'string' || !raw.trim()) continue
    const hit = nodes.find((node) => matchNodeByKey(node, raw))
    if (hit) return hit
  }
  return undefined
}

function buildHarnsEventAction(
  eventType: string,
  eventParams: unknown,
  sourceNode: Node2D | undefined,
): Canvas2DEventAction | null {
  const raw = isJsonRecord(eventParams) ? eventParams : {}
  const normalizedType = normalizeActionType(eventType as Canvas2DEventActionType)
  const params: Record<string, unknown> = isJsonRecord(raw.params) ? { ...raw.params } : {}
  const action: Record<string, unknown> = {
    id: `rt-event-${Date.now().toString(36)}`,
    label: typeof raw.label === 'string' ? raw.label : '',
    ...raw,
    type: normalizedType,
    params,
  }
  const pickString = (...keys: string[]) => {
    for (const key of keys) {
      const value = raw[key]
      if (typeof value === 'string' && value.trim()) return value.trim()
    }
    return ''
  }

  if (normalizedType === 'customEvent' || normalizedType === 'execScript') {
    const script = raw.script ?? raw.scriptContent ?? (typeof raw.action === 'string' ? raw.action : undefined)
    if (typeof script === 'string') action.script = script
  } else if (normalizedType === 'switchPage') {
    const target = pickString('targetSceneId', 'sceneURL', 'sceneId')
    if (target) action.targetSceneId = target
    for (const key of ['biFilterEnabled', 'biFilterField', 'biFilterSource', 'biFilterValue', 'biSourceField']) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'openDialog' || normalizedType === 'openLink') {
    const target = pickString('targetSceneId', 'sceneURL', 'sceneId')
    if (target) action.targetSceneId = target
    if (typeof raw.url === 'string') action.url = raw.url
    for (const key of [
      'linkType',
      'linkOpen',
      'dialogTitle',
      'dialogWidth',
      'dialogHeight',
      'dialogModal',
      'background',
      'titleBackground',
    ]) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'notifierFire' || normalizedType === 'multiScreenEventFire') {
    const name = pickString('eventName', 'notifierName', 'eventKey', 'topic')
    if (name) action.eventName = name
    if (raw.propertyValue !== undefined) {
      action.propertyValue = raw.propertyValue
    } else if (raw.notifierParams !== undefined) {
      const payload = raw.notifierParams
      action.propertyValue = typeof payload === 'string' ? payload : JSON.stringify(payload)
      if (params.notifierParamsType === undefined) {
        params.notifierParamsType =
          raw.notifierParamsType ?? (typeof payload === 'object' && payload !== null ? 'object' : typeof payload)
      }
    } else if (raw.notifierParamsType !== undefined && params.notifierParamsType === undefined) {
      params.notifierParamsType = raw.notifierParamsType
    }
  } else if (normalizedType === 'showMessage') {
    const message = raw.message ?? raw.content
    if (typeof message === 'string') action.message = message
    for (const key of ['contentOriginScript', 'title', 'icon', 'closeKind', 'delay']) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'queryControl') {
    const target = pickString('url', 'queryId', 'apiUrl', 'queryName')
    if (target) action.url = target
    for (const key of ['type', 'action', 'extraParams', 'connectionId', 'sync']) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'variableControl') {
    const variableName = pickString('propertyKey', 'variableId', 'variableName')
    if (variableName) action.propertyKey = variableName
    if (raw.propertyValue !== undefined) action.propertyValue = raw.propertyValue
    else if (raw.value !== undefined) action.propertyValue = raw.value
    if (raw.valueScript !== undefined) params.valueScript = raw.valueScript
    else if (raw.valueFunc !== undefined) params.valueScript = true
    if (raw.condition !== undefined) params.condition = raw.condition
  } else if (normalizedType === 'dataControl') {
    const target = pickString('targetNodeId', 'dataName', 'nodeId') || sourceNode?.id || ''
    if (target) action.targetNodeId = target
    for (const key of ['dataProperty', 'dataFrom', 'targetRelation', 'filterFunc', 'paramsFilterAction']) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'animControl' || normalizedType === 'seriesAnimControl') {
    const target = pickString('targetNodeId', 'dataName', 'nodeId')
    if (target) action.targetNodeId = target
    for (const key of [
      'animType',
      'animStatus',
      'animName',
      'speed',
      'seekToEnd',
      'seriesId',
      'dataName',
      'animLoop',
      'animSpeed',
    ]) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  } else if (normalizedType === 'showPanel2d') {
    for (const key of ['actionType', 'panel', 'location', 'autoClose', 'dataSource', 'queryId']) {
      if (raw[key] !== undefined) params[key] = raw[key]
    }
  }

  return action as unknown as Canvas2DEventAction
}

async function dispatchCanvas2DEvent(
  host: StudioRuntimeHost,
  eventType: string,
  view: unknown,
  eventParams: unknown,
  activeData: unknown,
): Promise<void> {
  void view
  const normalizedType = String(eventType ?? '').trim()
  if (!normalizedType) return
  const sourceNode = resolveActiveEventNode(host, activeData)
  const action = buildHarnsEventAction(normalizedType, eventParams, sourceNode)
  if (!action) return
  const payload = isJsonRecord(eventParams) ? eventParams : {}
  await executeCanvas2DActions([action], host, {
    scope: sourceNode ? 'node' : 'scene',
    sourceNode,
    eventPayload: { ...payload, eventType: normalizedType },
    notifierParams: payload,
  })
}

export function createScadaRuntime(host: StudioRuntimeHost) {
  const view = createView2DProxy(host)
  const findTargetNode = (tagOrId: string): Node2D | undefined =>
    host.getDocument().nodes2d.find((n) => matchNodeByKey(n, tagOrId))

  const rt = {
    g2d: view,
    top2d: view,
    g3d: null,
    dm: view.dm(),
    getVariable: (name: string) => host.getVariables()[name],
    setVariable: (name: string, value: unknown) => {
      if (!name) return
      host.setVariableValue(name, value)
    },
    getAttr: (tagOrId: string, key: string) => {
      const target = findTargetNode(tagOrId)
      return target ? readNodeAttr(target, key) : undefined
    },
    setAttr: (tagOrId: string, key: string | Record<string, unknown>, value?: unknown) => {
      const target = findTargetNode(tagOrId)
      if (!target) return
      const proxy = createNode2DDataProxy(target, host) as { a: (k: unknown, v?: unknown) => void }
      proxy.a(key, value)
    },
    getStyle: (tagOrId: string, key: string) => {
      const target = findTargetNode(tagOrId)
      if (!target) return undefined
      const proxy = createNode2DDataProxy(target, host) as { s: (k: string) => unknown }
      return proxy.s(key)
    },
    setStyle: (tagOrId: string, key: string | Record<string, unknown>, value?: unknown) => {
      const target = findTargetNode(tagOrId)
      if (!target) return
      const proxy = createNode2DDataProxy(target, host) as { s: (k: unknown, v?: unknown) => void }
      proxy.s(key, value)
    },
    getQueryData: (queryName: string) => host.getQueriesCache()[queryName],
    triggerQuery: async (
      queryNameOrUrl: string,
      params?: Record<string, unknown>,
      options?: { isControl?: boolean },
    ) => {
      const key = (queryNameOrUrl || '').trim()
      if (!key) return null
      if (/^(https?:\/\/|\/)/.test(key) && typeof fetch === 'function') {
        try {
          const urlObj = new URL(key, typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
          if (params && typeof params === 'object') {
            for (const [k, v] of Object.entries(params)) {
              if (v !== undefined && v !== null) urlObj.searchParams.set(k, String(v))
            }
          }
          const resp = await fetch(urlObj.toString())
          const json = (await resp.json()) as unknown
          const payload =
            json && typeof json === 'object' && 'data' in (json as Record<string, unknown>)
              ? (json as Record<string, unknown>).data
              : json
          host.setQueryCacheValue(key, payload)
          return payload
        } catch (err) {
          host.showToast(`接口请求失败 (${key})：${err instanceof Error ? err.message : String(err)}`)
          return null
        }
      }
      if (host.executeDatasetQuery) {
        try {
          const payload = await host.executeDatasetQuery(key, params, options?.isControl)
          host.setQueryCacheValue(key, payload)
          return payload
        } catch (err) {
          host.showToast(`查询执行失败 (${key})：${err instanceof Error ? err.message : String(err)}`)
          return null
        }
      }
      const record = { ...(params ?? {}), _triggeredAt: Date.now() }
      host.setQueryCacheValue(key, record)
      return record
    },
    sendMessage: (connectionName: string, params?: unknown) => {
      const key = String(connectionName ?? '').trim()
      if (!key) return Promise.reject(new Error('sendMessage 需要连接名称或标识'))
      if (!host.sendConnectionMessage) {
        return Promise.reject(new Error('当前运行时未启用连接消息发送'))
      }
      return host.sendConnectionMessage(key, params)
    },
    fireEvent: (
      eventType: string,
      eventView?: unknown,
      eventParams?: unknown,
      activeData?: unknown,
    ) => dispatchCanvas2DEvent(host, eventType, eventView, eventParams, activeData),
    fireMultiScreen: (eventName: string, params?: unknown) => {
      fireCanvas2DMultiScreen(host, eventName, params)
    },
    showPanel: (
      panelRef: string,
      opts?: {
        location?: 'top' | 'bottom' | 'left' | 'right' | 'follow-cursor'
        autoClose?: boolean
        dataSource?: 'node' | 'query'
        queryId?: string
        targetNodeId?: string
      },
    ) => {
      const srcNode = opts?.targetNodeId
        ? host.getDocument().nodes2d.find((n) => matchNodeByKey(n, opts.targetNodeId!))
        : undefined
      executeShowPanel2dAction(
        host,
        {
          actionType: 'show',
          panel: panelRef,
          location: opts?.location ?? 'right',
          autoClose: Boolean(opts?.autoClose),
          dataSource: opts?.dataSource ?? 'node',
          queryId: opts?.queryId ?? '',
        },
        srcNode,
        {},
      )
    },
    hidePanel: (panelRef?: string) => {
      executeShowPanel2dAction(
        host,
        {
          actionType: 'hide',
          panel: panelRef ?? '',
          location: 'right',
          autoClose: false,
          dataSource: 'node',
          queryId: '',
        },
        undefined,
        {},
      )
    },
    showMessage: (msg: string) => {
      host.showToast(String(msg ?? ''))
    },
    openDialog: (opts: { sceneId?: string; url?: string; title?: string; width?: number; height?: number }) => {
      host.openRuntimeDialog({
        title: opts.title ?? '详情窗口',
        width: opts.width ?? 800,
        height: opts.height ?? 600,
        sceneId: opts.sceneId,
        url: opts.url,
      })
    },
    closeDialog: () => {
      host.closeRuntimeDialog()
    },
    switchPage: (sceneId: string, filterParams?: Record<string, unknown>) => {
      return switchToTargetScene(host, sceneId, filterParams)
    },
    goBack: () => {
      const prev = host.popSceneHistory()
      if (prev) {
        executeCanvas2DSceneEvent(host, 'leave')
        host.replaceDocumentInCurrentMode(prev)
        if (host.restartPreviewSession) host.restartPreviewSession()
        else executeCanvas2DSceneEvent(host, 'enter')
        return true
      }
      return false
    },
    connect: (connectionNameOrId?: string) => {
      return host.connectDatasetStream?.(String(connectionNameOrId ?? '')) ?? false
    },
    disconnect: (connectionNameOrId?: string) => {
      return host.disconnectDatasetStream?.(String(connectionNameOrId ?? '')) ?? false
    },
    subscribe: (connectionNameOrId?: string) => {
      return host.connectDatasetStream?.(String(connectionNameOrId ?? '')) ?? false
    },
    unSubscribe: (connectionNameOrId?: string) => {
      return host.disconnectDatasetStream?.(String(connectionNameOrId ?? '')) ?? false
    },
    controlGateway: async (
      datasetIdOrName: string,
      actionsInput:
        | Record<string, unknown>
        | Array<{ name: string; value: unknown }>,
    ) => {
      const normalized = normalizeGatewayControlActions(actionsInput)
      if (!host.controlGatewayDataset) {
        throw new Error('当前运行时未启用网关反控通道')
      }
      return host.controlGatewayDataset(String(datasetIdOrName ?? ''), normalized)
    },
    playAnimation: (tagOrId: string, animName?: string, seriesId?: string) => {
      host.controlRuntimeNodeAnimation?.({
        nodeIdOrTag: tagOrId,
        animNameOrId: animName,
        status: 'play',
        seriesId,
      })
    },
    pauseAnimation: (tagOrId: string, animName?: string) => {
      host.controlRuntimeNodeAnimation?.({
        nodeIdOrTag: tagOrId,
        animNameOrId: animName,
        status: 'pause',
      })
    },
    stopAnimation: (tagOrId: string, animName?: string, seekToEnd = false) => {
      host.controlRuntimeNodeAnimation?.({
        nodeIdOrTag: tagOrId,
        animNameOrId: animName,
        status: 'stop',
        seekToEnd,
      })
    },
    setAnimationSpeed: (tagOrId: string, animName: string, speed: number) => {
      host.controlRuntimeNodeAnimation?.({
        nodeIdOrTag: tagOrId,
        animNameOrId: animName,
        status: 'speed',
        speed: Number(speed) || 1,
      })
    },
    getI18nType: () =>
      typeof window !== 'undefined' ? window.localStorage.getItem('twin-studio:locale') || 'zh-CN' : 'zh-CN',
    getI18nValue: (key: string) => key,
  }
  return rt
}

function applySceneSwitch(
  host: StudioRuntimeHost,
  target: SceneDocument,
  filterParams?: Record<string, unknown>,
): void {
  if (filterParams) {
    for (const [k, v] of Object.entries(filterParams)) {
      host.setVariableValue(k, v)
    }
  }
  executeCanvas2DSceneEvent(host, 'leave')
  host.pushSceneHistory(host.getDocument())
  host.replaceDocumentInCurrentMode(structuredClone(target))
  if (host.restartPreviewSession) host.restartPreviewSession()
  else executeCanvas2DSceneEvent(host, 'enter')
}

function isPromiseLike<T>(val: unknown): val is Promise<T> {
  return Boolean(val) && typeof (val as { then?: unknown }).then === 'function'
}

function switchToTargetScene(
  host: StudioRuntimeHost,
  targetSceneId: string,
  filterParams?: Record<string, unknown>,
): boolean {
  const trimmed = targetSceneId.trim()
  if (!trimmed) return false
  const resolved = host.resolveTargetScene?.(trimmed)
  if (!resolved) {
    host.showToast(`未找到目标场景：${targetSceneId}`)
    return false
  }
  if (isPromiseLike<SceneDocument | undefined>(resolved)) {
    void resolved
      .then((doc) => {
        if (!doc) {
          host.showToast(`未找到目标场景：${targetSceneId}`)
          return
        }
        applySceneSwitch(host, doc, filterParams)
      })
      .catch((err) => {
        host.showToast(`加载目标场景失败：${err instanceof Error ? err.message : String(err)}`)
      })
    return true
  }
  applySceneSwitch(host, resolved, filterParams)
  return true
}

function normalizeKeyCombo(evt: KeyboardEvent | Record<string, unknown>): string {
  const key = String(evt.key ?? '')
  if (!key) return ''
  const parts: string[] = []
  if (evt.ctrlKey) parts.push('Ctrl')
  if (evt.altKey) parts.push('Alt')
  if (evt.shiftKey) parts.push('Shift')
  if (evt.metaKey) parts.push('Meta')
  parts.push(key.length === 1 ? key.toUpperCase() : key)
  return parts.join('+')
}

function evalInlineExpression(
  exprOrBody: string,
  ctx: {
    rt: ReturnType<typeof createScadaRuntime>
    view: ReturnType<typeof createView2DProxy>
    dm: ReturnType<typeof createDataModel2DProxy>
    data: Record<string, unknown> | null
    event: Record<string, unknown>
    params?: unknown
  },
): unknown {
  const trimmed = exprOrBody.trim()
  if (!trimmed) return undefined
  const unwrapped = trimmed.replace(/^\{\{\s*([\s\S]*?)\s*\}\}$/, '$1').trim()
  const hasReturnOrStmt = /\breturn\b|;|\n/.test(unwrapped)
  const body = hasReturnOrStmt ? unwrapped : `return (${unwrapped});`
  const fn = new Function('rt', 'view', 'data', 'event', 'dm', 'params', body)
  return fn(ctx.rt, ctx.view, ctx.data, ctx.event, ctx.dm, ctx.params)
}

function expandNodesByRelation(allNodes: Node2D[], seeds: Node2D[], relations: string[]): Node2D[] {
  const relSet = new Set(relations.length > 0 ? relations : ['self'])
  const out = new Map<string, Node2D>()
  const byId = new Map(allNodes.map((n) => [n.id, n]))

  for (const seed of seeds) {
    if (relSet.has('self')) out.set(seed.id, seed)
    if (relSet.has('parent') && seed.parentId) {
      const p = byId.get(seed.parentId)
      if (p) out.set(p.id, p)
    }
    if (relSet.has('children')) {
      for (const n of allNodes) {
        if (n.parentId === seed.id) out.set(n.id, n)
      }
    }
    if (relSet.has('siblings')) {
      for (const n of allNodes) {
        if (n.id !== seed.id && (n.parentId ?? null) === (seed.parentId ?? null)) {
          out.set(n.id, n)
        }
      }
    }
    if (relSet.has('descendant') || relSet.has('descendants') || relSet.has('allChildren')) {
      const queue = [seed.id]
      while (queue.length > 0) {
        const cur = queue.shift()!
        for (const n of allNodes) {
          if (n.parentId === cur && !out.has(n.id)) {
            out.set(n.id, n)
            queue.push(n.id)
          }
        }
      }
    }
    if (relSet.has('host') && seed.hostNodeId) {
      const host = byId.get(seed.hostNodeId)
      if (host) out.set(host.id, host)
    }
    if (relSet.has('attaches')) {
      for (const n of allNodes) {
        if (n.id !== seed.id && n.hostNodeId === seed.id) {
          out.set(n.id, n)
        }
      }
    }
  }
  return Array.from(out.values())
}

function resolveDataControlTargets(
  action: Canvas2DEventAction,
  host: StudioRuntimeHost,
  sourceNode: Node2D | undefined,
  rt: ReturnType<typeof createScadaRuntime>,
  dm: ReturnType<typeof createDataModel2DProxy>,
): Node2D[] {
  const allNodes = host.getDocument().nodes2d
  const params = action.params ?? {}
  const dataFrom = typeof params.dataFrom === 'string' ? params.dataFrom : ''
  let seeds: Node2D[] = []

  if (dataFrom === 'event') {
    if (sourceNode) seeds = [sourceNode]
  } else if (dataFrom === 'filterFunc') {
    const code = typeof params.filterFunc === 'string' ? params.filterFunc.trim() : ''
    if (code) {
      try {
        const fnMatch = /^(?:async\s+)?function\s*\w*\s*\(([^)]*)\)|^\(([^)]*)\)\s*=>/.exec(code)
        const argList = (fnMatch?.[1] ?? fnMatch?.[2] ?? '').split(',').map((s) => s.trim()).filter(Boolean)
        if (argList[0] === 'rt' || (argList.length >= 2 && argList[1] === 'dm')) {
          const fn = fnMatch
            ? ((new Function(`return (${code})`)() as (...a: unknown[]) => unknown))
            : (new Function('rt', 'dm', 'data', code) as (...a: unknown[]) => unknown)
          const res = fn(rt, dm, sourceNode ? createNode2DDataProxy(sourceNode, host) : null)
          const arr = Array.isArray(res) ? res : res ? [res] : []
          const matchedIds = new Set(
            arr
              .map((item) =>
                typeof item === 'string'
                  ? item
                  : item && typeof item === 'object' && 'id' in item
                    ? String((item as { id: unknown }).id)
                    : '',
              )
              .filter(Boolean),
          )
          seeds = allNodes.filter((n) => matchedIds.has(n.id))
        } else {
          // 兼容单参谓词形式 function(data) { return boolean; }
          const pred = fnMatch
            ? ((new Function(`return (${code})`)() as (d: unknown, r?: unknown, m?: unknown) => unknown))
            : (new Function('data', 'rt', 'dm', code) as (d: unknown, r?: unknown, m?: unknown) => unknown)
          const probe = sourceNode ? pred(createNode2DDataProxy(sourceNode, host), rt, dm) : undefined
          if (Array.isArray(probe)) {
            const ids = new Set(
              probe.map((x) => (x && typeof x === 'object' && 'id' in x ? String((x as { id: unknown }).id) : String(x))),
            )
            seeds = allNodes.filter((n) => ids.has(n.id))
          } else {
            seeds = allNodes.filter((n) => Boolean(pred(createNode2DDataProxy(n, host), rt, dm)))
          }
        }
      } catch (err) {
        host.showToast(`筛选函数执行异常：${err instanceof Error ? err.message : String(err)}`)
      }
    }
  } else {
    const targetId = (action.targetNodeId ?? '').trim()
    if (targetId) {
      const hit = allNodes.find((n) => matchNodeByKey(n, targetId))
      if (hit) seeds = [hit]
    } else if (sourceNode) {
      seeds = [sourceNode]
    }
  }

  const rawRel = Array.isArray((action as unknown as Record<string, unknown>).targetRelation)
    ? ((action as unknown as Record<string, unknown>).targetRelation as unknown[])
    : Array.isArray(params.targetRelation)
      ? params.targetRelation
      : ['self']
  const relations = rawRel.filter((x): x is string => typeof x === 'string')
  return expandNodesByRelation(allNodes, seeds, relations.length > 0 ? relations : ['self'])
}

function resolveNotifierPayload(
  action: Canvas2DEventAction,
  sourceNode: Node2D | undefined,
  eventPayload: Record<string, unknown>,
): unknown {
  const params = action.params ?? {}
  const pType = typeof params.notifierParamsType === 'string' ? params.notifierParamsType : 'string'
  const raw = action.propertyValue ?? params.notifierParams ?? ''
  if (pType === 'number') return Number(raw) || 0
  if (pType === 'boolean') return raw === true || raw === 'true'
  if (pType === 'object') {
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
    const text = typeof raw === 'string' ? raw.trim() : ''
    if (!text) return {}
    try {
      return JSON.parse(text)
    } catch {
      return { value: text }
    }
  }
  if (pType === 'event') {
    const key = typeof raw === 'string' ? raw.trim() : ''
    if (!key) return eventPayload
    const cat = typeof params.paramsType === 'string' ? params.paramsType : 'property'
    if (sourceNode) {
      if (cat === 'attr') return readNodeAttr(sourceNode, key)
      if (cat === 'style') return (sourceNode as unknown as Record<string, unknown>)[key]
      if (key === 'tag') return getNodeTag(sourceNode)
      if (key in sourceNode) return (sourceNode as unknown as Record<string, unknown>)[key]
    }
    return eventPayload[key]
  }
  return raw
}

export async function executeCanvas2DActions(
  actions: Canvas2DEventAction[] | undefined,
  host: StudioRuntimeHost,
  options: {
    scope: 'node' | 'scene' | 'notifier' | 'timer' | 'multiscreen'
    sourceNode?: Node2D
    eventPayload?: Record<string, unknown>
    notifierParams?: unknown
    isKeyboard?: boolean
  },
): Promise<void> {
  if (!actions || actions.length === 0) return

  const rt = createScadaRuntime(host)
  const dm = createDataModel2DProxy(host)
  const view = createView2DProxy(host, options.sourceNode)
  const dataProxy = options.sourceNode ? createNode2DDataProxy(options.sourceNode, host) : null
  const eventObj = options.eventPayload ?? {}

  for (const action of actions) {
    // 1. 键盘快捷键匹配（动作必须配置 keybinding 且与当前组合键一致）
    if (options.isKeyboard) {
      const actualCombo = normalizeKeyCombo(eventObj)
      const binding = action.keybinding?.trim()
      if (!binding || actualCombo.toLowerCase() !== binding.toLowerCase()) {
        continue
      }
    }

    // 2. 自定义触发条件
    if (action.conditionType === 'custom' && action.conditionFunc?.trim()) {
      try {
        const ok = evalInlineExpression(action.conditionFunc, {
          rt,
          view,
          dm,
          data: dataProxy,
          event: eventObj,
          params: options.notifierParams,
        })
        if (!ok) continue
      } catch (err) {
        host.showToast(`条件函数异常：${err instanceof Error ? err.message : String(err)}`)
        continue
      }
    }

    // 3. 二次确认 dbCheck
    if (action.dbCheck) {
      const title = action.dbCheckTitle?.trim() || '二次确认'
      const msg = action.dbCheckMessage?.trim() || '确定执行该操作吗？'
      let confirmed = true
      if (host.requestConfirm) {
        confirmed = await host.requestConfirm(title, msg)
      } else if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        confirmed = window.confirm(`${title}\n\n${msg}`)
      }
      if (!confirmed) {
        if (normalizeActionType(action.type) === 'issuingControl' && options.sourceNode) {
          host.rollbackNodeControlValue?.(options.sourceNode.id, eventObj)
        }
        continue
      }
    }

    const type = normalizeActionType(action.type)
    const params = action.params ?? {}

    try {
      switch (type) {
        case 'customEvent':
        case 'execScript': {
          const code = (action.script ?? '').trim()
          if (!code) break
          if (options.scope === 'scene') {
            const fn = new Function('rt', 'view', 'dm', 'json', 'event', code)
            fn(rt, view, dm, host.getDocument(), eventObj)
          } else if (options.scope === 'notifier' || options.scope === 'multiscreen') {
            const fn = new Function('rt', 'params', 'view', 'event', code)
            fn(rt, options.notifierParams, view, eventObj)
          } else if (options.scope === 'timer') {
            const fn = new Function('rt', 'view', 'dm', code)
            fn(rt, view, dm)
          } else {
            const fn = new Function('rt', 'view', 'data', 'event', 'dm', code)
            fn(rt, view, dataProxy, eventObj, dm)
          }
          break
        }

        case 'dataControl': {
          const targets = resolveDataControlTargets(action, host, options.sourceNode, rt, dm)
          const propKind = typeof params.dataProperty === 'string' ? params.dataProperty : 'isVisible'
          for (const t of targets) {
            if (propKind === 'isVisible') {
              const rawVal = action.propertyValue ?? (action.visibleAction === 'show' ? 'true' : action.visibleAction === 'hide' ? 'false' : 'invert')
              const nextVis = rawVal === 'true' ? true : rawVal === 'false' ? false : !t.visible
              host.updateNode2D(t.id, { visible: nextVis })
            } else if (propKind === 'blendColor') {
              host.updateNode2D(t.id, { blendColor: action.propertyValue ?? '#38bdf8' })
            } else if (propKind === 'changeOpacity') {
              const op = Number(action.propertyValue ?? 1)
              host.updateNode2D(t.id, { opacity: Number.isFinite(op) ? Math.max(0, Math.min(1, op)) : 1 })
            } else if (propKind === 'customProperty') {
              const key = (action.propertyKey ?? '').trim()
              if (!key) continue
              const valType = typeof params.customPropertyValueType === 'string' ? params.customPropertyValueType : 'string'
              const cat = typeof params.customPropertyType === 'string' ? params.customPropertyType : 'attr'
              const curVal = cat === 'style' ? (t as unknown as Record<string, unknown>)[key] : readNodeAttr(t, key)
              let parsedVal: unknown = action.propertyValue ?? ''
              if (valType === 'number') {
                parsedVal = Number(action.propertyValue ?? 0) || 0
              } else if (valType === 'boolean') {
                parsedVal =
                  action.propertyValue === 'true'
                    ? true
                    : action.propertyValue === 'false'
                      ? false
                      : !curVal
              }
              const patch = cat === 'style' ? buildNodeStylePatch(t, key, parsedVal) : buildNodeAttrPatch(t, key, parsedVal)
              host.updateNode2D(t.id, patch)
            }
          }
          break
        }

        case 'layerControl': {
          const targetNames = [typeof params.layerName === 'string' ? params.layerName.trim() : ''].filter(Boolean)
          const layers = host.getDocument().layers ?? []
          const explicitVisible =
            typeof params.propertyValue === 'boolean'
              ? params.propertyValue
              : action.visibleAction === 'show'
                ? true
                : action.visibleAction === 'hide'
                  ? false
                  : undefined
          for (const nameOrId of targetNames) {
            const hitLayer = layers.find((l) => l.id === nameOrId || l.name === nameOrId)
            if (hitLayer) {
              host.updateLayer(hitLayer.id, {
                visible: explicitVisible !== undefined ? explicitVisible : !hitLayer.visible,
              })
            } else {
              for (const n of host.getDocument().nodes2d) {
                if (n.layerId === nameOrId) {
                  host.updateNode2D(n.id, {
                    visible: explicitVisible !== undefined ? explicitVisible : !n.visible,
                  })
                }
              }
            }
          }
          break
        }

        case 'switchPage': {
          const targetSceneId = (action.targetSceneId ?? '').trim()
          if (!targetSceneId) break
          let filter: Record<string, unknown> | undefined
          if (params.biFilterEnabled && typeof params.biFilterField === 'string' && params.biFilterField.trim()) {
            const field = params.biFilterField.trim()
            if (params.biFilterSource === 'event') {
              const srcField = typeof params.biSourceField === 'string' ? params.biSourceField.trim() : ''
              const val = srcField
                ? (eventObj[srcField] ?? (options.sourceNode ? readNodeAttr(options.sourceNode, srcField) : undefined))
                : eventObj.value
              filter = { [field]: val }
            } else {
              filter = { [field]: params.biFilterValue }
            }
          }
          switchToTargetScene(host, targetSceneId, filter)
          break
        }

        case 'openDialog': {
          const actRec = action as unknown as Record<string, unknown>
          const rawTitle =
            (typeof params.dialogTitle === 'string' && params.dialogTitle.trim()) ||
            (typeof actRec.dialogTitle === 'string' && actRec.dialogTitle.trim()) ||
            action.label ||
            '详情弹窗'
          const rawWidth =
            typeof params.dialogWidth === 'number'
              ? params.dialogWidth
              : typeof actRec.dialogWidth === 'number'
                ? actRec.dialogWidth
                : 800
          const rawHeight =
            typeof params.dialogHeight === 'number'
              ? params.dialogHeight
              : typeof actRec.dialogHeight === 'number'
                ? actRec.dialogHeight
                : 600
          host.openRuntimeDialog({
            title: rawTitle,
            width: rawWidth,
            height: rawHeight,
            background: typeof params.background === 'string' ? params.background : '#0f172a',
            titleBackground: typeof params.titleBackground === 'string' ? params.titleBackground : '#1e293b',
            sceneId: action.targetSceneId?.trim() || undefined,
          })
          break
        }

        case 'openLink': {
          const linkType = typeof params.linkType === 'string' ? params.linkType : 'link'
          const linkOpen = typeof params.linkOpen === 'string' ? params.linkOpen : 'newPage'
          if (linkType === 'scene' && action.targetSceneId) {
            if (linkOpen === 'dialog') {
              host.openRuntimeDialog({
                title: typeof params.dialogTitle === 'string' && params.dialogTitle ? params.dialogTitle : '场景预览',
                width: typeof params.dialogWidth === 'number' ? params.dialogWidth : 800,
                height: typeof params.dialogHeight === 'number' ? params.dialogHeight : 600,
                sceneId: action.targetSceneId,
              })
            } else {
              switchToTargetScene(host, action.targetSceneId)
            }
          } else if (action.url?.trim()) {
            const url = action.url.trim()
            if (linkOpen === 'dialog') {
              host.openRuntimeDialog({
                title: typeof params.dialogTitle === 'string' && params.dialogTitle ? params.dialogTitle : url,
                width: typeof params.dialogWidth === 'number' ? params.dialogWidth : 800,
                height: typeof params.dialogHeight === 'number' ? params.dialogHeight : 600,
                url,
              })
            } else if (typeof window !== 'undefined') {
              window.open(url, '_blank', 'noopener,noreferrer')
            }
          }
          break
        }

        case 'showPanel2d': {
          const actType = typeof params.actionType === 'string' ? params.actionType : (action.visibleAction ?? 'show')
          const rawLoc = typeof params.location === 'string' ? params.location : 'right'
          const location = (
            ['top', 'bottom', 'left', 'right', 'follow-cursor'].includes(rawLoc) ? rawLoc : 'right'
          ) as RuntimePanel2DState['location']
          executeShowPanel2dAction(
            host,
            {
              actionType: actType === 'hide' ? 'hide' : 'show',
              panel: typeof params.panel === 'string' ? params.panel.trim() : '',
              location,
              autoClose: Boolean(params.autoClose),
              dataSource: params.dataSource === 'query' ? 'query' : 'node',
              queryId: typeof params.queryId === 'string' ? params.queryId.trim() : '',
            },
            options.sourceNode,
            eventObj,
          )
          break
        }

        case 'showMessage': {
          let content: unknown = action.message ?? ''
          if (params.contentOriginScript && typeof content === 'string' && content.trim()) {
            content = evalInlineExpression(content, {
              rt,
              view,
              dm,
              data: dataProxy,
              event: eventObj,
              params: options.notifierParams,
            })
          }
          const title = typeof params.title === 'string' && params.title.trim() ? `【${params.title.trim()}】` : ''
          host.showToast(`${title}${String(content ?? '') || '操作已触发'}`)
          break
        }

        case 'variableControl': {
          if (typeof params.condition === 'string' && params.condition.trim()) {
            const pass = evalInlineExpression(params.condition, {
              rt,
              view,
              dm,
              data: dataProxy,
              event: eventObj,
              params: options.notifierParams,
            })
            if (!pass) break
          }
          const legacyVarName = (action as unknown as Record<string, unknown>).variableName
          const varName = String(
            action.propertyKey ??
              (typeof legacyVarName === 'string' ? legacyVarName : '') ??
              (typeof params.variableName === 'string' ? params.variableName : ''),
          ).trim()
          if (!varName) break
          let val: unknown = action.propertyValue ?? ''
          if (params.valueScript && typeof val === 'string' && val.trim()) {
            val = evalInlineExpression(val, {
              rt,
              view,
              dm,
              data: dataProxy,
              event: eventObj,
              params: options.notifierParams,
            })
          }
          rt.setVariable(varName, val)
          break
        }

        case 'queryControl': {
          const qType = typeof params.type === 'string' ? params.type : 'query'
          const act = typeof params.action === 'string' ? params.action : 'trigger'
          if (qType === 'connection') {
            const connKey = String(params.connectionId ?? '').trim()
            if (act === 'stop') {
              host.disconnectDatasetStream?.(connKey)
            } else {
              host.connectDatasetStream?.(connKey)
            }
            break
          }
          if (act === 'stop') break
          const targetKey = action.url ?? ''
          const pairs = Array.isArray(params.extraParams)
            ? (params.extraParams as Array<{ key?: string; value?: string; isScript?: boolean }>)
            : []
          const queryParams: Record<string, unknown> = {}
          for (const pair of pairs) {
            const k = (pair.key ?? '').trim()
            if (!k) continue
            queryParams[k] = pair.isScript
              ? evalInlineExpression(pair.value ?? '', {
                  rt,
                  view,
                  dm,
                  data: dataProxy,
                  event: eventObj,
                  params: options.notifierParams,
                })
              : (pair.value ?? '')
          }
          void rt.triggerQuery(targetKey, queryParams)
          break
        }

        case 'notifierFire': {
          const topic = [action.eventName, params.eventKey, params.topic]
            .find((v): v is string => typeof v === 'string' && v.trim().length > 0)
            ?.trim() ?? ''
          if (!topic) break
          const payload = resolveNotifierPayload(action, options.sourceNode, eventObj)
          fireCanvas2DNotifier(host, topic, payload)
          break
        }

        case 'multiScreenEventFire': {
          const eventName = String(action.eventName ?? '').trim()
          if (!eventName) break
          const payload = resolveNotifierPayload(action, options.sourceNode, eventObj)
          const valueType = typeof params.notifierParamsType === 'string'
            ? params.notifierParamsType
            : typeof payload === 'object' && payload !== null
              ? 'object'
              : typeof payload
          fireCanvas2DMultiScreen(host, eventName, payload, valueType)
          break
        }

        case 'flowControl': {
          const targetId = (action.targetNodeId ?? '').trim()
          const seeds = targetId
            ? host.getDocument().nodes2d.filter((n) => matchNodeByKey(n, targetId))
            : options.sourceNode
              ? [options.sourceNode]
              : []
          const relations = Array.isArray(params.targetRelation)
            ? params.targetRelation.filter((x): x is string => typeof x === 'string')
            : ['self']
          const targets = expandNodesByRelation(host.getDocument().nodes2d, seeds, relations)
          const flowOn = typeof params.flowState === 'boolean' ? params.flowState : action.visibleAction !== 'hide'
          for (const t of targets) {
            host.updateNode2D(t.id, { dashFlow: flowOn })
          }
          break
        }

        case 'animControl':
        case 'seriesAnimControl': {
          const rawStatus = typeof params.animStatus === 'string' ? params.animStatus : 'play'
          const status = (
            ['play', 'pause', 'stop', 'backward', 'speed'].includes(rawStatus) ? rawStatus : 'play'
          ) as 'play' | 'pause' | 'stop' | 'backward' | 'speed'
          const animType = typeof params.animType === 'string' ? params.animType : 'global2d'
          const seekToEnd = Boolean(params.seekToEnd)
          const seriesId =
            typeof params.seriesId === 'string' && params.seriesId.trim() ? params.seriesId.trim() : undefined
          let speedVal: number | undefined
          if (status === 'speed') {
            if (params.speedScript && typeof params.speed === 'string') {
              const evaluated = evalInlineExpression(params.speed, {
                rt,
                view,
                dm,
                data: dataProxy,
                event: eventObj,
                params: options.notifierParams,
              })
              speedVal = Math.max(0.05, Number(evaluated) || 1)
            } else {
              speedVal = Math.max(0.05, Number(params.speed) || 1)
            }
          }

          if (type === 'seriesAnimControl') {
            if (seriesId && host.controlRuntimeSeriesAnimation) {
              host.controlRuntimeSeriesAnimation({
                seriesId,
                status,
                speed: speedVal,
                seekToEnd,
              })
            }
            host.setAnimationPlaying(status === 'play' || status === 'backward')
            break
          }

          if (animType === 'data2d' || Boolean(action.targetNodeId) || Boolean(params.dataName)) {
            const targetKey =
              (action.targetNodeId ?? '').trim() ||
              (typeof params.dataName === 'string' ? params.dataName.trim() : '') ||
              options.sourceNode?.id ||
              ''
            const animName = typeof params.animName === 'string' ? params.animName.trim() : ''
            if (targetKey && host.controlRuntimeNodeAnimation) {
              host.controlRuntimeNodeAnimation({
                nodeIdOrTag: targetKey,
                animNameOrId: animName || undefined,
                status,
                speed: speedVal,
                seekToEnd,
                seriesId,
              })
            } else if (targetKey) {
              const hit = host.getDocument().nodes2d.find((n) => matchNodeByKey(n, targetKey))
              if (hit && hit.animations && hit.animations.length > 0) {
                const nextAnims = hit.animations.map((a) =>
                  !animName || a.name === animName || a.id === animName
                    ? { ...a, enabled: status === 'play' || status === 'backward' }
                    : a,
                )
                host.updateNode2D(hit.id, { animations: nextAnims })
              }
            }
          } else {
            host.setAnimationPlaying(status === 'play' || status === 'backward')
          }
          break
        }

        case 'videoControl':
        case 'audioControl': {
          const targetId = (action.targetNodeId ?? '').trim() || options.sourceNode?.id
          const hit = targetId ? host.getDocument().nodes2d.find((n) => matchNodeByKey(n, targetId)) : undefined
          const statusKey = type === 'videoControl' ? 'videoStatus' : 'audioStatus'
          const status = typeof params[statusKey] === 'string' ? String(params[statusKey]) : 'play'
          if (hit) {
            const prevWc = (hit.widgetConfig ?? {}) as Record<string, unknown>
            const nextSeq = (Number(prevWc.mediaControlSeq) || 0) + 1
            host.updateNode2D(hit.id, {
              widgetConfig: {
                ...prevWc,
                mediaControlState: status,
                mediaControlSeq: nextSeq,
              } as Node2D['widgetConfig'],
            })
          }
          break
        }

        case 'graphControl': {
          const targetId = (action.targetNodeId ?? '').trim() || options.sourceNode?.id
          const hit = targetId ? host.getDocument().nodes2d.find((n) => matchNodeByKey(n, targetId)) : undefined
          if (hit && action.targetSceneId) {
            host.updateNode2D(hit.id, {
              widgetConfig: {
                ...(hit.widgetConfig ?? {}),
                embedSceneId: action.targetSceneId,
              } as Node2D['widgetConfig'],
            })
          }
          break
        }

        case 'updateProjectConfig': {
          const cfgType = typeof params.actionType === 'string' ? params.actionType : 'theme'
          const val = typeof params.configValue === 'string' ? params.configValue.trim() : ''
          if (cfgType === 'theme' && val) {
            if (['深蓝', '深绿', '浅蓝', '浅绿'].includes(val)) {
              host.updateCanvas2D({ componentStyle: val })
            }
            host.showToast(`已切换主题配置：${val}`)
          } else if (cfgType === 'i18n' && val) {
            if (typeof window !== 'undefined') window.localStorage.setItem('twin-studio:locale', val)
            host.showToast(`已切换语言配置：${val}`)
          }
          break
        }

        case 'issuingControl': {
          const rawTransport = typeof params.transport === 'string' ? params.transport : ''
          const transport =
            rawTransport === 'harnsGateway' || rawTransport === 'http' || rawTransport === 'ws'
              ? rawTransport
              : typeof params.httpQueryId === 'string' && params.httpQueryId.trim()
                ? 'http'
                : typeof params.equipUuid === 'string' && params.equipUuid.trim()
                  ? 'ws'
                  : 'harnsGateway'

          if (transport === 'http') {
            const pairs = Array.isArray(params.httpParams)
              ? (params.httpParams as Array<{ key?: string; value?: string; isScript?: boolean }>)
              : []
            let controlPayload: unknown = {}
            const map: Record<string, unknown> = {}
            for (const p of pairs) {
              const k = (p.key ?? '').trim()
              if (!k) continue
              map[k] = p.isScript
                ? evalInlineExpression(p.value ?? '', { rt, view, dm, data: dataProxy, event: eventObj })
                : (p.value ?? '')
            }
            controlPayload = map
            if (typeof params.paramsFilterAction === 'string' && params.paramsFilterAction.trim()) {
              const filterFn = new Function('rt', 'view', 'data', 'controlParams', params.paramsFilterAction)
              controlPayload = filterFn(rt, view, dataProxy, controlPayload)
            }
            if (typeof params.httpQueryId === 'string' && params.httpQueryId.trim()) {
              void rt.triggerQuery(
                params.httpQueryId.trim(),
                controlPayload && typeof controlPayload === 'object'
                  ? (controlPayload as Record<string, unknown>)
                  : { value: controlPayload },
                { isControl: true },
              )
            }
            host.showToast('控制指令已下发')
            break
          }

          // Harns Gateway 全双工 WebSocket 反控（同时兼容未设 equipUuid 的 ws 点位模式）
          const targetDatasetKey = String(params.datasetId ?? params.dataset ?? '').trim()
          const rawCode = String(params.variableName ?? params.controlParam ?? params.controlCode ?? '').trim()
          const variableName = rawCode.startsWith('point@') ? rawCode.slice('point@'.length).trim() : rawCode
          const controlType = typeof params.controlType === 'string' ? params.controlType : ''
          const valueType = typeof params.valueType === 'string' ? params.valueType : 'boolean'
          const valueMode =
            typeof params.valueMode === 'string'
              ? params.valueMode
              : valueType === 'custom'
                ? 'script'
                : params.controlValue !== undefined && String(params.controlValue).trim() !== ''
                  ? 'fixed'
                  : 'widget'
          const intervalMs = Math.max(50, Number(params.interval ?? 1000) || 1000)
          const sourceNode = options.sourceNode

          const sendStep = (stepActions: Array<{ name: string; value: unknown }>, isInitialStep: boolean) => {
            if (!host.controlGatewayDataset) {
              host.showToast('当前运行时未启用网关反控通道')
              return
            }
            host
              .controlGatewayDataset(targetDatasetKey, stepActions)
              .then(() => {
                if (isInitialStep) {
                  host.showToast('控制指令下发成功')
                }
              })
              .catch((err) => {
                if (sourceNode) {
                  host.rollbackNodeControlValue?.(sourceNode.id, eventObj)
                }
                const msg = err instanceof Error ? err.message : String(err)
                host.showToast(`反控下发失败：${msg}`)
              })
          }

          const scheduleStep = (fn: () => void, delay: number) => {
            if (host.schedulePreviewTimeout) {
              host.schedulePreviewTimeout(fn, delay)
            } else {
              setTimeout(fn, delay)
            }
          }

          if (controlType === '10' || controlType === '01') {
            if (!variableName) {
              host.showToast('反控未配置目标点位名称')
              break
            }
            const firstBit = controlType === '10' ? 1 : 0
            const secondBit = controlType === '10' ? 0 : 1
            sendStep([{ name: variableName, value: coerceControlPrimitive(firstBit, valueType) }], true)
            scheduleStep(() => {
              sendStep([{ name: variableName, value: coerceControlPrimitive(secondBit, valueType) }], false)
            }, intervalMs)
            break
          }

          if (controlType === 'custom') {
            if (!variableName) {
              host.showToast('反控未配置目标点位名称')
              break
            }
            const seq = String(params.values ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter((s) => s.length > 0)
            if (seq.length === 0) {
              host.showToast('自定义序列下发值不能为空')
              break
            }
            seq.forEach((rawItem, idx) => {
              const stepVal = coerceControlPrimitive(rawItem, valueType)
              if (idx === 0) {
                sendStep([{ name: variableName, value: stepVal }], true)
              } else {
                scheduleStep(() => {
                  sendStep([{ name: variableName, value: stepVal }], false)
                }, idx * intervalMs)
              }
            })
            break
          }

          // 单次下发
          const liveWidgetVal = resolveLiveWidgetControlValue(sourceNode, eventObj)
          let actionsToSend: Array<{ name: string; value: unknown }> = []

          if (valueMode === 'script' && typeof params.paramsFilterAction === 'string' && params.paramsFilterAction.trim()) {
            const filterFn = new Function(
              'rt',
              'view',
              'data',
              'event',
              'value',
              'controlParams',
              params.paramsFilterAction,
            )
            const initialMap = variableName ? { [variableName]: liveWidgetVal } : {}
            const computed = filterFn(rt, view, dataProxy, eventObj, liveWidgetVal, initialMap)
            if (Array.isArray(computed)) {
              actionsToSend = normalizeGatewayControlActions(
                computed as Array<{ name: string; value: unknown }>,
              )
            } else if (computed && typeof computed === 'object') {
              actionsToSend = normalizeGatewayControlActions(computed as Record<string, unknown>)
            } else if (variableName) {
              actionsToSend = [{ name: variableName, value: computed }]
            }
          } else if (valueMode === 'fixed') {
            if (!variableName) {
              host.showToast('反控未配置目标点位名称')
              break
            }
            const rawFixed = action.propertyValue ?? params.controlValue ?? ''
            actionsToSend = [{ name: variableName, value: coerceControlPrimitive(rawFixed, valueType) }]
          } else {
            if (!variableName) {
              host.showToast('反控未配置目标点位名称')
              break
            }
            actionsToSend = [{ name: variableName, value: liveWidgetVal }]
          }

          if (actionsToSend.length === 0) {
            host.showToast('反控未生成有效的下发点位参数')
            break
          }
          sendStep(actionsToSend, true)
          break
        }

        case 'switchPageDevice': {
          const deviceCode =
            params.dataFrom === 'event'
              ? String(eventObj[String(params.paramsProperty || 'deviceId')] ?? '')
              : params.contentOriginScript
                ? String(evalInlineExpression(String(params.device ?? ''), { rt, view, dm, data: dataProxy, event: eventObj }) ?? '')
                : String(params.device ?? '')
          if (deviceCode) {
            rt.setVariable('currentDevice', deviceCode)
            host.showToast(`已切换当前设备：${deviceCode}`)
          }
          break
        }

        case 'actionControl': {
          const kind = typeof params.actionControlType === 'string' ? params.actionControlType : 'device'
          const targetLabel = kind === 'rule' ? String(params.flowChainUuid || '规则链') : String(params.actionCode || '设备动作')
          host.showToast(`已触发动作控制：${targetLabel}`)
          break
        }
      }
    } catch (err) {
      host.showToast(`交互动作执行异常 (${action.label || type})：${err instanceof Error ? err.message : String(err)}`)
    }
  }
}

export function fireCanvas2DNotifier(host: StudioRuntimeHost, topic: string, payload?: unknown): void {
  const c2d = host.getDocument().canvas2d
  if (!c2d) return
  const matched = (c2d.notifierEvents ?? []).filter((n) => n.topic === topic || n.name === topic)
  if (matched.length === 0) return

  const rt = createScadaRuntime(host)
  const view = createView2DProxy(host)
  for (const item of matched) {
    if (item.script?.trim()) {
      try {
        const fn = new Function('rt', 'params', 'view', item.script)
        fn(rt, payload, view)
      } catch (err) {
        host.showToast(`订阅事件脚本异常 (${item.name})：${err instanceof Error ? err.message : String(err)}`)
      }
    }
    if (item.actions?.length) {
      executeCanvas2DActions(item.actions, host, {
        scope: 'notifier',
        notifierParams: payload,
        eventPayload: { kind: 'notifier', topic, params: payload, value: payload },
      })
    }
  }
}

function extractNodeDataRecord(node: Node2D | undefined, host: StudioRuntimeHost): Record<string, unknown> {
  if (!node) return {}
  const out: Record<string, unknown> = {
    id: node.id,
    name: node.name,
    tag: getNodeTag(node),
  }
  if (node.text !== undefined) out.text = node.text
  if (node.value !== undefined) out.value = node.value
  if (node.checked !== undefined) out.checked = node.checked
  if (node.selectedOption !== undefined) out.selectedOption = node.selectedOption
  if (node.state !== undefined) out.state = node.state
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  for (const [k, v] of Object.entries(wc)) {
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v
    }
  }
  for (const prop of node.customProperties ?? []) {
    if (prop.key) out[prop.key] = prop.value
    if (prop.label && !(prop.label in out)) out[prop.label] = prop.value
  }
  const dsMap = host.getDatasetRuntimeData?.() ?? {}
  for (const binding of node.bindings ?? []) {
    for (const item of binding.datasetConfig?.items ?? []) {
      const dsData = dsMap[item.datasetId]
      const record = extractQueryPayloadRecord(dsData)
      if (record) {
        for (const [k, v] of Object.entries(record)) {
          if (!(k in out)) out[k] = v
        }
      }
    }
  }
  return out
}

export function extractQueryPayloadRecord(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null
  if (Array.isArray(raw)) {
    const first = raw[0]
    return first && typeof first === 'object' && !Array.isArray(first) ? (first as Record<string, unknown>) : null
  }
  if (typeof raw === 'object') {
    const rec = raw as Record<string, unknown>
    if (Array.isArray(rec.rows) && rec.rows[0] && typeof rec.rows[0] === 'object') {
      return rec.rows[0] as Record<string, unknown>
    }
    if (Array.isArray(rec.list) && rec.list[0] && typeof rec.list[0] === 'object') {
      return rec.list[0] as Record<string, unknown>
    }
    if (rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
      return rec.data as Record<string, unknown>
    }
    return rec
  }
  return null
}

function computeAnchoredPanelPosition(opts: {
  sourceNode?: Node2D
  panelWidth: number
  panelHeight: number
  location: RuntimePanel2DState['location']
  artboardWidth: number
  artboardHeight: number
}): { x: number; y: number } {
  const { sourceNode, panelWidth, panelHeight, location, artboardWidth, artboardHeight } = opts
  const gap = 12
  if (!sourceNode) {
    return {
      x: Math.max(8, Math.round((artboardWidth - panelWidth) / 2)),
      y: Math.max(8, Math.round((artboardHeight - panelHeight) / 2)),
    }
  }
  const ox = sourceNode.anchorX !== undefined ? sourceNode.width * sourceNode.anchorX : 0
  const oy = sourceNode.anchorY !== undefined ? sourceNode.height * sourceNode.anchorY : 0
  const sx = sourceNode.x - ox
  const sy = sourceNode.y - oy
  const sw = Math.max(1, sourceNode.width)
  const sh = Math.max(1, sourceNode.height)

  let x = sx + sw + gap
  let y = sy + (sh - panelHeight) / 2

  if (location === 'top') {
    x = sx + (sw - panelWidth) / 2
    y = sy - panelHeight - gap
    if (y < 4 && sy + sh + gap + panelHeight <= artboardHeight) {
      y = sy + sh + gap
    }
  } else if (location === 'bottom') {
    x = sx + (sw - panelWidth) / 2
    y = sy + sh + gap
    if (y + panelHeight > artboardHeight - 4 && sy - panelHeight - gap >= 4) {
      y = sy - panelHeight - gap
    }
  } else if (location === 'left') {
    x = sx - panelWidth - gap
    y = sy + (sh - panelHeight) / 2
    if (x < 4 && sx + sw + gap + panelWidth <= artboardWidth) {
      x = sx + sw + gap
    }
  } else {
    // 'right' or fallback when 'follow-cursor' has no pointer clientX/clientY
    x = sx + sw + gap
    y = sy + (sh - panelHeight) / 2
    if (x + panelWidth > artboardWidth - 4 && sx - panelWidth - gap >= 4) {
      x = sx - panelWidth - gap
    }
  }

  x = Math.max(4, Math.min(Math.max(4, artboardWidth - panelWidth - 4), Math.round(x)))
  y = Math.max(4, Math.min(Math.max(4, artboardHeight - panelHeight - 4), Math.round(y)))
  return { x, y }
}

function applyInjectedDataToCanvasNode(targetNode: Node2D, injected: Record<string, unknown>): Partial<Node2D> {
  const existing = targetNode.customProperties ?? []
  const seen = new Set<string>()
  const nextProps = existing.map((p) => {
    seen.add(p.key)
    const override =
      p.key in injected ? injected[p.key] : p.label && p.label in injected ? injected[p.label] : undefined
    if (override === undefined) return p
    return {
      ...p,
      value:
        p.type === 'number'
          ? Number(override) || 0
          : p.type === 'boolean'
            ? Boolean(override)
            : String(override ?? ''),
    }
  })
  for (const [k, v] of Object.entries(injected)) {
    if (seen.has(k) || v === undefined || v === null || typeof v === 'object') continue
    seen.add(k)
    nextProps.push({
      key: k,
      label: k,
      type: typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string',
      value: typeof v === 'number' || typeof v === 'boolean' ? v : String(v),
      bindable: true,
    })
  }
  return { customProperties: nextProps }
}

function executeShowPanel2dAction(
  host: StudioRuntimeHost,
  cfg: {
    actionType: 'show' | 'hide'
    panel: string
    location: RuntimePanel2DState['location']
    autoClose: boolean
    dataSource: 'node' | 'query'
    queryId: string
  },
  sourceNode: Node2D | undefined,
  eventObj: Record<string, unknown>,
): void {
  const panelRef = cfg.panel.trim()
  if (cfg.actionType === 'hide') {
    const cleanId = panelRef.startsWith('panel:') ? panelRef.slice(6).trim() : panelRef
    if (host.closeRuntimePanel2D) {
      host.closeRuntimePanel2D(cleanId || undefined, false)
    } else {
      host.closeRuntimeDialog()
    }
    if (cleanId) {
      const hitNode = host.getDocument().nodes2d.find((n) => matchNodeByKey(n, cleanId))
      if (hitNode) host.updateNode2D(hitNode.id, { visible: false })
    }
    return
  }

  if (!panelRef) return

  const doc = host.getDocument()
  const artboardWidth = doc.canvas2d?.width ?? 1920
  const artboardHeight = doc.canvas2d?.height ?? 1080
  const cleanPanelKey = panelRef.startsWith('panel:') ? panelRef.slice(6).trim() : panelRef

  const initialInjected: Record<string, unknown> =
    cfg.dataSource === 'node'
      ? extractNodeDataRecord(sourceNode, host)
      : (() => {
          if (!cfg.queryId) return {}
          const cached =
            host.getDatasetRuntimeData?.()?.[cfg.queryId] ?? host.getQueriesCache()[cfg.queryId]
          return extractQueryPayloadRecord(cached) ?? {}
        })()

  const hitNode = !panelRef.startsWith('panel:')
    ? doc.nodes2d.find((n) => matchNodeByKey(n, panelRef))
    : undefined

  if (hitNode) {
    const pos = computeAnchoredPanelPosition({
      sourceNode,
      panelWidth: hitNode.width,
      panelHeight: hitNode.height,
      location: cfg.location,
      artboardWidth,
      artboardHeight,
    })
    const existingEntry = (host.getRuntimePanels2D?.() ?? []).find((p) => p.managedNodeId === hitNode.id)
    const originalRect = existingEntry?.nodeOriginalRect ?? {
      x: hitNode.x,
      y: hitNode.y,
      visible: hitNode.visible,
    }
    const propPatch =
      Object.keys(initialInjected).length > 0 ? applyInjectedDataToCanvasNode(hitNode, initialInjected) : {}
    host.updateNode2D(hitNode.id, {
      ...propPatch,
      visible: true,
      ...(sourceNode ? { x: pos.x, y: pos.y } : {}),
    })
    host.openRuntimePanel2D?.({
      id: hitNode.id,
      managedNodeId: hitNode.id,
      nodeOriginalRect: originalRect,
      title: hitNode.name,
      location: cfg.location,
      autoClose: cfg.autoClose,
      sourceNodeId: sourceNode?.id,
      worldX: sourceNode ? pos.x : hitNode.x,
      worldY: sourceNode ? pos.y : hitNode.y,
      width: hitNode.width,
      height: hitNode.height,
      clientX: typeof eventObj.clientX === 'number' ? eventObj.clientX : undefined,
      clientY: typeof eventObj.clientY === 'number' ? eventObj.clientY : undefined,
      injectedData: initialInjected,
    })
    if (cfg.dataSource === 'query' && cfg.queryId && host.resolvePanelQueryData) {
      void host.resolvePanelQueryData(cfg.queryId).then((fetched) => {
        if (!fetched) return
        const latestNode = host.getDocument().nodes2d.find((n) => n.id === hitNode.id)
        if (latestNode) {
          host.updateNode2D(latestNode.id, applyInjectedDataToCanvasNode(latestNode, fetched))
        }
      })
    }
    return
  }

  const assets = host.getResourceAssets?.() ?? []
  const panelAsset = assets.find(
    (a) => a.kind === 'panel' && (a.id === cleanPanelKey || a.name === cleanPanelKey),
  )
  const panelW = panelAsset?.width || 380
  const panelH = panelAsset?.height || 280
  const pos = computeAnchoredPanelPosition({
    sourceNode,
    panelWidth: panelW,
    panelHeight: panelH,
    location: cfg.location,
    artboardWidth,
    artboardHeight,
  })
  const panelId = panelAsset?.id || cleanPanelKey
  const panelState: RuntimePanel2DState = {
    id: panelId,
    panelAssetId: panelId,
    title: panelAsset?.name || cleanPanelKey || '信息面板',
    location: cfg.location,
    autoClose: cfg.autoClose,
    sourceNodeId: sourceNode?.id,
    worldX: pos.x,
    worldY: pos.y,
    width: panelW,
    height: panelH,
    clientX: typeof eventObj.clientX === 'number' ? eventObj.clientX : undefined,
    clientY: typeof eventObj.clientY === 'number' ? eventObj.clientY : undefined,
    injectedData: initialInjected,
  }
  if (host.openRuntimePanel2D) {
    host.openRuntimePanel2D(panelState)
    if (cfg.dataSource === 'query' && cfg.queryId && host.resolvePanelQueryData) {
      void host.resolvePanelQueryData(cfg.queryId).then((fetched) => {
        if (!fetched) return
        const stillOpen = (host.getRuntimePanels2D?.() ?? []).find((p) => p.id === panelId)
        if (stillOpen) {
          host.openRuntimePanel2D?.({
            ...stillOpen,
            injectedData: { ...stillOpen.injectedData, ...fetched },
          })
        }
      })
    }
  } else {
    host.openRuntimeDialog({
      title: panelState.title,
      width: panelW,
      height: panelH,
      panelAssetId: panelId,
    })
  }
}

const MULTISCREEN_STORAGE_KEY = 'harns.mse'
const seenMultiScreenMsgIds = new Set<string>()

function recordMultiScreenMsgId(msgId?: string): boolean {
  if (!msgId) return true
  if (seenMultiScreenMsgIds.has(msgId)) return false
  seenMultiScreenMsgIds.add(msgId)
  if (seenMultiScreenMsgIds.size > 200) {
    const oldest = seenMultiScreenMsgIds.values().next().value
    if (oldest) seenMultiScreenMsgIds.delete(oldest)
  }
  return true
}

export function fireCanvas2DMultiScreen(
  _host: StudioRuntimeHost,
  eventName: string,
  payload?: unknown,
  valueType: string = typeof payload === 'object' && payload !== null ? 'object' : typeof payload,
): void {
  if (!eventName.trim()) return
  const envelope = { value: payload, ts: Date.now(), key: eventName.trim(), valueType }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MULTISCREEN_STORAGE_KEY, JSON.stringify(envelope))
    } catch {
      // ignore quota / sandbox errors
    }
  }
}

export function handleIncomingMultiScreenMessage(
  host: StudioRuntimeHost,
  msg: { msgId?: string; key?: string; channel?: string; payload?: unknown; value?: unknown; ts?: number },
): void {
  const doc = host.getDocument()
  const c2d = doc.canvas2d
  if (!c2d) return
  const key = (msg.key ?? msg.channel ?? '').trim()
  if (!key) return
  const matched = (c2d.multiScreenEvents ?? []).filter((m) => m.name === key)
  if (matched.length === 0) return
  const msgId = msg.msgId ?? `${key}:${msg.ts ?? ''}`
  if (!recordMultiScreenMsgId(msgId ? `${doc.id}:${msgId}` : undefined)) return
  const payload = msg.value !== undefined ? msg.value : msg.payload

  const rt = createScadaRuntime(host)
  const view = createView2DProxy(host)
  for (const item of matched) {
    if (item.script?.trim()) {
      try {
        const fn = new Function('rt', 'params', 'view', item.script)
        fn(rt, payload, view)
      } catch (err) {
        host.showToast(`多屏联动脚本异常 (${item.name})：${err instanceof Error ? err.message : String(err)}`)
      }
    }
    if (item.actions?.length) {
      executeCanvas2DActions(item.actions, host, {
        scope: 'multiscreen',
        notifierParams: payload,
        eventPayload: {
          kind: 'multiscreen',
          channel: key,
          params: payload,
          value: payload,
        },
      })
    }
  }
}

export function executeCanvas2DSceneEvent(
  host: StudioRuntimeHost,
  eventKey: Canvas2DSceneEventKey,
  eventPayload?: Record<string, unknown>,
): void {
  const doc = host.getDocument()
  if (doc.mode !== '2d') return
  const c2d = doc.canvas2d
  if (!c2d) return

  const legacyScript = c2d.sceneEvents?.[eventKey]?.trim()
  if (legacyScript) {
    try {
      const rt = createScadaRuntime(host)
      const view = createView2DProxy(host)
      const dm = createDataModel2DProxy(host)
      const fn = new Function('rt', 'view', 'dm', 'json', 'event', legacyScript)
      fn(rt, view, dm, doc, eventPayload ?? { kind: eventKey })
    } catch (err) {
      host.showToast(`场景事件脚本异常 (${eventKey})：${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const actions = c2d.sceneEventActions?.[eventKey]
  if (actions && actions.length > 0) {
    executeCanvas2DActions(actions, host, {
      scope: 'scene',
      eventPayload: eventPayload ?? { kind: eventKey },
      isKeyboard: eventKey === 'keyboard',
    })
  }
}

export function executeCanvas2DNodeTrigger(
  host: StudioRuntimeHost,
  node: Node2D,
  trigger: NodeEventTrigger,
  payload?: Record<string, unknown>,
): void {
  const COMPONENT_DATA_INTERACTIVE_FALLBACK: Partial<Record<NodeEventTrigger, string>> = {
    clickData: 'onClick',
    doubleClickData: 'onDoubleClick',
    enterData: 'onEnter',
    leaveData: 'onLeave',
    selectionChange: 'onValueChange',
  }
  const interactiveKey = NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY[trigger]
  const fallbackInteractiveKey = interactiveKey ? undefined : COMPONENT_DATA_INTERACTIVE_FALLBACK[trigger]
  const displayNodeKey = NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY[trigger]
  const c2d = host.getDocument().canvas2d

  const mappedActions = interactiveKey
    ? node.interactiveActions?.[interactiveKey]
    : fallbackInteractiveKey
      ? node.interactiveActions?.[fallbackInteractiveKey]
      : undefined
  const directActions = interactiveKey !== trigger && fallbackInteractiveKey !== undefined
    ? node.interactiveActions?.[trigger]
    : interactiveKey !== trigger
      ? node.interactiveActions?.[trigger]
      : undefined
  const globalNodeScript = displayNodeKey ? c2d?.nodeEvents?.[displayNodeKey]?.trim() : undefined
  const globalNodeActions = displayNodeKey ? c2d?.nodeEventActions?.[displayNodeKey] : undefined

  if (
    (!mappedActions || mappedActions.length === 0) &&
    (!directActions || directActions.length === 0) &&
    !globalNodeScript &&
    (!globalNodeActions || globalNodeActions.length === 0)
  ) {
    return
  }

  const payloadKind = (payload?.kind as string | undefined) ?? trigger
  const eventPayload: Record<string, unknown> = {
    ...(payload ?? {}),
    trigger,
    kind: interactiveKey ?? payloadKind,
    type: trigger,
    nodeId: node.id,
  }

  if (mappedActions && mappedActions.length > 0) {
    executeCanvas2DActions(mappedActions, host, {
      scope: 'node',
      sourceNode: node,
      eventPayload: {
        ...eventPayload,
        kind: interactiveKey ?? fallbackInteractiveKey ?? payloadKind,
      },
    })
  }

  if (directActions && directActions.length > 0) {
    executeCanvas2DActions(directActions, host, {
      scope: 'node',
      sourceNode: node,
      eventPayload: {
        ...eventPayload,
        kind: payloadKind,
      },
    })
  }

  if (globalNodeScript) {
    try {
      const rt = createScadaRuntime(host)
      const view = createView2DProxy(host, node)
      const dataProxy = createNode2DDataProxy(node, host)
      const fn = new Function('rt', 'view', 'data', 'event', globalNodeScript)
      fn(rt, view, dataProxy, eventPayload)
    } catch (err) {
      host.showToast(`全局节点事件脚本异常 (${displayNodeKey})：${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (globalNodeActions && globalNodeActions.length > 0) {
    executeCanvas2DActions(globalNodeActions, host, {
      scope: 'node',
      sourceNode: node,
      eventPayload,
    })
  }
}

export function executeCanvas2DDrawingEvent(
  host: StudioRuntimeHost,
  node: Node2D,
  eventPayload: Record<string, unknown>,
  code: string,
  fallbackView?: Record<string, unknown>,
): void {
  if (!code.trim()) return
  try {
    const rt = createScadaRuntime(host)
    const baseView = createView2DProxy(host, node)
    const mergedView = fallbackView ? Object.assign(Object.create(baseView), fallbackView, baseView) : baseView
    const dataProxy = createNode2DDataProxy(node, host)
    invokeFlexibleComponentScript(code, eventPayload, dataProxy, mergedView, rt)
  } catch (err) {
    host.showToast(`组件事件执行异常 (${node.name})：${err instanceof Error ? err.message : String(err)}`)
  }
}

const VALUE_WATCH_TOP_KEYS: Array<keyof Node2D> = ['value', 'text', 'checked', 'selectedOption']
const VALUE_WATCH_WC_KEYS = [
  'value',
  'current',
  'activeIndex',
  'selectedRowIndex',
  'selectedValues',
  'dates',
  'activeKey',
  'roamState',
]

export function detectNode2DValueChange(
  prev: Node2D,
  patch: Partial<Node2D>,
): { property: string; oldValue: unknown; newValue: unknown } | null {
  for (const key of VALUE_WATCH_TOP_KEYS) {
    if (key in patch && !Object.is(prev[key], patch[key])) {
      return { property: `a:${key}`, oldValue: prev[key], newValue: patch[key] }
    }
  }
  if (patch.widgetConfig) {
    const prevWc = (prev.widgetConfig ?? {}) as Record<string, unknown>
    const nextWc = patch.widgetConfig as Record<string, unknown>
    for (const key of VALUE_WATCH_WC_KEYS) {
      if (key in nextWc && !Object.is(prevWc[key], nextWc[key])) {
        const sameJson =
          typeof prevWc[key] === 'object' &&
          typeof nextWc[key] === 'object' &&
          JSON.stringify(prevWc[key]) === JSON.stringify(nextWc[key])
        if (!sameJson) {
          return { property: `a:${key}`, oldValue: prevWc[key], newValue: nextWc[key] }
        }
      }
    }
    for (const key of Object.keys(nextWc)) {
      if (VALUE_WATCH_WC_KEYS.includes(key)) continue
      const prevVal = prevWc[key]
      const nextVal = nextWc[key]
      if (Object.is(prevVal, nextVal)) continue
      const sameJson =
        typeof prevVal === 'object' &&
        prevVal !== null &&
        typeof nextVal === 'object' &&
        nextVal !== null &&
        JSON.stringify(prevVal) === JSON.stringify(nextVal)
      if (!sameJson) return { property: `a:${key}`, oldValue: prevVal, newValue: nextVal }
    }
  }
  if (patch.customProperties) {
    const prevProps = prev.customProperties ?? []
    for (const nextProp of patch.customProperties) {
      const prevProp = prevProps.find((p) => p.key === nextProp.key)
      if (!prevProp || !Object.is(prevProp.value, nextProp.value)) {
        return {
          property: `a:${nextProp.key}`,
          oldValue: prevProp?.value,
          newValue: nextProp.value,
        }
      }
    }
  }
  for (const key of Object.keys(patch) as Array<keyof Node2D>) {
    if (key === 'widgetConfig' || key === 'customProperties') continue
    if (VALUE_WATCH_TOP_KEYS.includes(key)) continue
    if (!Object.is(prev[key], patch[key])) {
      return { property: `a:${String(key)}`, oldValue: prev[key], newValue: patch[key] }
    }
  }
  return null
}

export function normalizeGatewayControlActions(
  input: Record<string, unknown> | Array<{ name: string; value: unknown }>,
): Array<{ name: string; value: unknown }> {
  if (Array.isArray(input)) {
    return input
      .map((it) => ({
        name: String(it?.name ?? '').trim(),
        value: it?.value,
      }))
      .filter((it) => it.name.length > 0 && it.value !== undefined)
  }
  if (input && typeof input === 'object') {
    return Object.entries(input)
      .map(([k, v]) => ({ name: k.trim(), value: v }))
      .filter((it) => it.name.length > 0 && it.value !== undefined)
  }
  return []
}

function coerceControlPrimitive(raw: unknown, valueType: string): unknown {
  if (valueType === 'boolean') {
    if (typeof raw === 'boolean') return raw
    if (typeof raw === 'number') return raw !== 0
    const s = String(raw ?? '').trim().toLowerCase()
    return s === 'true' || s === '1' || s === 'on' || s === 'yes'
  }
  if (valueType === 'number') {
    if (typeof raw === 'number') return raw
    if (typeof raw === 'boolean') return raw ? 1 : 0
    const n = Number(String(raw ?? '').trim())
    return Number.isFinite(n) ? n : 0
  }
  return String(raw ?? '')
}

function resolveLiveWidgetControlValue(
  node: Node2D | undefined,
  eventObj: Record<string, unknown>,
): unknown {
  if (eventObj.newValue !== undefined) return eventObj.newValue
  if (eventObj.value !== undefined) return eventObj.value
  if (!node) return undefined
  if (node.type === 'switch' || node.type === 'toggle-button') return Boolean(node.checked)
  if (node.type === 'select' || node.type === 'area-select') return node.selectedOption ?? node.text ?? ''
  if (
    node.type === 'input' ||
    node.type === 'text-box' ||
    node.type === 'textarea' ||
    node.type === 'input-password' ||
    node.type === 'search-box'
  ) {
    return node.text ?? ''
  }
  return node.value
}

export class Canvas2DPreviewSession {
  private timers: Array<ReturnType<typeof setTimeout>> = []
  private intervals: Array<ReturnType<typeof setInterval>> = []
  private storageListener: ((e: StorageEvent) => void) | null = null
  private active = false

  registerTimeout(fn: () => void, delayMs: number): void {
    const handle = setTimeout(() => {
      if (!this.active) return
      fn()
    }, Math.max(0, delayMs))
    this.timers.push(handle)
  }

  start(host: StudioRuntimeHost): void {
    this.stop(host, false)
    const doc = host.getDocument()
    if (doc.mode !== '2d') return
    this.active = true

    executeCanvas2DSceneEvent(host, 'enter')

    const timerDefs = doc.canvas2d?.timerEvents ?? []
    for (const t of timerDefs) {
      const runOnce = async () => {
        if (!this.active || host.getStudioMode() !== 'preview') return
        if (t.script?.trim()) {
          try {
            const rt = createScadaRuntime(host)
            const view = createView2DProxy(host)
            const fn = new Function('rt', 'view', t.script)
            fn(rt, view)
          } catch (err) {
            host.showToast(`定时器脚本异常 (${t.name})：${err instanceof Error ? err.message : String(err)}`)
          }
        }
        if (t.actions?.length) {
          await executeCanvas2DActions(t.actions, host, {
            scope: 'timer',
            eventPayload: { kind: 'timer', timerId: t.id, timerName: t.name },
          })
        }
      }

      const interval = Math.max(100, t.intervalMs || 3000)
      const delay = Math.max(0, t.delayMs || 0)
      const startCycle = () => {
        if (!this.active || host.getStudioMode() !== 'preview') return
        if (!t.loop || t.mode === 'duration') {
          if (!t.loop) {
            void runOnce()
            return
          }
          const step = () => {
            if (!this.active || host.getStudioMode() !== 'preview') return
            void runOnce().finally(() => {
              if (!this.active || host.getStudioMode() !== 'preview') return
              const id = setTimeout(step, interval)
              this.timers.push(id)
            })
          }
          step()
          return
        }
        void runOnce()
        const id = setInterval(() => void runOnce(), interval)
        this.intervals.push(id)
      }
      if (delay > 0) {
        this.timers.push(setTimeout(startCycle, delay))
      } else {
        startCycle()
      }
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      this.storageListener = (e: StorageEvent) => {
        if (e.key !== MULTISCREEN_STORAGE_KEY || !e.newValue) return
        try {
          const parsed = JSON.parse(e.newValue) as {
            value?: unknown
            ts?: number
            key?: string
            valueType?: string
          }
          if (parsed && typeof parsed.key === 'string' && parsed.key.trim()) {
            handleIncomingMultiScreenMessage(host, {
              key: parsed.key,
              value: parsed.value,
              ts: parsed.ts,
            })
          }
        } catch {
          // ignore malformed storage values
        }
      }
      window.addEventListener('storage', this.storageListener)
    }
  }

  stop(host: StudioRuntimeHost, fireLeave = true): void {
    if (this.active && fireLeave) {
      executeCanvas2DSceneEvent(host, 'leave')
    }
    this.active = false
    for (const id of this.timers) {
      clearTimeout(id)
    }
    for (const id of this.intervals) {
      clearInterval(id)
    }
    this.timers = []
    this.intervals = []
    if (this.storageListener && typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageListener)
      this.storageListener = null
    }
  }
}
