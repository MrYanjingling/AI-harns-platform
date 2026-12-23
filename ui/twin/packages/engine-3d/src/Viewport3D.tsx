import { useEffect, useRef } from 'react'

import { ThreeSceneEngine } from './ThreeSceneEngine'

import type { Viewport3DProps } from './types'

/** React wrapper hosting the imperative Three.js scene engine for the 3D editor viewport. */
export function Viewport3D(props: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<ThreeSceneEngine | null>(null)
  const propsRef = useRef(props)
  propsRef.current = props

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const engine = new ThreeSceneEngine(container, propsRef.current)
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setProps(props)
  })

  return <div ref={containerRef} className="relative h-full w-full overflow-hidden" data-viewport-3d />
}
