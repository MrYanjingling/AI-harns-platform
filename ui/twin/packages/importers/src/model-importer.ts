import type { Node3D } from '@twin-studio/schema'

export type SupportedModelFormat = 'gltf' | 'glb' | 'obj' | 'fbx' | 'ply'

export const detectModelFormat = (fileName: string): SupportedModelFormat | null => {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.glb')) return 'glb'
  if (lower.endsWith('.gltf')) return 'gltf'
  if (lower.endsWith('.obj')) return 'obj'
  if (lower.endsWith('.fbx')) return 'fbx'
  if (lower.endsWith('.ply')) return 'ply'
  return null
}

/**
 * 将本地上传的 glTF / GLB / OBJ / FBX 文件封装为标准 3D 场景节点。
 * Phase 4 将在此包内扩展 CAD (.dxf) 与 BIM (.ifc) 转换管线。
 */
export const createModelNodeFromFile = (file: File): Node3D | null => {
  const format = detectModelFormat(file.name)
  if (!format) return null
  const url = URL.createObjectURL(file)
  const baseName = file.name.replace(/\.[^.]+$/, '')
  return {
    id: `model-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: baseName,
    type: 'model',
    parentId: null,
    visible: true,
    locked: false,
    castShadow: true,
    receiveShadow: true,
    transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    model: { url, format, fileName: file.name },
  }
}
