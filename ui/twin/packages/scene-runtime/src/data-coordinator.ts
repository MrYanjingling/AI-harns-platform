import type { SceneDocument } from '@twin-studio/schema'

const SCENE_REF_KEYS = new Set(['targetSceneId', 'embedSceneId', 'bannerSceneId', 'sceneId'])
const SCENE_URL_ACTION_TYPES = new Set(['switchPage', 'switchScene', 'openDialog'])

/** Recursively collects referenced sub-scene IDs (`embedSceneId`, `bannerSceneId`, `targetSceneId`, etc.) from any JSON value. */
export function collectSceneReferenceIds(value: unknown, out: Set<string>): void {
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const item of value) collectSceneReferenceIds(item, out)
    return
  }
  const rec = value as Record<string, unknown>
  const actionType = typeof rec.type === 'string' ? rec.type : ''
  for (const [k, v] of Object.entries(rec)) {
    if (
      (SCENE_REF_KEYS.has(k) || (k === 'sceneURL' && SCENE_URL_ACTION_TYPES.has(actionType))) &&
      typeof v === 'string' &&
      v.trim()
    ) {
      out.add(v.trim())
    } else if (v && typeof v === 'object') {
      collectSceneReferenceIds(v, out)
    }
  }
}

/** Collects all dataset IDs bound to 2D nodes, charts, interactive actions, and scene connections. */
export function collectBoundDatasetIds(doc: SceneDocument): string[] {
  const ids = new Set<string>()
  const connections = doc.connections ?? []
  const resolveConnKeyToId = (rawKey: string): string => {
    const trimmed = rawKey.trim()
    if (!trimmed) return ''
    const hit = connections.find(
      (c) => c.id === trimmed || c.name === trimmed || c.datasetId === trimmed,
    )
    return hit?.datasetId || trimmed
  }

  for (const node of doc.nodes2d ?? []) {
    for (const binding of node.bindings ?? []) {
      if (binding.sourceType !== 'dataset' || !binding.datasetConfig) continue
      for (const item of binding.datasetConfig.items) {
        if (item.datasetId) ids.add(item.datasetId)
      }
    }
    if (node.chartData?.sourceMode === 'datasource' && node.chartData.bindingSlot?.datasetConfig) {
      for (const item of node.chartData.bindingSlot.datasetConfig.items) {
        if (item.datasetId) ids.add(item.datasetId)
      }
    }
    for (const list of Object.values(node.interactiveActions ?? {})) {
      for (const act of list ?? []) {
        if (act.type === 'issuingControl') {
          const rawTarget = String(act.params?.datasetId ?? act.params?.dataset ?? '')
          const dsId = resolveConnKeyToId(rawTarget)
          if (dsId) ids.add(dsId)
        }
      }
    }
  }
  for (const connection of connections) {
    if (connection.datasetId) ids.add(connection.datasetId)
  }
  return Array.from(ids).sort()
}

/** Collects resolved Harns IoT `deviceKeys` per `datasetId` across all 2D node bindings. */
export function collectBoundIoTDevicesByDataset(
  doc: SceneDocument,
  runtimeVariables: Record<string, unknown>,
): Map<string, Set<string>> {
  const byDataset = new Map<string, Set<string>>()

  const resolveKey = (rawKey?: string): string => {
    const trimmed = (rawKey ?? '').trim()
    if (!trimmed) return ''
    const match = /^\{\{\s*([^{}\s]+)\s*\}\}$/.exec(trimmed)
    if (!match) return trimmed
    const varName = match[1]!
    const resolved = runtimeVariables[varName]
    return resolved === undefined || resolved === null ? '' : String(resolved).trim()
  }

  const recordItem = (datasetId?: string, deviceKey?: string) => {
    if (!datasetId) return
    const resolved = resolveKey(deviceKey)
    if (!resolved) return
    let set = byDataset.get(datasetId)
    if (!set) {
      set = new Set<string>()
      byDataset.set(datasetId, set)
    }
    set.add(resolved)
  }

  for (const node of doc.nodes2d ?? []) {
    for (const binding of node.bindings ?? []) {
      if (binding.sourceType !== 'dataset' || !binding.datasetConfig) continue
      for (const item of binding.datasetConfig.items) {
        recordItem(item.datasetId, item.deviceKey)
      }
    }
    if (node.chartData?.sourceMode === 'datasource' && node.chartData.bindingSlot?.datasetConfig) {
      for (const item of node.chartData.bindingSlot.datasetConfig.items) {
        recordItem(item.datasetId, item.deviceKey)
      }
    }
  }
  return byDataset
}

/** Computes a dependency key combining bound dataset IDs and scene connection manual flags. */
export function computeBoundDatasetSessionKey(doc: SceneDocument, boundDatasetIds: string[]): string {
  const connManualSignature = (doc.connections ?? [])
    .map((c) => `${c.id}:${c.datasetId ?? ''}:${c.manual ? 1 : 0}`)
    .join('|')
  return `${boundDatasetIds.join(',')}::${connManualSignature}`
}
