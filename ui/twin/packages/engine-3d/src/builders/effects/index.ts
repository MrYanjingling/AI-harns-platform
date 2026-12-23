import { buildCsg } from './csg'
import { buildChart3d, buildHeatmap3d, buildVideoWall, buildWebview3d } from './data'
import { buildAudio3d, buildCloner, buildDevice3d, buildHotspot3d, buildLodNode, buildOrbitTrack } from './devices'
import { buildCloud, buildFlag, buildFloating, buildLightning, buildParticle, buildVegetation, buildWater } from './nature'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

/** Builds effect nodes: nature particles, data visualizations, procedural devices and CSG. */
export function buildEffectContent(node: Node3D, ctx: BuildContext): BuiltContent | null {
  switch (node.type) {
    case 'water':
      return buildWater(node)
    case 'gis-flood':
      return buildWater({
        ...node,
        type: 'water',
        water: { color: node.gis?.color ?? '#0284c7', waveSpeed: 0.8, waveHeight: 0.12 },
        geometry: { width: node.geometry?.width ?? 24, depth: node.geometry?.depth ?? 24 },
      })
    case 'particle':
      return buildParticle(node)
    case 'vegetation':
      return buildVegetation(node)
    case 'heatmap3d':
      return buildHeatmap3d(node)
    case 'chart3d':
      return buildChart3d(node)
    case 'cloner':
      return buildCloner(node)
    case 'webview3d':
      return buildWebview3d(node)
    case 'lightning':
      return buildLightning(node)
    case 'flag':
      return buildFlag(node)
    case 'floating':
      return buildFloating(node)
    case 'cloud':
      return buildCloud()
    case 'lod-node':
      return buildLodNode(node)
    case 'device3d':
      return buildDevice3d(node)
    case 'video-wall':
      return buildVideoWall(node)
    case 'orbit-track':
      return buildOrbitTrack(node)
    case 'hotspot3d':
      return buildHotspot3d(node)
    case 'audio3d':
      return buildAudio3d(node)
    case 'csg-mesh':
      return buildCsg(node, ctx)
    default:
      return null
  }
}
