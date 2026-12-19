import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { ButtonGroupStyleFields, type ButtonGroupFieldDef } from '@/components/inspector/ButtonGroupStyleFields'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import {
  buttonGroupDataToOptions,
  buttonGroupItemKey,
  buttonGroupItemMatches,
  createDefaultButtonGroupData,
  normalizeButtonGroupData,
  resolveButtonGroupConfig,
  resolveButtonGroupSelectedKeys,
  type ButtonGroupDataNode,
} from '@twin-studio/engine-2d'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function itemLabelFields(locale: string): ButtonGroupFieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    {
      kind: 'select',
      key: 'align',
      label: L('水平对齐', 'Horizontal Alignment'),
      fallback: 'center',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 400, fallback: 0 },
    { kind: 'number', key: 'vGap', label: L('多行间距', 'Line Gap'), fallback: 0 },
    {
      kind: 'select',
      key: 'decoration',
      label: L('文本装饰', 'Text Decoration'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'underline', label: L('下划线', 'Underline') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'line-through', label: L('删除线', 'Line Through') },
      ],
    },
    { kind: 'number', key: 'letterGap', label: L('字间距', 'Letter Gap'), min: 0, max: 64, step: 0.1, fallback: 0 },
    { kind: 'number', key: 'strokeWidth', label: L('描边宽度', 'Stroke Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
    { kind: 'color', key: 'strokeColor', label: L('描边颜色', 'Stroke Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function itemIconFields(locale: string): ButtonGroupFieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      kind: 'select',
      key: 'position',
      label: L('图标位置', 'Icon Position'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'top', label: L('上方', 'Top') },
        { value: 'bottom', label: L('下方', 'Bottom') },
      ],
    },
    { kind: 'number', key: 'gap', label: L('图标文本间距', 'Icon Label Gap'), min: 0, max: 100, fallback: 5 },
    { kind: 'number', key: 'width', label: L('图标宽度', 'Icon Width'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'height', label: L('图标高度', 'Icon Height'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
    { kind: 'color', key: 'color', label: L('图标染色', 'Icon Color'), fallback: 'rgba(0,0,0,0)' },
  ]
}

function itemBorderFields(locale: string): ButtonGroupFieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
    { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    {
      kind: 'select',
      key: 'cap',
      label: L('线帽', 'Line Cap'),
      fallback: 'butt',
      options: [
        { value: 'butt', label: L('平直', 'Flat') },
        { value: 'round', label: L('圆形', 'Circular') },
        { value: 'square', label: L('方型', 'Square') },
      ],
    },
    {
      kind: 'select',
      key: 'join',
      label: L('拐角', 'Line Join'),
      fallback: 'round',
      options: [
        { value: 'miter', label: L('尖角', 'Sharp corners') },
        { value: 'round', label: L('圆角', 'Rounded corners') },
        { value: 'bevel', label: L('斜角', 'Bevel') },
      ],
    },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, fallback: 0 },
  ]
}

function itemStateFields(locale: string, cursor = false): ButtonGroupFieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影色', 'Text Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    {
      kind: 'select',
      key: 'labelDecoration',
      label: L('文本装饰', 'Text Decoration'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'underline', label: L('下划线', 'Underline') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'line-through', label: L('删除线', 'Line Through') },
      ],
    },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '' },
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'iconColor', label: L('图标染色', 'Icon Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'number', key: 'scale', label: L('缩放', 'Scale'), min: 0.01, max: 4, step: 0.01, fallback: 1 },
  ]
  if (cursor) {
    fields.push({
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'pointer',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'move', label: L('移动', 'Move') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    })
  }
  return fields
}

