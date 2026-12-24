import { NumberInput } from '@/components/NumberInput'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  cloneSliderConfig,
  createDefaultSliderConfig,
  resolveNodeComponentEventCode,
  resolveSliderConfig,
  sliderClampValue,
  sliderFormatValue,
  sliderMaxValue,
  sliderMinValue,
  type SliderConfig,
  type SliderMark,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function useSliderPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void) {
  return (mutator: (config: SliderConfig) => void) => {
    const wc = asRecord(node.widgetConfig)
    const next = cloneSliderConfig(resolveSliderConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sliderConfig: next } as unknown as Node2D['widgetConfig'] })
  }
}
const CURSOR_OPTIONS = [
  { value: 'default', zh: '默认', en: 'Default' },
  { value: 'pointer', zh: '手型', en: 'Pointer' },
  { value: 'text', zh: '文本', en: 'Text' },
  { value: 'not-allowed', zh: '禁用', en: 'Not Allowed' },
  { value: 'grab', zh: '抓取', en: 'Grab' },
  { value: 'grabbing', zh: '抓取中', en: 'Grabbing' },
]

function cursorOptions(locale: string) {
  const en = locale === 'en-US'
  return CURSOR_OPTIONS.map((item) => ({ value: item.value, label: en ? item.en : item.zh }))
}

