import { DraftNumberInput } from '@/components/DraftNumberInput'
import { DEFAULT_TEMPLATE_SELECT_TRANSITION, resolveTemplateSelectTransition } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const EASINGS = [
  { value: '', zh: '默认', en: 'Default' },
  { value: 'easeIn', zh: '缓入', en: 'Ease In' },
  { value: 'easeOut', zh: '缓出', en: 'Ease Out' },
  { value: 'easeBoth', zh: '缓入缓出', en: 'Ease In Out' },
  { value: 'easeInStrong', zh: '强缓入', en: 'Ease In Strong' },
  { value: 'easeOutStrong', zh: '强缓出', en: 'Ease Out Strong' },
  { value: 'easeBothStrong', zh: '强缓入缓出', en: 'Ease In Out Strong' },
  { value: 'elasticIn', zh: '弹性缓入', en: 'Elastic In' },
  { value: 'elasticOut', zh: '弹性缓出', en: 'Elastic Out' },
  { value: 'elasticBoth', zh: '弹性缓入缓出', en: 'Elastic In Out' },
  { value: 'backIn', zh: '回弹缓入', en: 'Back In' },
  { value: 'backOut', zh: '回弹缓出', en: 'Back Out' },
  { value: 'backBoth', zh: '回弹缓入缓出', en: 'Back In Out' },
  { value: 'bounceIn', zh: '弹跳缓入', en: 'Bounce In' },
  { value: 'bounceOut', zh: '弹跳缓出', en: 'Bounce Out' },
  { value: 'bounceBoth', zh: '弹跳缓入缓出', en: 'Bounce In Out' },
]

export function TemplateSelectTransitionFields({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const transition = { ...DEFAULT_TEMPLATE_SELECT_TRANSITION, ...resolveTemplateSelectTransition(wc) }
  const patch = (patchValue: Record<string, unknown>) =>
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        transition: { ...transition, ...patchValue },
      } as Node2D['widgetConfig'],
    })
  return (
    <div className="space-y-2 rounded border border-slate-800/70 bg-slate-950/30 p-1.5">
      <div className="text-[10px] text-slate-300">{L('过渡动画', 'Transition Animation')}</div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={transition.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
            className="accent-sky-500"
          />
          <span className="whitespace-normal break-words leading-tight">
            {L('启用过渡动画', 'Enable Transition')}
          </span>
        </label>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span
              className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500"
              title={L('过渡时长', 'Duration')}
            >
              {L('过渡时长(ms)', 'Duration (ms)')}
            </span>
            <DraftNumberInput
              value={transition.duration}
              min={0}
              max={60000}
              step={10}
              onValueChange={(v) => patch({ duration: Math.max(0, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span
              className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500"
              title={L('过渡帧数', 'Frames')}
            >
              {L('过渡帧数', 'Frames')}
            </span>
            <DraftNumberInput
              value={transition.frames}
              min={0}
              max={3600}
              step={1}
              onValueChange={(v) => patch({ frames: Math.max(0, v) })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        </div>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="block space-y-0.5">
          <span
            className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500"
            title={L('缓动', 'Easing')}
          >
            {L('缓动', 'Easing')}
          </span>
          <select
            value={transition.easing}
            onChange={(e) => patch({ easing: e.target.value })}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
          >
            {EASINGS.map((o) => (
              <option key={o.value} value={o.value}>
                {L(o.zh, o.en)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