export function ButtonGroupDataEditor({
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
  const config = resolveButtonGroupConfig(wc)
  const valueMode = Boolean(config.valueMode)
  const multiple = Boolean(config.multiple)
  const cancelable = Boolean(config.cancelableWhenSingle)
  const nodes = normalizeButtonGroupData(wc.buttonGroupData ?? node.options, createDefaultButtonGroupData(locale))
  const selectedKeys = resolveButtonGroupSelectedKeys(node.selectedOption, nodes, valueMode)
  const [openProps, setOpenProps] = useState<string | null>(null)

  const saveNodes = (next: ButtonGroupDataNode[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        buttonGroupData: next,
        options: buttonGroupDataToOptions(next),
      } as Node2D['widgetConfig'],
    })
  }

  const withChecked = (list: ButtonGroupDataNode[], keys: string[]): ButtonGroupDataNode[] =>
    list.map((item) => {
      const checked = keys.some((key) => buttonGroupItemMatches(item, key, valueMode))
      if (item.checked === checked) return item
      return { ...item, checked }
    })

  const patchSelection = (index: number, item: ButtonGroupDataNode, checked: boolean) => {
    const key = buttonGroupItemKey(item, valueMode)
    const wasSelected = selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode))
    let nextKeys: string[]
    if (multiple) {
      nextKeys = checked
        ? wasSelected
          ? selectedKeys.slice()
          : [...selectedKeys, key]
        : selectedKeys.filter((token) => !buttonGroupItemMatches(item, token, valueMode))
    } else {
      nextKeys = checked ? [key] : wasSelected && cancelable ? [] : selectedKeys.slice()
    }
    const nextNodes = withChecked(
      nodes.map((entry, i) => (i === index ? { ...entry, checked: nextKeys.some((k) => buttonGroupItemMatches(entry, k, valueMode)) } : entry)),
      nextKeys,
    )
    saveNodes(nextNodes, { selectedOption: nextKeys.join(',') })
  }

  const toggleRowSelection = (index: number, item: ButtonGroupDataNode) => {
    const wasSelected = selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode))
    if (multiple) {
      patchSelection(index, item, !wasSelected)
      return
    }
    if (wasSelected && cancelable) {
      patchSelection(index, item, false)
      return
    }
    patchSelection(index, item, true)
  }

  const patchNode = (index: number, patch: Partial<ButtonGroupDataNode>) => {
    saveNodes(nodes.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const patchDisplayName = (index: number, nextName: string) => {
    const item = nodes[index]
    if (!item) return
    const wasSelected = selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode))
    const nextItem: ButtonGroupDataNode = { ...item, displayName: nextName }
    if (item.name === undefined || item.name === item.displayName) nextItem.name = nextName
    const nextNodes = nodes.map((entry, i) => (i === index ? nextItem : entry))
    if (wasSelected && (item.name === undefined || item.name === item.displayName)) {
      const newKey = buttonGroupItemKey(nextItem, valueMode)
      const nextKeys = selectedKeys.map((token) => (buttonGroupItemMatches(item, token, valueMode) ? newKey : token))
      saveNodes(withChecked(nextNodes, nextKeys), { selectedOption: nextKeys.join(',') })
      return
    }
    saveNodes(nextNodes)
  }

  const patchStyleField = (index: number, styleKey: keyof ButtonGroupDataNode, patch: Record<string, unknown>) => {
    const item = nodes[index]
    if (!item) return
    patchNode(index, { [styleKey]: { ...asRecord(item[styleKey]), ...patch } })
  }

  const addItem = () => {
    const n = nodes.length + 1
    const id = `bg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
    const displayName = en ? `Option ${n}` : `按钮${n}`
    saveNodes([...nodes, { id, name: displayName, displayName, checked: false }])
  }

  const removeItem = (index: number) => {
    const item = nodes[index]
    const nextNodes = nodes.filter((_, i) => i !== index)
    const nextKeys = item
      ? selectedKeys.filter((token) => !buttonGroupItemMatches(item, token, valueMode))
      : selectedKeys
    const cleaned = withChecked(nextNodes, nextKeys)
    saveNodes(cleaned, { selectedOption: nextKeys.join(',') })
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>
          {L(`按钮组数据（共 ${nodes.length} 项）`, `Button group data (${nodes.length})`)}
        </span>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('按钮', 'Button')}
        </button>
      </div>
      <div className="space-y-1">
        {nodes.map((item, index) => {
          const propsOpen = openProps === item.id
          const selected = selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode))
          const background = item.background || config.background
          return (
            <div key={`${item.id}-${index}`} className="space-y-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={selected ? L('当前已选中', 'Selected') : L('点击设为选中', 'Select')}
                  onClick={() => toggleRowSelection(index, item)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                    selected
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                  }`}
                >
                  {selected ? '●' : ''}
                </button>
                <input
                  value={item.displayName}
                  placeholder={L('按钮名称', 'Button Label')}
                  onChange={(e) => patchDisplayName(index, e.target.value)}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(
                  `buttonGroupData[${index}].displayName`,
                  L('按钮名称', 'Button Label'),
                  'string',
                  item.displayName,
                )}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenProps((prev) => (prev === item.id ? null : item.id))}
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
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={item.visible !== false}
                        onChange={(e) => patchNode(index, { visible: e.target.checked })}
                        className="accent-sky-500"
                      />
                      {L('可见', 'Visible')}
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(item.disabled)}
                        onChange={(e) => patchNode(index, { disabled: e.target.checked })}
                        className="accent-sky-500"
                      />
                      {L('禁用', 'Disabled')}
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => patchSelection(index, item, e.target.checked)}
                        className="accent-sky-500"
                      />
                      {L('选中', 'Checked')}
                    </label>
                  </div>
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={item.icon ?? ''}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => patchNode(index, { icon: next || undefined })}
                  />
                  <label className="block space-y-0.5">
                    <span className="block text-[9px] text-slate-500">{L('提示', 'ToolTip')}</span>
                    <input
                      value={item.toolTip ?? ''}
                      placeholder={L('输入提示文本', 'Tooltip text')}
                      onChange={(e) => patchNode(index, { toolTip: e.target.value || undefined })}
                      className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none placeholder:text-slate-600 focus:border-sky-500"
                    />
                  </label>
                  <div className="space-y-1">
                    <span className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300">{L('背景', 'Background')}</span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 whitespace-normal break-all text-left font-mono text-[9px] leading-3 text-slate-500">
                        {formatPaintDisplay(background, config.background, locale)}
                      </span>
                      <GradientColorPicker
                        value={background}
                        fallback={config.background}
                        allowGradient
                        onChange={(next) => patchNode(index, { background: next })}
                        className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>
                  <CollapseImageDropField
                    label={L('背景图片', 'Background Image')}
                    value={item.backgroundImage ?? ''}
                    locale={locale}
                    kind="image"
                    onChange={(next) => patchNode(index, { backgroundImage: next || undefined })}
                  />
                  <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="flex cursor-pointer items-center justify-between text-[10px] text-slate-300">
                      <span>{L('文本样式', 'Label Style')}</span>
                      <ChevronDown className="size-3 text-slate-500" />
                    </summary>
                    <div className="mt-1.5">
                      <ButtonGroupStyleFields
                        value={{ ...asRecord(config.labelStyle), ...asRecord(item.labelStyle) }}
                        fields={itemLabelFields(locale)}
                        locale={locale}
                        onChange={(patch) => patchStyleField(index, 'labelStyle', patch)}
                      />
                    </div>
                  </details>
                  <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="cursor-pointer text-[10px] text-slate-300">{L('图标样式', 'Icon Style')}</summary>
                    <div className="mt-1.5">
                      <ButtonGroupStyleFields
                        value={{ ...asRecord(config.iconStyle), ...asRecord(item.iconStyle) }}
                        fields={itemIconFields(locale)}
                        locale={locale}
                        onChange={(patch) => patchStyleField(index, 'iconStyle', patch)}
                      />
                    </div>
                  </details>
                  <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="cursor-pointer text-[10px] text-slate-300">{L('边框样式', 'Border Style')}</summary>
                    <div className="mt-1.5">
                      <ButtonGroupStyleFields
                        value={{ ...asRecord(config.borderStyle), ...asRecord(item.borderStyle) }}
                        fields={itemBorderFields(locale)}
                        locale={locale}
                        onChange={(patch) => patchStyleField(index, 'borderStyle', patch)}
                      />
                    </div>
                  </details>
                  {([
                    ['hoverStyle', L('悬浮样式', 'Hover Style'), true],
                    ['activeStyle', L('按下样式', 'Active Style'), false],
                    ['disabledStyle', L('禁用样式', 'Disabled Style'), true],
                    ['selectStyle', L('选中样式', 'Select Style'), false],
                    ['selectHoverStyle', L('选中悬浮样式', 'Select Hover Style'), false],
                    ['selectActiveStyle', L('选中按下样式', 'Select Active Style'), false],
                  ] as Array<[keyof ButtonGroupDataNode, string, boolean]>).map(([styleKey, title, cursor]) => (
                    <details key={styleKey} className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                      <summary className="cursor-pointer text-[10px] text-slate-300">{title}</summary>
                      <div className="mt-1.5">
                        <ButtonGroupStyleFields
                          value={{ ...asRecord(config[styleKey]), ...asRecord(item[styleKey]) }}
                          fields={itemStateFields(locale, cursor)}
                          locale={locale}
                          onChange={(patch) => patchStyleField(index, styleKey, patch)}
                        />
                      </div>
                    </details>
                  ))}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
