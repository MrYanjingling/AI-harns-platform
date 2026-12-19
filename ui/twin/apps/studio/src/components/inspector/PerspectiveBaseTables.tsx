import { DraftNumberInput } from '@/components/DraftNumberInput'
import { PerspectiveImageUpload } from '@/components/inspector/PerspectiveImageUpload'
import type { Node2D } from '@twin-studio/schema'

export function PerspectiveBaseTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const editEnable = wc.editEnable !== false
  const editPointSize = Math.max(4, Math.min(64, Number(wc.editPointSize ?? 12)))
  const patchConfig = (patch: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } as Node2D['widgetConfig'] })
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <PerspectiveImageUpload
          label={L('图片', 'Image')}
          value={node.imageUrl ?? ''}
          locale={locale}
          onChange={(next) => onChange({ imageUrl: next || undefined })}
        />
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-start gap-1.5 text-[10px] text-slate-300">
          <input type="checkbox" checked={editEnable} onChange={(e) => patchConfig({ editEnable: e.target.checked })} className="mt-0.5 accent-sky-500" />
          <span className="min-w-0 break-words leading-3" title={L('可编辑控制点', 'Editable Control Points')}>{L('可编辑控制点', 'Editable Control Points')}</span>
        </label>
      </div>
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="block space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={L('控制点大小', 'Control Point Size')}>{L('控制点大小', 'Control Point Size')}</span>
          <DraftNumberInput
            value={editPointSize}
            min={4}
            max={64}
            step={1}
            onValueChange={(v) => patchConfig({ editPointSize: Math.max(4, Math.min(64, Math.round(v))) })}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      </div>
    </div>
  )
}
