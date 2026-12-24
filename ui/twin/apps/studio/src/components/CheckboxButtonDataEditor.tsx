import type { Node2D } from '@twin-studio/schema'
import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import {
  checkboxGroupDataToOptions,
  getCheckboxGroupData,
  getSelectedCheckboxValues,
  normalizeCheckboxGroupData,
  optionMatchesCheckboxToken,
  resolveCheckboxGroupConfig,
  syncCheckboxGroupSelection,
  type CheckboxGroupOption,
} from '@twin-studio/engine-2d'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

export function CheckboxButtonDataEditor({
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
  const config = resolveCheckboxGroupConfig(wc)
  const options = getCheckboxGroupData(node)
  const selectedTokens = getSelectedCheckboxValues(node, options, config)
  const [openProps, setOpenProps] = useState<number | null>(null)

  const rawConfig = wc.checkboxGroupConfig && typeof wc.checkboxGroupConfig === 'object' && !Array.isArray(wc.checkboxGroupConfig)
    ? { ...(wc.checkboxGroupConfig as Record<string, unknown>) }
    : {}

  const saveOptions = (nextOptions: CheckboxGroupOption[], nextSelected = selectedTokens) => {
    const normalized = normalizeCheckboxGroupData(nextOptions, options)
    const nextData = syncCheckboxGroupSelection(normalized, nextSelected)
    const nextValue = nextSelected.join(',')
    onChange({
      selectedOption: nextValue,
      options: checkboxGroupDataToOptions(nextData),
      widgetConfig: {
        ...wc,
        checkboxGroupData: nextData,
        checkboxGroupConfig: {
          ...rawConfig,
          ...(rawConfig.valueMode ? { datas: nextData } : {}),
          value: nextSelected,
        },
      } as Node2D['widgetConfig'],
    })
  }

  const updateSelected = (nextTokens: string[], nextOptions = options) => {
    saveOptions(nextOptions, nextTokens)
  }

  const toggleSelected = (option: CheckboxGroupOption) => {
    if (option.disabled) return
    const token = option.name || option.displayName
    const wasSelected = selectedTokens.some((value) => optionMatchesCheckboxToken(option, value))
    let next = [...selectedTokens]
    if (config.multiple) {
      if (wasSelected) next = next.filter((value) => !optionMatchesCheckboxToken(option, value))
      else next.push(token)
    } else if (wasSelected) {
      next = config.cancelableWhenSingle ? [] : next
    } else {
      next = [token]
    }
    updateSelected(next)
  }

  const patchOption = (index: number, patch: Partial<CheckboxGroupOption>, keepSelected = true) => {
    const current = options[index]
    if (!current) return
    const previousName = current.name || current.displayName
    const previousLabel = current.displayName || current.name
    const nextOption: CheckboxGroupOption = { ...current, ...patch }
    if (patch.displayName !== undefined && patch.name === undefined) {
      const wasDefaultName = current.name === current.displayName || !current.name
      if (wasDefaultName) nextOption.name = patch.displayName
    }
    if (patch.name !== undefined) nextOption.tag = patch.tag ?? nextOption.tag ?? patch.name
    const nextOptions = options.map((item, i) => (i === index ? nextOption : item))
    let nextSelected = [...selectedTokens]
    if (keepSelected && (patch.name !== undefined || patch.displayName !== undefined)) {
      const nextToken = nextOption.name || nextOption.displayName || previousLabel
      nextSelected = nextSelected.map((token) =>
        token === previousName || token === previousLabel || token === current.tag
          ? nextToken
          : token,
      )
    }
    saveOptions(nextOptions, nextSelected)
  }

  const addOption = () => {
    let n = options.length + 1
    let name = `option_${n}`
    while (options.some((item) => item.name === name || item.displayName === name)) {
      n += 1
      name = `option_${n}`
    }
    const label = en ? `Option ${n}` : `选项${n}`
    saveOptions([
      ...options,
      {
        name,
        displayName: label,
        tag: name,
        toolTip: '',
        checked: false,
        disabled: false,
        visible: true,
      },
    ])
  }

  const removeOption = (index: number) => {
    const current = options[index]
    if (!current || options.length <= 1) return
    const nextOptions = options.filter((_, i) => i !== index)
    const nextSelected = selectedTokens.filter((token) => !optionMatchesCheckboxToken(current, token))
    saveOptions(nextOptions, nextSelected)
    setOpenProps((prev) => (prev === index ? null : prev !== null && prev > index ? prev - 1 : prev))
  }

  if (options.length === 0) return null

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`选项（共 ${options.length} 项）`, `Options (${options.length})`)}</span>
        <button
          type="button"
          onClick={addOption}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('选项', 'Option')}
        </button>
      </div>
      <div className="space-y-1">
        {options.map((option, idx) => {
          const selected = selectedTokens.some((token) => optionMatchesCheckboxToken(option, token))
          const propsOpen = openProps === idx
          const label = option.displayName || option.name
          return (
            <div key={`${option.name}-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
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
                  value={option.displayName}
                  placeholder={L('选项名称', 'Option Label')}
                  onChange={(e) => patchOption(idx, { displayName: e.target.value })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(
                  `checkboxGroupData[${idx}]`,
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
                    onClick={() => removeOption(idx)}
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
                        onChange={(e) => patchOption(idx, { visible: e.target.checked }, false)}
                        className="accent-sky-500"
                      />
                      {L('可见', 'Visible')}
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(option.disabled)}
                        onChange={(e) => patchOption(idx, { disabled: e.target.checked }, false)}
                        className="accent-sky-500"
                      />
                      {L('禁用', 'Disabled')}
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={Boolean(option.disabled)}
                        onChange={() => toggleSelected(option)}
                        className="accent-sky-500"
                      />
                      {L('选中', 'Checked')}
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('选项值', 'Option Value')}</span>
                      {renderBind(
                        `checkboxGroupData[${idx}].name`,
                        L('选项值', 'Option Value'),
                        'string',
                        option.name,
                      )}
                    </div>
                    <input
                      value={option.name}
                      placeholder={L('选项值', 'Option Value')}
                      onChange={(e) => patchOption(idx, { name: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('标识', 'Tag')}</span>
                      {renderBind(
                        `checkboxGroupData[${idx}].tag`,
                        L('标识', 'Tag'),
                        'string',
                        option.tag ?? '',
                      )}
                    </div>
                    <input
                      value={option.tag ?? ''}
                      placeholder={L('标识', 'Tag')}
                      onChange={(e) => patchOption(idx, { tag: e.target.value }, false)}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                  </div>
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={option.icon ?? ''}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => patchOption(idx, { icon: next || undefined }, false)}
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
