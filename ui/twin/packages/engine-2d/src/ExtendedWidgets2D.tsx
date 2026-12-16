import type { Node2D } from '@twin-studio/schema'
import { Arc, Circle, Ellipse, Group, Image as KonvaImage, Line, Rect, Star, Text } from 'react-konva'

const animImageCache = new Map<string, HTMLImageElement>()

export function getCachedHtmlImage(src?: string): HTMLImageElement | null {
  if (!src) return null
  let img = animImageCache.get(src)
  if (!img && typeof window !== 'undefined') {
    img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.src = src
    animImageCache.set(src, img)
  }
  if (img && img.complete && img.naturalWidth > 0) return img
  return null
}

function applyAnimEasing(t: number, easing?: string): number {
  const x = Math.max(0, Math.min(1, t))
  if (easing === 'easeInOut') return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
  if (easing === 'easeOut') return 1 - (1 - x) * (1 - x)
  if (easing === 'bounce') {
    if (x < 1 / 2.75) return 7.5625 * x * x
    if (x < 2 / 2.75) {
      const u = x - 1.5 / 2.75
      return 7.5625 * u * u + 0.75
    }
    if (x < 2.5 / 2.75) {
      const u = x - 2.25 / 2.75
      return 7.5625 * u * u + 0.9375
    }
    const u = x - 2.625 / 2.75
    return 7.5625 * u * u + 0.984375
  }
  return x
}

function computeFitRect(imgW: number, imgH: number, boxW: number, boxH: number, fit?: string) {
  if (fit === 'fill' || imgW <= 0 || imgH <= 0) {
    return { x: 0, y: 0, width: boxW, height: boxH }
  }
  const scale = fit === 'cover' ? Math.max(boxW / imgW, boxH / imgH) : Math.min(boxW / imgW, boxH / imgH)
  const dw = imgW * scale
  const dh = imgH * scale
  return { x: (boxW - dw) / 2, y: (boxH - dh) / 2, width: dw, height: dh }
}

function samplePathPoint(
  shape: string,
  t: number,
  w: number,
  h: number,
  pad: number,
): { x: number; y: number } {
  const rx = Math.max(12, w / 2 - pad)
  const ry = Math.max(12, h / 2 - pad)
  if (shape === 'circle') {
    const rad = t * Math.PI * 2
    return { x: w / 2 + Math.cos(rad) * rx, y: h / 2 + Math.sin(rad) * ry }
  }
  if (shape === 'figure8') {
    const rad = t * Math.PI * 2
    return { x: w / 2 + Math.sin(rad) * rx, y: h / 2 + Math.sin(rad * 2) * ry * 0.85 }
  }
  if (shape === 'rect') {
    const rw = Math.max(12, w - pad * 2)
    const rh = Math.max(12, h - pad * 2)
    const perim = (rw + rh) * 2
    const dist = ((t % 1) + 1) % 1 * perim
    if (dist <= rw) return { x: pad + dist, y: pad }
    if (dist <= rw + rh) return { x: pad + rw, y: pad + (dist - rw) }
    if (dist <= rw * 2 + rh) return { x: pad + rw - (dist - rw - rh), y: pad + rh }
    return { x: pad, y: pad + rh - (dist - rw * 2 - rh) }
  }
  if (shape === 'line') {
    return { x: pad + t * (w - pad * 2), y: h / 2 }
  }
  return { x: pad + t * (w - pad * 2), y: h / 2 + Math.sin(t * Math.PI * 2) * (h * 0.26) }
}

export interface ExtendedWidgetContext {
  node: Node2D
  w: number
  h: number
  dashOffset: number
  commonProps: Record<string, unknown>
  onToggleSwitch?: () => void
}

/**
 * 渲染扩展的 2D 功能组件、数据组件、动画组件与表单组件。
 * 未匹配到扩展类型时返回 null，交回 Viewport2D 既有渲染分支。
 */
