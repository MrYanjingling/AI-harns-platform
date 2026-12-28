import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  applyResolvedAnimationsToNode2D,
  canNode2DRotate,
  collectNode2DAnimations,
  getResourceInstanceEffectiveProperties,
  hasAnyRunningNode2DAnimations,
  makeRuntimeAnimKey,
  resolveActiveNode2DAnimations,
  resolveNodes2DBindings,
} from '@twin-studio/engine-2d'
import { node2dSchema, type Node2D, type NodeAnimation, type ResourceAsset } from '@twin-studio/schema'

function makeNode(overrides: Partial<Node2D> & { id: string; name: string }): Node2D {
  return node2dSchema.parse({
    type: 'rect',
    x: 100,
    y: 200,
    width: 120,
    height: 80,
    rotation: 0,
    fill: '#1e293b',
    stroke: '#38bdf8',
    strokeWidth: 2,
    opacity: 1,
    visible: true,
    locked: false,
    dashFlow: false,
    ...overrides,
  })
}

describe('Shared 2D Node Animation Engine', () => {
  it('interpolates all 8 2D animation types (rotation, blink, blend, throb, heartbeat, flow, path, custom)', () => {
    const base = makeNode({ id: 'n1', name: '风机组件' })

    // 1. Rotation (clockwise & anticlockwise) + automatic visual center anchor without shifting visual top-left
    const rotCw: NodeAnimation = {
      id: 'a-rot-cw',
      name: '顺时针',
      type: 'rotation',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      direction: 'clockwise',
    }
    const afterRotCw = applyResolvedAnimationsToNode2D(base, [{ anim: rotCw, elapsedMs: 250 }])
    assert.equal(afterRotCw.anchorX, 0.5)
    assert.equal(afterRotCw.anchorY, 0.5)
    assert.equal(afterRotCw.x, 100 + 60)
    assert.equal(afterRotCw.y, 200 + 40)
    assert.equal(afterRotCw.rotation, 90)

    const rotCcw: NodeAnimation = { ...rotCw, id: 'a-rot-ccw', direction: 'anticlockwise' }
    const afterRotCcw = applyResolvedAnimationsToNode2D(base, [{ anim: rotCcw, elapsedMs: 250 }])
    assert.equal(afterRotCcw.rotation, -90)

    // Connected edge & embed-view do not rotate
    const edgeNode = makeNode({ id: 'e1', name: '连线', type: 'edge', sourceId: 'n1', targetId: 'n2' })
    const embedNode = makeNode({ id: 'em1', name: '嵌套图纸', type: 'embed-view' })
    assert.equal(canNode2DRotate(edgeNode), false)
    assert.equal(canNode2DRotate(embedNode), false)
    assert.equal(applyResolvedAnimationsToNode2D(edgeNode, [{ anim: rotCw, elapsedMs: 250 }]).rotation, 0)

    // 2. Blink (ping-pong opacity + rest interval)
    const blinkAnim: NodeAnimation = {
      id: 'a-blink',
      name: '闪烁',
      type: 'blink',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      intervalMs: 400,
    }
    const midBlink = applyResolvedAnimationsToNode2D(base, [{ anim: blinkAnim, elapsedMs: 500 }])
    assert.equal(midBlink.opacity, 0)
    const customBlink = applyResolvedAnimationsToNode2D(
      base,
      [{ anim: { ...blinkAnim, startValue: 0.8, endValue: 0.2 }, elapsedMs: 500 }],
    )
    assert.ok(Math.abs(customBlink.opacity - 0.2) < 1e-9)
    const intervalRest = applyResolvedAnimationsToNode2D(base, [{ anim: blinkAnim, elapsedMs: 1200 }])
    assert.equal(intervalRest.opacity, 1)

    // 3. Blend (tints blendColor smoothly toward target color)
    const blendAnim: NodeAnimation = {
      id: 'a-blend',
      name: '告警染色',
      type: 'blend',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      blendColor: '#ff0000',
    }
    const midBlend = applyResolvedAnimationsToNode2D(base, [{ anim: blendAnim, elapsedMs: 500 }])
    assert.equal(midBlend.blendColor, 'rgb(255, 0, 0)')

    // 4. Throb (vertical & horizontal sinusoidal bounce)
    const throbAnim: NodeAnimation = {
      id: 'a-throb',
      name: '跳动',
      type: 'throb',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 600,
      direction: 'v',
      distance: 20,
    }
    const midThrob = applyResolvedAnimationsToNode2D(base, [{ anim: throbAnim, elapsedMs: 300 }])
    assert.ok(Math.abs(midThrob.y - 180) < 1e-6)

    // 5. Heartbeat (center scale pulse)
    const hbAnim: NodeAnimation = {
      id: 'a-hb',
      name: '心跳',
      type: 'heartbeat',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 600,
    }
    const midHb = applyResolvedAnimationsToNode2D(base, [{ anim: hbAnim, elapsedMs: 300 }])
    assert.ok((midHb.scaleX ?? 1) > 1.19)
    assert.equal(midHb.anchorX, 0.5)

    // 6. Flow (enables dashed pattern and advances dashOffset forward/reverse)
    const flowAnim: NodeAnimation = {
      id: 'a-flow',
      name: '流动',
      type: 'flow',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      flowSpeed: 80,
      direction: 'forward',
    }
    const afterFlow = applyResolvedAnimationsToNode2D(base, [{ anim: flowAnim, elapsedMs: 500 }])
    assert.equal(afterFlow.dashEnabled, true)
    assert.equal(afterFlow.dashOffset, -40)

    // 7. Path (samples world polyline points & lookAt tangent heading)
    const pipePath = makeNode({
      id: 'pipe-track',
      name: '巡检轨道',
      type: 'pipe2d',
      x: 50,
      y: 100,
      points: [
        [0, 0],
        [200, 0],
      ],
    })
    const pathAnim: NodeAnimation = {
      id: 'a-path',
      name: '沿轨巡检',
      type: 'path',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      pathNodeId: 'pipe-track',
      lookAt: 'right',
      direction: 'forward',
    }
    const midPath = applyResolvedAnimationsToNode2D(base, [{ anim: pathAnim, elapsedMs: 500 }], [base, pipePath])
    assert.equal(midPath.x, 150)
    assert.equal(midPath.y, 100)
    assert.equal(midPath.rotation, 0)

    // 8. Custom keyframes (x_p, y_r, custom:<key>)
    const nodeWithProp = makeNode({
      id: 'n-custom',
      name: '自定义帧节点',
      customProperties: [{ key: 'level', label: '液位', type: 'number', value: 0, bindable: true }],
    })
    const customAnim: NodeAnimation = {
      id: 'a-custom',
      name: '自定义关键帧',
      type: 'custom',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 2000,
      totalFrames: 100,
      customFrames: [
        { frame: 0, attr: 'x_p', value: '100', easing: 'linear' },
        { frame: 100, attr: 'x_p', value: '300', easing: 'linear' },
        { frame: 0, attr: 'custom:level', value: '10', easing: 'linear' },
        { frame: 100, attr: 'custom:level', value: '90', easing: 'linear' },
      ],
    }
    const midCustom = applyResolvedAnimationsToNode2D(nodeWithProp, [{ anim: customAnim, elapsedMs: 1000 }])
    assert.equal(midCustom.x, 200)
    assert.equal(midCustom.customProperties?.[0]?.value, 50)
  })

  it('drives associated custom attributes into bound node properties', () => {
    const boundRotation = makeNode({
      id: 'bound-rotation',
      name: '角度绑定图元',
      bindings: [
        {
          id: 'bind-rotation',
          property: 'rotation',
          sourceType: 'attr',
          sourceId: 'attr@angle',
          expression: 'return v1;',
        },
      ],
    })
    const rotationAnim: NodeAnimation = {
      id: 'attr-rotation',
      name: '关联属性旋转',
      type: 'rotation',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      direction: 'clockwise',
      rotationAttr: 'angle',
    }
    const rotated = applyResolvedAnimationsToNode2D(
      boundRotation,
      [{ anim: rotationAnim, elapsedMs: 250 }],
      [],
      [{ key: 'angle', label: '角度', type: 'angle', value: 0, bindable: true }],
    )
    assert.equal(rotated.rotation, 90)

    const boundOpacity = makeNode({
      id: 'bound-opacity',
      name: '透明度绑定图元',
      bindings: [
        {
          id: 'bind-opacity',
          property: 'opacity',
          sourceType: 'attr',
          sourceId: 'attr@fade',
          expression: 'return v1;',
        },
      ],
    })
    const blinkAnim: NodeAnimation = {
      id: 'attr-blink',
      name: '关联属性闪烁',
      type: 'blink',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      opacityAttr: 'fade',
    }
    const blinked = applyResolvedAnimationsToNode2D(
      boundOpacity,
      [{ anim: blinkAnim, elapsedMs: 500 }],
      [],
      [{ key: 'fade', label: '透明度', type: 'opacity', value: 1, bindable: true }],
    )
    assert.ok(blinked.opacity < 0.2)

    const customAnim: NodeAnimation = {
      id: 'attr-custom',
      name: '关联属性自定义帧',
      type: 'custom',
      triggerMode: 'auto',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      frames: [
        {
          id: 'frame-1',
          durationMs: 1000,
          easing: 'linear',
          attrs: {},
          properties: [{ id: 'prop-1', attr: 'angle', value: 90 }],
        },
      ],
    }
    const customRotated = applyResolvedAnimationsToNode2D(
      boundRotation,
      [{ anim: customAnim, elapsedMs: 500 }],
      [],
      [{ key: 'angle', label: '角度', type: 'angle', value: 0, bindable: true }],
    )
    assert.equal(customRotated.rotation, 45)
  })

  it('writes resource animations to custom properties and drives only attr-bound child nodes', () => {
    const boundChild = makeNode({
      id: 'rotor',
      name: '扇叶',
      bindings: [
        {
          id: 'bind-angle',
          property: 'rotation',
          sourceType: 'attr',
          sourceId: 'attr@bladeAngle',
          expression: 'return Number(v1);',
        },
      ],
    })
    const freeChild = makeNode({ id: 'housing', name: '外壳' })
    const spinAnim: NodeAnimation = {
      id: 'spin',
      name: '运行旋转',
      type: 'rotation',
      triggerMode: 'data',
      condition: [[{ value1: 'attr:running', operator: '=', value2: 'true' }]],
      rotationAttr: 'bladeAngle',
      durationMs: 1000,
      loop: 'infinite',
      enabled: true,
      retrace: false,
      direction: 'clockwise',
    }
    const asset = {
      id: 'fan-asset',
      name: '风机',
      kind: 'symbol',
      canvasMode: '2d',
      width: 64,
      height: 64,
      nodes2d: [boundChild, freeChild],
      dataBindings: [
        { key: 'running', label: '运行', type: 'boolean', value: true, bindable: true },
        { key: 'bladeAngle', label: '扇叶角度', type: 'number', value: 0, bindable: true },
      ],
      animBindings: [spinAnim],
      states: [],
    } as unknown as ResourceAsset
    const instance = makeNode({
      id: 'fan-inst',
      name: '风机实例',
      type: 'resource-instance',
      resourceAssetId: 'fan-asset',
      customProperties: [
        { key: 'running', label: '运行', type: 'boolean', value: true, bindable: true },
        { key: 'bladeAngle', label: '扇叶角度', type: 'number', value: 0, bindable: true },
      ],
    })
    const active = resolveActiveNode2DAnimations({
      node: instance,
      mode: 'preview',
      nowMs: 250,
      globalElapsedMs: 250,
      resourceAssets: [asset],
      datasetData: {},
    })
    assert.equal(active.length, 1)
    const animatedInstance = applyResolvedAnimationsToNode2D(
      instance,
      [{ ...active[0]!, elapsedMs: 250 }],
      [],
      asset.dataBindings,
      'props',
    )
    assert.equal(animatedInstance.rotation, 0)
    assert.equal(
      animatedInstance.customProperties?.find((prop) => prop.key === 'bladeAngle')?.value,
      90,
    )

    assert.equal(
      getResourceInstanceEffectiveProperties(animatedInstance, [asset]).find(
        (prop) => prop.key === 'bladeAngle',
      )?.value,
      90,
    )
    const bound = applyResolvedAnimationsToNode2D(
      boundChild,
      [{ ...active[0]!, elapsedMs: 250 }],
      [],
      asset.dataBindings,
      'bindings',
    )
    assert.equal(bound.rotation, 90)
    const free = applyResolvedAnimationsToNode2D(
      freeChild,
      [{ ...active[0]!, elapsedMs: 250 }],
      [],
      asset.dataBindings,
      'bindings',
    )
    assert.equal(free.rotation, 0)

    const unbridgedTypes: NodeAnimation['type'][] = [
      'rotation',
      'blink',
      'blend',
      'heartbeat',
      'scale',
      'throb',
      'position',
      'custom',
    ]
    for (const type of unbridgedTypes) {
      const unbridged: NodeAnimation = {
        ...spinAnim,
        id: `unbridged-${type}`,
        type,
        rotationAttr: undefined,
        opacityAttr: undefined,
        blendAttr: undefined,
        scaleAttr: undefined,
        yAttr: undefined,
        frames: undefined,
        customFrames: undefined,
      }
      const unbridgedAsset = { ...asset, animBindings: [unbridged] }
      assert.equal(
        resolveActiveNode2DAnimations({
          node: instance,
          mode: 'preview',
          nowMs: 250,
          globalElapsedMs: 250,
          resourceAssets: [unbridgedAsset],
        }).length,
        0,
        `${type} resource animation without an attribute bridge should not run`,
      )
      assert.equal(
        resolveActiveNode2DAnimations({
          node: boundChild,
          mode: 'preview',
          nowMs: 250,
          globalElapsedMs: 250,
          activeAnimations: [unbridged],
        }).length,
        0,
        `${type} icon-canvas animation without an attribute bridge should not run`,
      )
    }
    const flowAnim: NodeAnimation = {
      id: 'flow-direct',
      name: '虚线流动',
      type: 'flow',
      triggerMode: 'auto',
      durationMs: 1000,
      loop: 'infinite',
      retrace: false,
      flowSpeed: 80,
      direction: 'forward',
    }
    assert.equal(
      resolveActiveNode2DAnimations({
        node: instance,
        mode: 'preview',
        nowMs: 500,
        globalElapsedMs: 500,
        resourceAssets: [{ ...asset, animBindings: [flowAnim] }],
      }).length,
      1,
    )
    assert.equal(
      resolveActiveNode2DAnimations({
        node: boundChild,
        mode: 'preview',
        nowMs: 500,
        globalElapsedMs: 500,
        activeAnimations: [flowAnim],
      }).length,
      1,
    )
    const flowed = applyResolvedAnimationsToNode2D(
      boundChild,
      [{ anim: flowAnim, elapsedMs: 500 }],
      [],
      asset.dataBindings,
      'bindings',
    )
    assert.equal(flowed.dashEnabled, true)
    assert.ok((flowed.dashOffset ?? 0) < 0)

    const pathAnim: NodeAnimation = {
      id: 'path-direct',
      name: '沿路径移动',
      type: 'path',
      triggerMode: 'auto',
      durationMs: 1000,
      loop: 'infinite',
      retrace: false,
      pathNodeId: 'path-track',
      lookAt: 'none',
    }
    const pathTrack = makeNode({ id: 'path-track', name: '路径', type: 'line', points: [[0, 0], [100, 0]] })
    assert.equal(
      resolveActiveNode2DAnimations({
        node: boundChild,
        mode: 'preview',
        nowMs: 500,
        globalElapsedMs: 500,
        activeAnimations: [pathAnim],
      }).length,
      1,
    )
    const moved = applyResolvedAnimationsToNode2D(
      boundChild,
      [{ anim: pathAnim, elapsedMs: 500 }],
      [boundChild, pathTrack],
      asset.dataBindings,
      'bindings',
    )
    assert.notEqual(moved.x, boundChild.x)
    const pathTrackUnchanged = applyResolvedAnimationsToNode2D(
      pathTrack,
      [{ anim: pathAnim, elapsedMs: 500 }],
      [boundChild, pathTrack],
      asset.dataBindings,
      'bindings',
    )
    assert.equal(pathTrackUnchanged.x, pathTrack.x)
    assert.equal(
      resolveActiveNode2DAnimations({
        node: boundChild,
        mode: 'preview',
        nowMs: 500,
        globalElapsedMs: 500,
        activeAnimations: [{ ...pathAnim, pathNodeId: undefined }],
      }).length,
      0,
    )

    const unbridgedRotation = { ...spinAnim, rotationAttr: undefined }
    const skippedUnbridgedRotation = applyResolvedAnimationsToNode2D(
      instance,
      [{ anim: unbridgedRotation, elapsedMs: 250 }],
      [],
      asset.dataBindings,
      'props',
    )
    assert.equal(skippedUnbridgedRotation.rotation, instance.rotation)
    assert.equal(
      hasAnyRunningNode2DAnimations({
        nodes: [instance],
        mode: 'preview',
        resourceAssets: [{ ...asset, animBindings: [{ ...spinAnim, rotationAttr: undefined }] }],
      }),
      false,
    )

    const customAnim: NodeAnimation = {
      id: 'custom-angle',
      name: '自定义角度',
      type: 'custom',
      triggerMode: 'auto',
      durationMs: 1000,
      loop: 'infinite',
      retrace: false,
      frames: [
        {
          id: 'frame-angle',
          durationMs: 1000,
          easing: 'linear',
          attrs: {},
          properties: [{ id: 'prop-angle', attr: 'bladeAngle', value: 180 }],
        },
      ],
    }
    const customInstance = applyResolvedAnimationsToNode2D(
      instance,
      [{ anim: customAnim, elapsedMs: 500 }],
      [],
      asset.dataBindings,
      'props',
    )
    assert.equal(
      customInstance.customProperties?.find((prop) => prop.key === 'bladeAngle')?.value,
      90,
    )
  })

  it('resolves edit preview, auto/manual/datasource triggers, once completion, and runtime controls', () => {
    const node = makeNode({
      id: 'dev-1',
      name: '电机',
      customProperties: [{ key: 'temp', label: '温度', type: 'number', value: 92, bindable: true }],
      animations: [
        {
          id: 'auto-once',
          name: '入场跳动',
          type: 'throb',
          triggerMode: 'auto',
          loop: 'once',
          retrace: false,
          durationMs: 500,
        },
        {
          id: 'manual-rot',
          name: '运行旋转',
          type: 'rotation',
          triggerMode: 'manual',
          loop: 'infinite',
          retrace: false,
          durationMs: 1000,
        },
        {
          id: 'ds-blink',
          name: '超温闪烁',
          type: 'blink',
          triggerMode: 'datasource',
          dataSourceId: 'temp',
          operator: '>',
          compareValue: '80',
          loop: 'infinite',
          retrace: false,
          durationMs: 800,
        },
      ],
    })

    // Edit mode: silent by default, active only when previewingAnim targets this node & animId
    assert.equal(hasAnyRunningNode2DAnimations({ nodes: [node], mode: 'edit' }), false)
    assert.equal(
      hasAnyRunningNode2DAnimations({
        nodes: [node],
        mode: 'edit',
        previewingAnim: { nodeId: 'dev-1', animId: 'manual-rot', startedAtMs: 1000 },
      }),
      true,
    )
    const editEntries = resolveActiveNode2DAnimations({
      node,
      mode: 'edit',
      nowMs: 1300,
      globalElapsedMs: 0,
      previewingAnim: { nodeId: 'dev-1', animId: 'manual-rot', startedAtMs: 1000 },
    })
    assert.equal(editEntries.length, 1)
    assert.equal(editEntries[0]?.anim.id, 'manual-rot')
    assert.equal(editEntries[0]?.elapsedMs, 300)

    // Preview mode at t=200ms: auto-once and ds-blink (>80) run, manual-rot stays idle
    const previewAt200 = resolveActiveNode2DAnimations({
      node,
      mode: 'preview',
      nowMs: 1200,
      globalElapsedMs: 200,
    })
    assert.deepEqual(
      previewAt200.map((e) => e.anim.id),
      ['auto-once', 'ds-blink'],
    )

    // Preview mode at t=700ms: auto-once (500ms, loop='once') has finished and resets; manual-rot started via runtimeAnimStates
    const runtimeKey = makeRuntimeAnimKey('dev-1', 'manual-rot')
    const previewAt700 = resolveActiveNode2DAnimations({
      node,
      mode: 'preview',
      nowMs: 1700,
      globalElapsedMs: 700,
      runtimeAnimStates: {
        [runtimeKey]: {
          nodeId: 'dev-1',
          animId: 'manual-rot',
          animName: '运行旋转',
          status: 'playing',
          startedAtMs: 1500,
          accumulatedMs: 100,
          speed: 2,
          backward: false,
        },
      },
    })
    assert.deepEqual(
      previewAt700.map((e) => e.anim.id),
      ['manual-rot', 'ds-blink'],
    )
    // accumulated 100ms + (1700 - 1500) * 2 = 500ms
    assert.equal(previewAt700[0]?.elapsedMs, 500)
  })

  it('uses current asset animations for 2D icon instances and evaluates data triggers for bridged icon animation types', () => {
    const child = makeNode({ id: 'icon-child', name: '图标形状', x: 0, y: 0, width: 64, height: 64 })
    const makeIconAnim = (type: NodeAnimation['type'], extra: Partial<NodeAnimation> = {}): NodeAnimation => ({
      id: `asset-${type}`,
      name: `图标${type}`,
      type,
      enabled: true,
      triggerMode: 'data',
      loop: 'infinite',
      retrace: false,
      durationMs: 1000,
      intervalMs: 0,
      direction: type === 'rotation' ? 'anticlockwise' : type === 'throb' ? 'v' : undefined,
      distance: type === 'throb' ? 20 : undefined,
      blendColor: type === 'blend' ? '#ff0000' : undefined,
      rotationAttr: type === 'rotation' ? 'angle' : undefined,
      opacityAttr: type === 'blink' ? 'fade' : undefined,
      blendAttr: type === 'blend' ? 'alarmColor' : undefined,
      scaleAttr: type === 'heartbeat' ? 'pulseScale' : undefined,
      yAttr: type === 'throb' ? 'pistonY' : undefined,
      condition: [[{ value1: 'attr:running', operator: '=', value2: 'true' }]],
      ...extra,
    })
    const assetAnims: NodeAnimation[] = [
      makeIconAnim('rotation'),
      makeIconAnim('blink'),
      makeIconAnim('blend'),
      makeIconAnim('throb'),
      makeIconAnim('heartbeat'),
      makeIconAnim('custom', {
        frames: [
          {
            id: 'custom-frame',
            durationMs: 1000,
            easing: 'linear',
            attrs: {},
            properties: [{ id: 'custom-angle', attr: 'angle', value: 90 }],
          },
        ],
      }),
    ]
    const asset = {
      id: 'icon-asset',
      name: '风机图标',
      kind: 'icon',
      canvasMode: '2d',
      width: 64,
      height: 64,
      nodes2d: [child],
      dataBindings: [
        { key: 'running', label: '运行', type: 'boolean', value: true, bindable: true },
        { key: 'angle', label: '角度', type: 'number', value: 0, bindable: true },
        { key: 'fade', label: '透明度', type: 'number', value: 1, bindable: true },
        { key: 'alarmColor', label: '告警颜色', type: 'color', value: '#38bdf8', bindable: true },
        { key: 'pistonY', label: '活塞位置', type: 'number', value: 120, bindable: true },
        { key: 'pulseScale', label: '脉冲缩放', type: 'number', value: 1, bindable: true },
      ],
      animBindings: assetAnims,
      states: [],
    } as unknown as ResourceAsset
    const inst = makeNode({
      id: 'icon-inst',
      name: '风机图标实例',
      type: 'resource-instance',
      resourceAssetId: 'icon-asset',
      x: 100,
      y: 120,
      width: 64,
      height: 64,
      fill: 'transparent',
      customProperties: [
        { key: 'running', label: '运行', type: 'boolean', value: true, bindable: true },
        { key: 'angle', label: '角度', type: 'number', value: 0, bindable: true },
      ],
      // 旧版插入时复制的实例快照，不应覆盖资源库中已更新的数据触发动画
      animations: assetAnims.map((a) => ({ ...a, triggerMode: 'auto' as const, condition: undefined })) as Node2D['animations'],
      bindings: [
        {
          id: 'bind-running',
          property: 'a:running',
          sourceType: 'dataset',
          sourceId: 'ds.running',
          datasetConfig: {
            items: [{ datasetId: 'ds', datasetName: 'ds', fieldKey: 'running', fieldName: 'running', valueType: 'boolean', datasourceType: 'http', variate: 'v1' }],
          },
        },
      ],
    })

    const effective = getResourceInstanceEffectiveProperties(inst, [asset])
    assert.deepEqual(
      effective.map((prop) => [prop.key, prop.value]),
      [
        ['running', true],
        ['angle', 0],
        ['fade', 1],
        ['alarmColor', '#38bdf8'],
        ['pistonY', 120],
        ['pulseScale', 1],
      ],
    )
    const collected = collectNode2DAnimations(inst, [asset], true)
    assert.equal(collected.length, 6)
    assert.ok(collected.every((anim) => anim.triggerMode === 'data'))
    assert.ok(!collected.some((anim) => anim.id.includes('stale')))

    const resolvedFalse = resolveNodes2DBindings([inst], [], { ds: { running: false } })[0]!
    const resolvedTrue = resolveNodes2DBindings([inst], [], { ds: { running: true } })[0]!
    assert.equal(resolvedFalse.customProperties?.find((p) => p.key === 'running')?.value, false)
    assert.equal(resolvedTrue.customProperties?.find((p) => p.key === 'running')?.value, true)
    assert.equal(
      resolveActiveNode2DAnimations({
        node: resolvedFalse,
        mode: 'preview',
        nowMs: 500,
        globalElapsedMs: 500,
        resourceAssets: [asset],
        datasetData: { ds: { running: false } },
      }).length,
      0,
    )
    assert.equal(
      hasAnyRunningNode2DAnimations({
        nodes: [resolvedFalse],
        mode: 'preview',
        resourceAssets: [asset],
        datasetData: { ds: { running: false } },
      }),
      false,
    )
    const activeEntries = resolveActiveNode2DAnimations({
      node: resolvedTrue,
      mode: 'preview',
      nowMs: 500,
      globalElapsedMs: 500,
      resourceAssets: [asset],
      datasetData: { ds: { running: true } },
    })
    assert.equal(activeEntries.length, 6)
    assert.equal(
      hasAnyRunningNode2DAnimations({
        nodes: [resolvedTrue],
        mode: 'preview',
        resourceAssets: [asset],
        datasetData: { ds: { running: true } },
      }),
      true,
    )

    const applyType = (type: NodeAnimation['type'], elapsed: number) => {
      const entry = activeEntries.find((e) => e.anim.id === `asset-${type}`)!
      return applyResolvedAnimationsToNode2D(
        resolvedTrue,
        [{ ...entry, elapsedMs: elapsed }],
        [],
        effective,
      )
    }
    assert.equal(applyType('rotation', 500).rotation, -180)
    assert.ok((applyType('blink', 500).opacity ?? 1) < 0.2)
    assert.equal(applyType('blend', 250).blendColor, 'rgba(255, 0, 0, 0.5)')
    assert.equal(applyType('throb', 500).y, 100)
    assert.ok((applyType('heartbeat', 500).scaleX ?? 1) > 1.19)
    assert.equal(
      applyType('custom', 500).customProperties?.find((p) => p.key === 'angle')?.value,
      45,
    )
  })

  it('applies whole JSON bindings to resource instances', () => {
    const makeInst = (bindings: Node2D['bindings'], extra: Partial<Node2D> = {}) =>
      makeNode({
        id: 'bind-inst',
        name: '图标绑定',
        type: 'resource-instance',
        resourceAssetId: 'a1',
        customProperties: [
          { key: 'value', label: '值', type: 'number', value: 0, bindable: true },
          { key: 'flag', label: '标志', type: 'boolean', value: true, bindable: true },
        ],
        bindings,
        ...extra,
      })
    const wholeInst = makeInst(undefined, {
      chartData: {
        sourceMode: 'static',
        bindingSlot: {
          id: 'whole',
          property: 'dataModel',
          sourceType: 'dataset',
          datasetConfig: { items: [{ datasetId: 'ds', datasetName: 'ds', fieldKey: 'payload', fieldName: 'payload', valueType: 'object', variate: 'v1' }] },
        },
      },
    })
    assert.equal(
      resolveNodes2DBindings([wholeInst], [], { ds: { payload: { flag: false } } })[0]?.customProperties?.find(
        (p) => p.key === 'flag',
      )?.value,
      false,
    )
  })
})
