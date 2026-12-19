import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import {
  createDefaultSelectData,
  normalizeSelectData,
  resolveSelectConfig,
  resolveSelectValue,
  selectDataToOptions,
  type SelectOption,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

export function SelectDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const config = resolveSelectConfig(wc)
  const options = normalizeSelectData(node.dropdownData ?? node.options, createDefaultSelectData())
  const selected = resolveSelectValue(node.selectedOption, options, Boolean(config.invalidValueVisible))
  const selectedValue = selected.item?.value ?? (node.selectedOption ?? '')
  const [openProps, setOpenProps] = useState<string | null>(null)

  const saveNodes = (next: SelectOption[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      dropdownData: next.map((item) => ({ ...item })),
      options: selectDataToOptions(next),
    } as Partial<Node2D>)
  }

  const patchOption = (index: number, patch: Partial<SelectOption>, extra: Partial<Node2D> = {}) => {
    const item = options[index]
    const wasSelected = Boolean(item && (selectedValue === item.value || selectedValue === item.label))
    const nextExtra = { ...extra }
    if (item && wasSelected && patch.value !== undefined && patch.value !== item.value) {
      nextExtra.selectedOption = patch.value
    }
    saveNodes(options.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)), nextExtra)
  }

  const patchLabel = (index: number, nextLabel: string) => {
    const item = options[index]
    if (!item) return
    const oldLabel = item.label
    const oldValue = item.value
    const wasSelected = selectedValue === oldValue || selectedValue === oldLabel
    const nextOption: SelectOption = { ...item, label: nextLabel }
    if (item.value === item.label) nextOption.value = nextLabel
    const next = options.map((entry, i) => (i === index ? nextOption : entry))
    const nextSelected = wasSelected ? nextOption.value : node.selectedOption
    saveNodes(next, nextSelected !== node.selectedOption ? { selectedOption: nextSelected } : {})
  }

  const addItem = () => {
    const n = options.length + 1
    const label = en ? `Option ${n}` : `选项${n}`
    saveNodes([...options, { value: label, label, icon: '' }])
  }

  const removeItem = (index: number) => {
    const item = options[index]
    const next = options.filter((_, i) => i !== index)
    const extra: Partial<Node2D> = {}
    if (item && (selectedValue === item.value || selectedValue === item.label)) {
      extra.selectedOption = next[0]?.value ?? ''
    }
    saveNodes(next, extra)
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`单项选择选项（共 ${options.length} 项）`, `Single select options (${options.length})`)}</span>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('选项', 'Option')}
        </button>
      </div>
      <div className="space-y-1">
        {options.map((item, index) => {
          const isSelected = selectedValue === item.value || selectedValue === item.label
          const propsKey = `${item.value}-${index}`
          const propsOpen = openProps === propsKey
          return (
            <div key={`${item.value}-${index}`} className="space-y-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={isSelected ? L('当前已选中', 'Selected') : L('点击设为选中', 'Select')}
                  onClick={() => saveNodes(options, { selectedOption: item.value })}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                    isSelected
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-900 text-slate-600 hover:border-slate-500'
                  }`}
                >
                  {isSelected ? '●' : ''}
                </button>
                <input
                  value={item.label}
                  placeholder={L('选项名称', 'Option Label')}
                  onChange={(e) => patchLabel(index, e.target.value)}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(`dropdownData[${index}].label`, L('选项名称', 'Option Label'), 'string', item.label)}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenProps((prev) => (prev === propsKey ? null : propsKey))}
                  className={`rounded border px-1 py-0.5 text-[9px] ${
                    propsOpen
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                      : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                  }`}
                >
                  {L('属性', 'Props')}
                </button>
                <button
                  type="button"
                  title={L('删除', 'Delete')}
                  onClick={() => removeItem(index)}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
              {propsOpen ? (
                <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                  <label className="block space-y-0.5">
                    <span className="block text-[9px] text-slate-500">{L('选项值', 'Option Value')}</span>
                    <input
                      value={item.value}
                      placeholder={L('输入选项值', 'Option value')}
                      onChange={(e) => patchOption(index, { value: e.target.value })}
                      className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-sky-500"
                    />
                  </label>
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={item.icon ?? ''}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => patchOption(index, { icon: next || '' })}
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
