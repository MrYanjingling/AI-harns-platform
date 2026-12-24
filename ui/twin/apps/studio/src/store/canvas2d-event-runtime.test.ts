import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  runNodeComponentEvent,
  supportsNodeComponentEvent,
} from '@twin-studio/engine-2d'
import {
  NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY,
  createBlankScene,
  node2dSchema,
  type Node2D,
  type NodeEventTrigger,
} from '@twin-studio/schema'

import { useStudioStore } from '@/store/studio-store'

function makeNode(overrides: Partial<Node2D> & Pick<Node2D, 'id' | 'name' | 'type'>): Node2D {
  return node2dSchema.parse({
    x: 10,
    y: 20,
    width: 160,
    height: 48,
    ...overrides,
  })
}

describe('2D public interactions & unified component events', () => {
  beforeEach(() => {
    const store = useStudioStore.getState()
    store.setStudioMode('edit')
    store.replaceDocument(createBlankScene('2d'))
  })

  afterEach(() => {
    useStudioStore.getState().setStudioMode('edit')
  })

  it('distinguishes component-event capable widgets from pure geometric primitives', () => {
    const rect = makeNode({ id: 'r1', name: '矩形1', type: 'rect' })
    const line = makeNode({ id: 'l1', name: '直线1', type: 'line' })
    const button = makeNode({ id: 'b1', name: '按钮1', type: 'button' })
    const table = makeNode({ id: 't1', name: '表格1', type: 'table' })
    const chart = makeNode({ id: 'c1', name: '柱状图1', type: 'chart-bar' })

    assert.equal(supportsNodeComponentEvent(rect), false)
    assert.equal(supportsNodeComponentEvent(line), false)
    assert.equal(supportsNodeComponentEvent(button), true)
    assert.equal(supportsNodeComponentEvent(table), true)
    assert.equal(supportsNodeComponentEvent(chart), true)

    // Backward compatibility: if a legacy saved primitive already has handleDrawingEvent, keep showing & running it
    const legacyRect = makeNode({
      id: 'r2',
      name: '历史矩形',
      type: 'rect',
      eventHandlers: { handleDrawingEvent: 'rt.setVariable("legacy", 1)' },
    })
    assert.equal(supportsNodeComponentEvent(legacyRect), true)
  })

  it('synchronizes component event code across eventHandlers, widgetConfig.handleEvent, legacy keys, and nested configs', () => {
    const btn = makeNode({ id: 'b1', name: '按钮', type: 'button' })
    const btnPatch = buildNodeComponentEventPatch(btn, 'rt.setVariable("clicked", true)')
    const updatedBtn: Node2D = { ...btn, ...btnPatch }

    assert.equal(updatedBtn.eventHandlers?.handleDrawingEvent, 'rt.setVariable("clicked", true)')
    assert.equal(updatedBtn.widgetConfig?.handleEvent, 'rt.setVariable("clicked", true)')
    assert.equal(updatedBtn.widgetConfig?.buttonEventCode, 'rt.setVariable("clicked", true)')
    assert.equal(resolveNodeComponentEventCode(updatedBtn), 'rt.setVariable("clicked", true)')

    const tbl = makeNode({
      id: 't1',
      name: '表格',
      type: 'table',
      widgetConfig: { tableConfig: { rowHeight: 40, handleEvent: '' } as Record<string, unknown> } as Node2D['widgetConfig'],
    })
    const tblPatch = buildNodeComponentEventPatch(tbl, 'rt.setVariable("row", event.rowIndex)')
    const updatedTbl: Node2D = { ...tbl, ...tblPatch }
    const nestedTableCfg = (updatedTbl.widgetConfig as Record<string, unknown>).tableConfig as Record<string, unknown>

    assert.equal(updatedTbl.eventHandlers?.handleDrawingEvent, 'rt.setVariable("row", event.rowIndex)')
    assert.equal(nestedTableCfg.handleEvent, 'rt.setVariable("row", event.rowIndex)')
    assert.equal(nestedTableCfg.rowHeight, 40)
    assert.equal(resolveNodeComponentEventCode(updatedTbl), 'rt.setVariable("row", event.rowIndex)')

    // Clearing removes from all locations cleanly
    const clearedPatch = buildNodeComponentEventPatch(updatedTbl, '   ')
    const clearedTbl: Node2D = { ...updatedTbl, ...clearedPatch }
    assert.equal(resolveNodeComponentEventCode(clearedTbl), '')
  })

  it('executes all 16 public data interaction triggers against node.interactiveActions in preview mode', () => {
    const triggers = Object.keys(NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY) as NodeEventTrigger[]
    assert.equal(triggers.length, 16)

    const interactiveActions: NonNullable<Node2D['interactiveActions']> = {}
    for (const trigger of triggers) {
      const key = NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY[trigger]!
      interactiveActions[key] = [
        {
          id: `act-${trigger}`,
          label: '',
          type: 'variableControl',
          propertyKey: `fired_${key}`,
          propertyValue: key,
        },
      ]
    }

    const scene = createBlankScene('2d')
    scene.nodes2d = [
      makeNode({
        id: 'node-16',
        name: '全交互节点',
        type: 'rect',
        interactiveActions,
      }),
    ]
    const store = useStudioStore.getState()
    store.replaceDocument(scene)

    // Should NOT execute while in edit mode
    store.triggerNodeEvents('node-16', 'click')
    assert.equal(useStudioStore.getState().runtimeVariables.fired_onClick, undefined)

    // Switch to preview mode and fire all 16 triggers
    store.setStudioMode('preview')
    for (const trigger of triggers) {
      useStudioStore.getState().triggerNodeEvents('node-16', trigger, { sample: trigger })
      const key = NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY[trigger]!
      assert.equal(
        useStudioStore.getState().runtimeVariables[`fired_${key}`],
        key,
        `Expected trigger "${trigger}" to execute interactiveActions["${key}"]`,
      )
    }
  })

  it('fires onValueChange automatically when node value/checked/selectedOption/pagination changes in preview mode', () => {
    const scene = createBlankScene('2d')
    scene.nodes2d = [
      makeNode({
        id: 'sw-1',
        name: '主泵开关',
        type: 'switch',
        checked: false,
        interactiveActions: {
          onValueChange: [
            {
              id: 'vc-1',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("switchChange", `${event.property}:${event.oldValue}->${event.newValue}`)',
            },
          ],
        },
      }),
      makeNode({
        id: 'pg-1',
        name: '设备分页',
        type: 'pagination',
        value: 1,
        widgetConfig: { current: 1 },
        interactiveActions: {
          onValueChange: [
            {
              id: 'vc-2',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("pageChange", event.newValue)',
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    useStudioStore.getState().updateNode2D('sw-1', { checked: true })
    assert.equal(useStudioStore.getState().runtimeVariables.switchChange, 'a:checked:false->true')

    useStudioStore.getState().updateNode2D('pg-1', { value: 3, widgetConfig: { current: 3 } })
    assert.equal(useStudioStore.getState().runtimeVariables.pageChange, 3)
  })

  it('injects ScadaRuntime (rt) into runNodeComponentEvent idempotently without double-firing', () => {
    const scene = createBlankScene('2d')
    const tableNode = makeNode({
      id: 'tbl-1',
      name: '告警表格',
      type: 'table',
      ...buildNodeComponentEventPatch(
        makeNode({ id: 'tbl-1', name: '告警表格', type: 'table' }),
        'const prev = Number(rt.getVariable("count") || 0); rt.setVariable("count", prev + 1); rt.setVariable("lastKind", event.kind);',
      ),
    })
    scene.nodes2d = [tableNode]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    const sharedEvent: Record<string, unknown> = { kind: 'clickData', rowIndex: 2 }
    const liveNode = useStudioStore.getState().document.nodes2d[0]!
    runNodeComponentEvent(liveNode, sharedEvent)
    // Calling a second time with the exact same event object must be deduplicated
    runNodeComponentEvent(liveNode, sharedEvent)

    assert.equal(useStudioStore.getState().runtimeVariables.count, 1)
    assert.equal(useStudioStore.getState().runtimeVariables.lastKind, 'clickData')
  })

  it('executes dataControl targetRelation, conditionFunc, notifierEvents, openDialog, and canvas keyboard events', () => {
    const scene = createBlankScene('2d')
    scene.canvas2d = {
      ...scene.canvas2d!,
      width: 1920,
      height: 1080,
      notifierEvents: [
        {
          id: 'sub-1',
          name: 'alarmTopic',
          topic: 'alarmTopic',
          script: 'rt.setVariable("receivedAlarm", params)',
          actions: [],
        },
      ],
      sceneEventActions: {
        keyboard: [
          {
            id: 'kb-1',
            label: '',
            type: 'openDialog',
            keybinding: 'Escape',
            params: {
              dialogTitle: '快捷键弹窗',
              dialogWidth: 500,
              dialogHeight: 320,
            },
          },
        ],
      },
    }
    scene.nodes2d = [
      makeNode({ id: 'grp-1', name: '泵组容器', type: 'group2d' }),
      makeNode({
        id: 'btn-ctrl',
        name: '控制按钮',
        type: 'button',
        parentId: 'grp-1',
        interactiveActions: {
          onClick: [
            {
              id: 'dc-1',
              label: '',
              type: 'dataControl',
              targetNodeId: 'grp-1',
              visibleAction: 'hide',
              conditionType: 'custom',
              conditionFunc: 'return true;',
              params: {
                targetRelation: ['children'],
              },
            },
            {
              id: 'nf-1',
              label: '',
              type: 'notifierFire',
              eventName: 'alarmTopic',
              propertyValue: 'OVER_TEMP',
            },
          ],
        },
      }),
      makeNode({ id: 'child-target', name: '目标受控子节点', type: 'rect', parentId: 'grp-1', visible: true }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    useStudioStore.getState().triggerNodeEvents('btn-ctrl', 'click')
    const targetAfter = useStudioStore.getState().document.nodes2d.find((n) => n.id === 'child-target')!
    assert.equal(targetAfter.visible, false)
    assert.equal(useStudioStore.getState().runtimeVariables.receivedAlarm, 'OVER_TEMP')

    // Non-matching key should not open dialog
    useStudioStore.getState().triggerCanvas2DEvent('keyboard', { key: 'Enter' })
    assert.equal(useStudioStore.getState().runtimeDialog, null)

    // Matching Escape keybinding opens dialog
    useStudioStore.getState().triggerCanvas2DEvent('keyboard', { key: 'Escape' })
    assert.equal(useStudioStore.getState().runtimeDialog?.open, true)
    assert.equal(useStudioStore.getState().runtimeDialog?.title, '快捷键弹窗')

    useStudioStore.getState().closeRuntimeDialog()
    assert.equal(useStudioStore.getState().runtimeDialog, null)
  })

  it('drives 2D node animations via animControl, data condition onValueChange, seriesAnimControl, and _anims / rt scripts', () => {
    const scene = createBlankScene('2d')
    scene.nodes2d = [
      makeNode({
        id: 'pump-1',
        name: '循环水泵',
        type: 'symbol',
        widgetConfig: { tag: 'pump_01' },
        customProperties: [{ key: 'status', label: '运行状态', type: 'number', value: 0, bindable: true }],
        animations: [
          {
            id: 'anim-rot',
            name: '水泵旋转',
            type: 'rotation',
            triggerMode: 'manual',
            loop: 'infinite',
            retrace: false,
            durationMs: 1000,
            direction: 'clockwise',
          },
        ],
        interactiveActions: {
          onValueChange: [
            {
              id: 'act-start',
              label: '',
              type: 'animControl',
              targetNodeId: 'pump-1',
              conditionType: 'custom',
              conditionFunc: 'return Number(data.a("status")) === 1;',
              params: {
                animType: 'data2d',
                animName: '水泵旋转',
                animStatus: 'play',
                seriesId: 'pump_line',
              },
            },
            {
              id: 'act-stop',
              label: '',
              type: 'animControl',
              targetNodeId: 'pump-1',
              conditionType: 'custom',
              conditionFunc: 'return Number(data.a("status")) !== 1;',
              params: {
                animType: 'data2d',
                animName: '水泵旋转',
                animStatus: 'stop',
                seriesId: 'pump_line',
              },
            },
          ],
        },
      }),
      makeNode({
        id: 'btn-script',
        name: '脚本启停按钮',
        type: 'button',
        interactiveActions: {
          onClick: [
            {
              id: 'act-script',
              label: '',
              type: 'customEvent',
              script:
                'const pump = view.dm().getDataByTag("pump_01"); const anim = pump._anims.find(a => a.name === "水泵旋转"); if (anim.isRunning) { anim.clear(); } else { anim.play(); } rt.setVariable("runningNow", anim.isRunning);',
            },
          ],
          onDoubleClick: [
            {
              id: 'act-series-pause',
              label: '',
              type: 'seriesAnimControl',
              params: {
                seriesId: 'pump_line',
                animStatus: 'pause',
              },
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)

    // Edit-mode single animation preview & reset
    store.setPreviewingNodeAnim({ nodeId: 'pump-1', animId: 'anim-rot' })
    assert.equal(useStudioStore.getState().previewingNodeAnim?.animId, 'anim-rot')

    // Entering preview clears edit preview and keeps manual animation idle
    store.setStudioMode('preview')
    assert.equal(useStudioStore.getState().previewingNodeAnim, null)
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot'], undefined)

    // 1. Data condition trigger: customProperty status -> 1 starts animation with seriesId='pump_line'
    useStudioStore.getState().updateNode2D('pump-1', {
      customProperties: [{ key: 'status', label: '运行状态', type: 'number', value: 1, bindable: true }],
    })
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'playing')
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.seriesId, 'pump_line')

    // 2. seriesAnimControl group pause
    useStudioStore.getState().triggerNodeEvents('btn-script', 'dblclick')
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'paused')

    // 3. Script _anims.play() resumes it, and second click _anims.clear() stops it
    useStudioStore.getState().triggerNodeEvents('btn-script', 'click')
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'playing')
    assert.equal(useStudioStore.getState().runtimeVariables.runningNow, true)

    useStudioStore.getState().triggerNodeEvents('btn-script', 'click')
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'stopped')
    assert.equal(useStudioStore.getState().runtimeVariables.runningNow, false)

    // 4. Data condition status -> 0 (change from 1 -> 0) keeps stopped, then 0 -> 1 starts again, then 1 -> 0 stops & resets
    useStudioStore.getState().updateNode2D('pump-1', {
      customProperties: [{ key: 'status', label: '运行状态', type: 'number', value: 0, bindable: true }],
    })
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'stopped')
    useStudioStore.getState().updateNode2D('pump-1', {
      customProperties: [{ key: 'status', label: '运行状态', type: 'number', value: 1, bindable: true }],
    })
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'playing')
    useStudioStore.getState().updateNode2D('pump-1', {
      customProperties: [{ key: 'status', label: '运行状态', type: 'number', value: 0, bindable: true }],
    })
    assert.equal(useStudioStore.getState().runtimeNodeAnims['pump-1::anim-rot']?.status, 'stopped')

    // Exiting preview clears runtimeNodeAnims cleanly
    useStudioStore.getState().setStudioMode('edit')
    assert.deepEqual(useStudioStore.getState().runtimeNodeAnims, {})
  })
})
