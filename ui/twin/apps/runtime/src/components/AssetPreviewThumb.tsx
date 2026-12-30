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
  const accent = isDashboard ? '#6366f1' : is3d ? '#0ea5e9' : '#38bdf8'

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
        <path d="M16 28V16h12M304 28V16h-12M16 148v12h12M304 148v12h-12" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.4" />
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
