import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  applyBlendTintToNode2D,
  applyNode2DColorEffects,
  blendTintColor,
  buildResourceCacheKey,
  evaluateIconCacheRule,
  parseColorRgba,
  pickEdgeAttachPoint,
  resolveCanvasNodeInteractive,
  resolveIconCanvasFit,
  type AttachPointCandidate,
} from '@twin-studio/engine-2d'
import { resourceAssetSchema, type Node2D, type ResourceAsset } from '@twin-studio/schema'

function makeNode(overrides: Partial<Node2D> & { id: string; name: string }): Node2D {
  return {
    type: 'rect',
    state: undefined,
    layerId: 'layer-default',
    parentId: null,
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 60,
    height: 60,
    rotation: 0,
    fill: '#336699',
    stroke: '#ffffff',
    strokeWidth: 1,
    opacity: 1,
    text: 'A',
    ...overrides,
  } as Node2D
}

function makeAsset(overrides: Partial<ResourceAsset> = {}): ResourceAsset {
  return resourceAssetSchema.parse({
    id: 'asset-1',
    name: '泵图标',
    kind: 'symbol',
    canvasMode: '2d',
    width: 120,
    height: 60,
    updatedAt: '2026-01-01T00:00:00Z',
    nodes2d: [makeNode({ id: 'child-1', name: '泵体' })],
    ...overrides,
  })
}

