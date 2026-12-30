import {
  runConnectionHandlersWithHost,
  type ConnectionHandlerPhase,
} from '@twin-studio/scene-runtime/core'

import { buildStudioRuntimeHost, useStudioStore } from './studio-store'

export type { ConnectionHandlerPhase }

export function runConnectionHandlers(
  datasetId: string,
  phase: ConnectionHandlerPhase,
  event: unknown,
): void {
  const state = useStudioStore.getState()
  const hasConnection = (state.document.connections ?? []).some(
    (connection) => connection.datasetId === datasetId,
  )
  if (!hasConnection) return
  const host = buildStudioRuntimeHost(useStudioStore.getState, useStudioStore.setState)
  runConnectionHandlersWithHost(host, datasetId, phase, event)
}
