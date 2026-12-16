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

    const ev = nodeEventSchema.parse({
      id: 'ev-1',
      trigger: 'dblclick',
      action: 'floorAnim',
      floorGap: 0.85,
    })
    expect(ev.trigger).toBe('dblclick')
    expect(ev.action).toBe('floorAnim')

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