describe('iconCanvas runtime helpers', () => {
  it('parses and blends colors following CDP blendMode semantics', () => {
    assert.deepEqual(parseColorRgba('#369'), { r: 0x33 / 255, g: 0x66 / 255, b: 0x99 / 255, a: 1 })
    assert.deepEqual(parseColorRgba('rgba(51, 102, 153, 0.5)'), {
      r: 51 / 255,
      g: 102 / 255,
      b: 153 / 255,
      a: 0.5,
    })

    const base = 'rgba(100, 150, 200, 0.5)'
    const tint = 'rgba(255, 0, 0, 0.5)'
    assert.equal(blendTintColor(base, tint, 'multiply'), 'rgba(100, 0, 0, 0.25)')
    assert.equal(blendTintColor(base, tint, 'override'), 'rgba(255, 0, 0, 0.5)')
    assert.equal(blendTintColor(base, tint, 'override_rgb'), 'rgba(255, 0, 0, 0.5)')
    assert.equal(blendTintColor(base, tint, 'override_a'), 'rgba(100, 150, 200, 0.5)')
  })

  it('applies blend tint to node colors without touching text or URLs', () => {
    const node = makeNode({
      id: 'n1',
      name: 'n1',
      fill: '#ffffff',
      stroke: '#336699',
      textColor: '#00ff00',
      text: '#ffffff',
      imageUrl: '#336699',
    })
    const tinted = applyBlendTintToNode2D(node, '#ff0000', 'override')
    assert.equal(tinted.fill, '#ff0000')
    assert.equal(tinted.stroke, '#ff0000')
    assert.equal(tinted.textColor, '#ff0000')
    assert.equal(tinted.text, '#ffffff')
    assert.equal(tinted.imageUrl, '#336699')
  })

  it('applies CDP global body.color multiply and 2d.gray priority', () => {
    const node = makeNode({
      id: 'effect',
      name: 'effect',
      fill: '#ffffff',
      stroke: '#336699',
      text: '#ffffff',
      textColor: '#00ff00',
      blendColor: '#ff0000',
      widgetConfig: { iconColor: '#00ff00' },
    })
    const tinted = applyNode2DColorEffects(node)
    assert.equal(tinted.fill, 'rgba(255, 0, 0, 1)')
    assert.equal(tinted.stroke, 'rgba(51, 0, 0, 1)')
    assert.equal(tinted.textColor, 'rgba(0, 0, 0, 1)')
    assert.equal((tinted.widgetConfig as Record<string, unknown>).iconColor, 'rgba(0, 0, 0, 1)')
    assert.equal(tinted.blendColor, '#ff0000')
    assert.equal(tinted.text, '#ffffff')

    const grayed = applyNode2DColorEffects({ ...node, gray: true })
    assert.equal(grayed.fill, 'rgba(255, 255, 255, 1)')
    assert.equal(grayed.stroke, 'rgba(93, 93, 93, 1)')
    assert.equal(grayed.textColor, 'rgba(150, 150, 150, 1)')
    assert.equal(grayed.blendColor, 'rgba(76, 76, 76, 1)')
  })

  it('fits icon content by aspect ratio when fitSize is enabled and stretches otherwise', () => {
    const contain = resolveIconCanvasFit(
      makeAsset({ width: 100, height: 50, iconCanvas: { ...makeAsset().iconCanvas!, fitSize: true } }),
      200,
      200,
    )
    assert.deepEqual(contain, { scaleX: 2, scaleY: 2, offsetX: 0, offsetY: 50 })

    const stretch = resolveIconCanvasFit(
      makeAsset({ width: 100, height: 50, iconCanvas: { ...makeAsset().iconCanvas!, fitSize: false } }),
      200,
      200,
    )
    assert.deepEqual(stretch, { scaleX: 2, scaleY: 4, offsetX: 0, offsetY: 0 })
  })

  it('resolves canvas interactive as master switch in preview and keeps edit mode editable', () => {
    const node = makeNode({ id: 'n1', name: 'n1', interactive: undefined })
    const iconCanvas = makeAsset().iconCanvas!
    assert.equal(resolveCanvasNodeInteractive(node, iconCanvas, [], 'edit'), undefined)
    assert.equal(resolveCanvasNodeInteractive(node, { ...iconCanvas, interactive: false }, [], 'preview'), false)
    assert.equal(resolveCanvasNodeInteractive(node, { ...iconCanvas, interactive: true }, [], 'preview'), true)
    assert.equal(
      resolveCanvasNodeInteractive({ ...node, interactive: true }, { ...iconCanvas, interactive: false }, [], 'preview'),
      true,
    )
    assert.equal(
      resolveCanvasNodeInteractive({ ...node, interactive: false }, { ...iconCanvas, interactive: true }, [], 'preview'),
      false,
    )

    const instance = makeNode({
      id: 'inst',
      name: '实例',
      type: 'resource-instance',
      resourceAssetId: 'asset-1',
      interactive: undefined,
    })
    const offAsset = makeAsset({ iconCanvas: { ...iconCanvas, interactive: false } })
    const onAsset = makeAsset({ iconCanvas: { ...iconCanvas, interactive: true } })
    assert.equal(resolveCanvasNodeInteractive(instance, undefined, [offAsset], 'preview'), false)
    assert.equal(resolveCanvasNodeInteractive(instance, undefined, [onAsset], 'preview'), true)
    assert.equal(
      resolveCanvasNodeInteractive({ ...instance, interactive: false }, undefined, [onAsset], 'preview'),
      false,
    )
    assert.equal(resolveCanvasNodeInteractive(instance, undefined, [], 'preview'), undefined)
  })

  it('evaluates cacheRuleFunc and invalidates cache key on rule/props/children changes', () => {
    const baseAsset = makeAsset()
    const children = baseAsset.nodes2d
    const props = [{ key: 'status', label: '状态', type: 'string' as const, value: 'off', bindable: true }]
    const cacheCanvas = {
      ...baseAsset.iconCanvas!,
      cacheRule: true,
      cacheRuleFunc: "return data.a('status') === 'on' ? 'on' : 'off'",
    }
    const asset = { ...baseAsset, iconCanvas: cacheCanvas }
    const keyOff = buildResourceCacheKey({
      asset,
      node: { id: 'inst', name: '实例', state: 'run', width: 120, height: 60 },
      effectiveProps: props,
      boundChildren: children,
      canvasScale: 1,
      mode: 'preview',
    })
    const keyOn = buildResourceCacheKey({
      asset,
      node: { id: 'inst', name: '实例', state: 'run', width: 120, height: 60 },
      effectiveProps: [{ ...props[0]!, value: 'on' }],
      boundChildren: children,
      canvasScale: 1,
      mode: 'preview',
    })
    assert.ok(keyOff.length > 0)
    assert.notEqual(keyOff, keyOn)
    assert.equal(evaluateIconCacheRule(cacheCanvas, { id: 'inst', name: '实例' }, props), 'off')
    assert.equal(
      evaluateIconCacheRule(
        { ...cacheCanvas, cacheRuleFunc: "data => data.a('status')" },
        { id: 'inst', name: '实例' },
        props,
      ),
      'off',
    )

    const textureOnlyAsset = {
      ...baseAsset,
      iconCanvas: { ...baseAsset.iconCanvas!, cacheRule: false, textureCache: true },
    }
    const textureKey = buildResourceCacheKey({
      asset: textureOnlyAsset,
      node: { id: 'inst', name: '实例', state: 'run', width: 120, height: 60 },
      effectiveProps: props,
      boundChildren: children,
      canvasScale: 1,
      mode: 'preview',
    })
    assert.ok(textureKey.length > 0)
    assert.ok(textureKey.includes('texture'))

    const disabledAsset = { ...baseAsset, iconCanvas: { ...baseAsset.iconCanvas!, cacheRule: false, textureCache: false } }
    assert.equal(
      buildResourceCacheKey({
        asset: disabledAsset,
        node: { id: 'inst', name: '实例', state: 'run', width: 120, height: 60 },
        effectiveProps: props,
        boundChildren: children,
        canvasScale: 1,
        mode: 'preview',
      }),
      '',
    )
  })

  it('picks nearest edge attach point with close threshold and strict node bounds', () => {
    const candidates: AttachPointCandidate[] = [
      {
        nodeId: 'a',
        side: 'attach-0',
        anchorX: 0.2,
        anchorY: 0.3,
        x: 10,
        y: 10,
        attachStyle: 'close',
        bounds: { left: 0, top: 0, right: 20, bottom: 20 },
      },
      {
        nodeId: 'b',
        side: 'attach-0',
        anchorX: 0.5,
        anchorY: 0.5,
        x: 100,
        y: 100,
        attachStyle: 'strict',
        bounds: { left: 80, top: 80, right: 120, bottom: 120 },
      },
    ]
    assert.equal(pickEdgeAttachPoint(candidates, 25, 25, 1)?.nodeId ?? null, null)
    assert.equal(pickEdgeAttachPoint(candidates, 15, 15, 1)?.nodeId, 'a')
    assert.equal(pickEdgeAttachPoint(candidates, 110, 110, 1)?.nodeId, 'b')
    assert.equal(pickEdgeAttachPoint(candidates, 15, 15, 1, { nodeId: 'a', side: 'attach-0' }), null)
  })
})
