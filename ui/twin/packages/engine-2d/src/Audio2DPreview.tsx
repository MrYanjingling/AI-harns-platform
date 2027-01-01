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
  const mediaControlStateRef = useRef(mediaControlState)
  const autoplayBlockedRef = useRef(false)

  useEffect(() => {
    mediaControlStateRef.current = mediaControlState
  }, [mediaControlState])

  const attemptPlay = () => {
    const el = audioRef.current
    if (!el) return
    const p = el.play()
    if (!p) return
    void p
      .then(() => {
        autoplayBlockedRef.current = false
      })
      .catch(() => {
        autoplayBlockedRef.current = true
      })
  }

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
      autoplayBlockedRef.current = false
      return
    }
    if (!src) {
      el.pause()
      return
    }
    if (autoPlay && mediaControlState !== 'pause' && mediaControlState !== 'stop') {
      attemptPlay()
    } else if (!autoPlay && initialSeqRef.current === mediaControlSeq) {
      el.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, mode, autoPlay])

  useEffect(() => {
    if (mode !== 'preview' || !src || !autoPlay) return
    const resumeOnGesture = () => {
      if (!autoplayBlockedRef.current) return
      const state = mediaControlStateRef.current
      if (state === 'pause' || state === 'stop') return
      const el = audioRef.current
      if (!el) return
      if (!el.paused) {
        autoplayBlockedRef.current = false
        return
      }
      attemptPlay()
    }
    const events: Array<keyof DocumentEventMap> = ['pointerdown', 'keydown', 'touchstart']
    for (const eventName of events) {
      document.addEventListener(eventName, resumeOnGesture, true)
    }
    return () => {
      for (const eventName of events) {
        document.removeEventListener(eventName, resumeOnGesture, true)
      }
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
      attemptPlay()
    } else if (mediaControlState === 'pause') {
      el.pause()
      autoplayBlockedRef.current = false
    } else if (mediaControlState === 'stop') {
      el.pause()
      el.currentTime = 0
      autoplayBlockedRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaControlState, mediaControlSeq, mode])

  useEffect(() => {
    const el = audioRef.current
    if (!el || mode !== 'preview' || !autoPlay) return
    const retryIfBlocked = () => {
      if (!autoplayBlockedRef.current) return
      const state = mediaControlStateRef.current
      if (state === 'pause' || state === 'stop') return
      attemptPlay()
    }
    el.addEventListener('canplay', retryIfBlocked)
    return () => el.removeEventListener('canplay', retryIfBlocked)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, mode, autoPlay])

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
        playsInline
        preload={wc.preload ?? 'auto'}
        onLoadedMetadata={(e) => {
          e.currentTarget.volume = vol
          e.currentTarget.playbackRate = rate
        }}
        onEnded={() => {
          if (!wc.loop || mode !== 'preview' || !autoPlay) return
          const state = mediaControlStateRef.current
          if (state === 'pause' || state === 'stop') return
          const el = audioRef.current
          if (!el) return
          el.currentTime = 0
          attemptPlay()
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
