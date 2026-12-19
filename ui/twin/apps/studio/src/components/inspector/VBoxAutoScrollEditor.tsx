import type { Node2D } from '@twin-studio/schema'
import { normalizeVBoxAutoScrollStyle } from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'

export function VBoxAutoScrollEditor({
  node,
  onChange,
  locale = 'zh-CN',
  label,
  embedded = false,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  label: string
  embedded?: boolean
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = node.widgetConfig ?? {}
  const style = normalizeVBoxAutoScrollStyle(wc.autoScrollStyle)
  const update = (patch: Partial<typeof style>) => {
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        autoScrollStyle: { ...style, ...patch },
      },
    })
  }
  const content = (
    <>
      {label ? <div className="text-[10px] text-slate-400">{label}</div> : null}
      <label className="block space-y-0.5">
        <span className="block text-[9px] text-slate-500">{L('方向', 'Direction')}</span>
        <select
          value={style.direction}
          onChange={(e) => update({ direction: e.target.value as '' | 'h' | 'v' })}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
        >
          <option value="">{L('无', 'None')}</option>
          <option value="h">{L('水平', 'Horizontal')}</option>
          <option value="v">{L('垂直', 'Vertical')}</option>
        </select>
      </label>
      <label className="block space-y-0.5">
        <span className="block text-[9px] text-slate-500">{L('步进', 'Step')}</span>
        <DraftNumberInput
          value={style.step}
          min={0}
          max={1000}
          step={1}
          onValueChange={(next) => update({ step: next })}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
        />
      </label>
      <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
        <input
          type="checkbox"
          checked={style.pauseWhenHover}
          onChange={(e) => update({ pauseWhenHover: e.target.checked })}
          className="accent-sky-500"
        />
        <span>{L('悬浮时暂停', 'Pause When Suspended')}</span>
      </label>
      <label className="block space-y-0.5">
        <span className="block text-[9px] text-slate-500">{L('动画类型', 'Animation Type')}</span>
        <select
          value={style.animationType}
          onChange={(e) =>
            update({
              animationType: e.target.value as 'loop' | 'pingpong' | 'walk-stop',
            })
          }
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
        >
          <option value="loop">{L('循环', 'Loop')}</option>
          <option value="pingpong">{L('往复', 'Back And Forth')}</option>
          <option value="walk-stop">{L('逐步', 'Stepwise')}</option>
        </select>
      </label>
      {style.animationType === 'walk-stop' ? (
        <>
          <label className="block space-y-0.5">
            <span className="block text-[9px] text-slate-500">{L('每次滚动距离', 'Each Rolling Distance')}</span>
            <DraftNumberInput
              value={style.walkDistance}
              min={1}
              max={4000}
              step={1}
              onValueChange={(next) => update({ walkDistance: next })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="block space-y-0.5">
            <span className="block text-[9px] text-slate-500">{L('暂停时长(ms)', 'Pause Duration')}</span>
            <DraftNumberInput
              value={style.pauseDuration}
              min={0}
              max={60000}
              step={50}
              onValueChange={(next) => update({ pauseDuration: next })}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        </>
      ) : null}
    </>
  )
  if (embedded) return <div className="space-y-2">{content}</div>
  return (
    <div className="space-y-2 rounded border border-slate-800 bg-slate-950/30 p-2">
      {content}
    </div>
  )
}
