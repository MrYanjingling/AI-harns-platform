import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'
import type Konva from 'konva'

import type { Node2D } from '@twin-studio/schema'

import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type Pt = [number, number]
type Quad = [Pt, Pt, Pt, Pt]
type HandleInfo = { point: Pt; corner: boolean; cornerIndex?: number; edgeIndex?: number }

const HANDLE_COLOR = '#468cff'
const DEFAULT_PERSPECTIVE_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2397d8ff' stop-opacity='.95'/%3E%3Cstop offset='1' stop-color='%233d9cff' stop-opacity='.75'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='4.5' y='5.5' width='21' height='15' fill='url(%23g)'/%3E%3Crect x='2.5' y='3.5' width='25' height='19' fill='none' stroke='%2388c8ff' stroke-width='1'/%3E%3Crect x='11.5' y='23' width='7' height='3' fill='%2397d8ff'/%3E%3Crect x='6.5' y='26.5' width='17' height='2' fill='%2397d8ff'/%3E%3C/svg%3E"

function usePerspectiveImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim() || DEFAULT_PERSPECTIVE_IMAGE
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => { if (alive) setImg(el) }
    el.onerror = () => { if (alive) setImg(null) }
    el.src = raw
    return () => { alive = false }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function defaultQuad(w: number, h: number): Quad {
  return [[0, 0], [w, 0], [w, h], [0, h]]
}

function normalizePoints(raw: Node2D['points'], w: number, h: number): Quad {
  if (raw && raw.length === 4 && raw.every((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
    return [
      [raw[0]![0]!, raw[0]![1]!],
      [raw[1]![0]!, raw[1]![1]!],
      [raw[2]![0]!, raw[2]![1]!],
      [raw[3]![0]!, raw[3]![1]!],
    ]
  }
  return defaultQuad(w, h)
}

function buildHandles(quad: Quad): HandleInfo[] {
  const handles: HandleInfo[] = []
  for (let i = 0; i < 4; i += 1) {
    const a = quad[i]!
    const b = quad[(i + 1) % 4]!
    handles.push({ point: a, corner: true, cornerIndex: i })
    handles.push({ point: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], corner: false, edgeIndex: i })
  }
  return handles
}

function solveHomography(quad: Quad): number[] | null {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad
  const uv: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const xy: Array<[number, number]> = [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]
  const matrix: number[][] = []
  for (let i = 0; i < 4; i += 1) {
    const [u, v] = uv[i]!
    const [x, y] = xy[i]!
    matrix.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x])
    matrix.push([0, 0, 0, u, v, 1, -u * y, -v * y, y])
  }
  for (let col = 0; col < 8; col += 1) {
    let pivot = col
    for (let row = col + 1; row < 8; row += 1) {
      if (Math.abs(matrix[row]![col]!) > Math.abs(matrix[pivot]![col]!)) pivot = row
    }
    if (Math.abs(matrix[pivot]![col]!) < 1e-9) return null
    if (pivot !== col) {
      const temp = matrix[col]!
      matrix[col] = matrix[pivot]!
      matrix[pivot] = temp
    }
    const div = matrix[col]![col]!
    for (let j = col; j <= 8; j += 1) matrix[col]![j] = matrix[col]![j]! / div
    for (let row = 0; row < 8; row += 1) {
      if (row === col) continue
      const factor = matrix[row]![col]!
      if (Math.abs(factor) < 1e-12) continue
      for (let j = col; j <= 8; j += 1) matrix[row]![j] = matrix[row]![j]! - factor * matrix[col]![j]!
    }
  }
  return matrix.map((row) => row[8]!)
}

type WarpGLState = {
  canvas: HTMLCanvasElement
  gl: WebGLRenderingContext
  program: WebGLProgram
  buffer: WebGLBuffer
  texture: WebGLTexture
  uH: WebGLUniformLocation | null
  uSize: WebGLUniformLocation | null
  uTex: WebGLUniformLocation | null
  aUv: number
} | null

