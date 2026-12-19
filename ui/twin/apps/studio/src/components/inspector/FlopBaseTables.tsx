import { NumberInput } from '@/components/NumberInput'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import type { Node2D } from '@twin-studio/schema'

const TIME_FORMATS = [
  { value: 'YYYY-MM-DD', zh: 'YYYY-MM-DD', en: 'YYYY-MM-DD' },
  { value: 'MM/DD/YYYY', zh: 'MM/DD/YYYY', en: 'MM/DD/YYYY' },
  { value: 'DD-MM-YYYY', zh: 'DD-MM-YYYY', en: 'DD-MM-YYYY' },
  { value: 'YYYY-MM-DD HH:mm:ss', zh: 'YYYY-MM-DD HH:mm:ss', en: 'YYYY-MM-DD HH:mm:ss' },
  { value: 'HH:mm:ss', zh: 'HH:mm:ss', en: 'HH:mm:ss' },
  { value: 'HH:mm', zh: 'HH:mm', en: 'HH:mm' },
]

export function FlopBaseTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const content = wc.content !== undefined && wc.content !== null ? String(wc.content) : String(node.value ?? '0')
  const placeholderRaw = wc.placeholderNum ?? wc.flopDigits
  const placeholderNum = placeholderRaw === null || placeholderRaw === undefined || placeholderRaw === ''
    ? null
    : Math.max(1, Math.min(24, Math.round(Number(placeholderRaw))))
  const timeMode = Boolean(wc.timeMode)
  const timeFormat = typeof wc.timeFormat === 'string' ? wc.timeFormat : (typeof wc.dateFormat === 'string' ? wc.dateFormat : 'HH:mm:ss')
  const align = typeof wc.align === 'string' ? wc.align : 'right'
  const width = Number(wc.width ?? wc.itemWidth ?? 60)
  const height = Number(wc.height ?? wc.itemHeight ?? 90)
  const gap = Number(wc.gap ?? 10)
  const patchConfig = (patch: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } as Node2D['widgetConfig'] })
  const patchContent = (next: string) => {
    const parsed = Number(next)
    onChange({
      ...(next.trim() !== '' && Number.isFinite(parsed) ? { value: parsed } : {}),
      widgetConfig: { ...(node.widgetConfig ?? {}), content: next } as Node2D['widgetConfig'],
    })
  }
  const patchPlaceholder = (next: string) => {
    const trimmed = next.trim()
    if (trimmed === '') {
      patchConfig({ placeholderNum: null })
      return
    }
    const n = Number(trimmed)
    if (Number.isFinite(n)) patchConfig({ placeholderNum: Math.max(1, Math.min(24, Math.round(n))) })
  }
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="block space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('内容', 'Content')}>{L('内容', 'Content')}</span>
          <input
            value={content}
            placeholder="0"
            onChange={(e) => patchContent(e.target.value)}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
          />
        </label>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-start gap-1.5 text-[10px] text-slate-300">
          <input type="checkbox" checked={timeMode} onChange={(e) => patchConfig({ timeMode: e.target.checked })} className="mt-0.5 accent-sky-500" />
          <span className="break-words leading-3" title={L('时间模式', 'Time Mode')}>{L('时间模式', 'Time Mode')}</span>
        </label>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('时间格式', 'Time Format')}>{L('时间格式', 'Time Format')}</span>
            <select value={timeFormat} onChange={(e) => patchConfig({ timeFormat: e.target.value })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
              {TIME_FORMATS.map((o) => <option key={o.value} value={o.value}>{L(o.zh, o.en)}</option>)}
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('水平对齐', 'Align')}>{L('水平对齐', 'Align')}</span>
            <select value={align} onChange={(e) => patchConfig({ align: e.target.value })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
              <option value="left">{L('左对齐', 'Left')}</option>
              <option value="center">{L('居中', 'Center')}</option>
              <option value="right">{L('右对齐', 'Right')}</option>
            </select>
          </label>
        </div>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('占位数', 'Placeholder Number')}>{L('占位数', 'Placeholder Number')}</span>
            <NumberInput
              min={1}
              max={24}
              value={placeholderNum ?? ''}
              placeholder={L('自动', 'Auto')}
              onChange={(e) => patchPlaceholder(e.target.value)}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
            />
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('单卡宽度', 'Tile Width')}>{L('单卡宽度', 'Tile Width')}</span>
            <DraftNumberInput value={width} min={1} max={4000} step={1} onValueChange={(v) => patchConfig({ width: Math.max(1, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('单卡高度', 'Tile Height')}>{L('单卡高度', 'Tile Height')}</span>
            <DraftNumberInput value={height} min={1} max={4000} step={1} onValueChange={(v) => patchConfig({ height: Math.max(1, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('卡片间距', 'Gap')}>{L('卡片间距', 'Gap')}</span>
            <DraftNumberInput value={gap} min={0} max={400} step={1} onValueChange={(v) => patchConfig({ gap: Math.max(0, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
        </div>
      </div>
    </div>
  )
}