export function renderExtendedWidget2D({
  node,
  w,
  h,
  dashOffset,
  commonProps,
  onToggleSwitch,
}: ExtendedWidgetContext) {
  const speed = node.animSpeed ?? 1
  const phase = ((dashOffset * speed) % 40) / 40

  // ── 动画组件 (13 类 + Viewport2D 中 border-flow = 14 类) ──
  if (node.type === 'anim-gif' || node.type === 'anim-frames' || node.type === 'anim-sprite') {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const intervalScale = 100 / Math.max(16, wc.frameInterval ?? 100)
    const rawPhase = isPlaying ? ((dashOffset * speed * intervalScale) % 40) / 40 : 0
    const effectivePhase = wc.nextLoopReverse
      ? rawPhase < 0.5
        ? rawPhase * 2
        : (1 - rawPhase) * 2
      : wc.spriteReverse
        ? 1 - rawPhase
        : rawPhase
    const tag = node.type === 'anim-gif' ? 'GIF' : node.type === 'anim-frames' ? '序列帧' : '雪碧图'
    const cols = Math.max(1, Math.min(16, wc.spriteHNum ?? 4))
    const rows = Math.max(1, Math.min(16, wc.spriteVNum ?? 4))
    const frameList = node.type === 'anim-frames' ? (wc.frameImages ?? []) : []
    if (frameList.length > 0) {
      for (const src of frameList) getCachedHtmlImage(src)
    }
    const maxSpriteFrames = cols * rows
    const totalFrames =
      node.type === 'anim-sprite'
        ? Math.max(1, Math.min(maxSpriteFrames, wc.frameCount ?? maxSpriteFrames))
        : frameList.length > 0
          ? frameList.length
          : Math.max(2, wc.frameCount ?? 12)
    const frameIdx = Math.min(totalFrames - 1, Math.floor(effectivePhase * totalFrames))
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const accent = node.stroke || '#38bdf8'

    const resolvedSrc =
      node.type === 'anim-frames'
        ? frameList.length > 0
          ? frameList[frameIdx]
          : node.mediaUrl && node.mediaUrl.includes('{i}')
            ? node.mediaUrl.replace(/\{i\}/g, String(frameIdx + 1))
            : node.imageUrl || node.mediaUrl
        : node.imageUrl || node.mediaUrl
    const loadedImg = getCachedHtmlImage(resolvedSrc)

    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        <Rect width={w} height={h} cornerRadius={radius} fill={node.fill || '#0f172a'} stroke={node.stroke || '#334155'} strokeWidth={sw} dash={borderDash} />
        {node.type === 'anim-sprite' && loadedImg ? (() => {
          const cellW = loadedImg.naturalWidth / cols
          const cellH = loadedImg.naturalHeight / rows
          const cCol = frameIdx % cols
          const cRow = Math.floor(frameIdx / cols)
          const fit = computeFitRect(cellW, cellH, w, h, wc.objectFit ?? 'contain')
          return (
            <KonvaImage
              image={loadedImg}
              x={fit.x}
              y={fit.y}
              width={fit.width}
              height={fit.height}
              crop={{ x: cCol * cellW, y: cRow * cellH, width: cellW, height: cellH }}
            />
          )
        })() : loadedImg ? (() => {
          const fit = computeFitRect(loadedImg.naturalWidth, loadedImg.naturalHeight, w, h, wc.objectFit ?? 'contain')
          return <KonvaImage image={loadedImg} x={fit.x} y={fit.y} width={fit.width} height={fit.height} />
        })() : node.type === 'anim-sprite' ? (
          <>
            <Text x={10} y={7} text={`${tag} · 帧 ${frameIdx + 1}/${totalFrames} (${cols}×${rows})`} fill={accent} fontSize={11} fontStyle="bold" />
            {Array.from({ length: Math.min(64, maxSpriteFrames) }).map((_, idx) => {
              const col = idx % cols
              const row = Math.floor(idx / cols)
              const cw = (w - 20 - (cols - 1) * 4) / cols
              const ch = (h - 32 - (rows - 1) * 4) / rows
              const isActive = idx === frameIdx
              return (
                <Rect
                  key={idx}
                  x={10 + col * (cw + 4)}
                  y={25 + row * (ch + 4)}
                  width={Math.max(4, cw)}
                  height={Math.max(4, ch)}
                  cornerRadius={3}
                  fill={isActive ? 'rgba(56,189,248,0.45)' : idx < totalFrames ? '#1e293b' : '#0b1220'}
                  stroke={isActive ? accent : '#334155'}
                  strokeWidth={isActive ? 1.5 : 1}
                />
              )
            })}
          </>
        ) : node.type === 'anim-frames' ? (
          <>
            <Text x={10} y={7} text={`${tag} · #${frameIdx + 1}/${totalFrames} · ${wc.frameInterval ?? 100}ms`} fill={accent} fontSize={11} fontStyle="bold" />
            <Group x={w / 2} y={h / 2 - 2} rotation={(frameIdx / totalFrames) * 360}>
              {[0, 1, 2, 3, 4, 5].map((b) => (
                <Arc
                  key={b}
                  innerRadius={Math.min(w, h) * 0.08}
                  outerRadius={Math.min(w, h) * 0.24}
                  angle={34}
                  rotation={b * 60}
                  fill={b % 2 === 0 ? accent : '#64748b'}
                  opacity={b % 2 === 0 ? 0.9 : 0.45}
                />
              ))}
              <Circle radius={Math.max(4, Math.min(w, h) * 0.06)} fill="#e2e8f0" />
            </Group>
            <Rect x={10} y={h - 14} width={Math.max(12, w - 20)} height={4} cornerRadius={2} fill="#1e293b" />
            <Rect
              x={10}
              y={h - 14}
              width={Math.max(6, ((frameIdx + 1) / totalFrames) * (w - 20))}
              height={4}
              cornerRadius={2}
              fill={accent}
            />
          </>
        ) : (
          <>
            <Text x={10} y={7} text={`${tag} · ${isPlaying ? '播放中' : '已暂停'} · ${speed.toFixed(1)}x`} fill={accent} fontSize={11} fontStyle="bold" />
            <Group x={w / 2} y={h / 2 + 6}>
              <Circle radius={Math.min(w, h) * 0.22} stroke="#334155" strokeWidth={4} />
              <Arc
                innerRadius={Math.min(w, h) * 0.18}
                outerRadius={Math.min(w, h) * 0.25}
                angle={120}
                rotation={effectivePhase * 360}
                fill={accent}
              />
              <Text x={-16} y={-6} width={32} align="center" text="GIF" fill="#e2e8f0" fontSize={10} fontStyle="bold" />
            </Group>
          </>
        )}
      </Group>
    )
  }

  if (node.type === 'anim-common') {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const rawP = isPlaying ? phase : 0
    const pingPongP = wc.nextLoopReverse ? (rawP < 0.5 ? rawP * 2 : (1 - rawP) * 2) : rawP
    const p = applyAnimEasing(pingPongP, wc.animEasing)

    if (wc.animMode === 'target') {
      const propLabels: Record<string, string> = {
        rotation: '旋转角度',
        opacity: '不透明度',
        scale: '缩放比例',
        x: 'X 轴位移',
        y: 'Y 轴位移',
        fill: '填充染色',
        stroke: '描边染色',
        value: '绑定数值',
      }
      const propKey = wc.animProperty ?? 'rotation'
      const propLabel = propLabels[propKey] ?? propKey
      const hasTarget = Boolean(wc.animTargetNodeId)
      const accent = hasTarget ? '#38bdf8' : '#f59e0b'
      return (
        <Group {...commonProps}>
          <Rect
            width={w}
            height={h}
            cornerRadius={node.cornerRadius ?? 8}
            fill="rgba(15,23,42,0.86)"
            stroke={accent}
            strokeWidth={1.4}
            dash={[5, 3]}
          />
          <Text
            x={10}
            y={8}
            width={Math.max(12, w - 20)}
            text={`通用动画 · ${propLabel}`}
            fill={accent}
            fontSize={11}
            fontStyle="bold"
            ellipsis
          />
          <Text
            x={10}
            y={26}
            width={Math.max(12, w - 20)}
            text={hasTarget ? `${isPlaying ? '驱动中' : '已暂停'} · ${wc.animDurationMs ?? 1500}ms` : '请在右侧选择目标节点'}
            fill="#94a3b8"
            fontSize={10}
            ellipsis
          />
          <Rect x={10} y={Math.max(44, h - 16)} width={Math.max(12, w - 20)} height={5} cornerRadius={3} fill="#1e293b" />
          <Rect
            x={10}
            y={Math.max(44, h - 16)}
            width={Math.max(4, (w - 20) * p)}
            height={5}
            cornerRadius={3}
            fill={accent}
          />
        </Group>
      )
    }

    const preset = wc.animPreset ?? 'spin'
    const intervalScale = 60 / Math.max(16, wc.frameInterval ?? 60)
    const steppedRawP = isPlaying ? ((dashOffset * speed * intervalScale) % 40) / 40 : 0
    const steppedPingPong = wc.nextLoopReverse
      ? steppedRawP < 0.5
        ? steppedRawP * 2
        : (1 - steppedRawP) * 2
      : steppedRawP
    const sp = applyAnimEasing(steppedPingPong, wc.animEasing)
    const amp = wc.animAmplitude ?? 1
    const mainCol = node.stroke || '#38bdf8'
    const cx = w / 2
    const cy = h / 2
    const pad = wc.inputPadding ?? 8
    const baseR = Math.max(6, Math.min(w, h) / 2 - pad)
    const glowBlur = pad >= 6 ? 6 : 0
    const sw = node.strokeWidth ?? 0
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    let ox = 0
    let oy = 0
    let scaleVal = 1
    let rotDeg = 0
    let alphaVal = 0.96
    if (preset === 'spin') rotDeg = sp * 360
    else if (preset === 'pulse') scaleVal = Math.max(0.25, 1 + 0.24 * amp * Math.sin(sp * Math.PI * 2))
    else if (preset === 'heartbeat') {
      const beat = sp < 0.2 ? Math.sin((sp / 0.2) * Math.PI) : sp < 0.45 ? Math.sin(((sp - 0.2) / 0.25) * Math.PI) * 0.7 : 0
      scaleVal = 1 + 0.28 * amp * beat
    } else if (preset === 'bounce') oy = -Math.abs(Math.sin(sp * Math.PI * 2)) * (h * 0.18) * amp
    else if (preset === 'shake') ox = Math.sin(sp * Math.PI * 8) * 6 * amp
    else if (preset === 'swing') rotDeg = Math.sin(sp * Math.PI * 2) * 22 * amp
    else if (preset === 'float') oy = Math.sin(sp * Math.PI * 2) * (h * 0.14) * amp
    else if (preset === 'fade') alphaVal = Math.max(0.1, 1 - 0.75 * amp * (0.5 - 0.5 * Math.cos(sp * Math.PI * 2)))

    const carrierImg = getCachedHtmlImage(node.imageUrl)
    const shapeKind = wc.animShape ?? 'star'
    const hasCustomFill = Boolean(node.fill && node.fill !== '#1e293b' && node.fill !== '#0f172a')

    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        {hasCustomFill || sw > 0 ? (
          <Rect
            width={w}
            height={h}
            cornerRadius={node.cornerRadius ?? 8}
            fill={hasCustomFill ? node.fill : 'transparent'}
            stroke={sw > 0 ? (node.stroke || '#334155') : undefined}
            strokeWidth={sw}
            dash={borderDash}
          />
        ) : (
          <Rect width={w} height={h} fill="rgba(0,0,0,0.001)" />
        )}
        <Group x={cx + ox} y={cy + oy} scaleX={scaleVal} scaleY={scaleVal} rotation={rotDeg} opacity={alphaVal} listening={false}>
          {carrierImg ? (
            <KonvaImage image={carrierImg} x={-baseR} y={-baseR} width={baseR * 2} height={baseR * 2} />
          ) : shapeKind === 'star' ? (
            <Star
              numPoints={5}
              innerRadius={baseR * 0.44}
              outerRadius={baseR}
              fill={mainCol}
              shadowColor={mainCol}
              shadowBlur={glowBlur}
            />
          ) : shapeKind === 'fan' ? (
            <>
              {[0, 120, 240].map((deg) => (
                <Arc
                  key={deg}
                  innerRadius={baseR * 0.18}
                  outerRadius={baseR}
                  angle={58}
                  rotation={deg}
                  fill={mainCol}
                  opacity={0.9}
                />
              ))}
              <Circle radius={baseR * 0.24} fill="#e2e8f0" stroke={mainCol} strokeWidth={2} />
            </>
          ) : shapeKind === 'gear' ? (
            <>
              <Star
                numPoints={8}
                innerRadius={baseR * 0.72}
                outerRadius={baseR}
                fill={mainCol}
                opacity={0.9}
              />
              <Circle radius={baseR * 0.36} fill="#0f172a" stroke={mainCol} strokeWidth={2} />
            </>
          ) : shapeKind === 'circle' ? (
            <>
              <Circle radius={baseR} fill={mainCol} opacity={0.22} stroke={mainCol} strokeWidth={2} />
              <Circle radius={baseR * 0.45} fill={mainCol} shadowColor={mainCol} shadowBlur={10} />
            </>
          ) : shapeKind === 'ring' ? (
            <>
              <Circle radius={baseR} stroke={mainCol} strokeWidth={2.5} dash={[10, 6]} />
              <Arc innerRadius={baseR * 0.55} outerRadius={baseR * 0.75} angle={210} fill={mainCol} opacity={0.85} />
            </>
          ) : shapeKind === 'arrow' ? (
            <Line
              points={[-baseR, -baseR * 0.35, baseR * 0.1, -baseR * 0.35, baseR * 0.1, -baseR * 0.75, baseR, 0, baseR * 0.1, baseR * 0.75, baseR * 0.1, baseR * 0.35, -baseR, baseR * 0.35]}
              closed
              fill={mainCol}
              opacity={0.85}
              shadowColor={mainCol}
              shadowBlur={8}
            />
          ) : (
            <>
              <Rect x={-baseR} y={-baseR} width={baseR * 2} height={baseR * 2} cornerRadius={6} fill={mainCol} opacity={0.28} stroke={mainCol} strokeWidth={2} />
              <Circle radius={baseR * 0.36} fill={mainCol} />
            </>
          )}
          {node.text ? (
            <Text x={-baseR * 1.4} y={baseR + 4} width={baseR * 2.8} align="center" text={node.text} fill={node.textColor || '#e2e8f0'} fontSize={node.fontSize ?? 11} />
          ) : null}
        </Group>
      </Group>
    )
  }

  if (node.type === 'anim-path') {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const rawP = isPlaying ? phase : 0
    const baseDir = wc.nextLoopReverse ? (rawP < 0.5 ? rawP * 2 : (1 - rawP) * 2) : rawP
    const baseT = wc.direction === 'ccw' ? 1 - baseDir : baseDir
    const shape = wc.pathShape ?? 'wave'
    const pCol = wc.particleColor ?? '#38bdf8'
    const gCol = wc.glowColor ?? '#818cf8'
    const dotR = Math.max(3, (wc.particleSize ?? 10) / 2)
    const count = Math.max(1, Math.min(8, wc.particleCount ?? 2))
    const showTrack = wc.showTrack !== false
    const trackCol = node.stroke || '#334155'
    const pad = 16
    const rx = Math.max(12, w / 2 - pad)
    const ry = Math.max(12, h / 2 - pad)

    const fig8Points: number[] = []
    if (shape === 'figure8') {
      for (let s = 0; s <= 48; s++) {
        const pt = samplePathPoint('figure8', s / 48, w, h, pad)
        fig8Points.push(pt.x, pt.y)
      }
    }

    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={node.fill || '#0f172a'} stroke="#334155" strokeWidth={1} dash={[4, 4]} />
        {showTrack ? (
          shape === 'circle' ? (
            <Ellipse x={w / 2} y={h / 2} radiusX={rx} radiusY={ry} stroke={trackCol} strokeWidth={1.8} dash={[6, 4]} />
          ) : shape === 'figure8' ? (
            <Line points={fig8Points} stroke={trackCol} strokeWidth={1.8} dash={[6, 4]} closed />
          ) : shape === 'rect' ? (
            <Rect x={pad} y={pad} width={Math.max(12, w - pad * 2)} height={Math.max(12, h - pad * 2)} cornerRadius={4} stroke={trackCol} strokeWidth={1.8} dash={[6, 4]} />
          ) : shape === 'line' ? (
            <Line points={[pad, h / 2, w - pad, h / 2]} stroke={trackCol} strokeWidth={1.8} dash={[6, 4]} />
          ) : (
            <Line
              points={[pad, h / 2, w * 0.35, h * 0.24, w * 0.65, h * 0.76, w - pad, h / 2]}
              stroke={trackCol}
              strokeWidth={1.8}
              tension={0.45}
              dash={[6, 4]}
              dashOffset={isPlaying ? -dashOffset : 0}
            />
          )
        ) : null}
        {Array.from({ length: count }).map((_, bIdx) => {
          const headT = (baseT + bIdx / count) % 1
          const trailSign = wc.direction === 'ccw' ? 1 : -1
          return (
            <Group key={bIdx}>
              {[5, 4, 3, 2, 1].map((step) => {
                const tt = (headT + trailSign * step * 0.022 + 1) % 1
                const pt = samplePathPoint(shape, tt, w, h, pad)
                const ratio = (6 - step) / 6
                return (
                  <Circle
                    key={step}
                    x={pt.x}
                    y={pt.y}
                    radius={Math.max(1.5, dotR * ratio * 0.85)}
                    fill={gCol}
                    opacity={ratio * 0.55}
                  />
                )
              })}
              {(() => {
                const head = samplePathPoint(shape, headT, w, h, pad)
                return <Circle x={head.x} y={head.y} radius={dotR} fill={pCol} shadowColor={pCol} shadowBlur={12} />
              })()}
            </Group>
          )
        })}
      </Group>
    )
  }

  if (node.type === 'anim-marquee') {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const dir = wc.direction ?? 'left'
    const msg = node.text || '系统运行正常 · 实时监控中'
    const fontSize = Math.max(10, node.fontSize || 13)
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const pad = wc.inputPadding ?? 8
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const estW = Math.max(24, msg.length * fontSize * 0.92)
    const gap = wc.marqueeConnectGap ?? 40
    const connect = wc.marqueeConnect !== false
    const isVert = dir === 'up' || dir === 'down'
    const overflows = isVert ? true : estW > Math.max(12, w - pad * 2)
    const shouldScroll = isPlaying && (!wc.textOverflowScroll || overflows)
    const p = shouldScroll ? phase : 0
    const cycleX = estW + gap
    const cycleY = h + Math.max(16, gap * 0.4)
    const bgImg = getCachedHtmlImage(node.imageUrl)

    const hOffsets = !shouldScroll
      ? [pad]
      : connect
        ? dir === 'right'
          ? [-cycleX + p * cycleX, p * cycleX, cycleX + p * cycleX]
          : [-p * cycleX, cycleX - p * cycleX, cycleX * 2 - p * cycleX]
        : [dir === 'right' ? -estW + p * (w + estW) : w - p * (w + estW)]

    const vOffsets = !shouldScroll
      ? [0]
      : connect
        ? dir === 'down'
          ? [-cycleY + p * cycleY, p * cycleY]
          : [-p * cycleY, cycleY - p * cycleY]
        : [dir === 'down' ? -h + p * (h * 2) : h - p * (h * 2)]

    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        <Rect width={w} height={h} cornerRadius={radius} fill={node.fill || '#0f172a'} stroke={node.stroke || '#38bdf8'} strokeWidth={sw} dash={borderDash} />
        {bgImg ? <KonvaImage image={bgImg} width={w} height={h} opacity={0.85} /> : null}
        {isVert
          ? vOffsets.map((yy, idx) => (
              <Text
                key={idx}
                x={pad}
                y={yy}
                width={Math.max(12, w - pad * 2)}
                height={h}
                align={node.textAlign ?? 'center'}
                verticalAlign="middle"
                text={msg}
                fill={node.textColor ?? '#38bdf8'}
                fontSize={fontSize}
                fontStyle={fontStyle}
                wrap="none"
              />
            ))
          : hOffsets.map((xx, idx) => (
              <Text
                key={idx}
                x={xx}
                y={0}
                width={shouldScroll ? estW : Math.max(12, w - pad * 2)}
                height={h}
                align={shouldScroll ? 'left' : (node.textAlign ?? 'left')}
                verticalAlign="middle"
                text={msg}
                fill={node.textColor ?? '#38bdf8'}
                fontSize={fontSize}
                fontStyle={fontStyle}
                wrap="none"
              />
            ))}
      </Group>
    )
  }

  if (
    node.type === 'anim-stars' ||
    node.type === 'anim-fire' ||
    node.type === 'anim-lightning' ||
    node.type === 'anim-confetti' ||
    node.type === 'anim-bubble' ||
    node.type === 'anim-smoke' ||
    node.type === 'anim-flame'
  ) {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const p = isPlaying ? phase : 0.25
    const pCount = Math.max(6, Math.min(60, Math.round((wc.particleCount ?? 28) * 0.75)))
    const pSize = Math.max(2, wc.particleSize ?? 6)
    const wind = wc.windForce ?? 0
    const defaultColMap: Record<string, string> = {
      'anim-stars': '#fbbf24',
      'anim-fire': '#f97316',
      'anim-lightning': '#38bdf8',
      'anim-confetti': '#ec4899',
      'anim-bubble': '#38bdf8',
      'anim-smoke': '#94a3b8',
      'anim-flame': '#ef4444',
    }
    const defaultGlowMap: Record<string, string> = {
      'anim-stars': '#fef08a',
      'anim-fire': '#fde047',
      'anim-lightning': '#e0f2fe',
      'anim-confetti': '#38bdf8',
      'anim-bubble': '#e0f2fe',
      'anim-smoke': '#cbd5e1',
      'anim-flame': '#94a3b8',
    }
    const pCol = wc.particleColor ?? defaultColMap[node.type] ?? '#38bdf8'
    const gCol = wc.glowColor ?? defaultGlowMap[node.type] ?? '#f59e0b'
    const fWidth = wc.flowWidth ?? 3
    const bgCol = node.fill && node.fill !== '#1e293b' ? node.fill : 'rgba(15,23,42,0.55)'

    if (node.type === 'anim-lightning') {
      const boltCount = Math.max(1, Math.min(4, wc.boltCount ?? 2))
      const isHoriz = wc.direction === 'right'
      const jitterStep = isPlaying ? Math.floor(p * 12) : 0
      return (
        <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
          <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
          {Array.from({ length: boltCount }).map((_, bIdx) => {
            const flash = isPlaying ? 0.35 + 0.65 * Math.abs(Math.sin((p * 6 + bIdx * 0.7) * Math.PI)) : 0.92
            const pts: number[] = []
            const segs = 7
            const baseCross = boltCount === 1 ? 0.5 : 0.25 + (bIdx / Math.max(1, boltCount - 1)) * 0.5
            for (let s = 0; s <= segs; s++) {
              const frac = s / segs
              const seed = Math.sin((s * 17.3 + bIdx * 31.7 + jitterStep * 13.1) * 1.7)
              const jitter = s === 0 || s === segs ? 0 : seed * 0.16
              if (isHoriz) {
                pts.push(8 + frac * (w - 16), h * (baseCross + jitter))
              } else {
                pts.push(w * (baseCross + jitter), 8 + frac * (h - 16))
              }
            }
            const midIdx = Math.floor(segs / 2) * 2
            const bx0 = pts[midIdx]!
            const by0 = pts[midIdx + 1]!
            const branchPts = isHoriz
              ? [bx0, by0, bx0 + w * 0.14, by0 + (bIdx % 2 === 0 ? -h * 0.18 : h * 0.18), bx0 + w * 0.24, by0 + (bIdx % 2 === 0 ? -h * 0.28 : h * 0.28)]
              : [bx0, by0, bx0 + (bIdx % 2 === 0 ? w * 0.16 : -w * 0.16), by0 + h * 0.15, bx0 + (bIdx % 2 === 0 ? w * 0.24 : -w * 0.24), by0 + h * 0.26]
            return (
              <Group key={bIdx} opacity={flash}>
                <Line points={pts} stroke={pCol} strokeWidth={fWidth * 2} lineCap="round" lineJoin="round" shadowColor={pCol} shadowBlur={18} opacity={0.65} />
                <Line points={pts} stroke={gCol} strokeWidth={Math.max(1, fWidth * 0.8)} lineCap="round" lineJoin="round" />
                <Line points={branchPts} stroke={pCol} strokeWidth={Math.max(1, fWidth * 0.7)} lineCap="round" lineJoin="round" shadowColor={pCol} shadowBlur={10} opacity={0.75} />
              </Group>
            )
          })}
        </Group>
      )
    }

    if (node.type === 'anim-stars') {
      const pts = Math.max(4, Math.min(8, wc.starPoints ?? 4))
      return (
        <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
          <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
          {Array.from({ length: pCount }).map((_, i) => {
            const t = (p + (i * 0.6180339) % 1) % 1
            const twinkle = Math.sin(t * Math.PI)
            const px = w * (0.08 + ((i * 37 + 11) % 84) / 100)
            const py = h * (0.1 + ((i * 53 + 7) % 80) / 100)
            const sizeScale = 0.55 + ((i * 19) % 10) / 14
            const outerR = pSize * sizeScale * (0.55 + 0.65 * twinkle)
            return (
              <Group key={i} x={px} y={py}>
                <Circle radius={outerR * 1.15} fill={gCol} opacity={twinkle * 0.18} />
                <Star
                  numPoints={pts}
                  innerRadius={Math.max(1, outerR * 0.26)}
                  outerRadius={outerR}
                  rotation={t * 60 + i * 23}
                  fill={i % 3 === 0 ? gCol : pCol}
                  opacity={0.25 + 0.75 * twinkle}
                />
              </Group>
            )
          })}
        </Group>
      )
    }

    if (node.type === 'anim-confetti') {
      const palette = [pCol, gCol, '#34d399', '#fbbf24', '#a78bfa']
      return (
        <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
          <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
          {Array.from({ length: pCount }).map((_, i) => {
            const t = (p + i / pCount) % 1
            const sway = Math.sin(t * Math.PI * 4 + i * 1.7) * 14 + wind * t * w * 0.35
            const baseX = w * (0.08 + ((i * 37) % 84) / 100)
            const px = ((baseX + sway) % w + w) % w
            const py = -8 + t * (h + 16)
            const flipY = 0.25 + 0.75 * Math.abs(Math.cos(t * Math.PI * 5 + i))
            const cw = pSize * (1.1 + (i % 3) * 0.3)
            const ch = pSize * 0.55
            return (
              <Rect
                key={i}
                x={px}
                y={py}
                width={cw}
                height={ch}
                offsetX={cw / 2}
                offsetY={ch / 2}
                scaleY={flipY}
                rotation={t * 320 + i * 47}
                cornerRadius={1}
                fill={palette[i % palette.length]}
                opacity={t > 0.85 ? (1 - t) * 6 : 0.92}
              />
            )
          })}
        </Group>
      )
    }

    if (node.type === 'anim-bubble') {
      return (
        <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
          <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
          {Array.from({ length: pCount }).map((_, i) => {
            const t = (p + i / pCount) % 1
            const wobble = Math.sin(t * Math.PI * 4 + i * 2.1) * 10 + wind * t * w * 0.3
            const px = w * (0.12 + ((i * 41) % 76) / 100) + wobble
            const py = h - 8 - t * (h - 14)
            const r = Math.max(2.5, pSize * (0.55 + ((i * 13) % 7) / 10) * (0.7 + t * 0.55))
            const alpha = t > 0.85 ? (1 - t) * 5.5 : 0.35 + (1 - t) * 0.5
            return (
              <Group key={i} x={px} y={py} opacity={alpha}>
                <Circle radius={r} fill={pCol} opacity={0.16} stroke={pCol} strokeWidth={1.3} />
                <Circle x={-r * 0.32} y={-r * 0.32} radius={Math.max(1, r * 0.24)} fill={gCol} opacity={0.85} />
              </Group>
            )
          })}
        </Group>
      )
    }

    if (node.type === 'anim-smoke') {
      return (
        <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
          <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
          {Array.from({ length: pCount }).map((_, i) => {
            const t = (p + i / pCount) % 1
            const curl = Math.sin(t * Math.PI * 3 + i * 1.9) * (6 + t * 18) + wind * t * w * 0.45
            const spread = ((i % 7) - 3) * (w * 0.045) * (0.5 + t)
            const px = w * 0.5 + spread + curl
            const py = h - 12 - t * (h - 20)
            const r = pSize * (0.65 + t * 2.1)
            const fade = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8)
            return (
              <Group key={i} x={px} y={py}>
                <Circle radius={r * 1.35} fill={gCol} opacity={fade * 0.16} />
                <Circle radius={r} fill={pCol} opacity={fade * 0.32} />
              </Group>
            )
          })}
        </Group>
      )
    }

    // anim-fire & anim-flame (composite smoke + fire)
    const isCompositeFlame = node.type === 'anim-flame'
    const smokeCount = isCompositeFlame ? Math.max(6, Math.round(pCount * 0.45)) : 0
    const fireCount = isCompositeFlame ? Math.max(8, Math.round(pCount * 0.7)) : pCount
    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke="#334155" strokeWidth={1} />
        {/* 底部热源柔光 */}
        <Ellipse x={w / 2} y={h - 10} radiusX={w * 0.32} radiusY={Math.max(8, h * 0.1)} fill={pCol} opacity={0.28} />
        {/* 烟雾火焰上半部烟雾层 */}
        {isCompositeFlame
          ? Array.from({ length: smokeCount }).map((_, i) => {
              const t = (p + i / smokeCount) % 1
              const curl = Math.sin(t * Math.PI * 3 + i * 2.3) * (6 + t * 16) + wind * t * w * 0.45
              const px = w * 0.5 + ((i % 5) - 2) * (w * 0.05) + curl
              const py = h * 0.62 - t * (h * 0.58)
              const r = pSize * (0.85 + t * 1.9)
              const fade = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85)
              return <Circle key={`smk-${i}`} x={px} y={py} radius={r} fill={gCol} opacity={fade * 0.34} />
            })
          : null}
        {/* 主火焰舌层 + 炽热内芯 + 飞溅火星 */}
        {Array.from({ length: fireCount }).map((_, i) => {
          const t = (p + i / fireCount) % 1
          const isSpark = i % 5 === 0
          const flicker = Math.sin(t * Math.PI * 7 + i * 1.7) * (isSpark ? 14 : 7) + wind * t * w * 0.3
          const spread = ((i % 7) - 3) * (w * 0.055) * (1 - t * 0.65)
          const px = w * 0.5 + spread + flicker
          const travelH = isCompositeFlame ? h * 0.52 : h * 0.78
          const py = h - 10 - t * travelH
          if (isSpark) {
            return (
              <Circle
                key={`spk-${i}`}
                x={px}
                y={py - t * h * 0.15}
                radius={Math.max(1.2, pSize * 0.26)}
                fill={isCompositeFlame ? '#fde047' : gCol}
                opacity={Math.max(0, 1 - t)}
              />
            )
          }
          const rx = Math.max(2, pSize * (0.55 + (1 - t) * 0.75))
          const ry = rx * (1.35 + (1 - t) * 0.45)
          const isCore = t < 0.35 && Math.abs((i % 7) - 3) <= 1
          return (
            <Ellipse
              key={`flm-${i}`}
              x={px}
              y={py}
              radiusX={rx}
              radiusY={ry}
              fill={isCore ? (isCompositeFlame ? '#fde047' : gCol) : pCol}
              opacity={Math.max(0, (1 - t) * (isCore ? 0.92 : 0.78))}
            />
          )
        })}
      </Group>
    )
  }

  // ── 功能组件扩展 (27 类) ──
  if (node.type === 'dialog-box' || node.type === 'embed-view' || node.type === 'html-box') {
    const title = node.text || (node.type === 'dialog-box' ? '设备详情弹窗' : node.type === 'embed-view' ? '嵌入子视图' : '自定义 HTML 容器')
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.5} shadowColor="#000" shadowBlur={14} />
        <Rect width={w} height={32} cornerRadius={[10, 10, 0, 0]} fill="#1e293b" />
        <Text x={12} y={9} text={title} fill="#f1f5f9" fontSize={12} fontStyle="bold" />
        {node.type === 'dialog-box' ? (
          <Text x={w - 22} y={9} text="✕" fill="#94a3b8" fontSize={12} />
        ) : null}
        <Text
          x={14}
          y={44}
          width={w - 28}
          text={
            node.type === 'html-box'
              ? '<div class="custom-panel">支持内嵌 HTML 片段</div>'
              : node.type === 'embed-view'
                ? '关联子图元 / 子图纸视图占位'
                : '可在此承载设备运行参数与控制操作'
          }
          fill="#64748b"
          fontSize={11}
        />
      </Group>
    )
  }

  if (node.type === 'toggle-button') {
    const wc = node.widgetConfig ?? {}
    const active = Boolean(node.checked)
    const isDisabled = Boolean(node.disabled)
    const isCircle = wc.buttonShape === 'circle'
    const pad = wc.inputPadding ?? 10
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled
      ? (wc.disabledBgColor ?? '#1e293b')
      : active
        ? (wc.activeColor ?? wc.focusBgColor ?? '#0284c7')
        : (wc.inactiveColor ?? '#1e293b')
    const borderCol = isDisabled
      ? (wc.disabledBorderColor ?? '#334155')
      : active
        ? (wc.focusBorderColor ?? '#38bdf8')
        : (node.stroke || '#475569')
    const txtCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : active
        ? (wc.focusTextColor ?? '#ffffff')
        : (node.textColor || '#cbd5e1')
    const iconCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (wc.iconColor || txtCol)
    const labelText = active && wc.checkedText ? wc.checkedText : (node.text ?? '切换按钮')
    const iconText = wc.prefixText ?? ''
    const iconPos = wc.iconPosition ?? 'left'
    const iconSize = wc.iconSize ?? 14
    const iconGap = wc.iconLabelGap ?? 6
    const fontSize = node.fontSize ?? 12
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const dia = Math.min(w, h)
    const boxX = isCircle ? (w - dia) / 2 : 0
    const boxY = isCircle ? (h - dia) / 2 : 0
    const boxW = isCircle ? dia : w
    const boxH = isCircle ? dia : h
    const radius = isCircle ? dia / 2 : (node.cornerRadius ?? 6)
    const contentW = Math.max(10, boxW - pad * 2)
    const combinedText =
      iconText && (iconPos === 'left' || iconPos === 'right')
        ? iconPos === 'left'
          ? `${iconText}${' '.repeat(Math.max(1, Math.round(iconGap / 4)))}${labelText}`
          : `${labelText}${' '.repeat(Math.max(1, Math.round(iconGap / 4)))}${iconText}`
        : labelText

    return (
      <Group
        {...commonProps}
        onClick={(e) => {
          e.cancelBubble = true
          if (!isDisabled) onToggleSwitch?.()
        }}
      >
        <Rect x={boxX} y={boxY} width={boxW} height={boxH} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
        {iconText && (iconPos === 'top' || iconPos === 'bottom') ? (
          <>
            <Text
              x={boxX + pad}
              y={iconPos === 'top' ? boxY + boxH / 2 - iconSize - iconGap / 2 : boxY + boxH / 2 + iconGap / 2}
              width={contentW}
              height={iconSize + 2}
              align={node.textAlign ?? 'center'}
              verticalAlign="middle"
              text={iconText}
              fill={iconCol}
              fontSize={iconSize}
            />
            <Text
              x={boxX + pad}
              y={iconPos === 'top' ? boxY + boxH / 2 + iconGap / 2 : boxY + boxH / 2 - fontSize - iconGap / 2}
              width={contentW}
              height={fontSize + 4}
              align={node.textAlign ?? 'center'}
              verticalAlign="middle"
              text={labelText}
              fill={txtCol}
              fontSize={fontSize}
              fontStyle={fontStyle}
              ellipsis
              wrap="none"
            />
          </>
        ) : (
          <Text
            x={boxX + pad}
            y={boxY}
            width={contentW}
            height={boxH}
            align={node.textAlign ?? 'center'}
            verticalAlign="middle"
            text={combinedText}
            fill={txtCol}
            fontSize={fontSize}
            fontStyle={fontStyle}
            ellipsis
            wrap="none"
          />
        )}
      </Group>
    )
  }

  if (node.type === 'datetime-clock') {
    const wc = node.widgetConfig ?? {}
    const showSec = wc.showSeconds !== false
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const now = new Date()
    const pad2 = (n: number) => String(n).padStart(2, '0')
    const fmt = wc.dateFormat || (showSec ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD HH:mm')
    const formatted = fmt
      .replace('YYYY', String(now.getFullYear()))
      .replace('MM', pad2(now.getMonth() + 1))
      .replace('DD', pad2(now.getDate()))
      .replace('HH', pad2(now.getHours()))
      .replace('mm', pad2(now.getMinutes()))
      .replace('ss', showSec ? pad2(now.getSeconds()) : '')
      .replace(/:$/, '')
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={node.fill || '#0f172a'} stroke={node.stroke || '#334155'} strokeWidth={sw} dash={borderDash} />
        <Text
          x={pad}
          y={0}
          width={Math.max(12, w - pad * 2)}
          height={h}
          align={node.textAlign ?? 'center'}
          verticalAlign="middle"
          text={formatted}
          fill={node.textColor ?? '#38bdf8'}
          fontSize={Math.max(10, node.fontSize || 16)}
          fontStyle={node.fontWeight === 'normal' ? 'normal' : 'bold'}
          ellipsis
          wrap="none"
        />
      </Group>
    )
  }

  if (node.type === 'roam-panel' || node.type === 'weather-ctrl') {
    const btns = node.type === 'roam-panel' ? ['▶ 漫游', '⏸ 暂停', '↺ 复位'] : ['☀ 晴朗', '🌧 降雨', '❄ 降雪']
    const bw = (w - 24) / 3
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#0f172a" stroke="#334155" strokeWidth={1.2} />
        {btns.map((b, i) => (
          <Group key={b} x={8 + i * (bw + 4)} y={8}>
            <Rect width={bw} height={h - 16} cornerRadius={5} fill={i === 0 ? '#0284c7' : '#1e293b'} />
            <Text width={bw} height={h - 16} align="center" verticalAlign="middle" text={b} fill="#f8fafc" fontSize={11} />
          </Group>
        ))}
      </Group>
    )
  }

  if (node.type === 'area-select' || node.type === 'fixed-area') {
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={6}
          fill={node.type === 'fixed-area' ? 'rgba(56,189,248,0.08)' : '#020617'}
          stroke={node.type === 'fixed-area' ? '#38bdf8' : '#475569'}
          strokeWidth={1.5}
          dash={node.type === 'fixed-area' ? [6, 4] : undefined}
        />
        <Text
          x={10}
          y={0}
          width={w - 20}
          height={h}
          verticalAlign="middle"
          text={node.type === 'fixed-area' ? `固定视口区域 · ${node.text ?? '主视图'}` : '📍 全部园区 / A栋  ▾'}
          fill="#cbd5e1"
          fontSize={12}
        />
      </Group>
    )
  }

  if (node.type === 'heatmap2d') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#0f172a" stroke="#334155" strokeWidth={1} />
        {[
          { x: 0.3, y: 0.45, r: 34, c: 'rgba(239,68,68,0.55)' },
          { x: 0.62, y: 0.55, r: 40, c: 'rgba(245,158,11,0.5)' },
          { x: 0.48, y: 0.35, r: 28, c: 'rgba(56,189,248,0.45)' },
        ].map((p, i) => (
          <Circle key={i} x={w * p.x} y={h * p.y} radius={p.r} fill={p.c} shadowBlur={18} shadowColor={p.c} />
        ))}
        <Text x={10} y={8} text={node.text ?? '2D 区域热力图'} fill="#e2e8f0" fontSize={11} />
      </Group>
    )
  }

  if (node.type === 'collapse-panel') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isAllCollapsed = Boolean(wc.collapsed)
    const isVertical = wc.vertical !== false
    const isPaletteMode = Boolean(wc.paletteMode)
    const pad = wc.inputPadding ?? 6
    const bodyPad = wc.cellPadding ?? 10
    const gap = wc.gap ?? 6
    const iconGap = wc.iconLabelGap ?? 6
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const headBg = isDisabled ? '#1e293b' : (node.tableHeaderColor ?? '#1e293b')
    const expandHeadBg = isDisabled ? '#1e293b' : (wc.activeColor ?? '#0f2942')
    const headTxtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (wc.headTextColor ?? node.textColor ?? '#e2e8f0')
    const bodyBg = isDisabled ? '#111827' : (wc.bodyBgColor ?? '#0b1220')
    const bodyTxtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor ?? '#94a3b8')
    const expandIconCol = isDisabled ? '#475569' : (wc.expandIconColor ?? '#38bdf8')
    const expandIconSize = wc.expandIconSize ?? 12
    const headFontSize = wc.headFontSize ?? (node.fontSize ?? 12)
    const headH = Math.max(22, wc.headRowHeight ?? 32)
    const rawPanels =
      wc.items && wc.items.length > 0
        ? wc.items
        : ['设备运行参数|进水温度 12.4℃，出水压力 0.42 MPa', '能耗统计指标|当日用电 1,280 kWh', '告警联动规则|暂无活动告警']
    const panels = rawPanels.map((raw) => {
      const sep = raw.indexOf('|')
      return sep >= 0 ? { title: raw.slice(0, sep), body: raw.slice(sep + 1) } : { title: raw, body: `${raw} · 展开内容区` }
    })
    const expandedIdx = isAllCollapsed
      ? -1
      : Math.max(0, panels.findIndex((p) => p.title === (node.selectedOption ?? panels[0]?.title)))

    if (!isVertical) {
      // 横向手风琴折叠布局
      const innerH = Math.max(20, h - pad * 2)
      const collapsedW = Math.max(26, headH)
      const expandedW = Math.max(40, w - pad * 2 - (panels.length - 1) * (collapsedW + gap))
      let cursorX = pad
      return (
        <Group {...commonProps}>
          <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
          {panels.map((panel, idx) => {
            const isExp = idx === expandedIdx
            const pw = isExp ? expandedW : collapsedW
            const px = cursorX
            cursorX += pw + gap
            return (
              <Group key={`${panel.title}-${idx}`} x={px} y={pad}>
                <Rect
                  width={pw}
                  height={innerH}
                  cornerRadius={Math.min(6, radius)}
                  fill={isExp ? bodyBg : headBg}
                  stroke={isExp ? expandIconCol : borderCol}
                  strokeWidth={1}
                />
                <Rect
                  width={collapsedW}
                  height={innerH}
                  cornerRadius={isExp ? [Math.min(6, radius), 0, 0, Math.min(6, radius)] : Math.min(6, radius)}
                  fill={isExp ? expandHeadBg : headBg}
                />
                <Text
                  x={0}
                  y={8}
                  width={collapsedW}
                  align="center"
                  text={isExp ? '▾' : '▸'}
                  fill={expandIconCol}
                  fontSize={expandIconSize}
                />
                <Text
                  x={2}
                  y={26}
                  width={collapsedW - 4}
                  height={Math.max(12, innerH - 32)}
                  align="center"
                  text={panel.title}
                  fill={headTxtCol}
                  fontSize={Math.max(10, headFontSize - 1)}
                  ellipsis
                />
                {isExp && pw > collapsedW + 16 ? (
                  <Text
                    x={collapsedW + bodyPad}
                    y={bodyPad}
                    width={Math.max(12, pw - collapsedW - bodyPad * 2)}
                    height={Math.max(12, innerH - bodyPad * 2)}
                    text={panel.body}
                    fill={bodyTxtCol}
                    fontSize={node.fontSize ?? 11}
                    ellipsis
                  />
                ) : null}
              </Group>
            )
          })}
        </Group>
      )
    }

    // 纵向折叠面板组（CDP 默认）
    const innerW = Math.max(24, w - pad * 2)
    const collapsedTotalH = panels.length * headH + Math.max(0, panels.length - 1) * gap
    const expandedBodyH = expandedIdx >= 0 ? Math.max(32, h - pad * 2 - collapsedTotalH) : 0
    let cursorY = pad

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
        {panels.map((panel, idx) => {
          const isExp = idx === expandedIdx
          const py = cursorY
          const panelH = isExp ? headH + expandedBodyH : headH
          cursorY += panelH + gap
          if (py + headH > h - 2) return null
          return (
            <Group key={`${panel.title}-${idx}`} x={pad} y={py}>
              <Rect
                width={innerW}
                height={Math.min(panelH, h - py - 2)}
                cornerRadius={Math.min(6, radius)}
                fill={bodyBg}
                stroke={isExp ? expandIconCol : borderCol}
                strokeWidth={1}
              />
              <Rect
                width={innerW}
                height={headH}
                cornerRadius={isExp ? [Math.min(6, radius), Math.min(6, radius), 0, 0] : Math.min(6, radius)}
                fill={isExp ? expandHeadBg : headBg}
              />
              <Text
                x={8}
                y={0}
                width={expandIconSize + 4}
                height={headH}
                verticalAlign="middle"
                text={isExp ? '▾' : '▸'}
                fill={expandIconCol}
                fontSize={expandIconSize}
              />
              <Text
                x={8 + expandIconSize + iconGap}
                y={0}
                width={Math.max(12, innerW - 16 - expandIconSize - iconGap)}
                height={headH}
                align={node.textAlign ?? 'left'}
                verticalAlign="middle"
                text={panel.title}
                fill={headTxtCol}
                fontSize={headFontSize}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
              {isExp && expandedBodyH >= 24 ? (
                isPaletteMode ? (
                  <Group x={bodyPad} y={headH + bodyPad}>
                    {[0, 1, 2].map((ci) => {
                      const cw = Math.max(18, (innerW - bodyPad * 2 - 12) / 3)
                      const ch = Math.max(16, Math.min(36, expandedBodyH - bodyPad * 2))
                      return (
                        <Group key={ci} x={ci * (cw + 6)}>
                          <Rect width={cw} height={ch} cornerRadius={4} fill="rgba(30,41,59,0.7)" stroke="#334155" strokeWidth={1} />
                          <Text width={cw} height={ch} align="center" verticalAlign="middle" text={`项 ${ci + 1}`} fill={bodyTxtCol} fontSize={10} />
                        </Group>
                      )
                    })}
                  </Group>
                ) : (
                  <Text
                    x={bodyPad}
                    y={headH + bodyPad}
                    width={Math.max(12, innerW - bodyPad * 2)}
                    height={Math.max(12, expandedBodyH - bodyPad * 2)}
                    text={panel.body}
                    fill={bodyTxtCol}
                    fontSize={node.fontSize ?? 11}
                    ellipsis
                  />
                )
              ) : null}
            </Group>
          )
        })}
      </Group>
    )
  }

  if (node.type === 'text-box') {
    const wc = node.widgetConfig ?? {}
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const overflow = wc.textOverflow ?? (wc.wordWrap === false ? 'ellipsis' : 'breakWord')
    const konvaWrap: 'word' | 'char' | 'none' =
      overflow === 'break' ? 'char' : overflow === 'clip' || overflow === 'ellipsis' ? 'none' : 'word'
    const useEllipsis = overflow === 'ellipsis'
    const isScroll = overflow === 'scroll'
    return (
      <Group {...commonProps} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={node.fill || '#0f172a'}
          stroke={node.stroke || '#38bdf8'}
          strokeWidth={sw}
          dash={borderDash}
        />
        <Text
          x={pad}
          y={pad}
          width={Math.max(12, w - pad * 2 - (isScroll ? 8 : 0))}
          height={Math.max(12, h - pad * 2)}
          align={node.textAlign ?? 'left'}
          text={node.text || '多行文本盒：支持标题、正文与设备状态说明文字排版展示。'}
          fill={node.textColor || '#e2e8f0'}
          fontSize={node.fontSize ?? 12}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          lineHeight={wc.lineHeight ?? 1.4}
          wrap={konvaWrap}
          ellipsis={useEllipsis}
        />
        {isScroll ? (
          <Group x={w - 8} y={6}>
            <Rect width={4} height={Math.max(12, h - 12)} cornerRadius={2} fill="#1e293b" />
            <Rect width={4} height={Math.max(16, (h - 12) * 0.45)} cornerRadius={2} fill="#475569" />
          </Group>
        ) : null}
      </Group>
    )
  }

  if (node.type === 'timeline-box') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const events =
      wc.items && wc.items.length > 0
        ? wc.items
        : ['08:00 机组启动', '11:30 负载达峰', '14:15 巡检完成']
    const activeEvent = node.selectedOption ?? events[0] ?? ''
    const isHorizontal = wc.timelineMode === 'horizontal'
    const pad = wc.inputPadding ?? 12
    const gap = Math.max(18, wc.gap ?? 28)
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const activeCol = isDisabled ? '#64748b' : (wc.activeColor ?? '#38bdf8')
    const lineCol = isDisabled ? '#334155' : (wc.connectLineColor ?? '#334155')
    const timeCol = isDisabled ? '#475569' : (wc.timeLabelColor ?? '#94a3b8')
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#cbd5e1')
    const fontSize = node.fontSize ?? 11
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={node.fill || '#0f172a'} stroke={node.stroke || '#334155'} strokeWidth={sw} dash={borderDash} />
        {isHorizontal ? (
          <>
            <Line points={[pad + 12, h / 2, w - pad - 12, h / 2]} stroke={lineCol} strokeWidth={2} />
            {events.slice(0, 6).map((ev, i) => {
              const count = Math.min(events.length, 6)
              const px = pad + 18 + (i * Math.max(40, w - (pad + 18) * 2)) / Math.max(1, count - 1)
              const [tPart, ...rest] = ev.split(' ')
              const hasTime = rest.length > 0
              const isAct = ev === activeEvent
              return (
                <Group key={`${ev}-${i}`}>
                  <Circle
                    x={px}
                    y={h / 2}
                    radius={isAct ? 6 : 4}
                    fill={isAct ? activeCol : lineCol}
                    stroke={activeCol}
                    strokeWidth={1.5}
                  />
                  {hasTime ? (
                    <Text x={px - 36} y={h / 2 - fontSize - 10} width={72} align="center" text={tPart!} fill={isAct ? activeCol : timeCol} fontSize={Math.max(9, fontSize - 1)} ellipsis />
                  ) : null}
                  <Text x={px - 38} y={h / 2 + 10} width={76} align="center" text={hasTime ? rest.join(' ') : ev} fill={isAct ? activeCol : txtCol} fontSize={fontSize} fontStyle={isAct ? 'bold' : fontStyle} ellipsis />
                </Group>
              )
            })}
          </>
        ) : (
          <>
            <Line points={[pad + 10, pad + 8, pad + 10, h - pad - 8]} stroke={lineCol} strokeWidth={2} />
            {events.slice(0, Math.max(1, Math.floor((h - pad * 2) / gap))).map((ev, i) => {
              const [tPart, ...rest] = ev.split(' ')
              const hasTime = rest.length > 0
              const isAct = ev === activeEvent
              return (
                <Group key={`${ev}-${i}`} y={pad + 4 + i * gap}>
                  <Circle
                    x={pad + 10}
                    y={7}
                    radius={isAct ? 5.5 : 3.8}
                    fill={isAct ? activeCol : lineCol}
                    stroke={activeCol}
                    strokeWidth={1.5}
                  />
                  {hasTime ? (
                    <Text x={pad + 22} y={0} width={44} text={tPart!} fill={isAct ? activeCol : timeCol} fontSize={Math.max(9, fontSize - 1)} ellipsis />
                  ) : null}
                  <Text
                    x={hasTime ? pad + 68 : pad + 22}
                    y={0}
                    width={Math.max(16, w - (hasTime ? pad + 76 : pad + 30))}
                    text={hasTime ? rest.join(' ') : ev}
                    fill={isAct ? activeCol : txtCol}
                    fontSize={fontSize}
                    fontStyle={isAct ? 'bold' : fontStyle}
                    ellipsis
                  />
                </Group>
              )
            })}
          </>
        )}
      </Group>
    )
  }

  if (node.type === 'dynamic-panel') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const states = wc.states && wc.states.length > 0 ? wc.states : ['默认态', '运行态', '告警态']
    const activeState = wc.activeState ?? states[0] ?? '默认态'
    const activeColor = isDisabled ? '#64748b' : (wc.activeColor ?? '#38bdf8')
    const cols = Math.max(1, Math.min(6, wc.iconColumns ?? 2))
    const cardH = Math.max(24, wc.rowHeight ?? 44)
    const colGap = wc.gap ?? 8
    const rowGap = wc.vGap ?? 8
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#cbd5e1')
    const fontSize = node.fontSize ?? 12
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const rawCards =
      wc.items && wc.items.length > 0
        ? wc.items
        : ['冷机 #1|185 kW', '冷机 #2|162 kW', '水泵 #1|24 kW', '冷却塔|88 kW']
    const cards = rawCards.map((raw) => {
      const sep = raw.indexOf('|')
      return sep >= 0 ? { title: raw.slice(0, sep), value: raw.slice(sep + 1) } : { title: raw, value: '' }
    })
    const bodyTop = 38
    const bodyW = Math.max(24, w - pad * 2)
    const cardW = Math.max(20, (bodyW - colGap * (cols - 1)) / cols)
    const maxRows = Math.max(1, Math.floor((h - bodyTop - pad + rowGap) / (cardH + rowGap)))
    const visibleCards = cards.slice(0, cols * maxRows)
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={node.fill || '#0f172a'} stroke={node.stroke || activeColor} strokeWidth={sw} dash={borderDash} />
        <Rect width={w} height={30} cornerRadius={[radius, radius, 0, 0]} fill="#1e293b" />
        {states.slice(0, 5).map((st, idx) => {
          const isAct = st === activeState
          const count = Math.min(states.length, 5)
          const tabW = Math.min(76, Math.floor((w - 16 - (count - 1) * 4) / Math.max(1, count)))
          return (
            <Group key={`${st}-${idx}`} x={8 + idx * (tabW + 4)} y={5}>
              <Rect width={tabW} height={20} cornerRadius={4} fill={isAct ? activeColor : '#0f172a'} opacity={isAct ? 0.28 : 0.7} stroke={isAct ? activeColor : '#334155'} strokeWidth={1} />
              <Text width={tabW} height={20} align="center" verticalAlign="middle" text={st} fill={isAct ? '#f8fafc' : '#94a3b8'} fontSize={10} ellipsis />
            </Group>
          )
        })}
        {visibleCards.map((card, idx) => {
          const ci = idx % cols
          const ri = Math.floor(idx / cols)
          const cx = pad + ci * (cardW + colGap)
          const cy = bodyTop + ri * (cardH + rowGap)
          if (cy + cardH > h - 4) return null
          return (
            <Group key={idx} x={cx} y={cy}>
              <Rect width={cardW} height={cardH} cornerRadius={5} fill="rgba(30,41,59,0.55)" stroke="#334155" strokeWidth={1} />
              {card.value ? (
                <>
                  <Text
                    x={6}
                    y={Math.max(4, cardH * 0.14)}
                    width={Math.max(10, cardW - 12)}
                    align={node.textAlign ?? 'center'}
                    text={card.title}
                    fill={txtCol}
                    fontSize={Math.max(9, fontSize - 2)}
                    ellipsis
                    wrap="none"
                  />
                  <Text
                    x={6}
                    y={Math.max(16, cardH * 0.5)}
                    width={Math.max(10, cardW - 12)}
                    align={node.textAlign ?? 'center'}
                    text={card.value}
                    fill={activeColor}
                    fontSize={Math.max(10, fontSize)}
                    fontStyle="bold"
                    ellipsis
                    wrap="none"
                  />
                </>
              ) : (
                <Text
                  x={6}
                  y={0}
                  width={Math.max(10, cardW - 12)}
                  height={cardH}
                  align={node.textAlign ?? 'center'}
                  verticalAlign="middle"
                  text={card.title}
                  fill={txtCol}
                  fontSize={Math.max(10, fontSize - 1)}
                  fontStyle={fontStyle}
                  ellipsis
                  wrap="none"
                />
              )}
            </Group>
          )
        })}
      </Group>
    )
  }

  if (node.type === 'video-wall2d' || node.type === 'image-card') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#020617" stroke="#38bdf8" strokeWidth={1.5} />
        {node.type === 'video-wall2d' ? (
          Array.from({ length: 4 }).map((_, i) => {
            const cw = (w - 18) / 2
            const ch = (h - 18) / 2
            return (
              <Group key={i} x={6 + (i % 2) * (cw + 6)} y={6 + Math.floor(i / 2) * (ch + 6)}>
                <Rect width={cw} height={ch} cornerRadius={4} fill="#0f172a" stroke="#334155" strokeWidth={1} />
                <Text x={6} y={6} text={`CAM-0${i + 1}`} fill="#38bdf8" fontSize={10} />
              </Group>
            )
          })
        ) : (
          <Text width={w} height={h} align="center" verticalAlign="middle" text="🖼 图像卡片" fill="#94a3b8" fontSize={13} />
        )}
      </Group>
    )
  }

  // ── 数据组件扩展 (表单特化输入) ──
  if (
    node.type === 'input-email' ||
    node.type === 'input-url' ||
    node.type === 'input-percent'
  ) {
    const ph: Record<string, string> = {
      'input-email': 'ops@park-twin.io',
      'input-url': 'https://twin-studio.local',
      'input-percent': '76.5 %',
    }
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={6} fill="#020617" stroke="#475569" strokeWidth={1.5} />
        <Text x={10} y={0} width={w - 20} height={h} verticalAlign="middle" text={node.text || ph[node.type]} fill="#cbd5e1" fontSize={12} />
      </Group>
    )
  }

  if (node.type === 'button-group' || node.type === 'switch-group') {
    const wc = node.widgetConfig ?? {}
    const items =
      node.options && node.options.length > 0
        ? node.options
        : node.type === 'button-group'
          ? ['按钮1', '按钮2', '按钮3']
          : ['自动', '手动', '检修']
    const isVertical = Boolean(wc.vertical)
    const gap = wc.gap ?? 4
    const isDisabled = Boolean(node.disabled)
    const isMulti = Boolean(wc.multiple)
    const checkMode = Boolean(wc.checkMode)
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const selectedSet = new Set(
      node.selectedOption === undefined
        ? [items[0]!]
        : node.selectedOption === ''
          ? []
          : isMulti
            ? node.selectedOption.split(',').map((s) => s.trim()).filter(Boolean)
            : [node.selectedOption],
    )
    const normalBg = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const normalBorder = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#475569')
    const normalText = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#cbd5e1')
    const activeBg = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (wc.focusBgColor ?? wc.activeColor ?? '#0284c7')
    const activeBorder = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (wc.focusBorderColor ?? wc.activeColor ?? '#38bdf8')
    const activeText = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (wc.focusTextColor ?? '#ffffff')
    const count = Math.max(1, items.length)
    const itemW = isVertical ? w : Math.max(12, (w - gap * (count - 1)) / count)
    const itemH = isVertical ? Math.max(12, (h - gap * (count - 1)) / count) : h
    const pad = wc.inputPadding ?? 6

    return (
      <Group {...commonProps}>
        {items.map((it, i) => {
          const isSel = selectedSet.has(it)
          const ix = isVertical ? 0 : i * (itemW + gap)
          const iy = isVertical ? i * (itemH + gap) : 0
          let cr: number | number[] = radius
          if (gap === 0 && count > 1) {
            if (isVertical) {
              cr = i === 0 ? [radius, radius, 0, 0] : i === count - 1 ? [0, 0, radius, radius] : 0
            } else {
              cr = i === 0 ? [radius, 0, 0, radius] : i === count - 1 ? [0, radius, radius, 0] : 0
            }
          }
          const displayLabel = checkMode && isSel ? `✓ ${it}` : it
          return (
            <Group key={`${it}-${i}`} x={ix} y={iy}>
              <Rect
                width={itemW}
                height={itemH}
                cornerRadius={cr}
                fill={isSel ? activeBg : normalBg}
                stroke={isSel ? activeBorder : normalBorder}
                strokeWidth={sw}
                dash={borderDash}
              />
              <Text
                x={pad}
                y={0}
                width={Math.max(8, itemW - pad * 2)}
                height={itemH}
                align={node.textAlign ?? 'center'}
                verticalAlign="middle"
                text={displayLabel}
                fill={isSel ? activeText : normalText}
                fontSize={node.fontSize ?? 12}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
            </Group>
          )
        })}
      </Group>
    )
  }

  if (
    node.type === 'multi-select' ||
    node.type === 'cascader' ||
    node.type === 'list-select'
  ) {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isWarn = Boolean(wc.warning)
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled
      ? (wc.disabledBgColor ?? '#1e293b')
      : isWarn
        ? (wc.warnBgColor ?? '#2a1215')
        : (node.fill || '#020617')
    const borderCol = isDisabled
      ? (wc.disabledBorderColor ?? '#334155')
      : isWarn
        ? (wc.warnBorderColor ?? '#ef4444')
        : (node.stroke || '#475569')
    const txtCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : isWarn
        ? (wc.warnTextColor ?? '#fca5a5')
        : (node.textColor || '#e2e8f0')
    const fontSize = node.fontSize ?? 12
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const labelMap: Record<string, string> = {
      'multi-select':
        node.selectedOption && node.selectedOption.trim()
          ? node.selectedOption
              .split(',')
              .map((s) => `[${s.trim()} ×]`)
              .join(' ')
          : (node.options?.slice(0, 2).map((s) => `[${s} ×]`).join(' ') || '[A栋 ×] [B栋 ×]'),
      cascader: '华东 / 园区A / 1F',
      'list-select': '列选择：冷机 / 水泵',
    }
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={sw}
          dash={borderDash}
        />
        <Text
          x={pad}
          y={0}
          width={Math.max(12, w - pad * 2 - 18)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={labelMap[node.type]}
          fill={txtCol}
          fontSize={fontSize}
          fontStyle={fontStyle}
          ellipsis
          wrap="none"
        />
        <Text
          x={w - 22}
          y={0}
          width={18}
          height={h}
          align="center"
          verticalAlign="middle"
          text="▾"
          fill={isDisabled ? '#475569' : '#94a3b8'}
          fontSize={Math.max(10, Math.min(16, fontSize * 0.9))}
        />
      </Group>
    )
  }

  if (node.type === 'range-slider' || node.type === 'multi-slider') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isVertical = Boolean(wc.vertical)
    const isReverse = Boolean(wc.reverse)
    const minV = node.minValue ?? 0
    const maxV = Math.max(minV + 1, node.maxValue ?? 100)
    const rawMin = wc.rangeMin ?? Math.round(minV + (maxV - minV) * 0.25)
    const rawMax = wc.rangeMax ?? Math.round(minV + (maxV - minV) * 0.75)
    const lo = Math.max(minV, Math.min(maxV, Math.min(rawMin, rawMax)))
    const hi = Math.max(minV, Math.min(maxV, Math.max(rawMin, rawMax)))
    const p1 = (lo - minV) / (maxV - minV)
    const p2 = (hi - minV) / (maxV - minV)
    const midVal = Math.max(lo, Math.min(hi, node.value ?? Math.round((lo + hi) / 2)))
    const pMid = (midVal - minV) / (maxV - minV)
    const tSize = wc.trackSize ?? 6
    const thumbR = Math.max(4, (wc.thumbSize ?? 14) / 2)
    const pad = Math.max(12, thumbR + 6)
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || 'rgba(15,23,42,0.5)')
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || 'transparent')
    const inactiveCol = isDisabled ? '#334155' : (wc.inactiveColor ?? '#334155')
    const activeCol = isDisabled ? '#64748b' : (wc.activeColor ?? '#38bdf8')
    const thumbCol = isDisabled ? '#94a3b8' : (wc.thumbColor ?? '#f8fafc')
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1

    const mapPos = (ratio: number, len: number) => (isReverse ? pad + (1 - ratio) * len : pad + ratio * len)
    const trackLen = Math.max(16, (isVertical ? h : w) - pad * 2)
    const c1 = mapPos(p1, trackLen)
    const c2 = mapPos(p2, trackLen)
    const cMid = mapPos(pMid, trackLen)
    const segStart = Math.min(c1, c2)
    const segLen = Math.max(2, Math.abs(c2 - c1))
    const midAxis = isVertical ? w / 2 : h / 2

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} />
        {isVertical ? (
          <>
            <Rect x={midAxis - tSize / 2} y={pad} width={tSize} height={trackLen} cornerRadius={tSize / 2} fill={inactiveCol} />
            <Rect x={midAxis - tSize / 2} y={segStart} width={tSize} height={segLen} cornerRadius={tSize / 2} fill={activeCol} />
            {wc.showTicks
              ? [0, 0.25, 0.5, 0.75, 1].map((t, i) => (
                  <Line
                    key={i}
                    points={[midAxis + tSize / 2 + 3, pad + t * trackLen, midAxis + tSize / 2 + 7, pad + t * trackLen]}
                    stroke="#64748b"
                    strokeWidth={1}
                  />
                ))
              : null}
            <Circle x={midAxis} y={c1} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} />
            {node.type === 'multi-slider' ? (
              <Circle x={midAxis} y={cMid} radius={thumbR} fill={thumbCol} stroke="#34d399" strokeWidth={2} />
            ) : null}
            <Circle x={midAxis} y={c2} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} />
          </>
        ) : (
          <>
            <Rect x={pad} y={midAxis - tSize / 2} width={trackLen} height={tSize} cornerRadius={tSize / 2} fill={inactiveCol} />
            <Rect x={segStart} y={midAxis - tSize / 2} width={segLen} height={tSize} cornerRadius={tSize / 2} fill={activeCol} />
            {wc.showTicks
              ? [0, 0.25, 0.5, 0.75, 1].map((t, i) => (
                  <Line
                    key={i}
                    points={[pad + t * trackLen, midAxis + tSize / 2 + 3, pad + t * trackLen, midAxis + tSize / 2 + 7]}
                    stroke="#64748b"
                    strokeWidth={1}
                  />
                ))
              : null}
            <Circle x={c1} y={midAxis} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} />
            {node.type === 'multi-slider' ? (
              <Circle x={cMid} y={midAxis} radius={thumbR} fill={thumbCol} stroke="#34d399" strokeWidth={2} />
            ) : null}
            <Circle x={c2} y={midAxis} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} />
          </>
        )}
      </Group>
    )
  }

  if (node.type === 'arc-slider' || node.type === 'arc-range-slider') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isRange = node.type === 'arc-range-slider'
    const minV = node.minValue ?? 0
    const maxV = Math.max(minV + 1, node.maxValue ?? 100)
    const startDeg = wc.startAngle ?? 150
    const endDeg = wc.endAngle ?? 390
    const totalSpan = Math.max(30, endDeg - startDeg)
    const tSize = wc.trackSize ?? 8
    const thumbR = Math.max(4, (wc.thumbSize ?? 14) / 2)
    const r = Math.max(16, Math.min(w, h) * 0.36)
    const cx = w / 2
    const cy = h / 2 + 6
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const inactiveCol = isDisabled ? '#334155' : (wc.inactiveColor ?? '#334155')
    const activeCol = isDisabled ? '#64748b' : (wc.activeColor ?? '#38bdf8')
    const thumbCol = isDisabled ? '#94a3b8' : (wc.thumbColor ?? '#f8fafc')
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0')
    const unit = node.unit ?? '%'

    const rawLo = wc.rangeMin ?? Math.round(minV + (maxV - minV) * 0.3)
    const rawHi = wc.rangeMax ?? Math.round(minV + (maxV - minV) * 0.8)
    const lo = Math.max(minV, Math.min(maxV, Math.min(rawLo, rawHi)))
    const hi = Math.max(minV, Math.min(maxV, Math.max(rawLo, rawHi)))
    const val = Math.max(minV, Math.min(maxV, node.value ?? 68))

    const pStart = isRange ? (lo - minV) / (maxV - minV) : 0
    const pEnd = isRange ? (hi - minV) / (maxV - minV) : (val - minV) / (maxV - minV)
    const activeStartDeg = startDeg + pStart * totalSpan
    const activeSweep = Math.max(2, (pEnd - pStart) * totalSpan)
    const midR = r - tSize / 2
    const ptAt = (deg: number) => {
      const rad = (deg * Math.PI) / 180
      return { x: cx + Math.cos(rad) * midR, y: cy + Math.sin(rad) * midR }
    }
    const thumb1 = ptAt(activeStartDeg)
    const thumb2 = ptAt(activeStartDeg + activeSweep)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={node.cornerRadius ?? 8} fill={bgCol} stroke={borderCol} strokeWidth={node.strokeWidth ?? 1} />
        <Arc x={cx} y={cy} innerRadius={Math.max(4, r - tSize)} outerRadius={r} angle={totalSpan} rotation={startDeg} fill={inactiveCol} />
        <Arc x={cx} y={cy} innerRadius={Math.max(4, r - tSize)} outerRadius={r} angle={activeSweep} rotation={activeStartDeg} fill={activeCol} />
        {isRange ? <Circle x={thumb1.x} y={thumb1.y} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} /> : null}
        <Circle x={thumb2.x} y={thumb2.y} radius={thumbR} fill={thumbCol} stroke={activeCol} strokeWidth={2} />
        <Text
          x={0}
          y={cy - (node.fontSize ?? 13) / 2}
          width={w}
          align="center"
          text={isRange ? `${lo}-${hi}${unit}` : `${val}${unit}`}
          fill={txtCol}
          fontSize={node.fontSize ?? 13}
          fontStyle={node.fontWeight === 'normal' ? 'normal' : 'bold'}
        />
      </Group>
    )
  }

  if (node.type === 'data-list' || node.type === 'data-tree') {
    const wc = node.widgetConfig ?? {}
    const isTree = node.type === 'data-tree'
    const isDisabled = Boolean(node.disabled)
    const rowH = Math.max(20, wc.rowHeight ?? 32)
    const padX = wc.rowPadding ?? 10
    const rowRadius = wc.rowClipRadius ?? 0
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#cbd5e1')
    const activeCol = isDisabled ? '#64748b' : (wc.activeColor ?? wc.focusBgColor ?? '#38bdf8')
    const striped = wc.striped !== false
    const oddBg = wc.oddRowBgColor ?? 'transparent'
    const evenBg = wc.evenRowBgColor ?? 'rgba(30,41,59,0.45)'
    const showRowLine = wc.bordered !== false
    const rowLineCol = wc.rowLineColor ?? '#1e293b'
    const rowLineW = wc.rowLineWidth ?? 1
    const rowLineDash = wc.rowLineType === 'dashed' ? [4, 3] : wc.rowLineType === 'dotted' ? [2, 2] : undefined
    const showCheck = Boolean(wc.showCheckbox)
    const checkSize = wc.checkIconSize ?? 14
    const checkBorder = wc.checkBorderColor ?? '#64748b'
    const showBadge = Boolean(wc.showBadge)
    const badgeBg = wc.badgeBgColor ?? '#0284c7'
    const badgeTxt = wc.badgeTextColor ?? '#f8fafc'
    const showScroll = wc.showScrollbar !== false
    const scrollW = showScroll ? (wc.scrollbarWidth ?? 6) : 0
    const scrollCol = wc.scrollbarColor ?? '#475569'
    const scrollTrack = wc.scrollbarTrackColor ?? '#0f172a'
    const indent = wc.treeIndent ?? 16
    const expandCol = wc.expandIconColor ?? '#38bdf8'
    const expandSize = wc.expandIconSize ?? 12
    const showLink = isTree && wc.showLinkLine !== false
    const linkCol = wc.linkLineColor ?? '#334155'
    const linkW = wc.linkLineWidth ?? 1
    const linkDash = wc.linkLineType === 'solid' ? undefined : wc.linkLineType === 'dotted' ? [2, 2] : [3, 3]
    const fontSize = node.fontSize ?? 12
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const customItems = wc.items && wc.items.length > 0 ? wc.items : undefined
    const treeRows: Array<{ label: string; level: number; isParent?: boolean }> = isTree
      ? wc.collapsed
        ? [{ label: node.text || '智慧园区', level: 0, isParent: true }]
        : [
            { label: node.text || '智慧园区', level: 0, isParent: true },
            ...(customItems ?? ['1# 动力站', '制冷机组 A', '循环水泵 B']).map((it) => ({ label: it, level: 1 })),
          ]
      : (customItems ?? ['1# 变电柜  正常', '2# 储能舱  充电', '3# 冷却塔  待机']).map((it) => ({ label: it, level: 0 }))

    const contentW = Math.max(20, w - scrollW - 4)
    const maxVisible = Math.max(1, Math.floor((h - 4) / rowH))
    const visibleRows = treeRows.slice(0, maxVisible)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
        {visibleRows.map((row, i) => {
          const ry = 2 + i * rowH
          const isSel = i === 0
          const rowBg = striped ? (i % 2 === 1 ? evenBg : oddBg) : 'transparent'
          const levelOffset = row.level * indent
          const arrowW = isTree ? expandSize + 4 : 0
          const checkX = padX + levelOffset + arrowW
          const textX = checkX + (showCheck ? checkSize + 6 : 0)
          const badgeW = showBadge ? 34 : 0
          const textW = Math.max(12, contentW - textX - padX - badgeW)
          return (
            <Group key={i} y={ry}>
              {rowBg !== 'transparent' ? (
                <Rect x={2} y={0} width={contentW} height={rowH} cornerRadius={rowRadius} fill={rowBg} />
              ) : null}
              {showRowLine && i > 0 ? (
                <Line points={[2, 0, contentW + 2, 0]} stroke={rowLineCol} strokeWidth={rowLineW} dash={rowLineDash} />
              ) : null}
              {showLink && row.level > 0 ? (
                <>
                  <Line
                    points={[padX + indent * 0.4, -rowH / 2, padX + indent * 0.4, rowH / 2]}
                    stroke={linkCol}
                    strokeWidth={linkW}
                    dash={linkDash}
                  />
                  <Line
                    points={[padX + indent * 0.4, rowH / 2, padX + levelOffset - 2, rowH / 2]}
                    stroke={linkCol}
                    strokeWidth={linkW}
                    dash={linkDash}
                  />
                </>
              ) : null}
              {isTree ? (
                <Text
                  x={padX + levelOffset}
                  y={0}
                  width={arrowW}
                  height={rowH}
                  verticalAlign="middle"
                  text={row.isParent ? (wc.collapsed ? '▸' : '▾') : '•'}
                  fill={row.isParent ? expandCol : linkCol}
                  fontSize={expandSize}
                />
              ) : null}
              {showCheck ? (
                <>
                  <Rect
                    x={checkX}
                    y={(rowH - checkSize) / 2}
                    width={checkSize}
                    height={checkSize}
                    cornerRadius={3}
                    fill={isSel ? activeCol : 'transparent'}
                    stroke={isSel ? activeCol : checkBorder}
                    strokeWidth={1.3}
                  />
                  {isSel ? (
                    <Line
                      points={[
                        checkX + checkSize * 0.22,
                        (rowH - checkSize) / 2 + checkSize * 0.52,
                        checkX + checkSize * 0.44,
                        (rowH - checkSize) / 2 + checkSize * 0.74,
                        checkX + checkSize * 0.8,
                        (rowH - checkSize) / 2 + checkSize * 0.28,
                      ]}
                      stroke="#ffffff"
                      strokeWidth={1.6}
                      lineCap="round"
                      lineJoin="round"
                    />
                  ) : null}
                </>
              ) : null}
              <Text
                x={textX}
                y={0}
                width={textW}
                height={rowH}
                align={node.textAlign ?? 'left'}
                verticalAlign="middle"
                text={row.label}
                fill={isSel ? activeCol : txtCol}
                fontSize={fontSize}
                fontStyle={fontStyle}
                ellipsis
                wrap="none"
              />
              {showBadge ? (
                <Group x={contentW - badgeW - 4} y={(rowH - 16) / 2}>
                  <Rect width={badgeW} height={16} cornerRadius={8} fill={badgeBg} />
                  <Text width={badgeW} height={16} align="center" verticalAlign="middle" text={`${i + 1}`} fill={badgeTxt} fontSize={10} />
                </Group>
              ) : null}
            </Group>
          )
        })}
        {showScroll && scrollW > 0 ? (
          <Group x={w - scrollW - 3} y={4}>
            <Rect width={scrollW} height={Math.max(12, h - 8)} cornerRadius={scrollW / 2} fill={scrollTrack} opacity={0.6} />
            <Rect width={scrollW} height={Math.max(18, (h - 8) * 0.45)} cornerRadius={scrollW / 2} fill={scrollCol} />
          </Group>
        ) : null}
      </Group>
    )
  }

  if (node.type === 'icon-group') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const pad = wc.inputPadding ?? 6
    const gap = wc.iconGap ?? 6
    const items = wc.items && wc.items.length > 0 ? wc.items : ['⚡', '❄', '💧', '🔥', '📡']
    const cols = Math.max(1, Math.min(items.length, wc.iconColumns ?? items.length))
    const rows = Math.max(1, Math.ceil(items.length / cols))
    const activeCol = wc.activeColor ?? '#38bdf8'
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1
    const dash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const bdCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0')
    const cellW = Math.max(16, (w - pad * 2 - (cols - 1) * gap) / cols)
    const cellH = Math.max(16, (h - pad * 2 - (rows - 1) * gap) / rows)
    const fSize = node.fontSize ?? 12
    const activeIdx = node.selectedOption ? Math.max(0, items.indexOf(node.selectedOption)) : 0
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={bdCol} strokeWidth={sw} dash={dash} />
        {items.map((ic, i) => {
          const col = i % cols
          const row = Math.floor(i / cols)
          const isAct = !isDisabled && i === activeIdx
          return (
            <Group key={`${ic}-${i}`} x={pad + col * (cellW + gap)} y={pad + row * (cellH + gap)}>
              <Rect
                width={cellW}
                height={cellH}
                cornerRadius={Math.max(2, radius - 2)}
                fill={isAct ? (wc.focusBgColor ?? '#1e293b') : '#1e293b'}
                stroke={isAct ? activeCol : bdCol}
                strokeWidth={1}
              />
              <Text
                width={cellW}
                height={cellH}
                align="center"
                verticalAlign="middle"
                text={ic}
                fill={isAct ? activeCol : txtCol}
                fontSize={fSize}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
              />
            </Group>
          )
        })}
      </Group>
    )
  }

  // ── 表单组件扩展 ──
  if (node.type === 'form-box') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.2} />
        <Rect width={w} height={30} cornerRadius={[10, 10, 0, 0]} fill="#1e293b" />
        <Text x={12} y={8} text={node.text || '设备参数配置表单'} fill="#f1f5f9" fontSize={12} fontStyle="bold" />
        <Text x={12} y={42} text="设备名称" fill="#94a3b8" fontSize={10} />
        <Rect x={12} y={56} width={w - 24} height={26} cornerRadius={4} fill="#020617" stroke="#334155" strokeWidth={1} />
        <Text x={12} y={92} text="告警阈值" fill="#94a3b8" fontSize={10} />
        <Rect x={12} y={106} width={w - 24} height={26} cornerRadius={4} fill="#020617" stroke="#334155" strokeWidth={1} />
        <Rect x={w - 84} y={h - 36} width={72} height={26} cornerRadius={5} fill="#0284c7" />
        <Text x={w - 84} y={h - 36} width={72} height={26} align="center" verticalAlign="middle" text="提交" fill="#fff" fontSize={11} />
      </Group>
    )
  }

  if (
    node.type === 'date-range' ||
    node.type === 'datetime-picker' ||
    node.type === 'datetime-range' ||
    node.type === 'year-picker' ||
    node.type === 'month-picker' ||
    node.type === 'time-picker' ||
    node.type === 'time-range'
  ) {
    const txt: Record<string, string> = {
      'date-range': '📅 2026-11-01 ~ 2026-11-29',
      'datetime-picker': '📅 2026-11-29 14:30:00',
      'datetime-range': '📅 11-28 00:00 ~ 11-29 23:59',
      'year-picker': '📅 2026 年',
      'month-picker': '📅 2026-11 月',
      'time-picker': '🕒 14:30:00',
      'time-range': '🕒 08:00 ~ 18:00',
    }
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={6} fill="#020617" stroke="#475569" strokeWidth={1.5} />
        <Text x={10} y={0} width={w - 20} height={h} verticalAlign="middle" text={txt[node.type]} fill="#cbd5e1" fontSize={12} />
      </Group>
    )
  }

  if (node.type === 'file-upload' || node.type === 'drop-upload') {
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={8}
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth={1.5}
          dash={node.type === 'drop-upload' ? [6, 4] : undefined}
        />
        <Text
          width={w}
          height={h}
          align="center"
          verticalAlign="middle"
          text={node.type === 'drop-upload' ? '☁ 拖拽文件到此上传\n支持 JSON / CSV / PNG' : '⬆ 点击上传文件'}
          fill="#cbd5e1"
          fontSize={12}
        />
      </Group>
    )
  }

  return null
}
