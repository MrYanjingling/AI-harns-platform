import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { resourceAssetSchema } from '@twin-studio/schema'

import {
  applyCanvasAIActions,
  extractActionsFromReplyText,
  formatAIActionsPreviewJSON,
  normalizeAIActions,
} from '@/store/ai-canvas-actions'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

describe('AI icon canvas actions', () => {
  it('applies dual-state flowing water pipe actions to Icon Editor canvas and normalizes LLM quirks', async () => {
    const initialAsset = resourceAssetSchema.parse({
      id: 'icon-pipe-test',
      name: '未命名图标',
      kind: 'symbol',
      canvasMode: '2d',
      width: 160,
      height: 120,
      updatedAt: '2026-12-27T00:00:00Z',
      nodes2d: [],
    })
    useResourceStore.setState({
      assets: [initialAsset],
      editingAssetId: initialAsset.id,
      activeIconState: null,
    })

    const rawActions = [
      {
        op: 'setIconAsset',
        name: '智能温控水管',
        width: 180,
        height: 64,
        iconCanvas: {
          backgroundColor: 'transparent',
          clip: true,
          attachPoints: [
            { x: 0, y: 0.5 },
            { x: 1, y: 0.5 },
          ],
        },
      },
      {
        op: 'setIconStates',
        mode: 'replace',
        defaultStateId: 'st-cold',
        states: [
          { id: 'st-cold', name: '冷水', value: 'cold' },
          { id: 'st-warm', name: '温水', value: 'warm' },
        ],
      },
      {
        op: 'setIconDataBindings',
        mode: 'replace',
        dataBindings: [
          { key: 'valveOpen', label: '水阀开关', type: 'bool', value: true },
        ],
      },
      // 故意把 setIconAnimations 放在 addNodes 前面，并使用 JS 的 == 与布尔 true 字面量测试容错
      {
        op: 'setIconAnimations',
        mode: 'replace',
        animBindings: [
          {
            name: '冷水水流流动',
            type: 'custom',
            triggerMode: 'data',
            condition: [{ value1: 'valveOpen', operator: '==', value2: true }],
            frames: [
              {
                durationMs: 800,
                easing: 'linear',
                properties: [{ attr: 'flowBeginPercent', value: 1 }],
              },
            ],
          },
          {
            name: '温水水流流动',
            type: 'flow',
            blendAttr: 'warmBlend',
            condition: [[{ value1: 'a:valveOpen', operator: '===', value2: 'true' }]],
          },
        ],
      },
      {
        op: 'addNodes',
        clearExisting: true,
        nodes: [
          {
            id: 'pipe-shell',
            name: '管道外壁',
            type: 'round-rect',
            state: '',
            x: 8,
            y: 14,
            width: 164,
            height: 36,
            cornerRadius: 6,
            fill: '#334155',
            stroke: '#64748b',
            strokeWidth: 2,
          },
          {
            id: 'water-shadow-cold',
            name: '冷水底影',
            type: 'round-rect',
            state: 'cold',
            x: 12,
            y: 20,
            width: 156,
            height: 24,
            fill: 'rgba(56, 189, 248, 0.24)',
          },
          {
            id: 'water-flow-cold',
            name: '冷水水流',
            type: 'pipe2d',
            state: 'cold',
            x: 0,
            y: 0,
            points: [
              { x: 14, y: 32 },
              { x: 166, y: 32 },
            ],
            stroke: 'rgba(14, 165, 233, 0.28)',
            strokeWidth: 16,
            flowEnabled: true,
            flowGradient: true,
            flowGradientColor: '#38bdf8',
            bindings: [
              {
                property: 'flowEnabled',
                sourceType: 'property',
                sourceId: 'valveOpen',
                expression: 'return Boolean(v1);',
              },
            ],
          },
          {
            id: 'water-shadow-warm',
            name: '温水底影',
            type: 'round-rect',
            state: 'warm',
            x: 12,
            y: 20,
            width: 156,
            height: 24,
            fill: 'rgba(239, 68, 68, 0.24)',
          },
          {
            id: 'water-flow-warm',
            name: '温水水流',
            type: 'pipe2d',
            state: 'warm',
            x: 0,
            y: 0,
            points: [
              [14, 32],
              [166, 32],
            ],
            stroke: 'rgba(220, 38, 38, 0.28)',
            strokeWidth: 16,
            flowEnabled: true,
            flowGradient: true,
            flowGradientColor: '#ef4444',
            bindings: [
              {
                property: 'flowEnabled',
                sourceType: 'attr',
                sourceId: 'attr@valveOpen',
                expression: 'return Boolean(v1);',
              },
            ],
          },
        ],
      },
    ]

    const { actions, errors: normErrors } = normalizeAIActions(rawActions)
    assert.deepEqual(normErrors, [])
    const result = await applyCanvasAIActions(actions)
    assert.deepEqual(result.errors, [])
    assert.equal(result.applied, 9) // 4 resource ops + 5 nodes

    const updatedAsset = useResourceStore
      .getState()
      .assets.find((item) => item.id === initialAsset.id)
    assert.ok(updatedAsset)
    assert.equal(updatedAsset.name, '智能温控水管')
    assert.equal(updatedAsset.width, 180)
    assert.equal(updatedAsset.height, 64)
    assert.equal(updatedAsset.states.length, 2)
    assert.equal(useResourceStore.getState().activeIconState, 'cold')
    assert.equal(updatedAsset.dataBindings.length, 1)
    assert.equal(updatedAsset.dataBindings[0]?.key, 'valveOpen')
    assert.equal(updatedAsset.dataBindings[0]?.type, 'boolean')

    const canvasNodes = useStudioStore.getState().document.nodes2d
    assert.equal(canvasNodes.length, 5)
    assert.equal(updatedAsset.nodes2d.length, 5)
    const coldFlow = canvasNodes.find((n) => n.id === 'water-flow-cold')
    assert.ok(coldFlow)
    assert.deepEqual(coldFlow.points, [
      [14, 32],
      [166, 32],
    ])
    assert.equal(coldFlow.bindings?.[0]?.sourceType, 'attr')
    assert.equal(coldFlow.bindings?.[0]?.sourceId, 'attr@valveOpen')

    assert.equal(updatedAsset.animBindings.length, 2)
    assert.deepEqual(updatedAsset.animBindings[0]?.condition, [
      [{ value1: 'attr:valveOpen', operator: '=', value2: 'true' }],
    ])
    assert.equal(updatedAsset.animBindings[0]?.frames?.[0]?.properties?.[0]?.attr, 'flowBeginPercent')
    assert.equal(updatedAsset.animBindings[0]?.frames?.[0]?.properties?.[0]?.value, 1)
    assert.equal(updatedAsset.animBindings[1]?.type, 'custom')
    assert.equal(updatedAsset.animBindings[1]?.blendAttr, 'warmBlend')
    assert.equal(updatedAsset.animBindings[1]?.triggerMode, 'data')

    const previewJSON = formatAIActionsPreviewJSON(actions, 'icon') as Record<string, unknown>
    assert.ok(previewJSON.asset)
    assert.ok(Array.isArray(previewJSON.states))
    assert.ok(Array.isArray(previewJSON.dataBindings))
    assert.ok(Array.isArray(previewJSON.animBindings))
    assert.ok(Array.isArray(previewJSON.nodes2d))
  })

  it('extracts actions from fenced JSON inside reply text as fallback', () => {
    const raw =
      '我为您绘制了水管图标：\n```json\n{"actions":[{"op":"setIconAsset","name":"水管","width":180,"height":64}]}\n```'
    const extracted = extractActionsFromReplyText(raw)
    assert.equal(extracted.cleanReply, '我为您绘制了水管图标：')
    assert.equal(extracted.actions.length, 1)
    assert.equal(extracted.actions[0]?.op, 'setIconAsset')
  })
})
