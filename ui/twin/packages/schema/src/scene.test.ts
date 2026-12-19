import { describe, expect, it } from 'vitest'

import {
  createBlankScene,
  createFactoryDemoScene,
  createParkDemoScene,
  nodeAnimationSchema,
  nodeEventSchema,
  sceneDocumentSchema,
  supportsNodeDataBinding,
} from './index'

describe('@twin-studio/schema', () => {
  it('validates built-in 3D demo scenes', () => {
    const park = createParkDemoScene()
    const factory = createFactoryDemoScene()
    expect(sceneDocumentSchema.parse(park).nodes3d.length).toBeGreaterThan(5)
    expect(sceneDocumentSchema.parse(factory).nodes3d.length).toBeGreaterThan(5)
  })

  it('creates blank 2D and 3D scenes cleanly', () => {
    const blank3d = createBlankScene('3d')
    const blank2d = createBlankScene('2d')
    expect(blank3d.mode).toBe('3d')
    expect(blank3d.nodes3d.length).toBe(2)
    expect(blank2d.mode).toBe('2d')
  })

  it('distinguishes data-bound vs static nodes and validates events & animations', () => {
    const blank3d = createBlankScene('3d')
    const staticNode = blank3d.nodes3d[0]!
    expect(supportsNodeDataBinding(staticNode)).toBe(false)
    expect(
      supportsNodeDataBinding({
        ...staticNode,
        customProperties: [{ key: 'temp', label: '温度', type: 'number', value: 25, bindable: true }],
      }),
    ).toBe(true)

    const park = createParkDemoScene()
    const billboard = park.nodes3d.find((n) => n.type === 'billboard')!
    expect(supportsNodeDataBinding(billboard)).toBe(true)

    const videoNode = createBlankScene('2d').nodes2d[0]!
    expect(supportsNodeDataBinding({ ...videoNode, type: 'video2d' as const })).toBe(false)
    expect(supportsNodeDataBinding({ ...videoNode, type: 'video-wall2d' as const })).toBe(false)
    expect(supportsNodeDataBinding({ ...videoNode, type: 'heatmap2d' as const })).toBe(false)

    const ev = nodeEventSchema.parse({
      id: 'ev-1',
      trigger: 'dblclick',
      action: 'floorAnim',
      floorGap: 0.85,
    })
    expect(ev.trigger).toBe('dblclick')
    expect(ev.action).toBe('floorAnim')

    const buttonGroupNode = {
      id: 'button-group-test',
      name: 'Button Group',
      type: 'button-group' as const,
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      options: ['按钮1', '按钮2'],
      selectedOption: '按钮1',
      widgetConfig: {
        buttonGroupData: [
          { id: 'bg_1', name: '按钮1', displayName: '按钮1', checked: true, labelStyle: { color: '#ffffff' } },
          { id: 'bg_2', name: '按钮2', displayName: '按钮2' },
        ],
        buttonGroupConfig: {
          groupAlign: 'left',
          groupVAlign: 'top',
          checkMode: true,
          labelStyle: { font: '14px arial, sans-serif' },
        },
      },
    }
    const parsedButtonGroup = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [buttonGroupNode],
    })
    expect(parsedButtonGroup.nodes2d[0]?.type).toBe('button-group')
    expect(parsedButtonGroup.nodes2d[0]?.widgetConfig?.buttonGroupData).toHaveLength(2)
    expect(parsedButtonGroup.nodes2d[0]?.widgetConfig?.buttonGroupConfig?.groupAlign).toBe('left')

    const selectNode = {
      id: 'select-test',
      name: 'Single Select',
      type: 'select' as const,
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      dropdownData: [{ value: 'a', label: '选项A', icon: '' }],
      options: ['选项A'],
      selectedOption: 'a',
      widgetConfig: {
        selectConfig: {
          placeholder: '请选择…',
          padding: [0, 0, 0, 8],
          labelStyle: { color: '#ffffff', font: '14px arial, sans-serif', align: 'left' },
        },
      },
    }
    const parsedSelect = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [selectNode],
    })
    expect(parsedSelect.nodes2d[0]?.type).toBe('select')
    expect(parsedSelect.nodes2d[0]?.dropdownData).toHaveLength(1)
    expect(parsedSelect.nodes2d[0]?.widgetConfig?.selectConfig?.placeholder).toBe('请选择…')

    const anim = nodeAnimationSchema.parse({
      id: 'anim-1',
      name: '设备爆炸',
      type: 'explode',
      triggerMode: 'expression',
      expression: 'a:temp > 80',
      explodeScope: 2.5,
      explodeState: 'expand',
    })
    expect(anim.type).toBe('explode')
    expect(anim.triggerMode).toBe('expression')
  })
})
