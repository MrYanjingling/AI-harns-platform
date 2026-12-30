import type { ResourceAsset, SceneDocument } from '@twin-studio/schema'

export interface DatasetControlActionItem {
  name: string
  value: unknown
}

export interface DatasetControlResult {
  accepted: number
}

export interface RuntimeDatasetMeta {
  id: string
  name: string
  type: string
  purpose?: number
  dataShape?: 'object' | 'array' | string
  refreshIntervalMs?: number
}

export interface RuntimeDatasetExecuteResult {
  ok: boolean
  data?: unknown
  message?: string
}

export interface LoadedSceneBundle {
  id: string
  name: string
  category?: string
  mode?: string
  scene: SceneDocument
  resources?: ResourceAsset[]
  referencedSceneIds?: string[]
}

export interface SceneRuntimeAdapter {
  /** Fetch slim dataset metadata (`type`, `purpose`, `refreshIntervalMs`) to route stream vs polling. */
  getDatasetMeta: (datasetId: string) => Promise<RuntimeDatasetMeta>
  /** Execute a pull/HTTP dataset query or HTTP reverse-control query. */
  executeDataset: (
    datasetId: string,
    params?: Record<string, string>,
    isControl?: boolean,
  ) => Promise<RuntimeDatasetExecuteResult>
  /** Build full WebSocket stream URL for a streaming dataset (`mqtt`/`kafka`/`websocket`/`harnsGateway`/`harnsIot`). */
  buildStreamUrl: (datasetId: string, deviceKeys?: string[]) => string
  /** Optional HTTP fallback for reverse control in non-WebSocket environments. */
  controlDatasetHttpFallback?: (
    datasetId: string,
    actions: DatasetControlActionItem[],
  ) => Promise<DatasetControlResult>
  /** Lazily load a reachable target scene by ID or Name (`switchPage` / `openDialog` / `embedSceneId`). */
  loadScene?: (sceneIdOrName: string) => Promise<LoadedSceneBundle | null>
  /** Whether reverse-control actions (`issuingControl`) are permitted on the current publish link. */
  allowControl?: boolean
  /** Runtime viewer page session id for control log correlation. */
  sessionId?: string
  /** Invoked when the backend revokes or rejects the active runtime session (HTTP 401/403). */
  onUnauthorized?: (reason?: string) => void
}
