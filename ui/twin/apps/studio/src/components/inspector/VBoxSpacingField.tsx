import { normalizeVBoxSpacing } from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'

export function VBoxSpacingField({
  label,
  value,
  itemLabels,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: unknown
  itemLabels: [string, string, string, string]
  min?: number
  max?: number
  step?: number
  onChange: (next: [number, number, number, number]) => void
}) {
  const spacing = normalizeVBoxSpacing(value)
  const update = (index: number, next: number) => {
    const nextSpacing: [number, number, number, number] = [...spacing]
    nextSpacing[index] = next
    onChange(nextSpacing)
  }
  return (
    <div className="space-y-1">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="grid grid-cols-4 gap-1">
        {spacing.map((item, index) => (
          <label key={index} className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] text-slate-500">{itemLabels[index]}</span>
            <DraftNumberInput
              value={item}
              min={min}
              max={max}
              step={step}
              onValueChange={(next) => update(index, next)}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        ))}
      </div>
    </div>
  )
}
