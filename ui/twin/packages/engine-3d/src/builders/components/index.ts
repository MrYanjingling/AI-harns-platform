import { buildDoor, buildGeometryWall, buildRoof, buildStairs, buildWindow } from './architecture'
import { buildSpriteSheet, buildFrameSequence, buildGifPanel } from './media'
import { buildMirror, buildPointCloud, buildSpaceOrbit, buildZoneRegion } from './misc'
import { buildCarousel, buildTextPanel, buildVideoFusion } from './panels'
import { buildFence, buildFlowLight, buildPolyline, buildRoad } from './paths'
import { buildCameraProjection, buildProjectionModel, buildVideoProjection } from './projections'
import { buildFlatShape } from './shapes'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

const FLAT_SHAPE_TYPES = new Set([
  'shape-polygon',
  'rect',
  'rounded-rect',
  'star',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
])

/** Builds extended 3D component nodes: shapes, media panels, projections and architecture parts. */
export function buildComponentContent(node: Node3D, ctx: BuildContext): BuiltContent | null {
  if (FLAT_SHAPE_TYPES.has(node.type)) return buildFlatShape(node, ctx)
  switch (node.type) {
    case 'polyline':
      return buildPolyline(node, ctx)
    case 'road':
      return buildRoad(node)
    case 'fence':
      return buildFence(node)
    case 'point-cloud':
      return buildPointCloud(node, ctx)
    case 'gif-panel':
      return buildGifPanel(node)
    case 'frame-seq':
      return buildFrameSequence(node)
    case 'sprite-sheet':
      return buildSpriteSheet(node)
    case 'video-fusion':
      return buildVideoFusion(node)
    case 'camera-projection':
      return buildCameraProjection(node)
    case 'projection-model':
      return buildProjectionModel(node)
    case 'video-projection':
      return buildVideoProjection(node)
    case 'zone-region':
      return buildZoneRegion(node)
    case 'flow-light':
      return buildFlowLight(node, ctx)
    case 'mirror':
      return buildMirror(node)
    case 'text-panel':
      return buildTextPanel(node)
    case 'carousel':
      return buildCarousel(node)
    case 'space-orbit':
      return buildSpaceOrbit(node)
    case 'geo-wall':
      return buildGeometryWall(node, ctx)
    case 'window':
      return buildWindow(node, ctx)
    case 'door':
      return buildDoor(node, ctx)
    case 'stairs':
      return buildStairs(node)
    case 'roof':
      return buildRoof(node)
    default:
      return null
  }
}
