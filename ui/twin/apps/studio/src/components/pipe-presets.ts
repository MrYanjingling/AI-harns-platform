import type { Node2D } from '@twin-studio/schema'

export const PIPE_PRESET_IDS = Array.from({ length: 27 }, (_, i) => i + 1)

/**
 * Resolve a CDP line preset (1–27) into twin pipeline node fields.
 * `l` mirrors CDP's `Math.max(borderWidth, dashWidth, 4)` scale factor.
 */
export function resolvePipePresetStyle(id: number, l = 4): Partial<Node2D> {
  const small = Math.max(l / 10, 1)
  const base: Partial<Node2D> = {
    pipelinePreset: id,
    stroke: '#8ebdfa',
    strokeWidth: l,
    borderPattern: 'solid',
    borderDashPattern: undefined,
    border3d: false,
    border3dColor: '#ffffff',
    dashEnabled: false,
    dashPattern: 'dashed',
    dashCustomPattern: undefined,
    dashWidth: Math.max(1, l),
    dashColor: '#ffffff',
    dash3d: false,
    dash3dColor: '#ffffff',
    dashOffset: 0,
    flowEnabled: false,
    flowGradient: false,
    flowStep: 5,
    flowSpeed: 1,
    flowBeginPercent: 0,
    flowGradientColor: '#38bdf8',
    flowGradientEdgeColor: '#38bdf8',
    flowGap: 12,
    flowLength: 24,
    flowPrecision: 1,
    opacity: 1,
  }

  switch (id) {
    case 1:
      return base
    case 2:
      return {
        ...base,
        stroke: 'rgba(255,255,255,0)',
        dashEnabled: true,
        dashColor: '#8ebdfa',
        dashCustomPattern: [2 * l, 2 * l],
        dashWidth: l,
      }
    case 3:
      return {
        ...base,
        stroke: 'rgba(255,255,255,0)',
        dashEnabled: true,
        dashColor: '#8ebdfa',
        dashCustomPattern: [16 * l, 4 * l, l, 4 * l],
        dashWidth: l,
      }
    case 4:
      return {
        ...base,
        stroke: 'rgba(255,255,255,0)',
        dashEnabled: true,
        dashColor: '#8ebdfa',
        dashCustomPattern: [l, l, l, l],
        dashWidth: l,
      }
    case 5:
      return {
        ...base,
        stroke: 'rgba(56,11,11,0)',
        strokeWidth: 0.8 * l,
        border3d: true,
        border3dColor: '#FF7C7C',
        dashEnabled: true,
        dash3d: true,
        dashColor: 'rgb(97,24,24)',
        dashCustomPattern: [1, 2],
        dashWidth: l,
      }
    case 6:
      return { ...base, stroke: 'rgb(43,140,237)', border3d: true, border3dColor: 'rgb(255,255,255)' }
    case 7:
      return {
        ...base,
        stroke: 'rgb(125,185,245)',
        border3d: true,
        border3dColor: 'rgb(255,255,255)',
        dashEnabled: true,
        dashColor: 'rgb(255,255,255)',
        dashCustomPattern: [1.2 * l, 0.5 * l],
        dashWidth: small,
      }
    case 8:
      return {
        ...base,
        stroke: '#FEB64D',
        dashEnabled: true,
        dashColor: 'rgb(255,255,255)',
        dashCustomPattern: [1.2 * l, 0.5 * l],
        dashWidth: small,
      }
    case 9:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3d: true,
        border3dColor: '#FF7C7C',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(255,156,156,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#070A1C',
      }
    case 10:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3d: true,
        border3dColor: 'rgb(255,255,255)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(223,209,255,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#070A1C',
      }
    case 11:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3dColor: 'rgb(255,255,255)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(171,185,237,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#070A1C',
      }
    case 12:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3d: true,
        border3dColor: 'rgb(0,0,0)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(224,224,224,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: 'rgb(0,0,0)',
      }
    case 13:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3d: true,
        border3dColor: 'rgb(226,250,87)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(255,237,181,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#070A1C',
      }
    case 14:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3d: true,
        border3dColor: 'rgb(0,0,0)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(224,224,224,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#070A1C',
      }
    case 15:
      return {
        ...base,
        stroke: 'rgba(148,166,224,0.35)',
        border3dColor: 'rgb(0,0,0)',
        borderDashPattern: [0.4 * l, 0.2 * l],
        dashEnabled: true,
        dashCustomPattern: [l, 0.625 * l],
        dashColor: 'rgb(5,155,255)',
        dashWidth: 0.32 * l,
      }
    case 16:
      return {
        ...base,
        stroke: 'rgba(148,166,224,0.35)',
        border3dColor: 'rgb(0,0,0)',
        borderDashPattern: [0.4 * l, 0.2 * l],
        dashEnabled: true,
        dashCustomPattern: [l, 0.625 * l],
        dashColor: 'rgb(255,255,255)',
        dashWidth: 0.32 * l,
      }
    case 17:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3dColor: 'rgb(226,250,87)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(105,103,94,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: 'rgb(255,255,255)',
      }
    case 18:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgb(147,148,132)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: '#dfee76',
      }
    case 19:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3dColor: 'rgb(255,255,255)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(120,158,255,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: 'rgba(68,91,194,1)',
      }
    case 20:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3dColor: 'rgb(255,255,255)',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(192,168,247,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: 'rgba(128,89,194,1)',
      }
    case 21:
      return {
        ...base,
        stroke: 'rgba(0,0,0,0)',
        border3dColor: '#FF7C7C',
        dashEnabled: true,
        dashWidth: l,
        dashColor: 'rgba(240,137,137,1)',
        dashCustomPattern: [1.2 * l, l],
        dash3d: true,
        dash3dColor: 'rgba(166,61,61,1)',
      }
    case 22:
      return {
        ...base,
        stroke: '#9095a7',
        strokeWidth: l,
        border3dColor: '#71758a',
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#ffffff',
        flowGradientEdgeColor: '#ffffff',
        flowGap: 2 * l,
        flowLength: 2 * l,
        flowStep: 5,
        flowBeginPercent: 0,
        opacity: 0.5,
      }
    case 23:
      return {
        ...base,
        stroke: '#6F778F',
        strokeWidth: 4,
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#D6D6D6',
        flowGradientEdgeColor: '#D6D6D6',
        flowGap: 8,
        flowLength: 4,
        flowStep: 5,
        flowBeginPercent: 1,
      }
    case 24:
      return {
        ...base,
        stroke: 'rgba(102,145,255,0.56)',
        strokeWidth: 4,
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#8AcAff',
        flowGradientEdgeColor: '#8AcAff',
        flowGap: 8,
        flowLength: 4,
        flowStep: 5,
        flowBeginPercent: 1,
      }
    case 25:
      return {
        ...base,
        stroke: 'rgba(102,255,199,0.2)',
        strokeWidth: 4,
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#00FFA0',
        flowGradientEdgeColor: '#00FFA0',
        flowGap: 8,
        flowLength: 4,
        flowStep: 5,
        flowBeginPercent: 1,
      }
    case 26:
      return {
        ...base,
        stroke: 'rgba(232,187,97,0.22)',
        strokeWidth: 4,
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#E8BB61',
        flowGradientEdgeColor: '#E8BB61',
        flowGap: 8,
        flowLength: 4,
        flowStep: 5,
        flowBeginPercent: 1,
      }
    case 27:
      return {
        ...base,
        stroke: 'rgba(186,102,255,0.33)',
        strokeWidth: 4,
        flowEnabled: true,
        flowGradient: false,
        flowGradientColor: '#DEB5FF',
        flowGradientEdgeColor: '#DEB5FF',
        flowGap: 8,
        flowLength: 4,
        flowStep: 5,
        flowBeginPercent: 1,
      }
    default:
      return base
  }
}

export function buildPipePresetPatch(id: number, node: Node2D): Partial<Node2D> {
  const l = Math.max(node.strokeWidth ?? 4, node.dashWidth ?? 4, 4)
  return resolvePipePresetStyle(id, l)
}
