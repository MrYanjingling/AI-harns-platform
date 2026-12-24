import { useEffect, useState, type ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'

type GaugeRecord = Record<string, any>

function asRecord(v: unknown): GaugeRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as GaugeRecord) : {} }

function GaugeArrayListEditor({
  title,
  items,
  locale,
  createItem,
  onChange,
  fields,
  extra,
}: {
  title: string
  items: GaugeRecord[]
  locale: string
  createItem: () => GaugeRecord
  onChange: (next: GaugeRecord[]) => void
  fields: (item: GaugeRecord, index: number, update: (patch: Record<string, unknown>) => void) => FieldDef[]
  extra?: (item: GaugeRecord, index: number, update: (patch: Record<string, unknown>) => void) => ReactNode
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <CollapsibleInspectorGroup title={title} badge={`${items.length} ${L('项', 'items')}`} defaultOpen={false}>
      <div className="space-y-2">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onChange([...items, createItem()])}
            className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
          >
            + {L('添加', 'Add')}
          </button>
        </div>
        {items.length === 0 ? (
          <div className="text-[10px] text-slate-500">{L('暂无配置', 'No items')}</div>
        ) : (
          items.map((raw, index) => {
            const item = asRecord(raw)
            const update = (patch: Record<string, unknown>) => {
              const next = items.slice()
              next[index] = { ...item, ...patch }
              onChange(next)
            }
            return (
              <div key={index} className="space-y-2 rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">{L('第', 'Item')} {index + 1} {L('项', '')}</span>
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((_, i) => i !== index))}
                    className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
                  >
                    {L('删除', 'Delete')}
                  </button>
                </div>
                <SelectFields value={item} locale={locale} onChange={update} fields={fields(item, index, update)} />
                {extra ? extra(item, index, update) : null}
              </div>
            )
          })
        )}
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function GaugeTicksEditor({ items, locale, onChange }: { items: GaugeRecord[]; locale: string; onChange: (next: GaugeRecord[]) => void }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <GaugeArrayListEditor
      title={L('刻度配置', 'Scale')}
      items={items}
      locale={locale}
      onChange={onChange}
      createItem={() => ({ position: 'inside', radius: 0.85, length: 7, width: 1, interval: 2, color: 'rgb(20,62,179)', getColor: '' })}
      fields={() => [
        { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'inside', options: [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'outside', label: L('外部', 'Outside') }] },
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.85 },
        { kind: 'number', key: 'length', label: L('长度', 'Length'), min: 0, max: 400, step: 1, fallback: 7 },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
        { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0.0001, step: 1, fallback: 2 },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(20,62,179)' },
        { kind: 'function', key: 'getColor', label: L('颜色函数', 'Color Function'), args: 'info, data, view' },
      ]}
    />
  )
}

export function GaugeIconTicksEditor({ items, locale, onChange }: { items: GaugeRecord[]; locale: string; onChange: (next: GaugeRecord[]) => void }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <GaugeArrayListEditor
      title={L('图标刻度配置', 'Icon Tick Configuration')}
      items={items}
      locale={locale}
      onChange={onChange}
      createItem={() => ({ radius: 0.8, interval: 10, width: 16, height: 16, icon: '', iconColor: '', autoRotate: true })}
      fields={() => [
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.8 },
        { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0.0001, step: 1, fallback: 10 },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 400, step: 1, fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 400, step: 1, fallback: 16 },
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'bool', key: 'autoRotate', label: L('自动旋转', 'Auto Rotate'), fallback: true },
      ]}
    />
  )
}

export function GaugeLabelsEditor({ items, locale, onChange }: { items: GaugeRecord[]; locale: string; onChange: (next: GaugeRecord[]) => void }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <GaugeArrayListEditor
      title={L('文本配置', 'Label')}
      items={items}
      locale={locale}
      onChange={onChange}
      createItem={() => ({ radius: 0.65, font: '12px arial, sans-serif', color: 'rgb(121,165,209)', interval: 10, formatter: '', getFormatter: '', getColor: '' })}
      fields={() => [
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.65 },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px arial, sans-serif' },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(121,165,209)' },
        { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0.0001, step: 1, fallback: 10 },
        { kind: 'text', key: 'formatter', label: L('格式化', 'Formatter'), placeholder: '{value}' },
        { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getColor', label: L('颜色函数', 'Color Function'), args: 'info, data, view' },
      ]}
    />
  )
}

function GaugeNumberArrayField({ label, value, placeholder, onChange }: { label: string; value: unknown; placeholder?: string; onChange: (next: number[]) => void }) {
  const list = Array.isArray(value) ? value.map((v) => Number(v)).filter((v) => Number.isFinite(v)) : []
  const serialized = list.join(', ')
  const [draft, setDraft] = useState(serialized)
  useEffect(() => { setDraft(serialized) }, [serialized])
  const commit = () => {
    const next = draft.split(/[,，\s]+/).map((v) => v.trim()).filter(Boolean).map(Number).filter((v) => Number.isFinite(v))
    onChange(next)
    setDraft(next.join(', '))
  }
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); e.currentTarget.blur() } }}
        placeholder={placeholder}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </label>
  )
}

export function GaugeLinesEditor({ items, locale, onChange }: { items: GaugeRecord[]; locale: string; onChange: (next: GaugeRecord[]) => void }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <GaugeArrayListEditor
      title={L('线条配置', 'Line')}
      items={items}
      locale={locale}
      onChange={onChange}
      createItem={() => ({ radius: 1, width: 8, cap: 'round', color: 'rgb(66,117,255)', splitValues: [], splitColors: [], fitValueColor: false, gradientAlongShape: true })}
      fields={() => [
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 0.01, fallback: 1 },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 8 },
        { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(66,117,255)' },
        { kind: 'colorList', key: 'splitColors', label: L('分割颜色', 'Split Colors') },
        { kind: 'bool', key: 'fitValueColor', label: L('匹配数值颜色', 'Fit Value Color'), fallback: false },
        { kind: 'bool', key: 'gradientAlongShape', label: L('渐变沿形状', 'Gradient Along Shape'), fallback: true },
      ]}
      extra={(item, _index, update) => (
        <GaugeNumberArrayField
          label={L('分割值', 'Split Values')}
          value={item.splitValues}
          placeholder={L('例如：50, 80', 'e.g. 50, 80')}
          onChange={(next) => update({ splitValues: next })}
        />
      )}
    />
  )
}
