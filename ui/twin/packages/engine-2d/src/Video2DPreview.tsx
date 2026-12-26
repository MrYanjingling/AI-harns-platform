import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef, useState } from 'react'

const CONTROLS_HIDE_DELAY = 3000

export function Video2DPreview({ node, mode }: { node: Node2D; mode: 'edit' | 'preview' }) {
  const wc = node.widgetConfig ?? {}
  const channel = wc.videoChannels?.[0]
  const src = channel?.url || node.mediaUrl || undefined
  const deviceId = channel?.deviceId || wc.videoDeviceId || ''
  const channelId = channel?.channelId || wc.videoChannelId || ''
  const hasAudio = wc.hasAudio !== false
  const muted = wc.muted !== false
  const autoPlay = wc.autoPlay !== false
  const isPlaying = wc.videoPlay !== false
  const wcRec = wc as Record<string, unknown>
  const mediaControlState = wcRec.mediaControlState as string | undefined
  const mediaControlSeq = Number(wcRec.mediaControlSeq) || 0
  const showControls = wc.showControls !== false
  const useTransform = wc.useTransform !== false
  const objectFit = wc.objectFit ?? (useTransform ? 'cover' : 'contain')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const [controlsVisible, setControlsVisible] = useState(false)

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }

  const hideControls = () => {
    clearHideTimer()
    setControlsVisible(false)
  }

  const revealControls = () => {
    if (!showControls) return
    setControlsVisible(true)
    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null
      setControlsVisible(false)
    }, CONTROLS_HIDE_DELAY)
  }

  useEffect(
    () => () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    clearHideTimer()
    setControlsVisible(false)
  }, [src])

  useEffect(() => {
    const el = videoRef.current
    if (!el || mode !== 'preview' || !mediaControlState) return
    if (mediaControlState === 'play') {
      if (el.ended) el.currentTime = 0
      const p = el.play()
      if (p) void p.catch(() => undefined)
    } else if (mediaControlState === 'pause') {
      el.pause()
    } else if (mediaControlState === 'stop') {
      el.pause()
      el.currentTime = 0
    }
  }, [mediaControlState, mediaControlSeq, mode])

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    if (mode !== 'preview' || !isPlaying || !autoPlay) {
      el.pause()
      return
    }
    const play = el.play()
    if (play) void play.catch(() => undefined)
  }, [src, mode, isPlaying, autoPlay])

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: node.fill || '#000000',
        border: node.strokeWidth
          ? `${node.strokeWidth}px ${wc.borderType ?? 'solid'} ${node.stroke || '#ffffff'}`
          : 'none',
        borderRadius: node.cornerRadius ?? 8,
      }}
      onPointerEnter={revealControls}
      onPointerMove={revealControls}
      onPointerLeave={hideControls}
      onPointerCancel={hideControls}
    >
      {src ? (
        <video
          ref={videoRef}
          src={src}
          controls={showControls && controlsVisible}
          autoPlay={mode === 'preview' && isPlaying && autoPlay}
          muted={muted || !hasAudio}
          playsInline
          loop={Boolean(wc.loop)}
          className="block h-full w-full"
          style={{ objectFit, backgroundColor: '#000000' }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] text-slate-500">
          {deviceId
            ? `设备ID: ${deviceId}${channelId ? ` / 通道ID: ${channelId}` : ''}`
            : '请配置视频地址'}
        </div>
      )}
    </div>
  )
}
