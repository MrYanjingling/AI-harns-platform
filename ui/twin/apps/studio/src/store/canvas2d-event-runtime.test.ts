import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  runNodeComponentEvent,
  supportsNodeComponentEvent,
} from '@twin-studio/engine-2d'
import {
  DEFAULT_CANVAS2D_CONFIG,
  NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY,
  createBlankScene,
  node2dSchema,
  type Node2D,
  type NodeEventTrigger,
} from '@twin-studio/schema'

import { datasetStreamManager, setDatasetStreamWebSocketFactory, type WebSocketLike } from '@/api/dataset-stream'
import {
  createScadaRuntime,
  createView2DProxy,
  handleIncomingMultiScreenMessage,
} from '@/store/canvas2d-event-runtime'
import { buildStudioRuntimeHost, useStudioStore } from '@/store/studio-store'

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

  it('fires onAddSelect and onRemovedSelect on preview node selection, background clear, and dm.ss/cs', () => {
    const scene = createBlankScene('2d')
    scene.nodes2d = [
      makeNode({
        id: 'pump-a',
        name: '1号泵',
        type: 'rect',
        interactiveActions: {
          onAddSelect: [
            {
              id: 'sel-a',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("log", [...(rt.getVariable("log") || []), "add:A"])',
            },
          ],
          onRemovedSelect: [
            {
              id: 'unsel-a',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("log", [...(rt.getVariable("log") || []), "rem:A"])',
            },
          ],
        },
      }),
      makeNode({
        id: 'pump-b',
        name: '2号泵',
        type: 'rect',
        interactiveActions: {
          onAddSelect: [
            {
              id: 'sel-b',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("log", [...(rt.getVariable("log") || []), "add:B"])',
            },
          ],
          onRemovedSelect: [
            {
              id: 'unsel-b',
              label: '',
              type: 'customEvent',
              script: 'rt.setVariable("log", [...(rt.getVariable("log") || []), "rem:B"])',
            },
          ],
          onClick: [
            {
              id: 'script-clear',
              label: '',
              type: 'customEvent',
              script: 'dm.sm().cs()',
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)

    // Edit mode selection must NOT fire preview interactive actions
    store.setSelectedId('pump-a')
    assert.equal(useStudioStore.getState().runtimeVariables.log, undefined)

    // Enter preview mode (clears edit selection without firing preview events)
    store.setStudioMode('preview')
    assert.deepEqual(useStudioStore.getState().selectedIds, [])

    // Click A -> add:A; clicking A again does not re-fire
    useStudioStore.getState().setSelectedId('pump-a')
    useStudioStore.getState().setSelectedId('pump-a')
    assert.deepEqual(useStudioStore.getState().runtimeVariables.log, ['add:A'])

    // Click B -> rem:A then add:B
    useStudioStore.getState().setSelectedId('pump-b')
    assert.deepEqual(useStudioStore.getState().runtimeVariables.log, ['add:A', 'rem:A', 'add:B'])

    // Programmatic dm.sm().cs() (or background click setSelectedId(null)) -> rem:B
    useStudioStore.getState().triggerNodeEvents('pump-b', 'click')
    assert.deepEqual(useStudioStore.getState().runtimeVariables.log, ['add:A', 'rem:A', 'add:B', 'rem:B'])

    // Leaving preview clears preview selection cleanly
    useStudioStore.getState().setSelectedId('pump-a')
    useStudioStore.getState().setStudioMode('edit')
    assert.equal(useStudioStore.getState().selectedId, null)
    assert.deepEqual(useStudioStore.getState().selectedIds, [])
  })

  it('drives audioControl play / pause / stop with sequence increments without clobbering autoPlay', () => {
    const scene = createBlankScene('2d')
    scene.nodes2d = [
      makeNode({
        id: 'alarm-audio',
        name: '报警语音',
        type: 'audio2d',
        mediaUrl: '/mock/alarm.mp3',
        widgetConfig: { autoPlay: false },
      }),
      makeNode({
        id: 'btn-audio',
        name: '播报按钮',
        type: 'button',
        interactiveActions: {
          onClick: [
            {
              id: 'aud-play',
              label: '',
              type: 'audioControl',
              targetNodeId: 'alarm-audio',
              params: { audioStatus: 'play' },
            },
          ],
          onDoubleClick: [
            {
              id: 'aud-stop',
              label: '',
              type: 'audioControl',
              targetNodeId: 'alarm-audio',
              params: { audioStatus: 'stop' },
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    store.triggerNodeEvents('btn-audio', 'click')
    let audioWc = useStudioStore.getState().document.nodes2d[0]?.widgetConfig as Record<string, unknown>
    assert.equal(audioWc.mediaControlState, 'play')
    assert.equal(audioWc.mediaControlSeq, 1)
    assert.equal(audioWc.autoPlay, false)

    // Triggering play a second time increments seq so <audio> replays even after ending
    useStudioStore.getState().triggerNodeEvents('btn-audio', 'click')
    audioWc = useStudioStore.getState().document.nodes2d[0]?.widgetConfig as Record<string, unknown>
    assert.equal(audioWc.mediaControlState, 'play')
    assert.equal(audioWc.mediaControlSeq, 2)

    useStudioStore.getState().triggerNodeEvents('btn-audio', 'dblclick')
    audioWc = useStudioStore.getState().document.nodes2d[0]?.widgetConfig as Record<string, unknown>
    assert.equal(audioWc.mediaControlState, 'stop')
    assert.equal(audioWc.mediaControlSeq, 3)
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

  it('supports showPanel2d anchored positioning, node/query data injection, autoClose, and hide', () => {
    const scene = createBlankScene('2d')
    scene.canvas2d = { ...DEFAULT_CANVAS2D_CONFIG, width: 1920, height: 1080 }
    scene.nodes2d = [
      makeNode({
        id: 'dev-1',
        name: '1号冷水机组',
        type: 'rect',
        x: 300,
        y: 260,
        width: 100,
        height: 80,
        customProperties: [
          { key: 'temp', label: '柜内温度(℃)', type: 'number', value: 38.5, bindable: true },
          { key: 'power', label: '实时功耗(kW)', type: 'number', value: 12.4, bindable: true },
        ],
        interactiveActions: {
          onClick: [
            {
              id: 'show-pnl-1',
              label: '',
              type: 'showPanel2d',
              params: {
                actionType: 'show',
                panel: 'panel:res-panel-pump-cabinet',
                dataSource: 'node',
                location: 'right',
                autoClose: true,
              },
            },
          ],
        },
      }),
      makeNode({
        id: 'dev-2',
        name: '2号冷水机组',
        type: 'rect',
        x: 600,
        y: 400,
        width: 100,
        height: 80,
        customProperties: [{ key: 'temp', label: '柜内温度(℃)', type: 'number', value: 24.1, bindable: true }],
        interactiveActions: {
          onClick: [
            {
              id: 'show-pnl-2',
              label: '',
              type: 'showPanel2d',
              params: {
                actionType: 'show',
                panel: 'panel:res-panel-pump-cabinet',
                dataSource: 'query',
                queryId: 'ds-chiller-2',
                location: 'top',
                autoClose: true,
              },
            },
          ],
          onDoubleClick: [
            {
              id: 'hide-pnl',
              label: '',
              type: 'showPanel2d',
              params: {
                actionType: 'hide',
                panel: '',
              },
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setDatasetRuntimeEntry('ds-chiller-2', { temp: 19.6, power: 8.2 })
    store.setStudioMode('preview')

    // 1. Click dev-1: panel opens anchored to the right of dev-1 (300 + 100 + 12 = 412) with dev-1's customProperties
    useStudioStore.getState().triggerNodeEvents('dev-1', 'click')
    let panels = useStudioStore.getState().runtimePanels2D
    assert.equal(panels.length, 1)
    assert.equal(panels[0]?.panelAssetId, 'res-panel-pump-cabinet')
    assert.equal(panels[0]?.worldX, 412)
    assert.equal(panels[0]?.injectedData.temp, 38.5)
    assert.equal(panels[0]?.injectedData.name, '1号冷水机组')

    // 2. Click dev-2: autoClose singleton moves panel above dev-2 and injects query/dataset data
    useStudioStore.getState().triggerNodeEvents('dev-2', 'click')
    panels = useStudioStore.getState().runtimePanels2D
    assert.equal(panels.length, 1)
    assert.equal(panels[0]?.location, 'top')
    assert.equal(panels[0]?.worldY, 400 - panels[0]!.height - 12)
    assert.equal(panels[0]?.injectedData.temp, 19.6)
    assert.equal(panels[0]?.injectedData.power, 8.2)

    // 3. Background click closes autoClose panels automatically
    useStudioStore.getState().closeRuntimePanel2D(undefined, true)
    assert.equal(useStudioStore.getState().runtimePanels2D.length, 0)

    // 4. Re-open and explicitly hide via showPanel2d actionType='hide'
    useStudioStore.getState().triggerNodeEvents('dev-1', 'click')
    assert.equal(useStudioStore.getState().runtimePanels2D.length, 1)
    useStudioStore.getState().triggerNodeEvents('dev-2', 'dblclick')
    assert.equal(useStudioStore.getState().runtimePanels2D.length, 0)
  })

  it('dispatches fireEvent by eventType and keeps notifier dispatch via notifierFire', async () => {
    const scene = createBlankScene('2d')
    scene.canvas2d = {
      ...DEFAULT_CANVAS2D_CONFIG,
      notifierEvents: [
        {
          id: 'notif-harns',
          name: 'alarmTopic',
          topic: 'alarmTopic',
          script: 'rt.setVariable("harnsNotifier", params.level)',
          actions: [],
        },
      ],
    }
    scene.nodes2d = [makeNode({ id: 'pump-1', name: '1#水泵', type: 'rect' })]
    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    const host = buildStudioRuntimeHost(useStudioStore.getState, useStudioStore.setState)
    const rt = createScadaRuntime(host)
    const view = createView2DProxy(host)

    await rt.fireEvent('showMessage', view, { content: 'harns事件提示' })
    assert.equal(useStudioStore.getState().toastMessage, 'harns事件提示')

    await rt.fireEvent('variableControl', view, { variableId: 'firedByEvent', value: 'yes' })
    assert.equal(useStudioStore.getState().runtimeVariables.firedByEvent, 'yes')

    // notifierFire event type maps notifierName/notifierParams to the notifier action
    await rt.fireEvent('notifierFire', view, {
      notifierName: 'alarmTopic',
      notifierParams: { level: 'high' },
    })
    assert.equal(useStudioStore.getState().runtimeVariables.harnsNotifier, 'high')

    // Legacy notifier-name form is no longer routed through fireEvent
    await rt.fireEvent('alarmTopic', view, { level: 'legacy' })
    assert.equal(useStudioStore.getState().runtimeVariables.harnsNotifier, 'high')
  })

  it('sends connection messages through dataset stream sockets with the sendMessage signature', async () => {
    class FakeSocket implements WebSocketLike {
      readyState = 0
      onopen: ((ev: unknown) => void) | null = null
      onmessage: ((ev: { data: unknown }) => void) | null = null
      onclose: ((ev: unknown) => void) | null = null
      onerror: ((ev: unknown) => void) | null = null
      sent: string[] = []

      send(data: string): void {
        this.sent.push(data)
      }

      close(): void {
        this.readyState = 3
      }

      triggerOpen(): void {
        this.readyState = 1
        this.onopen?.({})
      }
    }

    const sockets: FakeSocket[] = []
    setDatasetStreamWebSocketFactory(() => {
      const next = new FakeSocket()
      sockets.push(next)
      return next
    })
    datasetStreamManager.startSession({})
    try {
      const scene = createBlankScene('2d')
      scene.connections = [
        { id: 'conn-1', name: 'device-stream', datasetId: 'ds-stream', manual: false, isDefault: false },
      ]
      scene.canvas2d = {
        ...DEFAULT_CANVAS2D_CONFIG,
        notifierEvents: [
          {
            id: 'notif-stream',
            name: 'device-stream',
            topic: 'device-stream',
            script: 'rt.setVariable("legacyStreamNotifier", true)',
            actions: [],
          },
        ],
      }
      const store = useStudioStore.getState()
      store.replaceDocument(scene)
      store.setStudioMode('preview')

      const host = buildStudioRuntimeHost(useStudioStore.getState, useStudioStore.setState)
      const rt = createScadaRuntime(host)
      const promise = rt.sendMessage('device-stream', { ping: true })
      const socket = sockets[0]
      assert.ok(socket)
      socket.triggerOpen()
      await promise
      assert.deepEqual(JSON.parse(socket.sent[0]!), { type: 'message', data: { ping: true } })
      assert.equal(useStudioStore.getState().runtimeVariables.legacyStreamNotifier, undefined)
    } finally {
      datasetStreamManager.stopSession()
      setDatasetStreamWebSocketFactory(null)
    }
  })

  it('writes harns.mse envelope for multiScreenEventFire and injects params into downstream actions', () => {
    const scene = createBlankScene('2d')
    scene.id = 'screen-detail'
    scene.name = '车间详情屏'
    scene.canvas2d = {
      ...DEFAULT_CANVAS2D_CONFIG,
      multiScreenEvents: [
        {
          id: 'ms-1',
          name: 'sync.workshop',
          script: '',
          actions: [
            {
              id: 'ms-var',
              label: '',
              type: 'variableControl',
              propertyKey: 'activeArea',
              propertyValue: 'params.area',
              params: { valueScript: true },
            },
            {
              id: 'ms-msg',
              label: '',
              type: 'showMessage',
              message: '`已切换至 ${params.area}`',
              params: { contentOriginScript: true },
            },
          ],
        },
      ],
    }
    scene.nodes2d = [
      makeNode({
        id: 'btn-send-other',
        name: '发给其他屏',
        type: 'button',
        interactiveActions: {
          onClick: [
            {
              id: 'fire-other',
              label: '',
              type: 'multiScreenEventFire',
              eventName: 'sync.workshop',
              propertyValue: '{"area":"B区"}',
              params: {
                notifierParamsType: 'object',
              },
            },
          ],
          onDoubleClick: [
            {
              id: 'fire-match',
              label: '',
              type: 'multiScreenEventFire',
              eventName: 'sync.workshop',
              propertyValue: '{"area":"A区"}',
              params: {
                notifierParamsType: 'object',
              },
            },
          ],
        },
      }),
    ]

    const store = useStudioStore.getState()
    store.replaceDocument(scene)
    store.setStudioMode('preview')

    // 1. Firing writes harns.mse envelope; sender does not locally dispatch
    useStudioStore.getState().triggerNodeEvents('btn-send-other', 'click')
    const rawEnvelope = localStorage.getItem('harns.mse')
    assert.ok(rawEnvelope)
    const envelope = JSON.parse(rawEnvelope!) as { value: unknown; key: string; valueType: string; ts: number }
    assert.equal(envelope.key, 'sync.workshop')
    assert.equal(envelope.valueType, 'object')
    assert.deepEqual(envelope.value, { area: 'B区' })
    assert.equal(useStudioStore.getState().runtimeVariables.activeArea, undefined)

    // 2. Incoming harns.mse envelope keyed by event name triggers matching event and exposes params
    const host = {
      getDocument: () => useStudioStore.getState().document,
      getStudioMode: () => useStudioStore.getState().studioMode,
      getSelectedIds: () => useStudioStore.getState().selectedIds,
      setSelectedIds: (ids: string[]) => useStudioStore.getState().setSelectedIds(ids),
      updateNode2D: (id: string, patch: Partial<Node2D>) => useStudioStore.getState().updateNode2D(id, patch),
      updateCanvas2D: () => undefined,
      updateLayer: () => undefined,
      replaceDocumentInCurrentMode: () => undefined,
      setAnimationPlaying: () => undefined,
      getAnimationPlaying: () => false,
      showToast: (m: string) => useStudioStore.setState({ toastMessage: m }),
      getVariables: () => useStudioStore.getState().runtimeVariables,
      setVariableValue: (k: string, v: unknown) =>
        useStudioStore.setState((s) => ({ runtimeVariables: { ...s.runtimeVariables, [k]: v } })),
      getQueriesCache: () => ({}),
      setQueryCacheValue: () => undefined,
      openRuntimeDialog: () => undefined,
      closeRuntimeDialog: () => undefined,
      pushSceneHistory: () => undefined,
      popSceneHistory: () => undefined,
    }
    handleIncomingMultiScreenMessage(host, { key: envelope.key, value: { area: 'A区' }, ts: envelope.ts })
    assert.equal(useStudioStore.getState().runtimeVariables.activeArea, 'A区')
    assert.equal(useStudioStore.getState().toastMessage, '已切换至 A区')

    // 3. Deduplicates duplicate cross-tab message IDs
    handleIncomingMultiScreenMessage(host, {
      msgId: 'dup-msg-1',
      key: 'sync.workshop',
      value: { area: 'C区' },
    })
    assert.equal(useStudioStore.getState().runtimeVariables.activeArea, 'C区')
    useStudioStore.setState({ runtimeVariables: { activeArea: 'UNCHANGED' } })
    handleIncomingMultiScreenMessage(host, {
      msgId: 'dup-msg-1',
      key: 'sync.workshop',
      value: { area: 'C区' },
    })
    assert.equal(useStudioStore.getState().runtimeVariables.activeArea, 'UNCHANGED')
  })
})
