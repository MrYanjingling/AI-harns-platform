import { resolveNodes2DBindings } from '@twin-studio/engine-2d'
import type { Node2D, SceneConnectionAction } from '@twin-studio/schema'

import { createScadaRuntime, fireCanvas2DNotifier } from './canvas2d-event-runtime'
import { buildStudioRuntimeHost, useStudioStore } from './studio-store'

type ConnectionHandlerPhase = 'open' | 'message' | 'close'

function testCondition(condition: string, rt: unknown, event: unknown): boolean {
  const code = condition.trim()
  if (!code) return true
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    return Boolean(new Function('rt', 'event', `return (${code})`)(rt, event))
  } catch {
    return false
  }
}

function executeAction(
  action: SceneConnectionAction,
  datasetId: string,
  rt: ReturnType<typeof createScadaRuntime>,
  host: ReturnType<typeof buildStudioRuntimeHost>,
  event: unknown,
) {
  if (!testCondition(action.condition ?? '', rt, event)) return
  switch (action.type) {
    case 'runScript': {
      const script = action.script.trim()
      if (!script) return
      try {
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        new Function('rt', 'event', script)(rt, event)
      } catch (err) {
        console.warn('[connection:runScript]', err)
      }
      return
    }
    case 'showMessage': {
      const title = action.title.trim()
      const content = action.content.trim()
      host.showToast(title && content ? `${title}：${content}` : title || content || '消息')
      return
    }
    case 'fireEvent': {
      const name = action.notifierName.trim()
      if (!name) return
      const payload = action.dataFrom === 'data' ? event : action.notifierParams
      fireCanvas2DNotifier(host, name, payload)
      return
    }
    case 'updateProperty': {
      const doc = host.getDocument()
      const nodes = resolveNodes2DBindings(doc.nodes2d, [], { [datasetId]: event })
      for (const original of doc.nodes2d) {
        const resolved = nodes.find((node) => node.id === original.id)
        if (!resolved) continue
        const patch: Partial<Node2D> = {}
        for (const key of Object.keys(resolved) as Array<keyof Node2D>) {
          if (JSON.stringify(original[key]) !== JSON.stringify(resolved[key])) {
            ;(patch as Record<string, unknown>)[key] = resolved[key]
          }
        }
        if (Object.keys(patch).length > 0) host.updateNode2D(original.id, patch)
      }
      return
    }
  }
}

export function runConnectionHandlers(datasetId: string, phase: ConnectionHandlerPhase, event: unknown): void {
  const state = useStudioStore.getState()
  const connections = (state.document.connections ?? []).filter((connection) => connection.datasetId === datasetId)
  if (connections.length === 0) return
  const host = buildStudioRuntimeHost(useStudioStore.getState, useStudioStore.setState)
  const rt = createScadaRuntime(host)
  for (const connection of connections) {
    const handlers =
      phase === 'open'
        ? connection.onOpenHandlers
        : phase === 'message'
          ? connection.onMessageHandlers
          : connection.onCloseHandlers
    for (const action of handlers ?? []) {
      executeAction(action, datasetId, rt, host, event)
    }
  }
}