let warpGLState: WarpGLState | undefined

function getWarpGL(): WarpGLState {
  if (warpGLState !== undefined) return warpGLState
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true })
    if (!gl) {
      warpGLState = null
      return null
    }
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null
      return shader
    }
    const vs = compile(gl.VERTEX_SHADER, `
      attribute vec2 a_uv;
      uniform float u_h[8];
      uniform vec2 u_size;
      varying vec2 v_uv;
      void main() {
        float u = a_uv.x;
        float v = a_uv.y;
        float denom = u_h[6] * u + u_h[7] * v + 1.0;
        float px = (u_h[0] * u + u_h[1] * v + u_h[2]) / denom;
        float py = (u_h[3] * u + u_h[4] * v + u_h[5]) / denom;
        float clipX = px / u_size.x * 2.0 - 1.0;
        float clipY = 1.0 - py / u_size.y * 2.0;
        gl_Position = vec4(clipX * denom, clipY * denom, 0.0, denom);
        v_uv = a_uv;
      }
    `)
    const fs = compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D u_tex;
      varying vec2 v_uv;
      void main() {
        gl_FragColor = texture2D(u_tex, vec2(v_uv.x, 1.0 - v_uv.y));
      }
    `)
    if (!vs || !fs) {
      warpGLState = null
      return null
    }
    const program = gl.createProgram()!
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      warpGLState = null
      return null
    }
    const buffer = gl.createBuffer()!
    const texture = gl.createTexture()!
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      0, 0, 1, 0, 0, 1,
      1, 0, 1, 1, 0, 1,
    ]), gl.STATIC_DRAW)
    warpGLState = {
      canvas,
      gl,
      program,
      buffer,
      texture,
      uH: gl.getUniformLocation(program, 'u_h'),
      uSize: gl.getUniformLocation(program, 'u_size'),
      uTex: gl.getUniformLocation(program, 'u_tex'),
      aUv: gl.getAttribLocation(program, 'a_uv'),
    }
    return warpGLState
  } catch {
    warpGLState = null
    return null
  }
}

function drawWarpedCanvas2D(ctx: CanvasRenderingContext2D, img: HTMLImageElement, quad: Quad) {
  const iw = img.naturalWidth
  const ih = img.naturalHeight
  const n = 24
  const bilinear = (u: number, v: number): Pt => {
    const [tl, tr, br, bl] = quad
    const topX = tl[0] + (tr[0] - tl[0]) * u
    const topY = tl[1] + (tr[1] - tl[1]) * u
    const botX = bl[0] + (br[0] - bl[0]) * u
    const botY = bl[1] + (br[1] - bl[1]) * u
    return [topX + (botX - topX) * v, topY + (botY - topY) * v]
  }
  const affine = (s: [Pt, Pt, Pt], d: [Pt, Pt, Pt]): [number, number, number, number, number, number] => {
    const [[x0, y0], [x1, y1], [x2, y2]] = s
    const [[u0, v0], [u1, v1], [u2, v2]] = d
    const denom = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1)
    if (Math.abs(denom) < 1e-6) return [1, 0, 0, 1, 0, 0]
    const a = (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / denom
    const c = (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / denom
    const e = (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / denom
    const b = (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / denom
    const d2 = (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / denom
    const f = (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / denom
    return [a, b, c, d2, e, f]
  }
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(quad[0]![0], quad[0]![1])
  ctx.lineTo(quad[1]![0], quad[1]![1])
  ctx.lineTo(quad[2]![0], quad[2]![1])
  ctx.lineTo(quad[3]![0], quad[3]![1])
  ctx.closePath()
  ctx.clip()
  for (let iy = 0; iy < n; iy += 1) {
    for (let ix = 0; ix < n; ix += 1) {
      const u0 = ix / n
      const u1 = (ix + 1) / n
      const v0 = iy / n
      const v1 = (iy + 1) / n
      const p00 = bilinear(u0, v0)
      const p10 = bilinear(u1, v0)
      const p01 = bilinear(u0, v1)
      const p11 = bilinear(u1, v1)
      const s00: Pt = [u0 * iw, v0 * ih]
      const s10: Pt = [u1 * iw, v0 * ih]
      const s01: Pt = [u0 * iw, v1 * ih]
      const s11: Pt = [u1 * iw, v1 * ih]
      for (const tri of [
        { s: [s00, s10, s01] as [Pt, Pt, Pt], d: [p00, p10, p01] as [Pt, Pt, Pt] },
        { s: [s10, s11, s01] as [Pt, Pt, Pt], d: [p10, p11, p01] as [Pt, Pt, Pt] },
      ]) {
        const m = affine(tri.s, tri.d)
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(tri.d[0]![0], tri.d[0]![1])
        ctx.lineTo(tri.d[1]![0], tri.d[1]![1])
        ctx.lineTo(tri.d[2]![0], tri.d[2]![1])
        ctx.closePath()
        ctx.clip()
        ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5])
        ctx.drawImage(img, 0, 0)
        ctx.restore()
      }
    }
  }
  ctx.restore()
}

function renderWarpCanvas(img: HTMLImageElement, quad: Quad, w: number, h: number): HTMLCanvasElement | null {
  const outW = Math.max(1, Math.ceil(w))
  const outH = Math.max(1, Math.ceil(h))
  const homography = solveHomography(quad)
  const state = getWarpGL()
  if (state && homography) {
    try {
      const { canvas, gl, program, buffer, texture, uH, uSize, uTex, aUv } = state
      if (canvas.width !== outW || canvas.height !== outH) {
        canvas.width = outW
        canvas.height = outH
      }
      gl.viewport(0, 0, outW, outH)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.disable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform1i(uTex, 0)
      gl.uniform2f(uSize, outW, outH)
      gl.uniform1fv(uH, new Float32Array(homography))
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(aUv)
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      const out = document.createElement('canvas')
      out.width = outW
      out.height = outH
      const ctx = out.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(canvas, 0, 0)
      return out
    } catch {
      // fall through to canvas 2d approximation
    }
  }
  try {
    const out = document.createElement('canvas')
    out.width = outW
    out.height = outH
    const ctx = out.getContext('2d')
    if (!ctx) return null
    drawWarpedCanvas2D(ctx, img, quad)
    return out
  } catch {
    return null
  }
}

function useWarpedCanvas(img: HTMLImageElement | null, quad: Quad, w: number, h: number) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)
  const key = `${quad.map((p) => p.join(',')).join(';')}|${w}|${h}`
  useEffect(() => {
    if (!img || w <= 0 || h <= 0) {
      setCanvas(null)
      return
    }
    const next = renderWarpCanvas(img, quad, w, h)
    setCanvas(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, key])
  return canvas
}

function PerspectiveBoxCanvas({
  node,
  w,
  h,
  mode,
  canvasScale = 1,
  commonProps,
  updateNode,
}: WidgetCanvasContext) {
  const wc = node.widgetConfig ?? {}
  const editEnable = wc.editEnable !== false
  const pointSize = Math.max(4, Number(wc.editPointSize ?? 12)) / Math.max(0.1, canvasScale || 1)
  const [points, setPoints] = useState<Quad>(() => normalizePoints(node.points, w, h))
  const [hoverHandle, setHoverHandle] = useState<number | null>(null)
  const [dragHandle, setDragHandle] = useState<number | null>(null)
  const pointsRef = useRef(points)
  pointsRef.current = points
  const sizeRef = useRef({ w, h })
  const skipResizeRef = useRef(false)
  const localRef = useRef<Konva.Group | null>(null)
  const pointsKey = node.points ? JSON.stringify(node.points) : ''
  const img = usePerspectiveImage(node.imageUrl)
  const warped = useWarpedCanvas(img, points, w, h)

  useEffect(() => {
    setPoints(normalizePoints(node.points, w, h))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointsKey])

  useEffect(() => {
    const prev = sizeRef.current
    if (prev.w !== w || prev.h !== h) {
      if (skipResizeRef.current) {
        skipResizeRef.current = false
        sizeRef.current = { w, h }
        return
      }
      const raw = node.points
      if (raw && raw.length === 4 && raw.every((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
        const sx = prev.w > 0 ? w / prev.w : 1
        const sy = prev.h > 0 ? h / prev.h : 1
        const scaled = raw.map((p) => [Number(p[0]) * sx, Number(p[1]) * sy] as Pt) as Quad
        setPoints(scaled)
        updateNode?.({ points: scaled })
      } else {
        setPoints(defaultQuad(w, h))
      }
      sizeRef.current = { w, h }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h])

  const commitPoints = useCallback((nextPoints: Quad) => {
    const bounds = nextPoints.reduce(
      (acc, p) => ({ minX: Math.min(acc.minX, p[0]), minY: Math.min(acc.minY, p[1]), maxX: Math.max(acc.maxX, p[0]), maxY: Math.max(acc.maxY, p[1]) }),
      { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
    )
    const bw = Math.max(1, bounds.maxX - bounds.minX)
    const bh = Math.max(1, bounds.maxY - bounds.minY)
    const normalized = nextPoints.map(([x, y]) => [x - bounds.minX, y - bounds.minY] as Pt) as Quad
    const scaleX = node.scaleX ?? 1
    const scaleY = node.scaleY ?? 1
    const rotation = ((node.rotation ?? 0) * Math.PI) / 180
    const dx = bounds.minX * scaleX
    const dy = bounds.minY * scaleY
    const offsetX = dx * Math.cos(rotation) - dy * Math.sin(rotation)
    const offsetY = dx * Math.sin(rotation) + dy * Math.cos(rotation)
    const changedSize = Math.abs(bw - w) > 0.01 || Math.abs(bh - h) > 0.01 || Math.abs(bounds.minX) > 0.01 || Math.abs(bounds.minY) > 0.01
    if (changedSize) skipResizeRef.current = true
    updateNode?.({
      points: normalized,
      ...(changedSize
        ? { x: node.x + offsetX, y: node.y + offsetY, width: Math.max(24, Math.round(bw)), height: Math.max(24, Math.round(bh)) }
        : {}),
    })
    pointsRef.current = normalized
    setPoints(normalized)
  }, [node, updateNode, w, h])

  const getLocalPointer = (): Pt | null => {
    const local = localRef.current
    if (!local) return null
    const stage = local.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer) return null
    const inv = local.getAbsoluteTransform().copy().invert()
    const p = inv.point(pointer)
    return [p.x, p.y]
  }

  const beginHandleDrag = (event: { cancelBubble?: boolean }, handleIndex: number) => {
    if (mode !== 'edit' || !editEnable) return
    event.cancelBubble = true
    const startLocal = getLocalPointer()
    if (!startLocal) return
    const original = pointsRef.current.map((p) => [p[0], p[1]] as Pt) as Quad
    setDragHandle(handleIndex)
    const applyDrag = (ev: MouseEvent) => {
      const current = getLocalPointer()
      if (!current) return
      let dx = current[0] - startLocal[0]
      let dy = current[1] - startLocal[1]
      const shift = ev.shiftKey
      const alt = ev.altKey
      const u: Quad = original.map((p) => [p[0], p[1]] as Pt) as Quad
      if (handleIndex % 2 === 0) {
        const n = handleIndex / 2
        const a = 1 ^ n
        const l = 3 - n
        const o = (n + 2) % 4
        if (shift && alt) {
          if (Math.abs(dx) >= Math.abs(dy)) {
            dy = 0
            u[n]![0] += dx
            const midX = (original[n]![0] + original[a]![0]) / 2
            u[a]![0] = 2 * midX - u[n]![0]
          } else {
            dx = 0
            u[n]![1] += dy
            const midY = (original[n]![1] + original[l]![1]) / 2
            u[l]![1] = 2 * midY - u[n]![1]
          }
        } else if (alt) {
          u[n]![0] += dx
          u[n]![1] += dy
          const cx = (original[0]![0] + original[1]![0] + original[2]![0] + original[3]![0]) / 4
          const cy = (original[0]![1] + original[1]![1] + original[2]![1] + original[3]![1]) / 4
          u[o]![0] = 2 * cx - u[n]![0]
          u[o]![1] = 2 * cy - u[n]![1]
        } else if (shift) {
          if (Math.abs(dx) >= Math.abs(dy)) u[n]![0] += dx
          else u[n]![1] += dy
        } else {
          u[n]![0] += dx
          u[n]![1] += dy
        }
      } else {
        const a = (handleIndex - 1) / 2
        const t = (a + 1) % 4
        if (shift) {
          if (Math.abs(dx) >= Math.abs(dy)) dy = 0
          else dx = 0
        }
        u[a]![0] += dx
        u[a]![1] += dy
        u[t]![0] += dx
        u[t]![1] += dy
        if (alt) {
          const n = (a + 2) % 4
          const l = (t + 2) % 4
          u[n]![0] -= dx
          u[n]![1] -= dy
          u[l]![0] -= dx
          u[l]![1] -= dy
        }
      }
      pointsRef.current = u
      setPoints(u)
    }
    const finish = () => {
      window.removeEventListener('mousemove', applyDrag)
      window.removeEventListener('mouseup', finish)
      setDragHandle(null)
      commitPoints(pointsRef.current)
    }
    window.addEventListener('mousemove', applyDrag)
    window.addEventListener('mouseup', finish)
  }

  const handles = useMemo(() => buildHandles(points), [points])

  return (
    <Group {...commonProps}>
      <Rect x={0} y={0} width={Math.max(1, w)} height={Math.max(1, h)} fill="rgba(0,0,0,0.001)" listening perfectDrawEnabled={false} />
      <Group ref={localRef}>
        {warped ? (
          <Shape
            listening={false}
            sceneFunc={(ctx) => {
              const raw = (ctx as unknown as { _context: CanvasRenderingContext2D })._context
              raw.drawImage(warped, 0, 0, w, h)
            }}
          />
        ) : null}
        {editEnable && mode === 'edit'
          ? handles.map((handle, idx) => {
              const active = hoverHandle === idx || dragHandle === idx
              return (
                <Rect
                  key={idx}
                  x={handle.point[0] - pointSize / 2}
                  y={handle.point[1] - pointSize / 2}
                  width={pointSize}
                  height={pointSize}
                  fill={active ? HANDLE_COLOR : '#ffffff'}
                  stroke={HANDLE_COLOR}
                  strokeWidth={1 / Math.max(0.1, canvasScale || 1)}
                  listening={mode === 'edit'}
                  onMouseEnter={(e) => {
                    setHoverHandle(idx)
                    if (mode === 'edit') {
                      const stage = e.target.getStage()
                      if (stage) stage.container().style.cursor = 'move'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (hoverHandle === idx) setHoverHandle(null)
                    if (mode === 'edit') {
                      const stage = e.target.getStage()
                      if (stage) stage.container().style.cursor = 'default'
                    }
                  }}
                  onMouseDown={(e) => beginHandleDrag(e, idx)}
                />
              )
            })
          : null}
      </Group>
    </Group>
  )
}

export const perspectiveBoxWidget: WidgetDefinition = {
  type: 'perspective-box',
  label: '透视变形',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 100, height: 100 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <polygon
        points="6.5,5.5 21.5,5.5 25,22.5 3,22.5"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <line x1="14" y1="5.5" x2="14" y2="22.5" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <line x1="4.8" y1="14" x2="23.2" y2="14" stroke="currentColor" strokeWidth="1" opacity="0.55" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <PerspectiveBoxCanvas {...ctx} />,
}
