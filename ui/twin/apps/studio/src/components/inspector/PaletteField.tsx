import { useEffect, useRef, useState } from 'react'

import { GradientColorPicker, formatPaintDisplay, paintToBackgroundStyle } from '@twin-studio/engine-2d'

export const CDP_COLOR_PALETTES: string[][] = [
  [
    "rgb(84,227,255)",
    "rgb(255,207,100)",
    "rgb(116,232,159)",
    "rgb(91,165,240)",
    "rgb(216,216,216)",
    "rgb(255,144,99)",
    "rgb(182,247,139)",
    "rgb(250,132,193)",
    "rgb(185,176,255)",
    "rgb(189,141,117)"
  ],
  [
    "rgb(88,224,170)",
    "rgb(67,165,240)",
    "rgb(234,102,101)",
    "rgb(239,180,103)",
    "rgb(187,190,196)",
    "rgb(161,124,217)",
    "rgb(232,102,206)",
    "rgb(245,115,86)",
    "rgb(106,126,222)",
    "rgb(167,186,125)"
  ]
]

export const CDP_GRADIENT_PALETTES: string[][] = [
  [
    "rgb(84,227,255)",
    "rgb(255,207,100)",
    "rgb(116,232,159)",
    "rgb(91,165,240)",
    "rgb(216,216,216)",
    "rgb(255,144,99)",
    "rgb(182,247,139)",
    "rgb(250,132,193)",
    "rgb(185,176,255)",
    "rgb(189,141,117)"
  ],
  [
    "rgb(88,224,170)",
    "rgb(67,165,240)",
    "rgb(234,102,101)",
    "rgb(239,180,103)",
    "rgb(187,190,196)",
    "rgb(161,124,217)",
    "rgb(232,102,206)",
    "rgb(245,115,86)",
    "rgb(106,126,222)",
    "rgb(167,186,125)"
  ],
  [
    "linear-gradient(180deg, rgba(179,248,255,1.00) 0%, #79F2FF 100%)",
    "linear-gradient(180deg, rgba(194,251,230,1.00) 0%, #8BF7CF 100%)",
    "linear-gradient(180deg, rgba(255,227,164,1.00) 0%, rgb(255,207,100) 100%)",
    "linear-gradient(180deg, rgba(234,239,245,1.00) 0%, #DCE5EF 100%)",
    "linear-gradient(180deg, rgb(217,212,255) 0%, #B9B0FF 100%)",
    "linear-gradient(180deg, rgb(255,199,150) 0%, rgb(255,150,59) 100%)",
    "linear-gradient(180deg, rgb(255,170,150) 0%, rgb(255,126,112) 100%)",
    "linear-gradient(180deg, rgb(175,184,196) 0%, rgb(129,142,161) 100%)",
    "linear-gradient(180deg, rgb(144,189,252) 0%, rgb(65,125,209) 100%)",
    "linear-gradient(180deg, rgb(240,173,255) 0%, rgb(214,132,232) 100%)"
  ],
  [
    "linear-gradient(180deg, rgb(214,241,255) 0%, rgb(84,195,255) 15%, rgba(23,103,189,0.2) 100%)",
    "linear-gradient(180deg, rgb(255,219,191) 0%, rgb(255,164,94) 15%, rgba(219,90,39,0.2) 100%)",
    "linear-gradient(180deg, rgb(233,230,255) 0%, rgb(173,158,255) 15%, rgba(68,43,207,0.2) 100%)",
    "linear-gradient(180deg, rgb(230,255,235) 0%, rgb(123,232,147) 15%, rgba(15,141,166,0.20) 100%)",
    "linear-gradient(180deg, rgb(255,239,191) 0%, rgb(237,199,83) 15%, rgba(227,125,36,0.20) 100%)",
    "linear-gradient(180deg, rgb(207,254,255) 0%, rgb(117,238,240) 15%, rgba(23,144,189,0.20) 100%)",
    "linear-gradient(180deg, rgb(255,191,191) 0%, rgb(240,117,117) 15%, rgba(156,53,53,0.20) 100%)",
    "linear-gradient(180deg, rgb(199,222,255) 0%, rgb(105,167,255) 15%, rgba(35,68,232,0.20) 100%)",
    "linear-gradient(180deg, rgb(240,240,240) 0%, rgb(173,185,204) 15%, rgba(41,72,158,0.20) 100%)",
    "linear-gradient(180deg, rgb(255,217,238) 0%, rgb(240,129,218) 15%, rgba(116,79,184,0.20) 100%)"
  ],
  [
    "linear-gradient(180deg, rgb(71,96,255) 0%, rgba(71,96,255,0.8) 100%)",
    "linear-gradient(180deg, rgb(71,139,255) 0%, rgba(71,139,255,0.8) 100%)",
    "linear-gradient(180deg, rgb(92,206,255) 0%, rgba(92,206,255,0.8) 100%)",
    "linear-gradient(180deg, rgb(114,237,165) 0%, rgba(114,237,165,0.8) 100%)",
    "linear-gradient(180deg, rgb(185,242,131) 0%, rgba(185,242,131,0.8) 100%)",
    "linear-gradient(180deg, rgb(255,216,117) 0%, rgba(255,216,117,0.8) 100%)",
    "linear-gradient(180deg, rgb(255,176,92) 0%, rgba(255,176,92,0.8) 100%)",
    "linear-gradient(180deg, rgb(255,110,84) 0%, rgba(255,110,84,0.8) 100%)",
    "linear-gradient(180deg, rgb(182,159,212) 0%, rgba(182,159,212,0.8) 100%)",
    "linear-gradient(180deg, rgb(115,105,255) 0%, rgba(115,105,255,0.8) 100%)"
  ]
]

