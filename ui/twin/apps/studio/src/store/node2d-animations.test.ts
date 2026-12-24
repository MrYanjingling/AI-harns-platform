import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  applyResolvedAnimationsToNode2D,
  canNode2DRotate,
  hasAnyRunningNode2DAnimations,
  makeRuntimeAnimKey,
  resolveActiveNode2DAnimations,
} from '@twin-studio/engine-2d'
import { node2dSchema, type Node2D, type NodeAnimation } from '@twin-studio/schema'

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
    assert.ok(midBlink.opacity < 0.2)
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
})
