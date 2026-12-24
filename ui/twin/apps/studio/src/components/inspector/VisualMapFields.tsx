import { useState } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { DEFAULT_VISUAL_MAP, GradientColorPicker, type VisualMapRecord } from '@twin-studio/engine-2d'

function asRecord(v: unknown): VisualMapRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as VisualMapRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

function JsonField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown) => void }) {
  const serialized = JSON.stringify(value ?? [], null, 2)
  const [draft, setDraft] = useState(serialized)
  return (
    <div className="space-y-1">
      <span className="block whitespace-normal break-words text-[10px] text-slate-400">{label}</span>
      <textarea
        rows={2}
        value={draft}
        onChange={(e) => {
          const text = e.target.value
          setDraft(text)
          try {
            const parsed = JSON.parse(text || '[]') as unknown
            if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) onChange(parsed)
          } catch { /* keep drafting */ }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

function ColorStopsEditor({
  value,
  onChange,
  locale = 'zh-CN',
}: {
  value: unknown
  onChange: (next: Array<{ stop: number; color: string }>) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const stops = (Array.isArray(value) ? value : []).map((entry, i) => {
    const rec = asRecord(entry)
    return { stop: Number.isFinite(Number(rec.stop)) ? Math.max(0, Math.min(1, Number(rec.stop))) : i / Math.max(1, (Array.isArray(value) ? value.length : 1) - 1), color: String(rec.color ?? '#69c1f2') }
  }).sort((a, b) => a.stop - b.stop)
  const update = (idx: number, patch: Partial<{ stop: number; color: string }>) => {
    const next = stops.map((it, i) => i === idx ? { ...it, ...patch } : it).map((it) => ({ ...it, stop: Math.max(0, Math.min(1, it.stop)) })).sort((a, b) => a.stop - b.stop)
    onChange(next)
  }
  const gradient = `linear-gradient(90deg, ${stops.map((it) => `${it.color} ${Math.round(it.stop * 1000) / 10}%`).join(', ')})`
  return (
    <div className="space-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-slate-400">{L('色标', 'Color Stops')}</span>
        <button
          type="button"
          onClick={() => onChange([...stops, { stop: stops.length > 0 ? Math.min(1, stops[stops.length - 1]!.stop + 0.25) : 1, color: '#69c1f2' }].sort((a, b) => a.stop - b.stop))}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
        >
          + {L('添加', 'Add')}
        </button>
      </div>
      <div className="h-3 w-full rounded border border-slate-700" style={{ background: gradient }} />
      <div className="space-y-1">
        {stops.map((stop, idx) => (
          <div key={idx} className="flex items-center gap-1">
            <span className="shrink-0 text-[9px] text-slate-500">{L('位置', 'Stop')}</span>
            <NumberInput
              min={0}
              max={1}
              step={0.01}
              value={stop.stop}
              onChange={(e) => update(idx, { stop: Number(e.target.value) })}
              className="h-6 w-16 rounded border border-slate-700 bg-white px-1 text-right text-[10px] text-black outline-none focus:border-sky-500"
            />
            <GradientColorPicker
              value={stop.color}
              fallback="#69c1f2"
              allowGradient={false}
              onChange={(next) => update(idx, { color: next })}
              className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
            {stops.length > 2 ? (
              <button type="button" onClick={() => onChange(stops.filter((_, i) => i !== idx))} className="rounded px-1 text-[11px] text-slate-500 hover:text-rose-400">×</button>
            ) : null}
          </div>
        ))}
      </div>
      <div className="text-[9px] leading-3 text-slate-500">{L('stop 为 0~1 的位置，0 对应最小值，1 对应最大值。', 'Stop is 0-1; 0 maps to min and 1 maps to max.')}</div>
    </div>
  )
}

export function VisualMapFields({
  value,
  onChange,
  locale = 'zh-CN',
}: {
  value: unknown
  onChange: (next: VisualMapRecord) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_VISUAL_MAP), ...asRecord(value) }
  const patch = (p: VisualMapRecord) => onChange({ ...cfg, ...p })
  return (
    <div className="space-y-2">
      <SelectFields value={cfg} locale={locale} onChange={patch} fields={[
        { kind: 'select', key: 'mode', label: L('模式', 'Mode'), fallback: '', options: [
          { value: '', label: L('无', 'None') },
          { value: 'builtin', label: L('内置', 'Built-in') },
          { value: 'global', label: L('全局', 'Global') },
        ] },
        ...(cfg.mode === 'builtin' ? [
          { kind: 'select' as const, key: 'visualType', label: L('映射类型', 'Mapping Type'), fallback: 'linear', options: [
            { value: 'linear', label: L('线性', 'Linear') }, { value: 'piecewise', label: L('分段', 'Piecewise') }, { value: 'discrete', label: L('离散', 'Discrete') },
          ] },
          ...(cfg.visualType === 'linear' || !cfg.visualType ? [
            { kind: 'number' as const, key: 'min', label: L('最小值', 'Min') },
            { kind: 'number' as const, key: 'max', label: L('最大值', 'Max') },
          ] : []),
          { kind: 'color' as const, key: 'excludeColor', label: L('未命中色', 'Exclude Color'), fallback: 'rgba(0,0,0,0)' },
        ] : []),
        ...(cfg.mode === 'global' ? [
          { kind: 'text' as const, key: 'id', label: L('映射 Id', 'Map Id'), placeholder: 'vp' },
        ] : []),
      ]} />
      {cfg.mode === 'builtin' && (cfg.visualType === 'linear' || !cfg.visualType) ? (
        <ColorStopsEditor value={cfg.colorStops} onChange={(next) => patch({ colorStops: next })} locale={locale} />
      ) : null}
      {cfg.mode === 'builtin' && cfg.visualType === 'piecewise' ? (
        <JsonField label={L('分段', 'Piecewise')} value={cfg.piecewise} onChange={(next) => patch({ piecewise: next })} />
      ) : null}
      {cfg.mode === 'builtin' && cfg.visualType === 'discrete' ? (
        <JsonField label={L('离散', 'Discrete')} value={cfg.discrete} onChange={(next) => patch({ discrete: next })} />
      ) : null}
    </div>
  )
}