const PALETTE_NAMES: Record<string, { zh: string; en: string }> = {
  p1: { zh: '明亮色板', en: 'Bright Palette' },
  p2: { zh: '柔和色板', en: 'Soft Palette' },
  p3: { zh: '明亮渐变', en: 'Bright Gradient' },
  p4: { zh: '柔和渐变', en: 'Soft Gradient' },
  p5: { zh: '深色渐变', en: 'Deep Gradient' },
}

export interface PalettePreset {
  id: string
  name: string
  colors: string[]
  gradient?: boolean
}

export function paletteToString(value: unknown): string {
  if (typeof value === 'string') return value
  if (!Array.isArray(value) || value.length === 0) return '#69c1f2'
  if (value[0] === 'linear') {
    const x1 = Number(value[1]) || 0
    const y1 = Number(value[2]) || 0
    const x2 = Number(value[3]) || 0
    const y2 = Number(value[4]) || 0
    let deg = (Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI
    if (deg < 0) deg += 360
    const stops: string[] = []
    for (let i = 5; i + 1 < value.length; i += 2) {
      stops.push(`${String(value[i + 1] ?? '#69c1f2')} ${Math.round((Number(value[i]) || 0) * 1000) / 10}%`)
    }
    return `linear-gradient(${Math.round(deg)}deg, ${stops.join(', ')})`
  }
  if (value[0] === 'radial') {
    const cx = Math.round((Number(value[1]) || 0.5) * 10000) / 100
    const cy = Math.round((Number(value[2]) || 0.5) * 10000) / 100
    const stops: string[] = []
    for (let i = 4; i + 1 < value.length; i += 2) {
      stops.push(`${String(value[i + 1] ?? '#69c1f2')} ${Math.round((Number(value[i]) || 0) * 1000) / 10}%`)
    }
    return `radial-gradient(circle at ${cx}% ${cy}%, ${stops.join(', ')})`
  }
  return '#69c1f2'
}

export function PaletteField({
  label,
  value,
  locale = 'zh-CN',
  presetMode = 'gradient',
  onChange,
}: {
  label: string
  value: unknown[]
  locale?: string
  presetMode?: 'color' | 'gradient'
  onChange: (next: string[]) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const items = value.map((entry) => paletteToString(entry))
  const presets: PalettePreset[] = (presetMode === 'gradient' ? CDP_GRADIENT_PALETTES : CDP_COLOR_PALETTES).map((colors, index) => ({
    id: `p${index + 1}`,
    name: L(PALETTE_NAMES[`p${index + 1}`]?.zh ?? `色板 ${index + 1}`, PALETTE_NAMES[`p${index + 1}`]?.en ?? `Palette ${index + 1}`),
    colors,
    gradient: presetMode === 'gradient' && index >= 2,
  }))
  const matched = presets.find((preset) => JSON.stringify(preset.colors) === JSON.stringify(items)) ?? null
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!open) return
    const handleDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleDown)
    return () => document.removeEventListener('mousedown', handleDown)
  }, [open])

  const swatches = (colors: string[]) => (
    <span className="flex h-4 min-w-0 flex-1 overflow-hidden rounded border border-slate-700 bg-slate-950">
      {colors.slice(0, 10).map((color, index) => (
        <span key={index} className="min-w-0 flex-1" style={paintToBackgroundStyle(color, '#69c1f2')} />
      ))}
    </span>
  )

  return (
    <div ref={rootRef} className="space-y-1.5">
      <div className="space-y-0.5">
        <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex h-7 w-full items-center gap-2 rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none hover:border-sky-500"
            aria-expanded={open}
          >
            <span className="w-14 shrink-0 truncate text-left text-[9px] text-slate-400">
              {matched ? matched.name : L('当前色板', 'Current Palette')}
            </span>
            {swatches(matched?.colors ?? items)}
            <span className="shrink-0 text-slate-500">▾</span>
          </button>
          {open ? (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded border border-slate-700 bg-slate-900 p-1 shadow-xl">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onChange([...preset.colors])
                    setOpen(false)
                  }}
                  className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left hover:bg-slate-800 ${
                    matched?.id === preset.id ? 'bg-sky-500/15 text-sky-300' : 'text-slate-200'
                  }`}
                >
                  {swatches(preset.colors)}
                  <span className="w-16 shrink-0 truncate text-[10px]" title={preset.name}>{preset.name}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[9px] text-slate-500">{L(`${items.length} 个颜色`, `${items.length} Colors`)}</span>
        <button
          type="button"
          onClick={() => onChange([...items, '#69c1f2'])}
          className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-sky-400 hover:border-sky-500 hover:bg-slate-800"
        >
          + {L('添加颜色', 'Add Color')}
        </button>
      </div>
      {items.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 py-1 text-center text-[9px] text-slate-600">{L('暂无颜色', 'No Color')}</div>
      ) : (
        <div className="space-y-1">
          {items.map((color, idx) => (
            <div key={`${idx}-${color}`} className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-[9px] text-slate-500">#{idx + 1}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-400" title={color}>
                {formatPaintDisplay(color || '#000000', '#000000', locale)}
              </span>
              <GradientColorPicker
                value={color || '#69c1f2'}
                fallback="#69c1f2"
                allowGradient
                onChange={(next) => onChange(items.map((v, i) => (i === idx ? next : v)))}
                className="h-6 w-9 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
              />
              <button
                type="button"
                title={L('删除', 'Delete')}
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
