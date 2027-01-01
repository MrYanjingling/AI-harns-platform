import type { Node2D } from '@twin-studio/schema'

import { resolveVideoWallGrid, resolveVideoWallSources } from './videoWallModel'

export function VideoWall2DPreview({
  node,
  mode,
  scale = 1,
}: {
  node: Node2D
  mode: 'edit' | 'preview'
  scale?: number
}) {
  const wc = node.widgetConfig ?? {}
  const grid = resolveVideoWallGrid(node, 2)
  const cells = resolveVideoWallSources(node, grid.total)
  const hasAudio = wc.hasAudio !== false
  const muted = wc.muted !== false
  const autoPlay = wc.autoPlay !== false
  const isPlaying = wc.videoPlay !== false
  const objectFit = wc.objectFit ?? (wc.useTransform !== false ? 'cover' : 'contain')
  const lineScale = Math.max(0.5, scale)

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: node.fill || '#020617',
        border: node.strokeWidth
          ? `${node.strokeWidth}px ${wc.borderType ?? 'solid'} ${node.stroke || '#ffffff'}`
          : 'none',
        borderRadius: node.cornerRadius ?? 0,
      }}
    >
      <div
        className="grid h-full w-full"
        style={{
          gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((cell, index) => {
          const src = cell.url.trim()
          const title = cell.label.trim() || `CAM-${String(index + 1).padStart(2, '0')}`
          return (
            <div
              key={index}
              className="relative min-h-0 min-w-0 overflow-hidden"
              style={{ backgroundColor: '#020618' }}
            >
              {src ? (
                <video
                  src={src}
                  autoPlay={mode === 'preview' && isPlaying && autoPlay}
                  muted={muted || !hasAudio}
                  playsInline
                  loop={Boolean(wc.loop)}
                  className="block h-full w-full"
                  style={{ objectFit, backgroundColor: '#000000' }}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[10px] text-slate-500">
                  <span className="text-sky-400">{title}</span>
                  <span className="max-w-full truncate" title={cell.deviceId || undefined}>
                    {cell.deviceId
                      ? `${cell.deviceId}${cell.channelId ? `:${cell.channelId}` : ''}`
                      : '未配置视频源'}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {grid.rows > 1 && grid.rowLineWidth > 0
        ? Array.from({ length: grid.rows - 1 }, (_, i) => (
            <div
              key={`row-line-${i}`}
              className="pointer-events-none absolute right-0 left-0"
              style={{
                top: `${((i + 1) / grid.rows) * 100}%`,
                height: grid.rowLineWidth * lineScale,
                transform: 'translateY(-50%)',
                background: grid.rowLineColor,
              }}
            />
          ))
        : null}
      {grid.cols > 1 && grid.colLineWidth > 0
        ? Array.from({ length: grid.cols - 1 }, (_, i) => (
            <div
              key={`col-line-${i}`}
              className="pointer-events-none absolute top-0 bottom-0"
              style={{
                left: `${((i + 1) / grid.cols) * 100}%`,
                width: grid.colLineWidth * lineScale,
                transform: 'translateX(-50%)',
                background: grid.colLineColor,
              }}
            />
          ))
        : null}
    </div>
  )
}