export function SliderMarksEditor({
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
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const patchConfig = useSliderPatch(node, onChange)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const marks = config.marks
  const patchMark = (index: number, patch: Partial<SliderMark>) => {
    patchConfig((cfg) => {
      cfg.marks = cfg.marks.map((mark, idx) => (idx === index ? { ...mark, ...patch } : mark))
    })
  }
  const removeMark = (index: number) => {
    patchConfig((cfg) => {
      cfg.marks = cfg.marks.filter((_, idx) => idx !== index)
    })
  }
  const addMark = () => {
    patchConfig((cfg) => {
      const mid = sliderClampValue((min + max) / 2, min, max, cfg.step)
      cfg.marks = [...cfg.marks, { value: mid, label: sliderFormatValue(mid, min, max, cfg.step) }]
    })
  }
  const extraFields: FieldDef[] = [
    { kind: 'text', key: 'formatter', label: L('格式化', 'Formatter'), placeholder: '{value}' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'color', key: 'labelColor', label: L('标记文本颜色', 'Mark Text Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'color', key: 'background', label: L('标记背景', 'Mark Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 200, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 200, step: 1, fallback: 0 },
  ]
  return (
    <CollapsibleInspectorGroup title={L('标记', 'Marks')} defaultOpen={marks.length > 0}>
      <div className="space-y-2">
        {marks.length === 0 ? (
          <div className="text-[10px] text-slate-500">{L('暂无标记', 'No marks')}</div>
        ) : null}
        {marks.map((mark, index) => (
          <div key={`slider-mark-${index}`} className="space-y-1.5 rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-slate-300">{L('标记', 'Mark')} {index + 1}</span>
              <button type="button" onClick={() => removeMark(index)} className="rounded px-1 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400" title={L('删除标记', 'Remove Mark')}>×</button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block space-y-0.5">
                <span className="block text-[9px] leading-3 text-slate-500" title={L('值', 'Value')}>{L('值', 'Value')}</span>
                <NumberInput
                  step={config.step > 0 ? config.step : 1}
                  value={mark.value}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    if (Number.isFinite(next)) patchMark(index, { value: next })
                  }}
                  className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="block text-[9px] leading-3 text-slate-500" title={L('标签', 'Label')}>{L('标签', 'Label')}</span>
                <input
                  value={mark.label ?? ''}
                  onChange={(e) => patchMark(index, { label: e.target.value })}
                  className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
            </div>
            <label className="block space-y-0.5">
              <span className="block text-[9px] leading-3 text-slate-500" title={L('间距', 'Gap')}>{L('间距', 'Gap')}</span>
              <NumberInput
                min={0}
                max={200}
                step={1}
                value={num(mark.gap, num(config.markStyle.gap, 12))}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (Number.isFinite(next)) patchMark(index, { gap: next })
                }}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <div className="flex flex-wrap gap-2 text-[10px] text-slate-300">
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={mark.signVisible !== false}
                  onChange={(e) => patchMark(index, { signVisible: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>{L('标记点可见', 'Marking Point Visible')}</span>
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={Boolean(mark.otherSide)}
                  onChange={(e) => patchMark(index, { otherSide: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>{L('文字在另一侧', 'The Text Is On The Other Side')}</span>
              </label>
            </div>
            <CollapsibleInspectorGroup title={L('更多', 'More')} defaultOpen={false}>
              <SelectFields
                value={mark as unknown as Record<string, any>}
                fields={extraFields}
                locale={locale}
                onChange={(patch) => patchMark(index, patch as Partial<SliderMark>)}
              />
            </CollapsibleInspectorGroup>
          </div>
        ))}
        <button
          type="button"
          onClick={addMark}
          className="w-full rounded border border-sky-500/50 bg-sky-500/10 px-2 py-1 text-[10px] text-sky-300 hover:bg-sky-500/20"
        >
          + {L('添加标记', 'Add Mark')}
        </button>
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function SliderBaseFields({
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
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const patchConfig = useSliderPatch(node, onChange)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const fields: FieldDef[] = [
    { kind: 'number', key: 'value', label: L('当前值', 'Value'), step: config.step > 0 ? config.step : 1, fallback: 0 },
    { kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false },
    { kind: 'bool', key: 'included', label: L('显示值区域', 'Display Value Area'), fallback: true },
    { kind: 'bool', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <SelectFields
        value={{ ...config, value: num(node.value, 0) }}
        fields={fields}
        locale={locale}
        onChange={(patch) => {
          const nodePatch: Partial<Node2D> = {}
          if ('value' in patch) nodePatch.value = sliderClampValue(patch.value, min, max, config.step)
          const cfgPatch = { ...patch }
          delete cfgPatch.value
          if (Object.keys(cfgPatch).length > 0) patchConfig((cfg) => Object.assign(cfg, cfgPatch))
          if (Object.keys(nodePatch).length > 0) onChange(nodePatch)
        }}
      />
      <SliderMarksEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

export function SliderControlFields({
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
  const wc = asRecord(node.widgetConfig)
  const config = resolveSliderConfig(wc)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
    { kind: 'bool', key: 'instant', label: L('即时', 'Instant'), fallback: true },
    { kind: 'number', key: 'min', label: L('最小值', 'Min'), step: 1, fallback: -10 },
    { kind: 'number', key: 'max', label: L('最大值', 'Max'), step: 1, fallback: 10 },
    { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, max: 10000, step: 1, fallback: 0 },
  ]
  return (
    <SelectFields
      value={{ ...config, disabled, min, max }}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        const nextCfg = cloneSliderConfig(config)
        const nodePatch: Partial<Node2D> = {}
        let configChanged = false
        if ('disabled' in patch) {
          const flag = Boolean(patch.disabled)
          nextCfg.disabled = flag
          nodePatch.disabled = flag
          configChanged = true
        }
        if ('instant' in patch) {
          nextCfg.instant = Boolean(patch.instant)
          configChanged = true
        }
        if ('step' in patch) {
          nextCfg.step = Math.max(0, num(patch.step, nextCfg.step))
          configChanged = true
        }
        let nextMin = min
        let nextMax = max
        if ('min' in patch) nextMin = num(patch.min, min)
        if ('max' in patch) nextMax = num(patch.max, max)
        if (nextMax <= nextMin) nextMax = nextMin + 1
        if ('min' in patch || 'max' in patch) {
          nodePatch.minValue = nextMin
          nodePatch.maxValue = nextMax
          nodePatch.value = sliderClampValue(node.value, nextMin, nextMax, nextCfg.step)
        } else if ('step' in patch) {
          nodePatch.value = sliderClampValue(node.value, nextMin, nextMax, nextCfg.step)
        }
        if (configChanged) nodePatch.widgetConfig = { ...wc, sliderConfig: nextCfg } as unknown as Node2D['widgetConfig']
        if (Object.keys(nodePatch).length > 0) onChange(nodePatch)
      }}
    />
  )
}

export function SliderTooltipFields({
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
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const patchConfig = useSliderPatch(node, onChange)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: false },
    { kind: 'text', key: 'toolTip', label: L('格式化文本', 'Formatter'), placeholder: '{value}' },
    { kind: 'function', key: 'toolTipFormatterCode', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'toolTipSizeCode', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'toolTipAttrCode', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]
  return <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
}

export function SliderFunctionFields({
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
  const config = {
    ...resolveSliderConfig(asRecord(node.widgetConfig)),
    handleEvent: resolveNodeComponentEventCode(node),
  }
  const patchConfig = useSliderPatch(node, onChange)
  const fields: FieldDef[] = [
    {
      kind: 'function',
      key: 'handleEvent',
      label: L('组件事件', 'Component Event'),
      args: 'event, data, view, rt',
      sample: "if (event.kind === 'change') console.log(event.newValue);",
    },
  ]
  return (
    <SelectFields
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

export function SliderStyleFields({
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
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const defaults = createDefaultSliderConfig()
  const patchConfig = useSliderPatch(node, onChange)
  const patchStyle = (key: keyof Pick<SliderConfig, 'barStyle' | 'valueBarStyle' | 'sliderStyle' | 'valueTipStyle' | 'markStyle' | 'disabledStyle'>, patch: Record<string, unknown>) => {
    patchConfig((cfg) => {
      cfg[key] = { ...cfg[key], ...patch }
    })
  }
  const barFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, step: 1, fallback: defaults.barStyle.width },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: defaults.barStyle.background },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 50, step: 0.5, fallback: defaults.barStyle.borderWidth },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: defaults.barStyle.borderColor },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 100, step: 0.5, fallback: defaults.barStyle.cornerRadius },
    { kind: 'select', key: 'cursor', label: L('光标样式', 'Cursor'), fallback: 'pointer', options: cursorOptions(locale) },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Drawing Function'), args: 'g, info, data, view' },
  ]
  const valueBarFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: defaults.valueBarStyle.background },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 50, step: 0.5, fallback: 0 },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: defaults.valueBarStyle.borderColor },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Drawing Function'), args: 'g, info, data, view' },
  ]
  const sliderFields: FieldDef[] = [
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: defaults.sliderStyle.background },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 200, step: 1, fallback: defaults.sliderStyle.width },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 200, step: 1, fallback: defaults.sliderStyle.height },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), min: -200, max: 200, step: 1, fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), min: -200, max: 200, step: 1, fallback: 0 },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 50, step: 0.5, fallback: defaults.sliderStyle.borderWidth },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: defaults.sliderStyle.borderColor },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 100, step: 0.5, fallback: defaults.sliderStyle.cornerRadius },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 200, step: 1, fallback: defaults.sliderStyle.shadowBlur },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -200, max: 200, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -200, max: 200, step: 1, fallback: 0 },
    { kind: 'select', key: 'cursor', label: L('光标样式', 'Cursor'), fallback: 'pointer', options: cursorOptions(locale) },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Drawing Function'), args: 'g, info, data, view' },
  ]
  const valueTipFields: FieldDef[] = [
    { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'bool', key: 'otherSide', label: L('在另一侧', 'On The Other Side'), fallback: false },
    { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 200, step: 1, fallback: defaults.valueTipStyle.gap },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: defaults.valueTipStyle.labelColor },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: defaults.valueTipStyle.font },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Drawing Function'), args: 'g, info, data, view' },
  ]
  const markFields: FieldDef[] = [
    { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 200, step: 1, fallback: defaults.markStyle.gap },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: defaults.markStyle.labelColor },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: defaults.markStyle.font },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: defaults.markStyle.background },
  ]
  const disabledFields: FieldDef[] = [
    { kind: 'color', key: 'barBorderColor', label: L('拉条边框颜色', 'Bar Border Color'), fallback: defaults.disabledStyle.barBorderColor },
    { kind: 'color', key: 'barBackground', label: L('拉条背景', 'Bar Background'), fallback: defaults.disabledStyle.barBackground },
    { kind: 'color', key: 'valueBarBorderColor', label: L('值条边框颜色', 'Value Bar Border Color'), fallback: defaults.disabledStyle.valueBarBorderColor },
    { kind: 'color', key: 'valueBarBackground', label: L('值条背景', 'Value Bar Background'), fallback: defaults.disabledStyle.valueBarBackground },
    { kind: 'color', key: 'sliderBorderColor', label: L('滑块边框颜色', 'Slider Border Color'), fallback: defaults.disabledStyle.sliderBorderColor },
    { kind: 'color', key: 'sliderBackground', label: L('滑块背景', 'Slider Background'), fallback: defaults.disabledStyle.sliderBackground },
    { kind: 'color', key: 'markLabelColor', label: L('标记文本颜色', 'Mark Text Color'), fallback: defaults.disabledStyle.markLabelColor },
    { kind: 'color', key: 'markBackground', label: L('标记背景', 'Mark Background'), fallback: defaults.disabledStyle.markBackground },
    { kind: 'color', key: 'valueTipLabelColor', label: L('值提示文本颜色', 'Value Tip Text Color'), fallback: defaults.disabledStyle.valueTipLabelColor },
    { kind: 'select', key: 'cursor', label: L('光标样式', 'Cursor'), fallback: 'not-allowed', options: cursorOptions(locale) },
  ]
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('拉条样式', 'Pull Style')} defaultOpen={false}>
        <SelectFields value={config.barStyle} fields={barFields} locale={locale} onChange={(patch) => patchStyle('barStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('值条样式', 'Value Bar Style')} defaultOpen={false}>
        <SelectFields value={config.valueBarStyle} fields={valueBarFields} locale={locale} onChange={(patch) => patchStyle('valueBarStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滑块样式', 'Slider Style')} defaultOpen={false}>
        <SelectFields value={config.sliderStyle} fields={sliderFields} locale={locale} onChange={(patch) => patchStyle('sliderStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('值提示样式', 'Value Prompt Style')} defaultOpen={false}>
        <SelectFields value={config.valueTipStyle} fields={valueTipFields} locale={locale} onChange={(patch) => patchStyle('valueTipStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('标记样式', 'Tagging Style')} defaultOpen={false}>
        <SelectFields value={config.markStyle} fields={markFields} locale={locale} onChange={(patch) => patchStyle('markStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disable Style')} defaultOpen={false}>
        <SelectFields value={config.disabledStyle} fields={disabledFields} locale={locale} onChange={(patch) => patchStyle('disabledStyle', patch)} />
      </CollapsibleInspectorGroup>
    </div>
  )
}
