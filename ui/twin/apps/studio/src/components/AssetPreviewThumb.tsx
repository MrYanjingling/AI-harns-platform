import type { Node2D, Node2DType } from '@twin-studio/schema'

import { renderWidgetGlyph } from '@twin-studio/engine-2d'

/** 卡片默认缩略图（新建未保存截图的资源/场景/组态统一展示，保证卡片高度一致且不遮挡菜单） */
export function DefaultCardThumbnail({
  kind = 'scada',
  className = 'h-44 w-full',
}: {
  kind?: string
  className?: string
}) {
  const is3d = kind === 'scene3d' || kind === 'model' || kind === 'composite-model' || kind === 'special'
  const isDashboard = kind === 'dashboard'
  const isPanel = kind === 'panel'
  const isSymbol = kind === 'symbol'
  const accent = isDashboard ? '#6366f1' : is3d ? '#0ea5e9' : isPanel ? '#10b981' : '#38bdf8'

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#0b1220] select-none ${className}`}
    >
      <svg
        viewBox="0 0 320 176"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${kind}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.8" />
          </pattern>
          <radialGradient id={`glow-${kind}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0b1220" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="176" fill={`url(#grid-${kind})`} />
        <rect width="320" height="176" fill={`url(#glow-${kind})`} />
        {/* 四角取景准星 */}
        <path d="M16 28V16h12M304 28V16h-12M16 148v12h12M304 148v12h-12" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.4" />
        {/* 中心主题示意矢量 */}
        {is3d ? (
          <g transform="translate(160 88)" stroke={accent} fill="none" strokeWidth="1.8" strokeLinejoin="round">
            <polygon points="0,-32 30,-15 30,17 0,34 -30,17 -30,-15" fill={accent} fillOpacity="0.1" />
            <path d="M0,-32 L0,2 M0,2 L30,-15 M0,2 L-30,-15" strokeOpacity="0.85" />
          </g>
        ) : isDashboard ? (
          <g transform="translate(160 88)" stroke={accent} fill="none" strokeWidth="1.6">
            <rect x="-46" y="-28" width="92" height="56" rx="6" fill={accent} fillOpacity="0.08" />
            <rect x="-36" y="-18" width="28" height="16" rx="2" fill={accent} fillOpacity="0.18" />
            <rect x="0" y="-18" width="36" height="16" rx="2" fill={accent} fillOpacity="0.12" />
            <path d="M-34 18 L-16 8 L0 14 L18 4 L34 12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : isPanel ? (
          <g transform="translate(160 88)" stroke={accent} fill="none" strokeWidth="1.6">
            <rect x="-42" y="-30" width="84" height="60" rx="6" fill={accent} fillOpacity="0.08" />
            <line x1="-42" y1="-16" x2="42" y2="-16" strokeOpacity="0.6" />
            <circle cx="-30" cy="-23" r="2.2" fill={accent} />
            <rect x="-32" y="-6" width="64" height="10" rx="2" fill={accent} fillOpacity="0.16" />
            <rect x="-32" y="10" width="44" height="10" rx="2" fill={accent} fillOpacity="0.12" />
          </g>
        ) : isSymbol ? (
          <g transform="translate(160 88)" stroke={accent} fill="none" strokeWidth="1.8">
            <circle cx="0" cy="0" r="26" fill={accent} fillOpacity="0.09" strokeDasharray="4 3" />
            <rect x="-13" y="-13" width="26" height="26" rx="5" fill={accent} fillOpacity="0.18" />
            <circle cx="0" cy="0" r="5" fill={accent} />
          </g>
        ) : (
          <g transform="translate(160 88)" stroke={accent} fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="-44" y="-18" width="24" height="36" rx="4" fill={accent} fillOpacity="0.14" />
            <circle cx="0" cy="0" r="14" fill={accent} fillOpacity="0.14" />
            <rect x="20" y="-18" width="24" height="36" rx="4" fill={accent} fillOpacity="0.14" />
            <line x1="-20" y1="0" x2="-14" y2="0" />
            <line x1="14" y1="0" x2="20" y2="0" />
          </g>
        )}
      </svg>
    </div>
  )
}

/** 将 2D 节点数组渲染为轻量化实时 SVG 缩略图，供「素材 → 图标」与「资源库」卡片预览 */
export function Nodes2DThumbnail({
  nodes,
  width = 160,
  height = 120,
  backgroundColor = '#0b1220',
  className = 'h-14 w-full rounded',
  fitBounds = true,
}: {
  nodes: Node2D[]
  width?: number
  height?: number
  backgroundColor?: string
  className?: string
  fitBounds?: boolean
}) {
  const safeW = Math.max(20, width)
  const safeH = Math.max(20, height)
  // 若节点超出默认画板，自动计算包围盒以便完整居中显示
  let minX = 0
  let minY = 0
  let maxX = safeW
  let maxY = safeH
  if (fitBounds && nodes.length > 0) {
    minX = Math.min(...nodes.map((n) => n.x))
    minY = Math.min(...nodes.map((n) => n.y))
    maxX = Math.max(...nodes.map((n) => n.x + Math.max(20, n.width)))
    maxY = Math.max(...nodes.map((n) => n.y + Math.max(20, n.height)))
  }
  const pad = fitBounds ? 8 : 0
  const vbX = minX - pad
  const vbY = minY - pad
  const vbW = Math.max(fitBounds ? 40 : 1, maxX - minX + pad * 2)
  const vbH = Math.max(fitBounds ? 40 : 1, maxY - minY + pad * 2)

  return (
    <svg
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={{ backgroundColor }}
    >
      {nodes
        .filter((n) => n.visible !== false)
        .map((n) => {
          const w = Math.max(12, n.width)
          const h = Math.max(12, n.height)
          const stroke = n.dashEnabled ? n.dashColor || n.stroke : n.stroke
          const sw = Math.max(1, n.strokeWidth || 1.5)
          const dash =
            n.dashEnabled || n.borderPattern === 'dashed'
              ? '6 4'
              : n.borderPattern === 'dotted'
                ? '2 3'
                : undefined
          const transform = n.rotation
            ? `rotate(${n.rotation} ${n.x + w / 2} ${n.y + h / 2})`
            : undefined

          if (n.type === 'image' && n.imageUrl) {
            return (
              <image
                key={n.id}
                href={n.imageUrl}
                x={n.x}
                y={n.y}
                width={w}
                height={h}
                opacity={n.opacity}
                preserveAspectRatio={n.imageStretch === 'fill' ? 'none' : 'xMidYMid meet'}
                transform={transform}
              />
            )
          }
          if (n.type === 'circle') {
            const r = Math.min(w, h) / 2
            return (
              <circle
                key={n.id}
                cx={n.x + r}
                cy={n.y + r}
                r={r}
                fill={n.fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
                opacity={n.opacity}
                transform={transform}
              />
            )
          }
          if (n.type === 'ellipse') {
            return (
              <ellipse
                key={n.id}
                cx={n.x + w / 2}
                cy={n.y + h / 2}
                rx={w / 2}
                ry={h / 2}
                fill={n.fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
                opacity={n.opacity}
                transform={transform}
              />
            )
          }
          if (n.type === 'triangle') {
            return (
              <polygon
                key={n.id}
                points={`${n.x + w / 2},${n.y} ${n.x + w},${n.y + h} ${n.x},${n.y + h}`}
                fill={n.fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
                opacity={n.opacity}
                transform={transform}
              />
            )
          }
          if (n.type === 'diamond') {
            return (
              <polygon
                key={n.id}
                points={`${n.x + w / 2},${n.y} ${n.x + w},${n.y + h / 2} ${n.x + w / 2},${n.y + h} ${n.x},${n.y + h / 2}`}
                fill={n.fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
                opacity={n.opacity}
                transform={transform}
              />
            )
          }
          if (n.type === 'line' || n.type === 'pipe2d' || n.type === 'edge' || n.type === 'cross-line' || n.type === 'bus-line') {
            const pts = (n.points ?? [
              [n.x, n.y + h / 2],
              [n.x + w, n.y + h / 2],
            ])
              .map(([px, py]) => `${px},${py}`)
              .join(' ')
            return (
              <polyline
                key={n.id}
                points={pts}
                fill="none"
                stroke={stroke}
                strokeWidth={Math.max(2, sw)}
                strokeDasharray={n.type === 'pipe2d' ? '8 5' : dash}
                opacity={n.opacity}
              />
            )
          }
          if (n.type === 'text') {
            return (
              <text
                key={n.id}
                x={n.x + w / 2}
                y={n.y + h / 2}
                fill={n.textColor ?? stroke}
                fontSize={Math.max(10, Math.min(20, n.fontSize))}
                textAnchor="middle"
                dominantBaseline="middle"
                opacity={n.opacity}
              >
                {(n.text ?? n.name).slice(0, 8)}
              </text>
            )
          }
          return (
            <g key={n.id} opacity={n.opacity} transform={transform}>
              <rect
                x={n.x}
                y={n.y}
                width={w}
                height={h}
                rx={n.cornerRadius ?? 6}
                fill={n.fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
              />
              {n.type === 'symbol' ? (
                <circle
                  cx={n.x + w / 2}
                  cy={n.y + h * 0.45}
                  r={Math.min(w, h) * 0.24}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={2}
                />
              ) : null}
            </g>
          )
        })}
    </svg>
  )
}

/** 为全部 2D 组件提供独立可视化图形缩略图（统一委托给 widgets/ 按分类注册的组件文件） */
export function ComponentGlyph({ type, className = 'size-8' }: { type: Node2DType; className?: string }) {
  const registered = renderWidgetGlyph(type, className)
  if (registered) return <>{registered}</>

  const sky = `${className} shrink-0 text-sky-400`
  const pur = `${className} shrink-0 text-violet-400`

  switch (type) {
    case 'image':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><circle cx="10" cy="11" r="2" fill="currentColor" /><path d="M4 20l6-6 4 4 4-4 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
    case 'panel-kpi':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><rect x="3" y="5" width="22" height="3" rx="1" fill="currentColor" /><text x="14" y="18" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="bold">86k</text></svg>
    case 'panel-status':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><circle cx="8" cy="11" r="2" fill="#22c55e" /><rect x="6" y="17" width="16" height="3" rx="1.5" fill="currentColor" fillOpacity="0.3" /><rect x="6" y="17" width="11" height="3" rx="1.5" fill="currentColor" /></svg>
    case 'panel-alarm':
      return <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-rose-400`}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><path d="M14 9v6m0 3h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
    case 'panel-header':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="2" y="9" width="24" height="10" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.5" /><line x1="5" y1="14" x2="9" y2="14" stroke="currentColor" strokeWidth="1.6" /><line x1="19" y1="14" x2="23" y2="14" stroke="currentColor" strokeWidth="1.6" /></svg>
    case 'panel-split':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><line x1="14" y1="5" x2="14" y2="23" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" /></svg>
    case 'panel':
      return <svg viewBox="0 0 28 28" className={sky}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><line x1="3" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="1.4" /></svg>
    default:
      return <svg viewBox="0 0 28 28" className={pur}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" /><line x1="8" y1="14" x2="20" y2="14" stroke="currentColor" strokeWidth="1.6" /></svg>
  }
}
