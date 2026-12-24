import { useEffect, useState } from 'react'

import {
  ButtonGroupStyleFields,
  type ButtonGroupFieldDef,
} from '@/components/inspector/ButtonGroupStyleFields'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import {
  buildNodeComponentEventPatch,
  getCheckboxGroupData,
  resolveCheckboxGroupConfig,
  resolveNodeComponentEventCode,
  type CheckboxGroupConfig,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type PatchConfig = (mutator: (config: CheckboxGroupConfig) => void) => void

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function cloneConfig(config: CheckboxGroupConfig): CheckboxGroupConfig {
  return JSON.parse(JSON.stringify(config)) as CheckboxGroupConfig
}
function useConfigPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void): PatchConfig {
  return (mutator) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
    const next = cloneConfig(resolveCheckboxGroupConfig(wc))
    mutator(next)
    onChange({
      widgetConfig: {
        ...wc,
        checkboxGroupConfig: next,
      } as unknown as Node2D['widgetConfig'],
    })
  }
}
export function CheckboxButtonComponentFields({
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
  const config = resolveCheckboxGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'align',
      label: L('左右对齐', 'Horizontal Alignment'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'vAlign',
      label: L('垂直对齐', 'Vertical Alignment'),
      fallback: 'middle',
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
    {
      kind: 'select',
      key: 'boxDirection',
      label: L('排列方向', 'Box Direction'),
      fallback: 'left-top',
      options: [
        { value: 'left-top', label: L('横向·从左到右·自上而下', 'Horizontal L→R / Top→Bottom') },
        { value: 'left-bottom', label: L('横向·从左到右·自下而上', 'Horizontal L→R / Bottom→Top') },
        { value: 'right-top', label: L('横向·从右到左·自上而下', 'Horizontal R→L / Top→Bottom') },
        { value: 'right-bottom', label: L('横向·从右到左·自下而上', 'Horizontal R→L / Bottom→Top') },
        { value: 'top-left', label: L('纵向·自上而下·从左到右', 'Vertical T→B / Left→Right') },
        { value: 'top-right', label: L('纵向·自上而下·从右到左', 'Vertical T→B / Right→Left') },
        { value: 'bottom-left', label: L('纵向·自下而上·从左到右', 'Vertical B→T / Left→Right') },
        { value: 'bottom-right', label: L('纵向·自下而上·从右到左', 'Vertical B→T / Right→Left') },
      ],
    },
    { kind: 'number', key: 'hGap', label: L('横间距', 'Horizontal Gap'), min: 0, fallback: 12 },
    { kind: 'number', key: 'vGap', label: L('纵间距', 'Vertical Gap'), min: 0, fallback: 8 },
    { kind: 'bool', key: 'gridAlign', label: L('网格对齐', 'Grid Align'), fallback: false },
    { kind: 'spacing', key: 'padding', label: L('内边距样式', 'Padding Style'), fallback: [10, 10, 10, 10] },
  ]
  return (
    <ButtonGroupStyleFields
      value={config as unknown as Record<string, any>}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function CheckboxButtonControlFields({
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
  const config = resolveCheckboxGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'bool', key: 'valueMode', label: L('值模式', 'Value Mode'), fallback: false },
    { kind: 'bool', key: 'multiple', label: L('允许多选', 'Multiple'), fallback: true },
    { kind: 'bool', key: 'cancelableWhenSingle', label: L('单选可取消', 'Cancelable When Single'), fallback: false },
    { kind: 'bool', key: 'triggerByIcon', label: L('仅点击图标触发', 'Trigger By Icon Only'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(e) => {
              const next = e.target.checked
              patchConfig((cfg) => {
                cfg.disabled = next
              })
              onChange({ disabled: next })
            }}
            className="accent-sky-500"
          />
          <span>{L('禁用', 'Disabled')}</span>
        </label>
      </div>
      <ButtonGroupStyleFields
        value={config as unknown as Record<string, any>}
        fields={fields}
        locale={locale}
        onChange={(patch) => {
          patchConfig((cfg) => {
            Object.assign(cfg, patch)
            if (patch.valueMode === true && (!Array.isArray(cfg.datas) || cfg.datas.length === 0)) {
              cfg.datas = getCheckboxGroupData(node)
            }
          })
        }}
      />
    </div>
  )
}

function RichStyleField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: unknown
  placeholder?: string
  onChange: (next: unknown) => void
}) {
  const [text, setText] = useState(() => JSON.stringify(value ?? []))
  useEffect(() => {
    setText(JSON.stringify(value ?? []))
  }, [value])
  return (
    <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
      <label className="block space-y-0.5">
        <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>
          {label}
        </span>
        <textarea
          rows={2}
          value={text}
          placeholder={placeholder}
          onChange={(e) => {
            const next = e.target.value
            setText(next)
            if (!next.trim()) {
              onChange([])
              return
            }
            try {
              const parsed = JSON.parse(next)
              if (Array.isArray(parsed)) onChange(parsed)
            } catch {
              // keep local text while typing
            }
          }}
          className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
        />
      </label>
    </div>
  )
}

export function CheckboxButtonStyleTables({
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
  const config = resolveCheckboxGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const patchNested = <K extends keyof CheckboxGroupConfig>(key: K, patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      cfg[key] = { ...asRecord(cfg[key]), ...patch } as CheckboxGroupConfig[K]
    })

  const itemFields: ButtonGroupFieldDef[] = [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 0 },
  ]

  const labelFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'text', key: 'formatter', label: L('格式化模板', 'Formatter Template'), placeholder: '{a}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getColor', label: L('颜色函数', 'Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('文本绘制', 'Label Draw'), args: 'g, info, data, view' },
  ]

  const iconFields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'orientation',
      label: L('图标位置', 'Icon Position'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'top', label: L('上方', 'Top') },
        { value: 'bottom', label: L('下方', 'Bottom') },
      ],
    },
    { kind: 'number', key: 'gap', label: L('图标文本间距', 'Icon Label Gap'), min: 0, fallback: 10 },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, fallback: 14 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, fallback: 14 },
    { kind: 'icon', key: 'checkIcon', label: L('选中图标', 'Checked Icon') },
    { kind: 'icon', key: 'uncheckIcon', label: L('未选图标', 'Unchecked Icon') },
    { kind: 'function', key: 'draw', label: L('图标绘制', 'Icon Draw'), args: 'g, info, data, view' },
  ]

  const hoverFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: '#5bb5f9' },
  ]
  const selectFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
  ]
  const disabledFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'not-allowed',
      options: [
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'move', label: L('移动', 'Move') },
      ],
    },
  ]
  const scrollFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(91,181,249,0.28)' },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, fallback: 5 },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域大小', 'Interactive Size'), min: 0, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Absolute Width'), fallback: false },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可拖拽平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏滚动条', 'Auto Hide Scrollbar'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
  ]
  const emptyFields: ButtonGroupFieldDef[] = [
    { kind: 'icon', key: 'image', label: L('空态图片', 'Empty Image') },
    { kind: 'text', key: 'text', label: L('空态文本', 'Empty Text') },
  ]

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('选项样式', 'Option Style')} defaultOpen={false}>
        <div className="space-y-2">
          <ButtonGroupStyleFields
            value={config as unknown as Record<string, any>}
            fields={[{ kind: 'number', key: 'fixedHeight', label: L('固定行高', 'Fixed Height'), min: 0, fallback: 0 }]}
            locale={locale}
            onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
          />
          <ButtonGroupStyleFields
            value={config.itemStyle as unknown as Record<string, any>}
            fields={itemFields}
            locale={locale}
            onChange={(patch) => patchNested('itemStyle', patch)}
          />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <div className="space-y-2">
          <ButtonGroupStyleFields
            value={config.labelStyle as unknown as Record<string, any>}
            fields={labelFields}
            locale={locale}
            onChange={(patch) => patchNested('labelStyle', patch)}
          />
          <RichStyleField
            label={L('富文本', 'Rich Text')}
            value={config.labelStyle.rich}
            placeholder={JSON.stringify([{ text: L('内容', 'Content') }])}
            onChange={(next) => patchNested('labelStyle', { rich: next })}
          />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.iconStyle as unknown as Record<string, any>}
          fields={iconFields}
          locale={locale}
          onChange={(patch) => patchNested('iconStyle', patch)}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.hoverStyle as unknown as Record<string, any>}
          fields={hoverFields}
          locale={locale}
          onChange={(patch) => patchNested('hoverStyle', patch)}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Selected Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.selectStyle as unknown as Record<string, any>}
          fields={selectFields}
          locale={locale}
          onChange={(patch) => patchNested('selectStyle', patch)}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.disabledStyle as unknown as Record<string, any>}
          fields={disabledFields}
          locale={locale}
          onChange={(patch) => patchNested('disabledStyle', patch)}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.scrollbarStyle as unknown as Record<string, any>}
          fields={scrollFields}
          locale={locale}
          onChange={(patch) => patchNested('scrollbarStyle', patch)}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('空态样式', 'Empty Style')} defaultOpen={false}>
        <ButtonGroupStyleFields
          value={config.emptyStyle as unknown as Record<string, any>}
          fields={emptyFields}
          locale={locale}
          onChange={(patch) => patchNested('emptyStyle', patch)}
        />
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function CheckboxButtonTooltipFields({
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
  const config = resolveCheckboxGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Available'), fallback: true },
    { kind: 'icon', key: 'toolTipImage', label: L('图标', 'Icon') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view', sample: '  return { width: 160, height: 40 };' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Data Function'), args: 'info, data, view', sample: "  return { background: '#0f172a', color: '#e2e8f0' };" },
  ]
  return (
    <ButtonGroupStyleFields
      value={config as unknown as Record<string, any>}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function CheckboxButtonFunctionFields({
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
  const config = {
    ...resolveCheckboxGroupConfig(wc),
    handleEvent: resolveNodeComponentEventCode(node),
  }
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'function', key: 'getItemSize', label: L('选项尺寸函数', 'Item Size Function'), args: 'info, data, view', sample: '  return { width: 120, height: 28 };' },
    { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disable Function'), args: 'info, data, view', sample: '  return false;' },
    { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view', sample: '  return true;' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt', sample: "  if (event.kind === 'change') return;" },
  ]
  return (
    <ButtonGroupStyleFields
      value={config as unknown as Record<string, any>}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        if ('handleEvent' in patch) {
          onChange(buildNodeComponentEventPatch(node, String(patch.handleEvent ?? '')))
          return
        }
        patchConfig((cfg) => Object.assign(cfg, patch))
      }}
    />
  )
}
