import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef } from 'react'

export function Audio2DPreview({
  node,
  mode,
  borderDash,
  borderDashOffset,
}: {
  node: Node2D
  mode: 'edit' | 'preview'
  borderDash?: number[]
  borderDashOffset?: number
}) {
  const wc = node.widgetConfig ?? {}
  const src = node.mediaUrl || undefined
  const muted = wc.muted !== undefined ? Boolean(wc.muted) : false
  const rawVol = wc.volume ?? 1
  const volume = Math.max(0, Math.min(1, rawVol > 1 ? rawVol / 100 : rawVol))
  const vol = muted ? 0 : volume
  const rate = Math.max(0.5, Math.min(2, wc.playbackRate ?? 1))
  const autoPlay = wc.autoPlay !== false
  const wcRec = wc as Record<string, unknown>
  const mediaControlState = typeof wcRec.mediaControlState === 'string' ? wcRec.mediaControlState : undefined
  const mediaControlSeq = Number(wcRec.mediaControlSeq) || 0

  const strokeWidth = Math.max(0, node.strokeWidth ?? 0)
  const radius = Math.max(0, node.cornerRadius ?? 0)
  const hasPatternBorder = strokeWidth > 0 && Boolean(borderDash && borderDash.length > 0)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const initialSeqRef = useRef(mediaControlSeq)

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.volume = vol
    el.playbackRate = rate
    el.muted = muted
  }, [vol, rate, muted])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    if (mode !== 'preview') {
      el.pause()
      return
    }
    if (!src) {
      el.pause()
      return
    }
    if (autoPlay && mediaControlState !== 'pause' && mediaControlState !== 'stop') {
      const p = el.play()
      if (p) void p.catch(() => undefined)
    } else if (!autoPlay && initialSeqRef.current === mediaControlSeq) {
      el.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, mode, autoPlay])

  useEffect(() => {
    const el = audioRef.current
    if (!el || mode !== 'preview' || !mediaControlState) return
    if (mediaControlState === 'play') {
      if (el.ended) {
        el.currentTime = 0
      }
      const p = el.play()
      if (p) void p.catch(() => undefined)
    } else if (mediaControlState === 'pause') {
      el.pause()
    } else if (mediaControlState === 'stop') {
      el.pause()
      el.currentTime = 0
    }
  }, [mediaControlState, mediaControlSeq, mode])

  return (
    <div className="relative h-full w-full">
      <audio
        ref={audioRef}
        src={src}
        title={node.text?.trim() || undefined}
        controls={wc.showControls !== false}
        autoPlay={mode === 'preview' && autoPlay}
        loop={Boolean(wc.loop)}
        muted={muted}
        preload={wc.preload ?? 'auto'}
        onLoadedMetadata={(e) => {
          e.currentTarget.volume = vol
          e.currentTarget.playbackRate = rate
        }}
        className="h-full w-full"
        style={{
          background: node.fill || '#ffffff',
          border:
            strokeWidth > 0 && !hasPatternBorder
              ? `${strokeWidth}px ${wc.borderType ?? 'solid'} ${node.stroke || '#ffffff'}`
              : 'none',
          borderRadius: radius,
        }}
      />
      {hasPatternBorder ? (
        <svg
          viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          <rect
            x={strokeWidth / 2}
            y={strokeWidth / 2}
            width={Math.max(0, node.width - strokeWidth)}
            height={Math.max(0, node.height - strokeWidth)}
            rx={radius}
            ry={radius}
            fill="none"
            stroke={node.stroke || '#ffffff'}
            strokeWidth={strokeWidth}
            strokeDasharray={borderDash?.join(' ')}
            strokeDashoffset={borderDashOffset}
          />
        </svg>
      ) : null}
    </div>
  )
}
