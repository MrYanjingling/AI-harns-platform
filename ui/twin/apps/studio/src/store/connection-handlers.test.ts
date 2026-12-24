import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { createBlankScene, sceneConnectionSchema, type SceneConnectionAction } from '@twin-studio/schema'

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
})
