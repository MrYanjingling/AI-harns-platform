import type { Node2D } from '@twin-studio/schema'
import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import {
  getSelectedTemplateMultiSelectValues,
  getTemplateMultiSelectOptions,
  optionMatchesTemplateMultiToken,
  type TemplateMultiSelectOption,
} from '@twin-studio/engine-2d'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

export function TemplateMultiSelectDataEditor({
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
  const options = getTemplateMultiSelectOptions(node)
  const selectedTokens = getSelectedTemplateMultiSelectValues(node)
  const [openProps, setOpenProps] = useState<number | null>(null)

  const saveOptions = (nextOptions: TemplateMultiSelectOption[], nextSelected = node.selectedOption ?? '') => {
    onChange({
      dropdownData: nextOptions,
      options: nextOptions.map((item) => item.label),
      selectedOption: nextSelected,
    })
  }

  const patchOption = (index: number, patch: Partial<TemplateMultiSelectOption>, keepSelected = true) => {
    const current = options[index]
    if (!current) return
    const previousValue = current.value || current.label
    const next = options.map((item, i) => (i === index ? { ...item, ...patch } : item))
    let nextSelected = node.selectedOption ?? ''
    const selectedHit = selectedTokens.some((token) => token === previousValue || token === current.label)
    const nextToken = patch.value ?? current.value ?? patch.label ?? current.label
    if (keepSelected && (patch.value !== undefined || patch.label !== undefined) && selectedHit) {
      nextSelected = selectedTokens
        .map((token) => (token === previousValue || token === current.label ? nextToken : token))
        .join(',')
    }
    saveOptions(next, nextSelected)
  }

  const updateSelected = (nextTokens: string[]) => {
    onChange({ selectedOption: nextTokens.join(',') })
  }

  const toggleSelected = (option: TemplateMultiSelectOption) => {
    if (option.disabled) return
    const next = [...selectedTokens]
    const idx = next.findIndex((token) => optionMatchesTemplateMultiToken(option, token))
    if (idx >= 0) next.splice(idx, 1)
    else next.push(option.value || option.label)
    updateSelected(next)
  }

  const selectedSetHas = (option: TemplateMultiSelectOption) =>
    selectedTokens.some((token) => optionMatchesTemplateMultiToken(option, token))

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`选项（共 ${options.length} 项）`, `Options (${options.length})`)}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              let n = options.length + 1
              let value = `option_${n}`
              while (options.some((item) => item.value === value || item.label === value)) {
                n += 1
                value = `option_${n}`
              }
              saveOptions([
                ...options,
                {
                  label: L(`选项 ${n}`, `Option ${n}`),
                  value,
                  visible: true,
                  disabled: false,
                },
              ])
            }}
            className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
          >
            <Plus className="size-3" /> {L('选项', 'Option')}
          </button>
        </div>
      </div>
      <div className="space-y-1">
        {options.map((option, idx) => {
          const selected = selectedSetHas(option)
          const propsOpen = openProps === idx
          const label = option.label || option.value
          return (
            <div key={`${option.value}-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={selected ? L('当前已选中', 'Selected') : L('点击设为选中', 'Select')}
                  onClick={() => toggleSelected(option)}
                  disabled={Boolean(option.disabled)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition disabled:opacity-40 ${
                    selected
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                  }`}
                >
                  {selected ? '✓' : ''}
                </button>
                <input
                  value={option.label}
                  placeholder={L('选项名称', 'Option Label')}
                  onChange={(e) => patchOption(idx, { label: e.target.value })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(
                  `dropdownData[${idx}]`,
                  label || `${L('选项', 'Option')} ${idx + 1}`,
                  'object',
                  JSON.stringify(option),
                )}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenProps((prev) => (prev === idx ? null : idx))}
                  className={`rounded border px-1 py-0.5 text-[9px] ${
                    propsOpen
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                      : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                  }`}
                >
                  {L('属性', 'Props')}
                </button>
                {options.length > 1 ? (
                  <button
                    type="button"
                    title={L('删除', 'Delete')}
                    onClick={() => {
                      const removedToken = option.value || option.label
                      const nextSelected = selectedTokens
                        .filter((token) => !optionMatchesTemplateMultiToken(option, token))
                        .join(',')
                      saveOptions(
                        options.filter((_, i) => i !== idx),
                        nextSelected || (removedToken ? '' : node.selectedOption ?? ''),
                      )
                      setOpenProps(null)
                    }}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </div>
              {propsOpen ? (
                <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={option.visible !== false}
                        onChange={(e) => patchOption(idx, { visible: e.target.checked })}
                        className="accent-sky-500"
                      />
                      {L('可见', 'Visible')}
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(option.disabled)}
                        onChange={(e) => patchOption(idx, { disabled: e.target.checked })}
                        className="accent-sky-500"
                      />
                      {L('禁用', 'Disabled')}
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('选项值', 'Option Value')}</span>
                      {renderBind(
                        `dropdownData[${idx}].value`,
                        L('选项值', 'Option Value'),
                        'string',
                        option.value,
                      )}
                    </div>
                    <input
                      value={option.value}
                      placeholder={L('选项值', 'Option Value')}
                      onChange={(e) => patchOption(idx, { value: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                  </div>
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={option.icon ?? ''}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => patchOption(idx, { icon: next || undefined })}
                  />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('背景', 'Background')}</span>
                      {renderBind(
                        `dropdownData[${idx}].background`,
                        L('背景', 'Background'),
                        'string',
                        option.background ?? '',
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 break-all font-mono text-[9px] text-slate-500">
                        {formatPaintDisplay(option.background || '', 'rgba(0,0,0,0)', locale)}
                      </span>
                      <GradientColorPicker
                        value={option.background || ''}
                        fallback="transparent"
                        allowGradient
                        onChange={(next) => patchOption(idx, { background: next || undefined })}
                        className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('文本颜色', 'Text Color')}</span>
                      {renderBind(
                        `dropdownData[${idx}].labelColor`,
                        L('文本颜色', 'Text Color'),
                        'string',
                        option.labelColor ?? '',
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 break-all font-mono text-[9px] text-slate-500">
                        {formatPaintDisplay(option.labelColor || '', 'rgb(255,255,255)', locale)}
                      </span>
                      <GradientColorPicker
                        value={option.labelColor || ''}
                        fallback="rgb(255,255,255)"
                        allowGradient
                        onChange={(next) => patchOption(idx, { labelColor: next || undefined })}
                        className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('提示', 'Tooltip')}</span>
                      {renderBind(
                        `dropdownData[${idx}].toolTip`,
                        L('提示', 'Tooltip'),
                        'string',
                        option.toolTip ?? '',
                      )}
                    </div>
                    <input
                      value={option.toolTip ?? ''}
                      placeholder={L('提示文本', 'Tooltip text')}
                      onChange={(e) => patchOption(idx, { toolTip: e.target.value || undefined })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
