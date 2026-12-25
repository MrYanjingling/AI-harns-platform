import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import {
  createBlankScene,
  node2dSchema,
  sceneConnectionSchema,
  type SceneConnectionAction,
} from '@twin-studio/schema'

import {
  datasetStreamManager,
  isStreamingDatasetType,
  setDatasetStreamWebSocketFactory,
  type WebSocketLike,
} from '@/api/dataset-stream'
import { runConnectionHandlers } from '@/store/connection-handlers'
import { useStudioStore } from '@/store/studio-store'

function makeAction(overrides: Partial<SceneConnectionAction> & Pick<SceneConnectionAction, 'id' | 'type'>): SceneConnectionAction {
  return {
    condition: '',
    script: '',
    title: '',
    content: '',
    icon: '',
    closeKind: 'auto',
    notifierName: '',
    dataFrom: 'custom',
    notifierParams: '',
    property: '',
    value: '',
    ...overrides,
    id: overrides.id,
    type: overrides.type,
  }
}

describe('connection handler actions', () => {
  beforeEach(() => {
    const store = useStudioStore.getState()
    store.setStudioMode('preview')
    store.replaceDocument(createBlankScene('2d'))
  })

  afterEach(() => {
    datasetStreamManager.stopSession()
    setDatasetStreamWebSocketFactory(null)
    useStudioStore.getState().setStudioMode('edit')
  })

  it('executes runScript, showMessage and fireEvent with condition filtering across phases', () => {
    const scene = createBlankScene('2d')
    scene.canvas2d = {
      ...scene.canvas2d!,
      notifierEvents: [
        {
          id: 'notifier-1',
          name: 'alarmTopic',
          topic: 'alarmTopic',
          script: 'rt.setVariable("firedPayload", params)',
          actions: [],
        },
      ],
    }
    scene.connections = [
      sceneConnectionSchema.parse({
        id: 'conn-1',
        name: 'connection0',
        datasetId: 'ds-1',
        manual: true,
        isDefault: false,
        onOpenHandlers: [
          makeAction({ id: 'open-script', type: 'runScript', script: 'rt.setVariable("opened", event.datasetId)' }),
        ],
        onMessageHandlers: [
          makeAction({
            id: 'msg-script',
            type: 'runScript',
            condition: "event && event.value === 'c'",
            script: 'rt.setVariable("scriptValue", event.value)',
          }),
          makeAction({ id: 'blocked-script', type: 'runScript', condition: 'false', script: 'rt.setVariable("blocked", true)' }),
          makeAction({ id: 'msg-toast', type: 'showMessage', title: '收到消息', content: '属性已更新' }),
          makeAction({
            id: 'msg-event',
            type: 'fireEvent',
            notifierName: 'alarmTopic',
            dataFrom: 'data',
          }),
        ],
        onCloseHandlers: [
          makeAction({ id: 'close-toast', type: 'showMessage', content: '连接已关闭' }),
        ],
      }),
    ]
    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    runConnectionHandlers('ds-1', 'open', { datasetId: 'ds-1' })
    assert.equal(useStudioStore.getState().runtimeVariables.opened, 'ds-1')

    runConnectionHandlers('ds-1', 'message', { value: 'c' })
    assert.equal(useStudioStore.getState().runtimeVariables.scriptValue, 'c')
    assert.equal(useStudioStore.getState().runtimeVariables.blocked, undefined)
    assert.equal(useStudioStore.getState().toastMessage, '收到消息：属性已更新')
    assert.deepEqual(useStudioStore.getState().runtimeVariables.firedPayload, { value: 'c' })

    runConnectionHandlers('ds-1', 'close', {})
    assert.equal(useStudioStore.getState().toastMessage, '连接已关闭')
  })

  it('updateProperty applies received dataset fields to bound component properties', () => {
    const scene = createBlankScene('2d')
    scene.nodes2d = [
      {
        id: 'txt-1',
        name: '属性值',
        type: 'text',
        parentId: null,
        visible: true,
        locked: false,
        x: 0,
        y: 0,
        width: 120,
        height: 32,
        rotation: 0,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
        cornerRadius: 0,
        fontSize: 12,
        sides: 6,
        value: 0,
        checked: false,
        dashFlow: false,
        text: 'b',
        bindings: [
          {
            id: 'bind-a',
            property: 'text',
            sourceType: 'dataset',
            datasetConfig: {
              transformEnabled: false,
              transformFunc: 'return v1;',
              items: [
                {
                  variate: 'v1',
                  datasetId: 'ds-1',
                  datasetName: 'MQTT 数据集',
                  fieldKey: 'a',
                  fieldName: 'a',
                  valueType: 'string',
                },
              ],
            },
          },
        ],
      } as never,
    ]
    scene.connections = [
      sceneConnectionSchema.parse({
        id: 'conn-1',
        name: 'connection0',
        datasetId: 'ds-1',
        manual: true,
        isDefault: false,
        onMessageHandlers: [makeAction({ id: 'update-prop', type: 'updateProperty', condition: "event[0].a === 'c'" })],
      }),
    ]
    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    runConnectionHandlers('ds-1', 'message', [{ a: 'c' }])
    assert.equal(useStudioStore.getState().document.nodes2d[0]?.text, 'c')
  })

  it('supports harnsGateway single-WS full-duplex lifecycle, open/close connection actions, optimistic toggle, and error rollback', async () => {
    assert.equal(isStreamingDatasetType('harnsGateway'), true)
    assert.equal(sceneConnectionSchema.parse({ id: 'c0' }).manual, false)

    class FakeSocket implements WebSocketLike {
      readyState = 0
      onopen: ((ev: unknown) => void) | null = null
      onmessage: ((ev: { data: unknown }) => void) | null = null
      onclose: ((ev: unknown) => void) | null = null
      onerror: ((ev: unknown) => void) | null = null
      sentFrames: Array<Record<string, unknown>> = []

      constructor(public url: string) {}

      openNow() {
        this.readyState = 1
        this.onopen?.({})
      }

      pushServerFrame(payload: Record<string, unknown>) {
        this.onmessage?.({ data: JSON.stringify(payload) })
      }

      send(data: string) {
        this.sentFrames.push(JSON.parse(data) as Record<string, unknown>)
      }

      close() {
        if (this.readyState === 3) return
        this.readyState = 3
        this.onclose?.({})
      }
    }

    const createdSockets: FakeSocket[] = []
    setDatasetStreamWebSocketFactory((url) => {
      const s = new FakeSocket(url)
      createdSockets.push(s)
      return s
    })

    const scene = createBlankScene('2d')
    const conn = sceneConnectionSchema.parse({
      id: 'conn-gw',
      name: 'fanGatewayConn',
      datasetId: 'ds-fan-01',
      manual: true,
      isDefault: true,
      onOpenHandlers: [
        makeAction({ id: 'on-open', type: 'runScript', script: 'rt.setVariable("connState", "opened")' }),
      ],
      onMessageHandlers: [
        makeAction({ id: 'on-msg', type: 'runScript', script: 'rt.setVariable("lastA", event.a)' }),
      ],
      onCloseHandlers: [
        makeAction({ id: 'on-close', type: 'runScript', script: 'rt.setVariable("connState", "closed")' }),
      ],
    })
    scene.connections = [conn]

    const btnOpen = node2dSchema.parse({
      id: 'btn-open',
      name: '打开连接按钮',
      type: 'button',
      x: 0,
      y: 0,
      width: 100,
      height: 36,
      interactiveActions: {
        onClick: [
          {
            id: 'act-open',
            type: 'queryControl',
            params: { type: 'connection', connectionId: 'fanGatewayConn', action: 'trigger' },
          },
        ],
      },
    })

    const btnClose = node2dSchema.parse({
      id: 'btn-close',
      name: '关闭连接按钮',
      type: 'button',
      x: 120,
      y: 0,
      width: 100,
      height: 36,
      interactiveActions: {
        onClick: [
          {
            id: 'act-close',
            type: 'queryControl',
            params: { type: 'connection', connectionId: 'fanGatewayConn', action: 'stop' },
          },
        ],
      },
    })

    // Sliding switch whose initial raw checked is false, bound upstream to ds-fan-01.a
    const fanSwitch = node2dSchema.parse({
      id: 'sw-fan',
      name: '风机开关',
      type: 'switch',
      x: 0,
      y: 60,
      width: 60,
      height: 30,
      checked: false,
      bindings: [
        {
          id: 'bind-sw-a',
          property: 'checked',
          sourceType: 'dataset',
          datasetConfig: {
            transformEnabled: false,
            transformFunc: 'return v1;',
            items: [
              {
                variate: 'v1',
                datasetId: 'ds-fan-01',
                datasetName: '1号风机通道',
                fieldKey: 'a',
                fieldName: 'a',
                valueType: 'boolean',
              },
            ],
          },
        },
      ],
      interactiveActions: {
        onValueChange: [
          {
            id: 'act-ctrl-fan',
            type: 'issuingControl',
            params: {
              transport: 'harnsGateway',
              datasetId: 'ds-fan-01',
              variableName: 'a',
              controlType: '',
              valueMode: 'widget',
              valueType: 'boolean',
            },
          },
        ],
      },
    })

    scene.nodes2d = [btnOpen, btnClose, fanSwitch]
    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    datasetStreamManager.startSession({
      onOpen: (id) => runConnectionHandlers(id, 'open', { datasetId: id }),
      onData: (id, data) => {
        useStudioStore.getState().setDatasetRuntimeEntry(id, data)
        runConnectionHandlers(id, 'message', data)
      },
      onClose: (id) => runConnectionHandlers(id, 'close', { datasetId: id }),
    })

    // 1. Trigger "打开连接" action -> creates 1 WebSocket and runs onOpenHandlers
    useStudioStore.getState().triggerNodeEvents('btn-open', 'click')
    assert.equal(createdSockets.length, 1)
    // Calling connect again for the same datasetId reuses the exact same WebSocket
    datasetStreamManager.connect('ds-fan-01')
    assert.equal(createdSockets.length, 1)

    const ws = createdSockets[0]!
    ws.openNow()
    assert.equal(useStudioStore.getState().runtimeVariables.connState, 'opened')

    // 2. Upstream gateway pushes { a: true } -> updates runtime data WITHOUT triggering reverse control!
    ws.pushServerFrame({ type: 'data', datasetId: 'ds-fan-01', data: { a: true } })
    assert.equal(useStudioStore.getState().runtimeVariables.lastA, true)
    assert.equal(ws.sentFrames.length, 0)

    // 3. User slides switch from displayed ON (true) to OFF (false), even though initial raw checked was false!
    useStudioStore.getState().updateNode2D('sw-fan', { checked: false })
    assert.equal(ws.sentFrames.length, 1)
    assert.equal(ws.sentFrames[0]?.type, 'control')
    assert.deepEqual(ws.sentFrames[0]?.actions, [{ name: 'a', value: false }])
    assert.deepEqual(useStudioStore.getState().optimisticNodePatches['sw-fan'], { checked: false })

    // Gateway replies control_ack ok=true and immediately pushes { a: false } over the same WS
    const req1 = String(ws.sentFrames[0]?.requestId)
    ws.pushServerFrame({ type: 'control_ack', requestId: req1, ok: true, accepted: 1 })
    ws.pushServerFrame({ type: 'data', datasetId: 'ds-fan-01', data: { a: false } })
    await Promise.resolve()

    // Optimistic patch clears cleanly once ground-truth data arrives, and no infinite loop frame is emitted!
    assert.equal(useStudioStore.getState().optimisticNodePatches['sw-fan'], undefined)
    assert.equal(useStudioStore.getState().runtimeVariables.lastA, false)
    assert.equal(ws.sentFrames.length, 1)

    // 4. User slides switch to ON (true), but gateway rejects write -> switch automatically rolls back to false!
    useStudioStore.getState().updateNode2D('sw-fan', { checked: true })
    assert.equal(ws.sentFrames.length, 2)
    assert.deepEqual(ws.sentFrames[1]?.actions, [{ name: 'a', value: true }])
    const req2 = String(ws.sentFrames[1]?.requestId)
    ws.pushServerFrame({ type: 'control_ack', requestId: req2, ok: false, message: '采集通道未连接' })
    await new Promise((r) => setTimeout(r, 10))

    assert.equal(useStudioStore.getState().optimisticNodePatches['sw-fan'], undefined)
    assert.equal(
      useStudioStore.getState().document.nodes2d.find((n) => n.id === 'sw-fan')?.checked,
      false,
    )
    assert.match(String(useStudioStore.getState().toastMessage ?? ''), /采集通道未连接/)
    // Rollback must NOT emit another control frame!
    assert.equal(ws.sentFrames.length, 2)

    // 5. Trigger "关闭连接" action -> closes WS and runs onCloseHandlers without auto-reconnecting
    useStudioStore.getState().triggerNodeEvents('btn-close', 'click')
    assert.equal(useStudioStore.getState().runtimeVariables.connState, 'closed')
    assert.equal(datasetStreamManager.isConnected('ds-fan-01'), false)
  })
})
