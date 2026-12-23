import { useId } from 'react'

import type { Node3DType } from '@twin-studio/schema'

export interface Twin3DIconProps {
  type: Node3DType
  className?: string
}

/**
 * Light-blue isometric SVG glyphs for the 3D asset library.
 * Every glyph shares the same sky-blue gradient palette and isometric angle so
 * the component grid stays visually consistent with the CDP asset browser.
 */
export function Twin3DIcon({ type, className }: Twin3DIconProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const top = `url(#t3d-top-${uid})`
  const mid = `url(#t3d-mid-${uid})`
  const deep = `url(#t3d-deep-${uid})`
  const light = `url(#t3d-light-${uid})`

  const cube = (x = 11, y = 13, w = 26, h = 15, d = 11, fillTop = top, fillLeft = mid, fillRight = deep) => (
    <g>
      <ellipse cx={x + w / 2} cy={y + h + d - 1} rx={w / 2 + 2} ry={3.5} fill="#0c4a6e" opacity="0.16" />
      <polygon points={`${x + w / 2},${y - d * 0.62} ${x + w},${y + d * 0.02} ${x + w / 2},${y + d * 0.68} ${x},${y + d * 0.02}`} fill={fillTop} />
      <polygon points={`${x},${y + d * 0.02} ${x + w / 2},${y + d * 0.68} ${x + w / 2},${y + h + d * 0.68} ${x},${y + h + d * 0.02}`} fill={fillLeft} />
      <polygon points={`${x + w},${y + d * 0.02} ${x + w / 2},${y + d * 0.68} ${x + w / 2},${y + h + d * 0.68} ${x + w},${y + h + d * 0.02}`} fill={fillRight} />
      <polygon
        points={`${x + w / 2},${y - d * 0.62} ${x + w},${y + d * 0.02} ${x + w},${y + d * 0.02 + 1.5} ${x + w / 2},${y - d * 0.62 + 1.5}`}
        fill="#e0f2fe"
        opacity="0.55"
      />
    </g>
  )

  const plate = (points: string, stroke = false) => (
    <g>
      <polygon points={points} fill={top} stroke={stroke ? '#e0f2fe' : undefined} strokeWidth={stroke ? 1.2 : undefined} />
      <polygon points={points} fill="none" stroke={deep} strokeWidth="1.2" opacity="0.55" />
    </g>
  )

  let glyph: React.ReactNode

  switch (type) {
    case 'pipe':
      glyph = (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 32 L19 26 L19 16 L31 9" stroke={deep} strokeWidth="9" />
          <path d="M8 31 L19 25 L19 15 L31 8" stroke={light} strokeWidth="6" />
          <path d="M8 30 L19 24 L19 14 L31 7" stroke="#f0f9ff" strokeWidth="1.6" opacity="0.8" />
          <ellipse cx="8.5" cy="32" rx="4.5" ry="4" fill={mid} stroke={deep} strokeWidth="1.4" />
          <ellipse cx="31" cy="9" rx="4.2" ry="3.8" fill={top} stroke={deep} strokeWidth="1.4" />
          <path d="M16 26.5 L22 23.3" stroke={mid} strokeWidth="2.2" opacity="0.9" />
        </g>
      )
      break
    case 'polyline':
      glyph = (
        <g>
          <path d="M7 34 L16 21 L25 28 L40 12" fill="none" stroke={deep} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7 33 L16 20 L25 27 L40 11" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {[
            [7, 33],
            [16, 20],
            [25, 27],
            [40, 11],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.6" fill={top} stroke={deep} strokeWidth="1.3" />
          ))}
        </g>
      )
      break
    case 'shape-polygon':
      glyph = (
        <g>
          <polygon points="14,8 34,11 41,24 31,39 12,39 6,23" fill={mid} />
          <polygon points="14,8 34,11 28,22 10,21" fill={top} />
          <polygon points="41,24 31,39 23,29 28,22" fill={deep} />
          <polygon points="6,23 10,21 23,29 31,39 12,39" fill={light} opacity="0.85" />
          <polyline points="14,8 34,11 41,24 31,39 12,39 6,23 14,8" fill="none" stroke={deep} strokeWidth="1.5" />
        </g>
      )
      break
    case 'box':
      glyph = cube()
      break
    case 'rect':
      glyph = (
        <g>
          <ellipse cx="24" cy="37" rx="17" ry="4" fill="#0c4a6e" opacity="0.14" />
          <polygon points="24,12 43,23 24,34 5,23" fill={mid} />
          <polygon points="24,8 43,19 24,30 5,19" fill={top} />
          <polygon points="5,19 24,30 24,34 5,23" fill={light} />
          <polygon points="43,19 24,30 24,34 43,23" fill={deep} />
        </g>
      )
      break
    case 'rounded-rect':
      glyph = (
        <g>
          <ellipse cx="24" cy="37" rx="16" ry="4" fill="#0c4a6e" opacity="0.14" />
          <path d="M18 11 Q24 7 30 11 L41 21 Q45 24 41 28 L30 38 Q24 42 18 38 L7 28 Q3 24 7 21 Z" fill={mid} />
          <path d="M18 8 Q24 4.5 30 8 L41 17 Q45 20 41 24 L30 33 Q24 37 18 33 L7 24 Q3 20 7 17 Z" fill={top} />
          <path d="M7 24 L18 33 Q24 37 30 33 L41 24 L41 28 L30 38 Q24 42 18 38 L7 28 Z" fill={deep} opacity="0.8" />
        </g>
      )
      break
    case 'star': {
      const pts: string[] = []
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? 18 : 7.5
        const a = (Math.PI / 5) * i - Math.PI / 2
        pts.push(`${(24 + Math.cos(a) * r).toFixed(1)},${(24 + Math.sin(a) * r).toFixed(1)}`)
      }
      glyph = (
        <g>
          <polygon points={pts.join(' ')} fill={mid} transform="translate(0 3)" />
          <polygon points={pts.join(' ')} fill={top} stroke={light} strokeWidth="1.3" />
          <polygon points={pts.join(' ')} fill={deep} opacity="0.18" transform="translate(2 2)" />
        </g>
      )
      break
    }
    case 'triangle':
      glyph = (
        <g>
          <ellipse cx="24" cy="40" rx="18" ry="3.5" fill="#0c4a6e" opacity="0.14" />
          <polygon points="24,7 44,38 4,38" fill={mid} />
          <polygon points="24,7 34,23 14,23" fill={top} />
          <polygon points="24,7 44,38 34,38 24,20" fill={deep} />
          <polyline points="24,7 44,38 4,38 24,7" fill="none" stroke={light} strokeWidth="1.2" />
        </g>
      )
      break
    case 'right-triangle':
      glyph = (
        <g>
          <ellipse cx="24" cy="40" rx="17" ry="3.5" fill="#0c4a6e" opacity="0.14" />
          <polygon points="8,8 8,38 42,38" fill={mid} />
          <polygon points="8,8 18,8 18,28 8,38" fill={top} />
          <polygon points="8,38 18,28 42,38" fill={deep} />
          <polyline points="8,8 8,38 42,38 8,8" fill="none" stroke={light} strokeWidth="1.2" />
        </g>
      )
      break
    case 'parallelogram':
      glyph = (
        <g>
          <ellipse cx="24" cy="39" rx="17" ry="3.5" fill="#0c4a6e" opacity="0.14" />
          <polygon points="15,10 43,10 33,38 5,38" fill={mid} />
          <polygon points="15,10 43,10 38,20 10,20" fill={top} />
          <polygon points="10,20 38,20 33,38 5,38" fill={light} />
          <polyline points="15,10 43,10 33,38 5,38 15,10" fill="none" stroke={deep} strokeWidth="1.2" />
        </g>
      )
      break
    case 'trapezoid':
      glyph = (
        <g>
          <ellipse cx="24" cy="39" rx="17" ry="3.5" fill="#0c4a6e" opacity="0.14" />
          <polygon points="15,9 33,9 43,38 5,38" fill={mid} />
          <polygon points="15,9 33,9 36,19 12,19" fill={top} />
          <polygon points="12,19 36,19 43,38 5,38" fill={light} />
          <polyline points="15,9 33,9 43,38 5,38 15,9" fill="none" stroke={deep} strokeWidth="1.2" />
        </g>
      )
      break
    case 'sphere':
      glyph = (
        <g>
          <ellipse cx="24" cy="39" rx="15" ry="3.5" fill="#0c4a6e" opacity="0.16" />
          <circle cx="24" cy="23" r="16" fill={deep} />
          <circle cx="24" cy="23" r="16" fill={mid} />
          <path d="M12 16 A16 16 0 0 1 34 9 A19 15 0 0 0 12 16 Z" fill={light} opacity="0.8" />
          <ellipse cx="18" cy="17" rx="5" ry="3.2" fill="#f0f9ff" opacity="0.8" transform="rotate(-28 18 17)" />
          <circle cx="24" cy="23" r="16" fill="none" stroke={deep} strokeWidth="1.2" opacity="0.5" />
        </g>
      )
      break
    case 'cylinder':
      glyph = (
        <g>
          <ellipse cx="24" cy="39" rx="14" ry="3.5" fill="#0c4a6e" opacity="0.15" />
          <path d="M10 15 L10 34 A14 6 0 0 0 38 34 L38 15 Z" fill={mid} />
          <path d="M24 21 L38 15 L38 34 A14 6 0 0 1 24 40 Z" fill={deep} opacity="0.85" />
          <ellipse cx="24" cy="15" rx="14" ry="5.5" fill={top} />
          <ellipse cx="24" cy="15" rx="14" ry="5.5" fill="none" stroke={light} strokeWidth="1.2" />
          <path d="M10 15 L10 34" stroke={light} strokeWidth="2" opacity="0.6" />
        </g>
      )
      break
    case 'torus':
      glyph = (
        <g>
          <ellipse cx="24" cy="38" rx="16" ry="3.5" fill="#0c4a6e" opacity="0.15" />
          <ellipse cx="24" cy="23" rx="18" ry="10.5" fill={mid} />
          <ellipse cx="24" cy="21" rx="18" ry="10.5" fill={top} />
          <ellipse cx="24" cy="21" rx="8.5" ry="4.6" fill="#0c4a6e" opacity="0.85" />
          <path d="M7 21 A18 10.5 0 0 0 41 21 L41 23 A18 10.5 0 0 1 7 23 Z" fill={deep} />
          <ellipse cx="24" cy="21" rx="8.5" ry="4.6" fill="none" stroke={light} strokeWidth="1.1" opacity="0.7" />
        </g>
      )
      break
    case 'cone':
      glyph = (
        <g>
          <ellipse cx="24" cy="37" rx="15" ry="4.5" fill="#0c4a6e" opacity="0.15" />
          <path d="M24 7 L38 34 A14 5 0 0 1 10 34 Z" fill={mid} />
          <path d="M24 7 L26 39 A14 5 0 0 1 10 34 Z" fill={top} opacity="0.85" />
          <path d="M24 7 L38 34 A14 5 0 0 1 26 39 Z" fill={deep} opacity="0.8" />
          <ellipse cx="24" cy="34" rx="14" ry="5" fill={light} opacity="0.55" />
          <path d="M24 7 L38 34" stroke={light} strokeWidth="1.2" />
        </g>
      )
      break
    case 'point-cloud': {
      const dots: Array<[number, number, number]> = [
        [12, 20, 2.4],
        [17, 13, 2],
        [23, 16, 2.8],
        [29, 10, 2],
        [34, 16, 2.4],
        [39, 22, 1.8],
        [15, 27, 2.2],
        [21, 24, 2.6],
        [27, 21, 2.2],
        [33, 26, 2.6],
        [19, 34, 2],
        [26, 31, 2.4],
        [32, 35, 1.8],
        [24, 38, 1.6],
      ]
      glyph = (
        <g>
          {dots.map(([cx, cy, r], index) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r={r} fill={index % 3 === 0 ? light : index % 3 === 1 ? mid : top} />
              <circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.35} fill="#f0f9ff" opacity="0.75" />
            </g>
          ))}
        </g>
      )
      break
    }
    case 'gif-panel':
      glyph = (
        <g>
          <rect x="7" y="11" width="34" height="26" rx="5" fill={mid} />
          <rect x="7" y="9" width="34" height="26" rx="5" fill={top} />
          <rect x="10" y="12" width="28" height="20" rx="2.5" fill="#0c4a6e" opacity="0.78" />
          <text x="24" y="26.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#e0f2fe" fontFamily="sans-serif">
            GIF
          </text>
          <circle cx="37" cy="31" r="2.2" fill={light} />
        </g>
      )
      break
    case 'frame-seq':
      glyph = (
        <g>
          <rect x="5" y="12" width="12" height="24" rx="2" fill={mid} opacity="0.75" />
          <rect x="18" y="9" width="13" height="30" rx="2.5" fill={top} />
          <rect x="32" y="12" width="11" height="24" rx="2" fill={deep} opacity="0.65" />
          {[14, 20, 26, 32].map((y) => (
            <rect key={y} x="5.8" y={y} width="1.6" height="2.4" rx="0.6" fill="#e0f2fe" opacity="0.8" />
          ))}
          <polygon points="21.5,19 28,24 21.5,29" fill="#e0f2fe" opacity="0.9" />
        </g>
      )
      break
    case 'sprite-sheet':
      glyph = (
        <g>
          <rect x="6" y="8" width="36" height="32" rx="4" fill={deep} opacity="0.5" />
          <rect x="8" y="10" width="32" height="28" rx="3" fill={top} />
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={11 + col * 9.6}
                y={13 + row * 8}
                width="7.2"
                height="6"
                rx="1.4"
                fill={(row + col) % 2 === 0 ? mid : light}
              />
            )),
          )}
        </g>
      )
      break
    case 'video-panel':
      glyph = (
        <g>
          <rect x="5" y="10" width="38" height="26" rx="4.5" fill={deep} opacity="0.7" />
          <rect x="7" y="8" width="36" height="25" rx="4" fill={mid} />
          <rect x="10" y="11" width="30" height="19" rx="2" fill="#0c4a6e" opacity="0.75" />
          <polygon points="21,15 30,20.5 21,26" fill="#e0f2fe" />
          <rect x="17" y="35.5" width="14" height="2.6" rx="1.3" fill={deep} />
        </g>
      )
      break
    case 'video-fusion':
      glyph = (
        <g>
          <rect x="4" y="8" width="26" height="20" rx="3.5" fill={top} />
          <rect x="7" y="11" width="20" height="14" rx="1.6" fill="#0c4a6e" opacity="0.7" />
          <rect x="18" y="18" width="26" height="20" rx="3.5" fill={deep} />
          <rect x="21" y="21" width="20" height="14" rx="1.6" fill="#f59e0b" opacity="0.65" />
          <circle cx="31" cy="28" r="4.2" fill="#fde68a" opacity="0.85" />
          <path d="M11 18 Q15 13 21 15" fill="none" stroke={light} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )
      break
    case 'camera-projection':
      glyph = (
        <g>
          <polygon points="29,16 45,8 45,40 29,30" fill={top} opacity="0.5" />
          <polygon points="29,19 42,14 42,36 29,28" fill={mid} opacity="0.35" />
          <rect x="8" y="13" width="21" height="14" rx="3.5" fill={mid} />
          <rect x="8" y="11" width="21" height="14" rx="3.5" fill={top} />
          <circle cx="28" cy="18" r="4.6" fill={deep} />
          <circle cx="28" cy="18" r="2.3" fill="#e0f2fe" />
          <rect x="12" y="27" width="4" height="8" rx="1.4" fill={deep} />
          <rect x="8" y="34" width="14" height="3.2" rx="1.6" fill={deep} />
        </g>
      )
      break
    case 'projection-model':
      glyph = (
        <g>
          <polygon points="24,26 42,36 24,45 6,36" fill={mid} opacity="0.55" />
          <polygon points="24,21 40,30 24,39 8,30" fill={light} opacity="0.55" />
          <polygon points="24,7 32,12 32,21 24,26 16,21 16,12" fill={top} />
          <polygon points="24,7 32,12 24,17 16,12" fill={light} />
          <polygon points="16,12 24,17 24,26 16,21" fill={mid} />
          <polygon points="32,12 24,17 24,26 32,21" fill={deep} />
          <path d="M24 30 L34 34" stroke={deep} strokeWidth="1.4" strokeDasharray="2 2" />
        </g>
      )
      break
    case 'video-projection':
      glyph = (
        <g>
          <rect x="5" y="9" width="17" height="11" rx="3" fill={top} />
          <polygon points="20,15 42,6 42,34 20,24" fill={light} opacity="0.45" />
          <rect x="25" y="7" width="18" height="15" rx="2.4" fill={deep} />
          <rect x="27" y="9" width="14" height="11" rx="1.4" fill="#0c4a6e" opacity="0.7" />
          <polygon points="32,11.5 37,14.5 32,17.5" fill="#e0f2fe" />
          <rect x="25" y="22" width="18" height="9" rx="2.4" fill={mid} />
          <rect x="27" y="24" width="14" height="5" rx="1.2" fill="#0c4a6e" opacity="0.65" />
          <rect x="9" y="25" width="5" height="9" rx="1.5" fill={deep} />
        </g>
      )
      break
    case 'zone-region':
      glyph = (
        <g>
          <polygon points="24,11 43,22 24,34 5,22" fill={top} opacity="0.55" />
          <polygon points="24,15 37,22.5 24,30 11,22.5" fill={mid} opacity="0.5" />
          <polygon
            points="24,11 43,22 24,34 5,22"
            fill="none"
            stroke={deep}
            strokeWidth="1.8"
            strokeDasharray="4 2.6"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="22.5" r="3" fill={deep} />
          <path d="M24 22.5 L24 16" stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )
      break
    case 'light':
    case 'orbit-track':
      glyph = (
        <g>
          <circle cx="24" cy="22" r="10" fill={top} />
          <circle cx="24" cy="22" r="5" fill={light} opacity="0.8" />
          {Array.from({ length: 8 }, (_, index) => {
            const a = (Math.PI * 2 * index) / 8
            return (
              <line
                key={index}
                x1={24 + Math.cos(a) * 13}
                y1={22 + Math.sin(a) * 13}
                x2={24 + Math.cos(a) * 18}
                y2={22 + Math.sin(a) * 18}
                stroke={mid}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )
          })}
          {type === 'orbit-track' ? (
            <ellipse cx="24" cy="26" rx="19" ry="6" fill="none" stroke={deep} strokeWidth="1.6" opacity="0.65" />
          ) : null}
        </g>
      )
      break
    case 'clipbox':
      glyph = (
        <g>
          <polygon points="24,8 42,18 24,28 6,18" fill={top} opacity="0.5" />
          <polygon points="6,18 24,28 24,40 6,30" fill={mid} opacity="0.45" />
          <polygon points="42,18 24,28 24,40 42,30" fill={deep} opacity="0.45" />
          <polygon points="24,8 42,18 24,28 6,18" fill="none" stroke={deep} strokeWidth="1.6" strokeDasharray="3.5 2" />
          <polygon points="24,18 39,26.5 24,35 9,26.5" fill="#e0f2fe" opacity="0.55" stroke={deep} strokeWidth="1.2" />
        </g>
      )
      break
    case 'flow-light':
      glyph = (
        <g fill="none" strokeLinecap="round">
          <path d="M7 33 C14 12, 24 42, 41 15" stroke={mid} strokeWidth="5" opacity="0.5" />
          <path d="M7 33 C14 12, 24 42, 41 15" stroke={deep} strokeWidth="1.8" />
          <path d="M10 28 C16 15, 24 36, 38 18" stroke={light} strokeWidth="2.2" />
          <circle cx="15" cy="24" r="2.6" fill={top} stroke={deep} strokeWidth="1" />
          <circle cx="26" cy="30" r="2.2" fill={top} stroke={deep} strokeWidth="1" />
          <circle cx="34" cy="20" r="2.4" fill={top} stroke={deep} strokeWidth="1" />
        </g>
      )
      break
    case 'heatmap3d':
      glyph = (
        <g>
          <polygon points="24,10 43,21 24,33 5,21" fill={top} opacity="0.6" />
          {[
            [17, 19, 4.8],
            [24, 16, 3.6],
            [29, 22, 4.4],
            [20, 25, 3.8],
            [33, 26, 3.2],
          ].map(([cx, cy, r], index) => (
            <circle key={index} cx={cx} cy={cy} r={r} fill={index === 0 ? deep : index === 2 ? mid : light} opacity="0.85" />
          ))}
          <polygon points="24,10 43,21 24,33 5,21" fill="none" stroke={deep} strokeWidth="1.2" />
          <polygon points="24,33 43,21 43,26 24,38 5,26 5,21" fill={deep} opacity="0.45" />
        </g>
      )
      break
    case 'mirror':
      glyph = (
        <g>
          <rect x="12" y="7" width="24" height="34" rx="6" fill={mid} />
          <rect x="14" y="9" width="20" height="30" rx="4.5" fill={light} />
          <path d="M17 32 L29 12" stroke="#f0f9ff" strokeWidth="3" opacity="0.9" strokeLinecap="round" />
          <path d="M23 35 L33 19" stroke="#f0f9ff" strokeWidth="2" opacity="0.7" strokeLinecap="round" />
          <rect x="14" y="9" width="20" height="30" rx="4.5" fill="none" stroke={deep} strokeWidth="1.2" opacity="0.55" />
        </g>
      )
      break
    case 'text-panel':
      glyph = (
        <g>
          <rect x="5" y="10" width="38" height="28" rx="5" fill={mid} />
          <rect x="7" y="8" width="34" height="26" rx="4.5" fill={top} />
          <rect x="11" y="12" width="26" height="18" rx="2.5" fill="#0c4a6e" opacity="0.78" />
          <text x="24" y="26" textAnchor="middle" fontSize="14" fontWeight="700" fill="#e0f2fe" fontFamily="sans-serif">
            T
          </text>
          <rect x="15" y="37" width="18" height="2.2" rx="1.1" fill={deep} opacity="0.7" />
        </g>
      )
      break
    case 'carousel':
      glyph = (
        <g>
          <rect x="8" y="9" width="28" height="22" rx="4" fill={deep} opacity="0.55" transform="rotate(-5 22 20)" />
          <rect x="12" y="12" width="28" height="23" rx="4" fill={mid} />
          <rect x="10" y="10" width="28" height="22" rx="4" fill={top} />
          <rect x="13" y="13" width="22" height="14" rx="2" fill="#0c4a6e" opacity="0.68" />
          <polygon points="20,16.5 27,20 20,23.5" fill="#e0f2fe" opacity="0.85" />
          <circle cx="20" cy="37" r="1.8" fill={deep} />
          <circle cx="25" cy="37" r="1.8" fill={mid} />
          <circle cx="30" cy="37" r="1.8" fill={light} opacity="0.8" />
        </g>
      )
      break
    case 'webview3d':
      glyph = (
        <g>
          <rect x="5" y="9" width="38" height="29" rx="4.5" fill={mid} />
          <rect x="7" y="8" width="34" height="27" rx="4" fill={top} />
          <rect x="8" y="12" width="32" height="21" rx="2" fill="#0c4a6e" opacity="0.72" />
          <circle cx="12" cy="10.4" r="1.3" fill={light} />
          <circle cx="16.5" cy="10.4" r="1.3" fill={light} opacity="0.7" />
          <circle cx="21" cy="10.4" r="1.3" fill={light} opacity="0.45" />
          <rect x="12" y="16" width="9" height="13" rx="1.2" fill={light} opacity="0.75" />
          <rect x="24" y="16" width="12" height="4" rx="1" fill={mid} />
          <rect x="24" y="22" width="8" height="7" rx="1" fill={mid} opacity="0.8" />
          <rect x="34" y="22" width="4" height="7" rx="1" fill={light} opacity="0.7" />
        </g>
      )
      break
    case 'space-orbit':
      glyph = (
        <g>
          <ellipse cx="24" cy="28" rx="20" ry="7" fill="none" stroke={mid} strokeWidth="2" transform="rotate(-18 24 28)" />
          <circle cx="24" cy="23" r="10" fill={mid} />
          <circle cx="24" cy="23" r="10" fill={top} />
          <circle cx="20" cy="18" r="3.4" fill="#f0f9ff" opacity="0.75" />
          <ellipse cx="24" cy="23" rx="17" ry="5" fill="none" stroke={deep} strokeWidth="1.2" opacity="0.6" transform="rotate(-18 24 23)" />
          <circle cx="39" cy="16" r="3.2" fill={deep} />
          <circle cx="10" cy="34" r="2.2" fill={light} />
        </g>
      )
      break
    case 'wall':
      glyph = (
        <g>
          <ellipse cx="24" cy="41" rx="19" ry="3.8" fill="#0c4a6e" opacity="0.14" />
          <polygon points="7,12 33,7 33,35 7,40" fill={mid} />
          <polygon points="33,7 42,12 42,39 33,35" fill={deep} />
          <polygon points="7,12 16,10 42,13 33,15" fill={top} />
          <polyline points="7,18 33,13 33,35 7,40 7,12 33,7 42,12 42,39 33,35" fill="none" stroke={light} strokeWidth="1.1" opacity="0.75" />
          {[0, 1, 2].map((i) => (
            <line key={i} x1="7" y1={21 + i * 6} x2="33" y2={16 + i * 6} stroke={light} strokeWidth="1" opacity="0.5" />
          ))}
        </g>
      )
      break
    case 'geo-wall':
      glyph = (
        <g>
          <ellipse cx="24" cy="41" rx="19" ry="3.8" fill="#0c4a6e" opacity="0.14" />
          <polygon points="9,11 31,8 31,35 9,38" fill={top} />
          <polygon points="31,8 40,13 40,39 31,35" fill={deep} />
          {[0, 1, 2].map((row) =>
            [0, 1].map((col) => (
              <polygon
                key={`${row}-${col}`}
                points={`${11.5 + col * 9.6},${15 + row * 8 - col * 1.2} ${19 + col * 9.6},${14 + row * 8 - col * 1.2} ${19 + col * 9.6},${21 + row * 8 - col * 1.2} ${11.5 + col * 9.6},${22 + row * 8 - col * 1.2}`}
                fill={mid}
                opacity={(row + col) % 2 === 0 ? 0.9 : 0.55}
              />
            )),
          )}
          <polygon points="33,13 39,16 39,36 33,33" fill={mid} opacity="0.45" />
        </g>
      )
      break
    case 'window':
      glyph = (
        <g>
          <rect x="10" y="7" width="28" height="34" rx="3.5" fill={mid} />
          <rect x="13" y="10" width="22" height="28" rx="2" fill="#0c4a6e" opacity="0.55" />
          <rect x="13" y="10" width="22" height="13" rx="1.6" fill={light} opacity="0.7" />
          <rect x="13" y="25" width="22" height="13" rx="1.6" fill={top} opacity="0.65" />
          <path d="M16 22 L30 11 M24 23 L34 15" stroke="#f0f9ff" strokeWidth="2" opacity="0.75" strokeLinecap="round" />
          <line x1="24" y1="10" x2="24" y2="38" stroke={deep} strokeWidth="2" />
          <line x1="13" y1="24" x2="35" y2="24" stroke={deep} strokeWidth="2" />
          <rect x="8" y="40" width="32" height="3" rx="1.5" fill={deep} />
        </g>
      )
      break
    case 'door':
      glyph = (
        <g>
          <ellipse cx="24" cy="41" rx="16" ry="3.4" fill="#0c4a6e" opacity="0.14" />
          <rect x="14" y="7" width="20" height="34" rx="3" fill={mid} />
          <rect x="16" y="9" width="16" height="30" rx="2" fill={top} />
          <rect x="18" y="12" width="12" height="10" rx="1.5" fill={deep} opacity="0.45" />
          <rect x="18" y="25" width="12" height="11" rx="1.5" fill={deep} opacity="0.45" />
          <circle cx="30" cy="25" r="1.8" fill="#f0f9ff" />
          <rect x="11" y="40" width="26" height="3" rx="1.5" fill={deep} />
        </g>
      )
      break
    case 'stairs':
      glyph = (
        <g>
          <ellipse cx="24" cy="41" rx="19" ry="3.6" fill="#0c4a6e" opacity="0.14" />
          {[0, 1, 2, 3].map((i) => {
            const x = 7 + i * 8
            const y = 34 - i * 7
            return (
              <g key={i}>
                <polygon points={`${x},${y} ${x + 9},${y - 2} ${x + 9},${y + 5} ${x},${y + 7}`} fill={mid} />
                <polygon points={`${x},${y} ${x + 9},${y - 2} ${x + 16},${y + 2} ${x + 7},${y + 4}`} fill={top} />
                <polygon points={`${x + 9},${y - 2} ${x + 16},${y + 2} ${x + 16},${y + 9} ${x + 9},${y + 5}`} fill={deep} />
              </g>
            )
          })}
        </g>
      )
      break
    case 'roof':
      glyph = (
        <g>
          <ellipse cx="24" cy="40" rx="19" ry="3.6" fill="#0c4a6e" opacity="0.14" />
          <polygon points="24,8 44,27 36,32 24,22 12,32 4,27" fill={mid} />
          <polygon points="24,8 44,27 36,32 24,22" fill={deep} />
          <polygon points="24,8 12,32 4,27" fill={top} />
          <polygon points="24,8 44,27 36,32 24,22 12,32 4,27" fill="none" stroke={light} strokeWidth="1.2" />
          <rect x="16" y="30" width="16" height="9" rx="1.5" fill={top} opacity="0.8" />
        </g>
      )
      break
    case 'capsule':
      glyph = (
        <g>
          <ellipse cx="24" cy="40" rx="12" ry="3" fill="#0c4a6e" opacity="0.14" />
          <rect x="13" y="10" width="22" height="25" rx="11" fill={mid} />
          <rect x="15" y="8" width="18" height="25" rx="9" fill={top} />
          <rect x="17" y="12" width="4" height="14" rx="2" fill="#f0f9ff" opacity="0.55" />
        </g>
      )
      break
    case 'plane':
    case 'floor':
      glyph = plate('24,12 43,23 24,34 5,23')
      break
    case 'water':
      glyph = (
        <g>
          <polygon points="24,12 43,23 24,34 5,23" fill={top} opacity="0.55" />
          <path d="M9 24 C14 20, 17 28, 22 24 C27 20, 30 28, 35 24 C37 22.5, 38 22.5, 39 23" fill="none" stroke={deep} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 30 C16 26, 19 34, 24 30 C29 26, 32 34, 37 30" fill="none" stroke={mid} strokeWidth="2" strokeLinecap="round" />
        </g>
      )
      break
    case 'particle':
      glyph = (
        <g>
          <circle cx="24" cy="25" r="6" fill={mid} opacity="0.65" />
          {Array.from({ length: 9 }, (_, index) => {
            const a = (Math.PI * 2 * index) / 9
            const r = 12 + (index % 3) * 3
            return <circle key={index} cx={24 + Math.cos(a) * r} cy={24 + Math.sin(a) * r * 0.78} r={1.6 + (index % 2)} fill={index % 2 === 0 ? top : deep} />
          })}
        </g>
      )
      break
    case 'vegetation':
      glyph = (
        <g>
          <rect x="22" y="30" width="4" height="10" rx="1.6" fill={deep} />
          <circle cx="24" cy="17" r="9" fill={mid} />
          <circle cx="17" cy="24" r="7" fill={top} />
          <circle cx="31" cy="24" r="7" fill={top} />
          <circle cx="21" cy="15" r="3" fill="#f0f9ff" opacity="0.45" />
        </g>
      )
      break
    case 'gis-earth':
    case 'gis-geojson':
    case 'gis-3dtiles':
    case 'gis-flyline':
      glyph = (
        <g>
          {type === 'gis-earth' ? (
            <>
              <circle cx="24" cy="24" r="16" fill={mid} />
              <circle cx="24" cy="24" r="16" fill={top} opacity="0.65" />
              <path d="M16 14 Q20 20 16 24 Q22 26 24 34 Q28 28 26 22 Q32 20 30 13" fill={deep} opacity="0.55" />
              <ellipse cx="24" cy="24" rx="16" ry="6" fill="none" stroke={light} strokeWidth="1.2" />
              <ellipse cx="24" cy="24" rx="6" ry="16" fill="none" stroke={light} strokeWidth="1.2" />
            </>
          ) : (
            <>
              {cube(11, 17, 17, 11, 8)}
              <path d="M18 13 Q24 5 36 8" fill="none" stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="36" cy="8" r="2.2" fill={deep} />
            </>
          )}
        </g>
      )
      break
    case 'device3d':
      glyph = (
        <g>
          <rect x="12" y="8" width="24" height="32" rx="3.5" fill={mid} />
          <rect x="14" y="9" width="20" height="30" rx="2.5" fill={top} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="17" y={13 + i * 6} width="14" height="4" rx="1" fill="#0c4a6e" opacity="0.72" />
              <circle cx="19" cy={15 + i * 6} r="0.9" fill="#e0f2fe" />
            </g>
          ))}
          <rect x="18" y="37" width="12" height="2.4" rx="1.2" fill={deep} />
        </g>
      )
      break
    case 'csg-mesh':
    case 'cad-extrude':
    case 'bim-storey':
    case 'lod-node':
    case 'group':
      glyph = cube()
      break
    case 'billboard':
    case 'hotspot3d':
    case 'audio3d':
    case 'chart3d':
    case 'cloner':
    case 'trail-path':
    case 'video-wall':
    case 'splat':
    case 'dissolve':
    case 'lightning':
    case 'flag':
    case 'floating':
    case 'cloud':
    default:
      glyph = (
        <g>
          {cube(11, 15, 26, 14, 10)}
          <circle cx="35" cy="12" r="4.2" fill={top} />
          <circle cx="35" cy="12" r="2" fill={light} />
        </g>
      )
      break
  }

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`t3d-top-${uid}`} x1="0" y1="0" x2="0.65" y2="1">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="0.5" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={`t3d-mid-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id={`t3d-deep-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id={`t3d-light-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0f9ff" />
          <stop offset="1" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      {glyph}
    </svg>
  )
}
