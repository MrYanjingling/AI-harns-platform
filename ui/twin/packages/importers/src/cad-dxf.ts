import DxfParser from 'dxf-parser'

import { createDefaultMaterial, type Node2D, type Node3D } from '@twin-studio/schema'

export interface CadImportOptions {
  wallHeight: number
  wallThickness: number
  scale: number
}

const DEFAULT_OPTIONS: CadImportOptions = {
  wallHeight: 3.4,
  wallThickness: 0.28,
  scale: 1,
}

const classifyLayer = (
  layer: string | undefined,
): 'wall' | 'column' | 'door' | 'window' | 'floor' | 'other' => {
  const l = (layer ?? '').toLowerCase()
  if (l.includes('wall') || l.includes('墙')) return 'wall'
  if (l.includes('col') || l.includes('柱')) return 'column'
  if (l.includes('door') || l.includes('门')) return 'door'
  if (l.includes('win') || l.includes('窗')) return 'window'
  if (l.includes('floor') || l.includes('板') || l.includes('地')) return 'floor'
  return 'wall'
}

/**
 * 解析标准 CAD DXF 文件并按图层规则（墙/柱/门/窗/地板）自动拉伸为可编辑的 3D 建筑模型节点。
 */
export const parseDxfToNodes3D = (
  dxfText: string,
  options: Partial<CadImportOptions> = {},
): Node3D[] => {
  const cfg = { ...DEFAULT_OPTIONS, ...options }
  const parser = new DxfParser()
  const dxf = parser.parseSync(dxfText)
  if (!dxf || !Array.isArray(dxf.entities)) return []

  const groupId = `cad-group-${Date.now().toString(36)}`
  const nodes: Node3D[] = [
    {
      id: groupId,
      name: 'CAD 拉伸建筑模型',
      type: 'group',
      parentId: null,
      visible: true,
      locked: false,
      castShadow: false,
      receiveShadow: false,
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
  ]

  let index = 0
  const pushWallSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    layer: ReturnType<typeof classifyLayer>,
  ) => {
    const dx = (x2 - x1) * cfg.scale
    const dz = (y2 - y1) * cfg.scale
    const len = Math.hypot(dx, dz)
    if (len < 0.05) return
    const cx = ((x1 + x2) / 2) * cfg.scale
    const cz = ((y1 + y2) / 2) * cfg.scale
    const angle = -Math.atan2(dz, dx)
    const isWindow = layer === 'window'
    const isDoor = layer === 'door'
    const h = isWindow ? cfg.wallHeight * 0.48 : isDoor ? cfg.wallHeight * 0.72 : cfg.wallHeight
    const yCenter = isWindow ? cfg.wallHeight * 0.55 : h / 2
    index += 1
    nodes.push({
      id: `${groupId}-seg-${index}`,
      name: `CAD ${layer === 'window' ? '窗' : layer === 'door' ? '门' : '墙'} #${index}`,
      type: 'wall',
      parentId: groupId,
      visible: true,
      locked: false,
      castShadow: true,
      receiveShadow: true,
      transform: { position: [cx, yCenter, cz], rotation: [0, angle, 0], scale: [1, 1, 1] },
      geometry: { width: len, height: h, depth: isWindow ? 0.14 : cfg.wallThickness },
      material: createDefaultMaterial(
        isWindow
          ? { color: '#38bdf8', opacity: 0.45, transparent: true, roughness: 0.1, metalness: 0.2 }
          : isDoor
            ? { color: '#92400e', roughness: 0.6 }
            : { color: '#64748b', roughness: 0.78 },
      ),
      cad: { layer, elevation: 0 },
    })
  }

  for (const entity of dxf.entities) {
    const layer = classifyLayer(entity.layer)
    if (entity.type === 'LINE' && 'vertices' in entity && Array.isArray(entity.vertices) && entity.vertices.length >= 2) {
      const [p1, p2] = entity.vertices
      if (p1 && p2) pushWallSegment(p1.x, p1.y, p2.x, p2.y, layer)
    } else if (
      (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') &&
      'vertices' in entity &&
      Array.isArray(entity.vertices) &&
      entity.vertices.length >= 2
    ) {
      const verts = entity.vertices
      for (let i = 0; i < verts.length - 1; i++) {
        const a = verts[i]
        const b = verts[i + 1]
        if (a && b) pushWallSegment(a.x, a.y, b.x, b.y, layer)
      }
      if ('shape' in entity && entity.shape && verts[0] && verts[verts.length - 1]) {
        const last = verts[verts.length - 1]!
        const first = verts[0]!
        pushWallSegment(last.x, last.y, first.x, first.y, layer)
      }
    } else if (entity.type === 'CIRCLE' && 'center' in entity && 'radius' in entity) {
      index += 1
      const c = entity.center as { x: number; y: number }
      const r = Number(entity.radius) * cfg.scale
      nodes.push({
        id: `${groupId}-col-${index}`,
        name: `CAD 柱子 #${index}`,
        type: 'cylinder',
        parentId: groupId,
        visible: true,
        locked: false,
        castShadow: true,
        receiveShadow: true,
        transform: {
          position: [c.x * cfg.scale, cfg.wallHeight / 2, c.y * cfg.scale],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
        },
        geometry: { radius: Math.max(0.2, r), height: cfg.wallHeight },
        material: createDefaultMaterial({ color: '#94a3b8', metalness: 0.3, roughness: 0.6 }),
        cad: { layer: 'column', elevation: 0 },
      })
    }
  }

  return nodes
}

/**
 * 解析标准 CAD DXF 文件并归一化为可编辑的 2D 矢量图元（供图标库 / 2D 平面图纸复用）。
 */
export const parseDxfToNodes2D = (dxfText: string, targetWidth = 420, targetHeight = 300): Node2D[] => {
  const parser = new DxfParser()
  const dxf = parser.parseSync(dxfText)
  if (!dxf || !Array.isArray(dxf.entities)) return []

  const rawLines: Array<{ pts: Array<[number, number]>; layer: string }> = []
  const rawCircles: Array<{ cx: number; cy: number; r: number; layer: string }> = []
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const touch = (x: number, y: number) => {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }

  for (const entity of dxf.entities) {
    const layer = classifyLayer(entity.layer)
    if (entity.type === 'LINE' && 'vertices' in entity && Array.isArray(entity.vertices) && entity.vertices.length >= 2) {
      const [p1, p2] = entity.vertices
      if (p1 && p2) {
        touch(p1.x, p1.y)
        touch(p2.x, p2.y)
        rawLines.push({ pts: [[p1.x, p1.y], [p2.x, p2.y]], layer })
      }
    } else if (
      (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') &&
      'vertices' in entity &&
      Array.isArray(entity.vertices) &&
      entity.vertices.length >= 2
    ) {
      const pts: Array<[number, number]> = []
      for (const v of entity.vertices) {
        if (!v) continue
        touch(v.x, v.y)
        pts.push([v.x, v.y])
      }
      if ('shape' in entity && entity.shape && pts.length >= 2) {
        pts.push(pts[0]!)
      }
      if (pts.length >= 2) rawLines.push({ pts, layer })
    } else if (entity.type === 'CIRCLE' && 'center' in entity && 'radius' in entity) {
      const c = entity.center as { x: number; y: number }
      const r = Number(entity.radius)
      touch(c.x - r, c.y - r)
      touch(c.x + r, c.y + r)
      rawCircles.push({ cx: c.x, cy: c.y, r, layer })
    }
  }

  if (!Number.isFinite(minX)) return []
  const spanX = Math.max(1e-3, maxX - minX)
  const spanY = Math.max(1e-3, maxY - minY)
  const scale = Math.min((targetWidth - 48) / spanX, (targetHeight - 48) / spanY)
  const offsetX = 48
  const offsetY = 48
  const stamp = Date.now().toString(36)
  const colorByLayer: Record<string, string> = {
    wall: '#94a3b8',
    column: '#cbd5e1',
    door: '#f59e0b',
    window: '#38bdf8',
    floor: '#475569',
  }

  const mapPt = (x: number, y: number): [number, number] => [
    Math.round(offsetX + (x - minX) * scale),
    Math.round(offsetY + (maxY - y) * scale),
  ]

  const out: Node2D[] = []
  rawLines.forEach((seg, idx) => {
    const mapped = seg.pts.map(([x, y]) => mapPt(x, y))
    out.push({
      id: `cad2d-line-${stamp}-${idx}`,
      name: `CAD 线条 #${idx + 1}`,
      type: 'line',
      parentId: null,
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 20,
      rotation: 0,
      fill: 'transparent',
      stroke: colorByLayer[seg.layer] ?? '#38bdf8',
      strokeWidth: seg.layer === 'wall' ? 3 : 2,
      opacity: 1,
      cornerRadius: 0,
      fontSize: 12,
      points: mapped,
      sides: 6,
      value: 0,
      checked: false,
      dashFlow: false,
    })
  })

  rawCircles.forEach((cir, idx) => {
    const [cx, cy] = mapPt(cir.cx, cir.cy)
    const diam = Math.max(12, Math.round(cir.r * 2 * scale))
    out.push({
      id: `cad2d-cir-${stamp}-${idx}`,
      name: `CAD 圆形 #${idx + 1}`,
      type: 'circle',
      parentId: null,
      visible: true,
      locked: false,
      x: Math.round(cx - diam / 2),
      y: Math.round(cy - diam / 2),
      width: diam,
      height: diam,
      rotation: 0,
      fill: 'rgba(148,163,184,0.2)',
      stroke: colorByLayer[cir.layer] ?? '#cbd5e1',
      strokeWidth: 2,
      opacity: 1,
      cornerRadius: 0,
      fontSize: 12,
      sides: 6,
      value: 0,
      checked: false,
      dashFlow: false,
    })
  })

  return out
}

/** 内置标准建筑平面图 DXF 样本（含墙体、柱子、门、窗图层），用于零门槛测试 CAD → 3D 转换 */
export const SAMPLE_FLOORPLAN_DXF = `0
SECTION
2
ENTITIES
0
LINE
8
WALL
10
-8
20
-6
11
8
21
-6
0
LINE
8
WALL
10
8
20
-6
11
8
21
6
0
LINE
8
WALL
10
8
20
6
11
-8
21
6
0
LINE
8
WALL
10
-8
20
6
11
-8
21
-6
0
LINE
8
WALL
10
0
20
-6
11
0
21
2
0
LINE
8
WINDOW
10
-5
20
6.05
11
-1
21
6.05
0
LINE
8
DOOR
10
2
20
6.05
11
4.2
21
6.05
0
CIRCLE
8
COLUMN
10
-4
20
0
40
0.45
0
CIRCLE
8
COLUMN
10
4
20
0
40
0.45
0
ENDSEC
0
EOF`
