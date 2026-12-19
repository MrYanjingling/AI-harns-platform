import { DraftNumberInput } from '@/components/DraftNumberInput'
import { DEFAULT_FLOP_TRANSITION } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const EASINGS = [
  { value: '', zh: '默认', en: 'Default' },
  { value: 'easeIn', zh: 'easeIn', en: 'easeIn' },
  { value: 'easeOut', zh: 'easeOut', en: 'easeOut' },
  { value: 'easeBoth', zh: 'easeBoth', en: 'easeBoth' },
  { value: 'easeInStrong', zh: 'easeInStrong', en: 'easeInStrong' },
  { value: 'easeOutStrong', zh: 'easeOutStrong', en: 'easeOutStrong' },
  { value: 'easeBothStrong', zh: 'easeBothStrong', en: 'easeBothStrong' },
  { value: 'elasticIn', zh: 'elasticIn', en: 'elasticIn' },
  { value: 'elasticOut', zh: 'elasticOut', en: 'elasticOut' },
  { value: 'elasticBoth', zh: 'elasticBoth', en: 'elasticBoth' },
  { value: 'backIn', zh: 'backIn', en: 'backIn' },
  { value: 'backOut', zh: 'backOut', en: 'backOut' },
  { value: 'backBoth', zh: 'backBoth', en: 'backBoth' },
  { value: 'bounceIn', zh: 'bounceIn', en: 'bounceIn' },
  { value: 'bounceOut', zh: 'bounceOut', en: 'bounceOut' },
  { value: 'bounceBoth', zh: 'bounceBoth', en: 'bounceBoth' },
]

export function FlopControlTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const raw = wc.transition && typeof wc.transition === 'object' && !Array.isArray(wc.transition)
    ? (wc.transition as Record<string, unknown>)
    : {}
  const transition = { ...DEFAULT_FLOP_TRANSITION, ...raw }
  const patch = (p: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), transition: { ...raw, ...p } } as Node2D['widgetConfig'] })
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-start gap-1.5 text-[10px] text-slate-300">
          <input type="checkbox" checked={transition.enabled !== false} onChange={(e) => patch({ enabled: e.target.checked })} className="mt-0.5 accent-sky-500" />
          <span className="break-words leading-3" title={L('启用过渡动画', 'Enable Transition')}>{L('启用过渡动画', 'Enable Transition')}</span>
        </label>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('过渡时长', 'Duration')}>{L('过渡时长', 'Duration')}</span>
            <DraftNumberInput value={Number(transition.duration ?? 600)} min={0} max={60000} step={10} onValueChange={(v) => patch({ duration: Math.max(0, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('过渡帧数', 'Frames')}>{L('过渡帧数', 'Frames')}</span>
            <DraftNumberInput value={Number(transition.frames ?? 0)} min={0} max={3600} step={1} onValueChange={(v) => patch({ frames: Math.max(0, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
        </div>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="block space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('缓动', 'Easing')}>{L('缓动', 'Easing')}</span>
          <select value={String(transition.easing ?? '')} onChange={(e) => patch({ easing: e.target.value })}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
            {EASINGS.map((o) => <option key={o.value} value={o.value}>{L(o.zh, o.en)}</option>)}
          </select>
        </label>
      </div>
    </div>
  )
}
