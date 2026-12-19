import { DraftNumberInput } from '@/components/DraftNumberInput'
import { normalizeTimelinePadding } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function TimelineBaseTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const padding = normalizeTimelinePadding(wc.padding)
  const labels = [L('上边距', 'Top'), L('右边距', 'Right'), L('下边距', 'Bottom'), L('左边距', 'Left')]
  const patchPadding = (index: number, value: number) => {
    const next: [number, number, number, number] = [...padding]
    next[index] = Math.max(0, value)
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), padding: next } })
  }
  return (
    <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
      <div className="mb-1 text-[10px] leading-3 text-slate-400" title={L('内边距', 'Padding')}>{L('内边距', 'Padding')}</div>
      <div className="grid grid-cols-4 gap-1">
        {labels.map((label, idx) => (
          <label key={label} className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>{label}</span>
            <DraftNumberInput
              value={padding[idx] ?? 0}
              min={0}
              max={400}
              step={1}
              onValueChange={(v) => patchPadding(idx, v)}
              className="h-7 w-full min-w-0 rounded border border-slate-700 bg-slate-950 px-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        ))}
      </div>
    </div>
  )
}
