export type FileLibraryType =
  | 'image'
  | 'video'
  | 'audio'
  | 'svg'
  | 'pdf'
  | 'text'
  | 'markdown'
  | 'archive'
  | 'cad'
  | 'bim'
  | 'obj'
  | 'fbx'
  | 'gltf'
  | 'blend'
  | 'gaussian'
  | 'geojson'
  | 'json'
  | 'other'

export interface FileTypeOption {
  value: FileLibraryType
  labelZh: string
  labelEn: string
}

export const FILE_TYPE_OPTIONS: FileTypeOption[] = [
  { value: 'image', labelZh: '图片', labelEn: 'Image' },
  { value: 'video', labelZh: '视频', labelEn: 'Video' },
  { value: 'audio', labelZh: '音频', labelEn: 'Audio' },
  { value: 'svg', labelZh: 'SVG', labelEn: 'SVG' },
  { value: 'pdf', labelZh: 'PDF', labelEn: 'PDF' },
  { value: 'text', labelZh: '文本', labelEn: 'Text' },
  { value: 'markdown', labelZh: 'Markdown', labelEn: 'Markdown' },
  { value: 'archive', labelZh: '压缩文件', labelEn: 'Archive' },
  { value: 'cad', labelZh: 'CAD', labelEn: 'CAD' },
  { value: 'bim', labelZh: 'BIM', labelEn: 'BIM' },
  { value: 'obj', labelZh: 'OBJ模型', labelEn: 'OBJ Model' },
  { value: 'fbx', labelZh: 'FBX', labelEn: 'FBX' },
  { value: 'gltf', labelZh: 'GLTF', labelEn: 'GLTF' },
  { value: 'blend', labelZh: 'Blender 模型', labelEn: 'Blender Model' },
  { value: 'gaussian', labelZh: '高斯模型', labelEn: 'Gaussian Model' },
  { value: 'geojson', labelZh: 'GEOJSON', labelEn: 'GEOJSON' },
  { value: 'json', labelZh: 'JSON', labelEn: 'JSON' },
  { value: 'other', labelZh: '其他', labelEn: 'Other' },
]

export function fileTypeLabel(type: string, isEn: boolean): string {
  const found = FILE_TYPE_OPTIONS.find((opt) => opt.value === type)
  if (!found) return type || (isEn ? 'Other' : '其他')
  return isEn ? found.labelEn : found.labelZh
}

const EXT_TYPE_MAP: Record<string, FileLibraryType> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  bmp: 'image',
  ico: 'image',
  tif: 'image',
  tiff: 'image',
  svg: 'svg',
  mp4: 'video',
  webm: 'video',
  mov: 'video',
  flv: 'video',
  avi: 'video',
  mkv: 'video',
  m4v: 'video',
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  flac: 'audio',
  aac: 'audio',
  m4a: 'audio',
  pdf: 'pdf',
  txt: 'text',
  log: 'text',
  csv: 'text',
  ini: 'text',
  conf: 'text',
  yaml: 'text',
  yml: 'text',
  xml: 'text',
  md: 'markdown',
  markdown: 'markdown',
  zip: 'archive',
  rar: 'archive',
  '7z': 'archive',
  tar: 'archive',
  gz: 'archive',
  bz2: 'archive',
  xz: 'archive',
  dwg: 'cad',
  dxf: 'cad',
  ifc: 'bim',
  rvt: 'bim',
  obj: 'obj',
  mtl: 'obj',
  fbx: 'fbx',
  gltf: 'gltf',
  glb: 'gltf',
  blend: 'blend',
  ply: 'gaussian',
  splat: 'gaussian',
  ksplat: 'gaussian',
  spz: 'gaussian',
  geojson: 'geojson',
  json: 'json',
}

function postfixOf(fileName: string): string {
  const idx = fileName.lastIndexOf('.')
  if (idx < 0 || idx === fileName.length - 1) return ''
  return fileName.slice(idx + 1).toLowerCase()
}

export function detectFileType(fileName: string, mimeType = ''): FileLibraryType {
  const postfix = postfixOf(fileName)
  const mapped = EXT_TYPE_MAP[postfix]
  if (mapped) return mapped

  const mime = mimeType.toLowerCase().split(';')[0]?.trim() ?? ''
  if (mime === 'image/svg+xml') return 'svg'
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime === 'application/pdf') return 'pdf'
  if (mime === 'text/markdown') return 'markdown'
  if (mime.startsWith('text/')) return 'text'
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed' || mime === 'application/gzip' || mime === 'application/x-tar') return 'archive'
  if (mime === 'model/gltf+json' || mime === 'model/gltf-binary') return 'gltf'
  if (mime === 'application/geo+json') return 'geojson'
  if (mime === 'application/json') return 'json'
  return 'other'
}

export async function detectFileTypeFromFile(file: File): Promise<FileLibraryType> {
  const detected = detectFileType(file.name, file.type)
  if (detected !== 'json') return detected
  try {
    const text = (await file.slice(0, 64 * 1024).text()).trim()
    if (!text.startsWith('{')) return detected
    const parsed = JSON.parse(text) as { type?: string }
    if (
      parsed.type === 'FeatureCollection' ||
      parsed.type === 'Feature' ||
      parsed.type === 'GeometryCollection' ||
      parsed.type === 'Point' ||
      parsed.type === 'MultiPoint' ||
      parsed.type === 'LineString' ||
      parsed.type === 'MultiLineString' ||
      parsed.type === 'Polygon' ||
      parsed.type === 'MultiPolygon'
    ) {
      return 'geojson'
    }
  } catch {
    // Ignore content sniff errors and keep extension-based detection.
  }
  return detected
}

export function postfixFromFileName(fileName: string): string {
  return postfixOf(fileName).slice(0, 32)
}

export function baseNameFromFileName(fileName: string): string {
  const idx = fileName.lastIndexOf('.')
  return idx > 0 ? fileName.slice(0, idx) : fileName
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
}

export function isPreviewableFileType(type: string): boolean {
  return ['image', 'svg', 'pdf', 'text', 'markdown'].includes(type)
}
