import { createDefaultMaterial, type Node3D } from '@twin-studio/schema'

type GeoJsonFeature = {
  properties?: Record<string, unknown>
  geometry?: {
    type?: string
    coordinates?: unknown
  }
}

/**
 * 解析标准 GeoJSON FeatureCollection（Polygon 建筑轮廓）为 3D 白模建筑节点。
 */
export const parseGeoJsonToNodes3D = (raw: unknown): Node3D[] => {
  const fc = raw as { features?: GeoJsonFeature[] }
  if (!fc || !Array.isArray(fc.features)) return []

  const stamp = Date.now().toString(36)
  const nodes: Node3D[] = []

  fc.features.forEach((feat, idx) => {
    if (feat.geometry?.type !== 'Polygon') return
    const rings = feat.geometry.coordinates as number[][][] | undefined
    const ring = rings?.[0]
    if (!ring || ring.length < 3) return
    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    for (const pt of ring) {
      const x = pt[0] ?? 0
      const z = pt[1] ?? 0
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
    }
    const w = Math.max(1.5, (maxX - minX) * 1000)
    const d = Math.max(1.5, (maxZ - minZ) * 1000)
    const h = Number(feat.properties?.height ?? 4 + (idx % 5) * 1.5)
    nodes.push({
      id: `geojson-${stamp}-${idx}`,
      name: String(feat.properties?.name ?? `GeoJSON 建筑 #${idx + 1}`),
      type: 'box',
      parentId: null,
      visible: true,
      locked: false,
      castShadow: true,
      receiveShadow: true,
      transform: { position: [(idx % 4) * 5 - 7, h / 2, Math.floor(idx / 4) * 5 - 5], rotation: [0, 0, 0], scale: [1, 1, 1] },
      geometry: { width: Math.min(8, w), height: Math.max(1, h), depth: Math.min(8, d) },
      material: createDefaultMaterial({ color: '#1e3a8a', metalness: 0.45, roughness: 0.35 }),
    })
  })

  return nodes
}
