import { useMemo, useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, InspectorSubLayerTrigger } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { paintToBackgroundStyle, paintToCss } from '@twin-studio/engine-2d'
import {
  DATE_PICKER_TYPE_OPTIONS,
  applyDatePickerTemplate,
  parseDatePickerFont,
  resolveDatePickerConfig,
  type DatePickerConfig,
  type DatePickerTemplate,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function cloneConfig(config: DatePickerConfig): DatePickerConfig {
  return JSON.parse(JSON.stringify(config)) as DatePickerConfig
}
function useDatePickerPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void) {
  return (mutator: (config: DatePickerConfig) => void) => {
    const wc = asRecord(node.widgetConfig)
    const next = cloneConfig(resolveDatePickerConfig(wc))
    mutator(next)
    onChange({
      widgetConfig: {
        ...wc,
        dropdownTemplate: next.dropdownTemplate,
        datePickerConfig: next,
      } as unknown as Node2D['widgetConfig'],
    })
  }
}
const CURSOR_OPTIONS = [
  { value: 'default', zh: '默认', en: 'Default' },
  { value: 'pointer', zh: '手型', en: 'Pointer' },
  { value: 'text', zh: '文本', en: 'Text' },
  { value: 'not-allowed', zh: '禁用', en: 'Not Allowed' },
]

export function DatePickerBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveDatePickerConfig(wc)
  const patchConfig = useDatePickerPatch(node, onChange)
  const fields: FieldDef[] = [
    {
      kind: 'select',
      key: 'dropdownTemplate',
      label: L('下拉模板', 'Dropdown Template'),
      fallback: config.dropdownTemplate,
      options: [
        { value: 'darkBlue', label: L('深蓝', 'Dark Blue') },
        { value: 'darkGreen', label: L('深绿', 'Dark Green') },
        { value: 'lightBlue', label: L('浅蓝', 'Light Blue') },
        { value: 'lightGreen', label: L('浅绿', 'Light Green') },
      ],
    },
    { kind: 'text', key: 'text', label: L('当前值', 'Current Value'), placeholder: '2026-11-28' },
    { kind: 'text', key: 'format', label: L('格式模板', 'Format'), placeholder: 'YYYY-MM-DD' },
    { kind: 'text', key: 'placeholder', label: L('占位提示', 'Placeholder'), placeholder: L('请选择日期', 'Select date') },
    { kind: 'color', key: 'placeholderLabelColor', label: L('占位文字色', 'Placeholder Color'), fallback: 'rgba(255,255,255,0.5)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 8] },
  ]
  return (
    <SelectFields
      value={{ ...config, text: node.text ?? '', dropdownTemplate: config.dropdownTemplate } as Record<string, any>}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        if ('dropdownTemplate' in patch) {
          const template = String(patch.dropdownTemplate ?? 'darkBlue') as DatePickerTemplate
          const next = applyDatePickerTemplate(config, template)
          onChange({
            widgetConfig: {
              ...wc,
              dropdownTemplate: template,
              datePickerConfig: next,
            } as unknown as Node2D['widgetConfig'],
          })
        }
        if ('text' in patch) onChange({ text: String(patch.text ?? '') })
        const rest = { ...patch }
        delete rest.dropdownTemplate
        delete rest.text
        if (Object.keys(rest).length > 0) patchConfig((cfg) => Object.assign(cfg, rest))
      }}
    />
  )
}

export function DatePickerControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveDatePickerConfig(wc)
  const patchConfig = useDatePickerPatch(node, onChange)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'readonly', label: L('只读', 'Readonly'), fallback: false },
    { kind: 'bool', key: 'warning', label: L('告警状态', 'Warning'), fallback: false },
    { kind: 'bool', key: 'clearable', label: L('可清空', 'Clearable'), fallback: true },
    { kind: 'bool', key: 'instantChange', label: L('即时触发', 'Instant Change'), fallback: true },
  ]
  const transition = asRecord(config.transition)
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(e) => {
              const next = e.target.checked
              patchConfig((cfg) => { cfg.disabled = next })
              onChange({ disabled: next })
            }}
            className="accent-sky-500"
          />
          <span>{L('禁用', 'Disabled')}</span>
        </label>
      </div>
      <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
      <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
        <SelectFields
          value={transition}
          locale={locale}
          fields={[
            { kind: 'bool', key: 'enabled', label: L('启用过渡动画', 'Enable Transition'), fallback: true },
            { kind: 'number', key: 'duration', label: L('过渡时长(ms)', 'Duration (ms)'), min: 0, max: 60000, step: 10, fallback: 500 },
            { kind: 'number', key: 'frames', label: L('过渡帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
            {
              kind: 'select',
              key: 'easing',
              label: L('缓动', 'Easing'),
              fallback: 'easeOut',
              options: [
                { value: '', label: L('默认', 'Default') },
                { value: 'easeIn', label: L('缓入', 'Ease In') },
                { value: 'easeOut', label: L('缓出', 'Ease Out') },
                { value: 'easeBoth', label: L('缓入缓出', 'Ease In Out') },
                { value: 'easeInStrong', label: L('强缓入', 'Ease In Strong') },
                { value: 'easeOutStrong', label: L('强缓出', 'Ease Out Strong') },
                { value: 'easeBothStrong', label: L('强缓入缓出', 'Ease In Out Strong') },
                { value: 'elasticIn', label: L('弹性缓入', 'Elastic In') },
                { value: 'elasticOut', label: L('弹性缓出', 'Elastic Out') },
                { value: 'elasticBoth', label: L('弹性缓入缓出', 'Elastic In Out') },
                { value: 'backIn', label: L('回弹缓入', 'Back In') },
                { value: 'backOut', label: L('回弹缓出', 'Back Out') },
                { value: 'backBoth', label: L('回弹缓入缓出', 'Back In Out') },
                { value: 'bounceIn', label: L('弹跳缓入', 'Bounce In') },
                { value: 'bounceOut', label: L('弹跳缓出', 'Bounce Out') },
                { value: 'bounceBoth', label: L('弹跳缓入缓出', 'Bounce In Out') },
              ],
            },
          ]}
          onChange={(patch) => patchConfig((cfg) => { cfg.transition = { ...asRecord(cfg.transition), ...patch } })}
        />
      </CollapsibleInspectorGroup>
      <DatePickerDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

export function DatePickerStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveDatePickerConfig(wc)
  const patchConfig = useDatePickerPatch(node, onChange)
  const patchNested = (key: string, patch: Record<string, unknown>) => patchConfig((cfg) => {
    ;(cfg as unknown as Record<string, any>)[key] = { ...asRecord((cfg as unknown as Record<string, any>)[key]), ...patch }
  })

  const labelFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Alignment'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
  ]
  const borderFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方型', 'Square') }] },
    { kind: 'select', key: 'join', label: L('拐角', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, fallback: 3 },
    { kind: 'bool', key: 'simpleMode', label: L('简单模式', 'Simple Mode'), fallback: false },
  ]
  const dropdownIconFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#5bb5f9' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, max: 100, fallback: 8 },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const clearFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#94a3b8' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 4, max: 100, fallback: 16 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 4, max: 100, fallback: 16 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, max: 100, fallback: 6 },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
    { kind: 'bool', key: 'showWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true },
  ]
  const hoverFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'text', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const selectFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'text', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const warnFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(255,120,80)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(255,190,184,0.08)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
  ]
  const disabledFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(120,128,136,0.2)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' },
    { kind: 'color', key: 'dropdownIconColor', label: L('下拉图标颜色', 'Dropdown Icon Color'), fallback: 'rgba(145,175,255,0.30)' },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'not-allowed', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.labelStyle)} fields={labelFields} locale={locale} onChange={(patch) => patchNested('labelStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.borderStyle)} fields={borderFields} locale={locale} onChange={(patch) => patchNested('borderStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.dropdownIconStyle)} fields={dropdownIconFields} locale={locale} onChange={(patch) => patchNested('dropdownIconStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('清空按钮', 'Clear Button')} defaultOpen={false}>
        <SelectFields value={asRecord(config.clearButtonStyle)} fields={clearFields} locale={locale} onChange={(patch) => patchNested('clearButtonStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.hoverStyle)} fields={hoverFields} locale={locale} onChange={(patch) => patchNested('hoverStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.selectStyle)} fields={selectFields} locale={locale} onChange={(patch) => patchNested('selectStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('告警样式', 'Warning Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.warnStyle)} fields={warnFields} locale={locale} onChange={(patch) => patchNested('warnStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.disabledStyle)} fields={disabledFields} locale={locale} onChange={(patch) => patchNested('disabledStyle', patch)} />
      </CollapsibleInspectorGroup>
    </div>
  )
}

function DatePickerLivePreview({ node, locale }: { node: Node2D; locale: string }) {
  const en = locale === 'en-US'
  const config = useMemo(() => resolveDatePickerConfig(asRecord(node.widgetConfig)), [node.widgetConfig])
  const dd = config.dropdownProperties
  const head = asRecord(dd.headStyle)
  const body = asRecord(dd.bodyStyle)
  const hover = asRecord(dd.hoverStyle)
  const select = asRecord(dd.selectStyle)
  const labels = asRecord(dd.locales).language === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['一', '二', '三', '四', '五', '六', '日']
  const font = parseDatePickerFont(body.dateLabelFont, 14)
  const headFont = parseDatePickerFont(head.labelFont, 14)
  const pickerWidth = Math.max(160, Math.min(280, num(dd.pickerWidth, 280)))
  const days = Array.from({ length: 35 }, (_, i) => i + 1)
  return (
    <div className="space-y-1">
      <div className="text-[9px] leading-tight text-slate-500">{en ? 'Live Preview' : '实时预览'}</div>
      <div
        style={{
          width: pickerWidth,
          maxWidth: '100%',
          borderRadius: Math.max(0, num(dd['box.cornerRadius'], 4)),
          border: `${Math.max(0, num(dd['box.borderWidth'], 1))}px solid ${paintToCss(str(dd['box.borderColor'], 'rgba(91,181,249,0.2)'), 'rgba(91,181,249,0.2)')}`,
          ...paintToBackgroundStyle(str(dd.pickerBackground, 'transparent'), 'transparent'),
          boxShadow: dd['box.shadow'] ? `${num(dd['box.shadowOffsetX'], 0)}px ${num(dd['box.shadowOffsetY'], 4)}px ${num(dd['box.shadowBlur'], 12)}px ${paintToCss(str(dd['box.shadowColor'], 'rgba(9,18,41,0.8)'), 'rgba(9,18,41,0.8)')}` : undefined,
          overflow: 'hidden',
          boxSizing: 'border-box',
          color: paintToCss(str(body.dateLabelColor, '#ffffff'), '#ffffff'),
          fontFamily: font.fontFamily,
          fontSize: Math.max(9, Math.min(13, font.fontSize)),
        }}
      >
        <div
          style={{
            height: Math.max(28, Math.min(40, num(head.height, 40))),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 10px',
            boxSizing: 'border-box',
            borderBottom: num(head.bottomLineWidth, 1) > 0 ? `${num(head.bottomLineWidth, 1)}px solid ${paintToCss(str(head.bottomLineColor, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)')}` : 'none',
            color: paintToCss(str(head.labelColor, '#5bb5f9'), '#5bb5f9'),
            fontFamily: headFont.fontFamily,
            fontSize: Math.max(10, headFont.fontSize),
          }}
        >
          <span>‹</span>
          <span>{en ? 'Nov 2026' : '2026 11月'}</span>
          <span>›</span>
        </div>
        <div style={{ padding: '6px 8px 8px', boxSizing: 'border-box' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', color: paintToCss(str(body.weekLabelColor, '#ffffff'), '#ffffff'), fontSize: 10, marginBottom: 4 }}>
            {labels.map((label, idx) => <span key={`${label}-${idx}`}>{label}</span>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {days.map((day) => {
              const selected = day === 18
              const hovered = day === 20
              const style = selected ? select : hovered ? hover : {}
              return (
                <div
                  key={day}
                  style={{
                    height: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: num(body.dateCellCornerRadius, 4),
                    ...paintToBackgroundStyle(str(style.dateCellBackground, 'transparent'), 'transparent'),
                    color: selected
                      ? str(select.dateLabelColor, '#ffffff')
                      : hovered
                        ? str(hover.dateLabelColor, '#ffffff')
                        : day > 30
                          ? str(body.otherDateLabelColor, 'rgba(255,255,255,0.5)')
                          : str(body.dateLabelColor, '#ffffff'),
                    backgroundImage: undefined,
                  }}
                >
                  {day}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export function DatePickerDropdownOptionsFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveDatePickerConfig(wc)
  const patchConfig = useDatePickerPatch(node, onChange)
  const dd = asRecord(config.dropdownProperties)
  const patchDropdown = (patch: Record<string, unknown>) => {
    const next = { ...patch }
    if ('format' in next) {
      patchConfig((cfg) => { cfg.format = String(next.format ?? 'YYYY-MM-DD') })
      delete next.format
    }
    if (Object.keys(next).length > 0) patchConfig((cfg) => { cfg.dropdownProperties = { ...asRecord(cfg.dropdownProperties), ...next } })
  }
  const patchNested = (key: string, patch: Record<string, unknown>) => patchConfig((cfg) => {
    const props = cfg.dropdownProperties as Record<string, any>
    props[key] = { ...asRecord(props[key]), ...patch }
  })
  const containerFields: FieldDef[] = [
    { kind: 'number', key: 'box.width', label: L('容器宽度', 'Box Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.minHeight', label: L('最小高度', 'Min Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.maxHeight', label: L('最大高度', 'Max Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.popupGap', label: L('弹出间距', 'Popup Gap'), min: 0, fallback: 4 },
    { kind: 'select', key: 'box.popupDirection', label: L('弹出方向', 'Popup Direction'), fallback: 'bottom', options: [{ value: 'bottom', label: L('下方', 'Bottom') }, { value: 'top', label: L('上方', 'Top') }] },
    { kind: 'select', key: 'box.align', label: L('对齐方式', 'Alignment'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'number', key: 'box.borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
    { kind: 'color', key: 'box.borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'box.cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, fallback: 4 },
    { kind: 'color', key: 'box.background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)' },
    { kind: 'bool', key: 'box.shadow', label: L('阴影', 'Shadow'), fallback: true },
    { kind: 'color', key: 'box.shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(9,18,41,0.80)' },
    { kind: 'number', key: 'box.shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 12 },
    { kind: 'number', key: 'box.shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'box.shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 4 },
  ]
  const basicFields: FieldDef[] = [
    { kind: 'select', key: 'pickerType', label: L('选择器类型', 'Picker Type'), fallback: 'date', options: DATE_PICKER_TYPE_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
    { kind: 'number', key: 'pickerWidth', label: L('面板宽度', 'Picker Width'), min: 120, max: 1000, fallback: 280 },
    { kind: 'color', key: 'pickerBackground', label: L('面板背景', 'Picker Background'), fallback: 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)' },
    { kind: 'number', key: 'pickerCornerRadius', label: L('面板圆角', 'Picker Corner Radius'), min: 0, max: 64, fallback: 3 },
    { kind: 'spacing', key: 'pickerPadding', label: L('面板内边距', 'Picker Padding'), fallback: [4, 12, 4, 12] },
    { kind: 'text', key: 'format', label: L('格式模板', 'Format'), placeholder: 'YYYY-MM-DD' },
    { kind: 'bool', key: 'confirm', label: L('显示确定按钮', 'Confirm'), fallback: true },
    { kind: 'bool', key: 'multiple', label: L('多选', 'Multiple'), fallback: false },
    { kind: 'bool', key: 'autoSetValue', label: L('自动赋值', 'Auto Set Value'), fallback: false },
    { kind: 'bool', key: 'cursorControl', label: L('光标控制', 'Cursor Control'), fallback: false },
    { kind: 'select', key: 'locales.language', label: L('语言', 'Language'), fallback: 'zh', options: [{ value: 'zh', label: L('中文', 'Chinese') }, { value: 'en', label: L('英文', 'English') }, { value: 'custom', label: L('自定义', 'Custom') }] },
    { kind: 'number', key: 'rangeDateGap', label: L('范围日期间距', 'Range Date Gap'), min: 0, max: 120, fallback: 24 },
    { kind: 'number', key: 'rangeDateSplitLineWidth', label: L('范围分割线宽', 'Range Split Line Width'), min: 0, max: 20, fallback: 0 },
    { kind: 'color', key: 'rangeDateSplitLineColor', label: L('范围分割线色', 'Range Split Line Color'), fallback: 'rgba(138,204,255,0.2)' },
    { kind: 'text', key: 'rangeFormatSeparator', label: L('范围格式分隔符', 'Range Separator'), placeholder: ' ~ ' },
    { kind: 'bool', key: 'rangeStartDateByNow', label: L('范围从当前日期开始', 'Range Start By Now'), fallback: true },
  ]
  const headFields: FieldDef[] = [
    { kind: 'number', key: 'height', label: L('头部高度', 'Height'), min: 20, max: 120, fallback: 40 },
    { kind: 'number', key: 'yearIconWidth', label: L('年图标宽', 'Year Icon Width'), min: 4, max: 64, fallback: 14 },
    { kind: 'number', key: 'yearIconHeight', label: L('年图标高', 'Year Icon Height'), min: 4, max: 64, fallback: 14 },
    { kind: 'color', key: 'yearIconColor', label: L('年图标色', 'Year Icon Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'monthIconWidth', label: L('月图标宽', 'Month Icon Width'), min: 4, max: 64, fallback: 14 },
    { kind: 'number', key: 'monthIconHeight', label: L('月图标高', 'Month Icon Height'), min: 4, max: 64, fallback: 14 },
    { kind: 'color', key: 'monthIconColor', label: L('月图标色', 'Month Icon Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'bool', key: 'previousYearIconVisible', label: L('显示上年图标', 'Show Prev Year Icon'), fallback: true },
    { kind: 'number', key: 'previousYearIconLeftGap', label: L('上年图标左距', 'Prev Year Left Gap'), fallback: 0 },
    { kind: 'bool', key: 'nextYearIconVisible', label: L('显示下年图标', 'Show Next Year Icon'), fallback: true },
    { kind: 'number', key: 'nextYearIconRightGap', label: L('下年图标右距', 'Next Year Right Gap'), fallback: 0 },
    { kind: 'bool', key: 'previousMonthIconVisible', label: L('显示上月图标', 'Show Prev Month Icon'), fallback: true },
    { kind: 'number', key: 'previousMonthIconLeftGap', label: L('上月图标左距', 'Prev Month Left Gap'), fallback: 10 },
    { kind: 'bool', key: 'nextMonthIconVisible', label: L('显示下月图标', 'Show Next Month Icon'), fallback: true },
    { kind: 'number', key: 'nextMonthIconRightGap', label: L('下月图标右距', 'Next Month Right Gap'), fallback: 10 },
    { kind: 'color', key: 'labelColor', label: L('标题颜色', 'Label Color'), fallback: '#5bb5f9' },
    { kind: 'font', key: 'labelFont', label: L('标题字体', 'Label Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'yearLabelOffsetX', label: L('年份水平偏移', 'Year Offset X'), fallback: 0 },
    { kind: 'number', key: 'monthLabelOffsetX', label: L('月份水平偏移', 'Month Offset X'), fallback: 0 },
    { kind: 'number', key: 'bottomLineWidth', label: L('底部线宽', 'Bottom Line Width'), min: 0, max: 20, fallback: 1 },
    { kind: 'color', key: 'bottomLineColor', label: L('底部线色', 'Bottom Line Color'), fallback: 'rgba(138,204,255,0.2)' },
  ]
  const bodyFields: FieldDef[] = [
    { kind: 'number', key: 'height', label: L('主体高度', 'Body Height'), min: 80, max: 800, fallback: 240 },
    { kind: 'color', key: 'todayMarkColor', label: L('今日标记色', 'Today Mark Color'), fallback: '#7bc3fa' },
    { kind: 'number', key: 'cellWidth', label: L('单元格宽', 'Cell Width'), min: 12, max: 120, fallback: 32 },
    { kind: 'number', key: 'cellHeight', label: L('单元格高', 'Cell Height'), min: 12, max: 120, fallback: 32 },
    { kind: 'number', key: 'weekHeight', label: L('星期行高', 'Week Height'), min: 12, max: 120, fallback: 32 },
    { kind: 'color', key: 'weekLabelColor', label: L('星期文本色', 'Week Label Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'font', key: 'weekLabelFont', label: L('星期字体', 'Week Label Font'), fallback: '12px arial, sans-serif' },
    { kind: 'number', key: 'weekBottomGap', label: L('星期底部间距', 'Week Bottom Gap'), fallback: 0 },
    { kind: 'number', key: 'weekBottomLineWidth', label: L('星期底线宽', 'Week Bottom Line Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'dateCellCornerRadius', label: L('日期单元格圆角', 'Date Cell Radius'), min: 0, max: 64, fallback: 4 },
    { kind: 'number', key: 'dateBorderWidth', label: L('日期边框宽', 'Date Border Width'), min: 0, max: 20, fallback: 0 },
    { kind: 'color', key: 'dateLabelColor', label: L('日期文本色', 'Date Label Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'dateLabelFont', label: L('日期字体', 'Date Label Font'), fallback: '14px arial, sans-serif' },
    { kind: 'color', key: 'otherDateLabelColor', label: L('其他月文本色', 'Other Date Label Color'), fallback: 'rgba(255,255,255,0.5)' },
    { kind: 'font', key: 'otherDateLabelFont', label: L('其他月字体', 'Other Date Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'monthCellCornerRadius', label: L('月份圆角', 'Month Cell Radius'), min: 0, max: 64, fallback: 4 },
    { kind: 'number', key: 'monthCellExtend', label: L('月份扩展', 'Month Cell Extend'), fallback: 8 },
    { kind: 'number', key: 'monthBorderWidth', label: L('月份边框宽', 'Month Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'monthLabelColor', label: L('月份文本色', 'Month Label Color'), fallback: '#5bb5f9' },
    { kind: 'font', key: 'monthLabelFont', label: L('月份字体', 'Month Label Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'yearCellCornerRadius', label: L('年份圆角', 'Year Cell Radius'), min: 0, max: 64, fallback: 4 },
    { kind: 'number', key: 'yearCellExtend', label: L('年份扩展', 'Year Cell Extend'), fallback: 10 },
    { kind: 'number', key: 'yearBorderWidth', label: L('年份边框宽', 'Year Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'yearLabelColor', label: L('年份文本色', 'Year Label Color'), fallback: '#5bb5f9' },
    { kind: 'font', key: 'yearLabelFont', label: L('年份字体', 'Year Label Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'cellCornerRadius', label: L('通用圆角', 'Cell Radius'), min: 0, max: 64, fallback: 4 },
    { kind: 'number', key: 'cellExtend', label: L('通用扩展', 'Cell Extend'), fallback: 10 },
    { kind: 'number', key: 'borderWidth', label: L('通用边框宽', 'Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'labelColor', label: L('通用文本色', 'Label Color'), fallback: '#5bb5f9' },
    { kind: 'font', key: 'labelFont', label: L('通用字体', 'Label Font'), fallback: '14px arial, sans-serif' },
  ]
  const bottomFields: FieldDef[] = [
    { kind: 'number', key: 'height', label: L('底部高度', 'Height'), min: 20, max: 120, fallback: 40 },
    { kind: 'number', key: 'topLineWidth', label: L('顶线宽', 'Top Line Width'), min: 0, max: 20, fallback: 0 },
    { kind: 'color', key: 'topLineColor', label: L('顶线色', 'Top Line Color'), fallback: 'rgba(138,204,255,0.2)' },
    { kind: 'number', key: 'switchButtonWidth', label: L('切换按钮宽', 'Switch Width'), fallback: 72 },
    { kind: 'number', key: 'switchButtonHeight', label: L('切换按钮高', 'Switch Height'), fallback: 24 },
    { kind: 'number', key: 'switchButtonOffsetX', label: L('切换按钮偏移', 'Switch Offset X'), fallback: 0 },
    { kind: 'bool', key: 'okButtonVisible', label: L('显示确定按钮', 'Show OK'), fallback: true },
    { kind: 'number', key: 'okButtonWidth', label: L('确定按钮宽', 'OK Width'), fallback: 60 },
    { kind: 'number', key: 'okButtonHeight', label: L('确定按钮高', 'OK Height'), fallback: 24 },
    { kind: 'number', key: 'okButtonOffsetX', label: L('确定按钮偏移', 'OK Offset X'), fallback: 0 },
    { kind: 'bool', key: 'clearButtonVisible', label: L('显示清空按钮', 'Show Clear'), fallback: true },
    { kind: 'number', key: 'clearButtonWidth', label: L('清空按钮宽', 'Clear Width'), fallback: 60 },
    { kind: 'number', key: 'clearButtonHeight', label: L('清空按钮高', 'Clear Height'), fallback: 24 },
    { kind: 'number', key: 'clearButtonOffsetX', label: L('清空按钮偏移', 'Clear Offset X'), fallback: -15 },
    { kind: 'color', key: 'buttonBackground', label: L('次要按钮背景', 'Secondary Button Background'), fallback: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)' },
    { kind: 'color', key: 'buttonLabelColor', label: L('次要按钮文本色', 'Secondary Button Text Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'color', key: 'okButtonBackground', label: L('确定按钮背景', 'OK Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)' },
    { kind: 'color', key: 'okButtonLabelColor', label: L('确定按钮文本色', 'OK Text Color'), fallback: 'rgb(255,255,255)' },
  ]
  const timeFields: FieldDef[] = [
    { kind: 'bool', key: 'hourVisible', label: L('显示小时', 'Hour Visible'), fallback: true },
    { kind: 'bool', key: 'minuteVisible', label: L('显示分钟', 'Minute Visible'), fallback: true },
    { kind: 'bool', key: 'secondVisible', label: L('显示秒', 'Second Visible'), fallback: true },
    { kind: 'bool', key: 'isDefaultNow', label: L('默认当前时间', 'Default Now'), fallback: true },
    { kind: 'bool', key: 'tbLineVisible', label: L('显示时间分割线', 'Show Time Divider'), fallback: false },
    { kind: 'number', key: 'listGap', label: L('列表间距', 'List Gap'), fallback: 5 },
  ]
  const optionFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('显示快捷选项', 'Show Quick Options'), fallback: false },
    { kind: 'number', key: 'width', label: L('快捷选项宽', 'Quick Option Width'), min: 40, max: 300, fallback: 96 },
    { kind: 'number', key: 'splitLineWidth', label: L('分割线宽', 'Split Line Width'), min: 0, max: 20, fallback: 1 },
    { kind: 'color', key: 'splitLineColor', label: L('分割线色', 'Split Line Color'), fallback: 'rgba(138,204,255,0.2)' },
    { kind: 'number', key: 'splitLineLeftGap', label: L('分割线左距', 'Split Line Left Gap'), fallback: 0 },
    { kind: 'number', key: 'splitLineRightGap', label: L('分割线右距', 'Split Line Right Gap'), fallback: 12 },
  ]
  const hoverFields: FieldDef[] = [
    { kind: 'select', key: 'cursor', label: L('光标样式', 'Cursor'), fallback: 'pointer', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
    { kind: 'color', key: 'headIconColor', label: L('头部图标色', 'Head Icon Color'), fallback: '#5bb5f9' },
    { kind: 'color', key: 'headLabelColor', label: L('头部文本色', 'Head Label Color'), fallback: '#5bb5f9' },
    { kind: 'color', key: 'dateCellBackground', label: L('日期悬浮背景', 'Date Hover Background'), fallback: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)' },
    { kind: 'color', key: 'dateLabelColor', label: L('日期悬浮文本色', 'Date Hover Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'dateLabelFont', label: L('日期悬浮字体', 'Date Hover Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'dateBorderWidth', label: L('日期悬浮边框宽', 'Date Hover Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'monthCellBackground', label: L('月份悬浮背景', 'Month Hover Background'), fallback: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)' },
    { kind: 'color', key: 'monthLabelColor', label: L('月份悬浮文本色', 'Month Hover Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'yearCellBackground', label: L('年份悬浮背景', 'Year Hover Background'), fallback: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)' },
    { kind: 'color', key: 'yearLabelColor', label: L('年份悬浮文本色', 'Year Hover Color'), fallback: 'rgb(255,255,255)' },
  ]
  const selectFields: FieldDef[] = [
    { kind: 'color', key: 'dateCellBackground', label: L('日期选中背景', 'Date Select Background'), fallback: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)' },
    { kind: 'color', key: 'dateLabelColor', label: L('日期选中文本色', 'Date Select Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'dateLabelFont', label: L('日期选中字体', 'Date Select Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'dateBorderWidth', label: L('日期选中边框宽', 'Date Select Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'rangeDateBackground', label: L('范围端点背景', 'Range End Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(56,120,232,0.3) 100%)' },
    { kind: 'color', key: 'rangeDateLabelColor', label: L('范围端点文本色', 'Range End Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'inRangeDateBackground', label: L('范围内背景', 'In Range Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(56,120,232,0.3) 100%)' },
    { kind: 'color', key: 'monthCellBackground', label: L('月份选中背景', 'Month Select Background'), fallback: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)' },
    { kind: 'color', key: 'monthLabelColor', label: L('月份选中文本色', 'Month Select Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'yearCellBackground', label: L('年份选中背景', 'Year Select Background'), fallback: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)' },
    { kind: 'color', key: 'yearLabelColor', label: L('年份选中文本色', 'Year Select Color'), fallback: 'rgb(255,255,255)' },
  ]
  const disabledFields: FieldDef[] = [
    { kind: 'select', key: 'cursor', label: L('光标样式', 'Cursor'), fallback: 'not-allowed', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
    { kind: 'color', key: 'dateLabelColor', label: L('日期禁用文本色', 'Date Disabled Color'), fallback: 'rgba(120,128,136,0.6)' },
    { kind: 'number', key: 'dateBorderWidth', label: L('日期禁用边框宽', 'Date Disabled Border Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'monthLabelColor', label: L('月份禁用文本色', 'Month Disabled Color'), fallback: 'rgba(120,128,136,0.6)' },
    { kind: 'color', key: 'yearLabelColor', label: L('年份禁用文本色', 'Year Disabled Color'), fallback: 'rgba(120,128,136,0.6)' },
    { kind: 'color', key: 'labelColor', label: L('通用禁用文本色', 'Label Disabled Color'), fallback: 'rgba(120,128,136,0.6)' },
  ]
  const functionFields: FieldDef[] = [
    { kind: 'function', key: 'confirmableFunc', label: L('可确认函数', 'Confirmable Function'), args: 'pane, info, data, view' },
    { kind: 'function', key: 'dateSelectableFunc', label: L('日期可选中函数', 'Date Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'monthSelectableFunc', label: L('月份可选中函数', 'Month Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'yearSelectableFunc', label: L('年份可选中函数', 'Year Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'weekSelectableFunc', label: L('周可选中函数', 'Week Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'quarterSelectableFunc', label: L('季度可选中函数', 'Quarter Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'halfYearSelectableFunc', label: L('半年可选中函数', 'Half Year Selectable Function'), args: 'info, data, view' },
  ]
  const sections = [
    { id: 'container', label: L('容器', 'Container'), content: <SelectFields value={dd} fields={containerFields} locale={locale} onChange={patchDropdown} /> },
    { id: 'basic', label: L('基础', 'Basic'), content: <SelectFields value={{ ...dd, format: config.format, 'locales.language': asRecord(dd.locales).language ?? 'zh' }} fields={basicFields} locale={locale} onChange={(patch) => {
      const next = { ...patch }
      if ('locales.language' in next) {
        const language = String(next['locales.language'] ?? 'zh')
        delete next['locales.language']
        patchNested('locales', { language })
      }
      patchDropdown(next)
    }} /> },
    { id: 'head', label: L('头部样式', 'Header Style'), content: <SelectFields value={asRecord(dd.headStyle)} fields={headFields} locale={locale} onChange={(patch) => patchNested('headStyle', patch)} /> },
    { id: 'body', label: L('主体样式', 'Body Style'), content: <SelectFields value={asRecord(dd.bodyStyle)} fields={bodyFields} locale={locale} onChange={(patch) => patchNested('bodyStyle', patch)} /> },
    { id: 'bottom', label: L('底部样式', 'Bottom Style'), content: <SelectFields value={{
      ...asRecord(dd.bottomStyle),
      buttonBackground: asRecord(asRecord(dd.bottomStyle).switchButtonProperties).background,
      buttonLabelColor: asRecord(asRecord(asRecord(dd.bottomStyle).switchButtonProperties).labelStyle).color,
      okButtonBackground: asRecord(asRecord(dd.bottomStyle).okButtonProperties).background,
      okButtonLabelColor: asRecord(asRecord(asRecord(dd.bottomStyle).okButtonProperties).labelStyle).color,
    }} fields={bottomFields} locale={locale} onChange={(patch) => {
      const next = { ...patch }
      const buttonBackground = next.buttonBackground
      const buttonLabelColor = next.buttonLabelColor
      const okButtonBackground = next.okButtonBackground
      const okButtonLabelColor = next.okButtonLabelColor
      delete next.buttonBackground
      delete next.buttonLabelColor
      delete next.okButtonBackground
      delete next.okButtonLabelColor
      patchConfig((cfg) => {
        const props = asRecord(cfg.dropdownProperties)
        const bottom = asRecord(props.bottomStyle)
        if (buttonBackground !== undefined) {
          for (const key of ['switchButtonProperties', 'clearButtonProperties']) {
            bottom[key] = { ...asRecord(bottom[key]), background: buttonBackground }
          }
        }
        if (buttonLabelColor !== undefined) {
          for (const key of ['switchButtonProperties', 'clearButtonProperties']) {
            const current = asRecord(bottom[key])
            bottom[key] = { ...current, labelStyle: { ...asRecord(current.labelStyle), color: buttonLabelColor } }
          }
        }
        if (okButtonBackground !== undefined) {
          bottom.okButtonProperties = { ...asRecord(bottom.okButtonProperties), background: okButtonBackground }
        }
        if (okButtonLabelColor !== undefined) {
          const current = asRecord(bottom.okButtonProperties)
          bottom.okButtonProperties = { ...current, labelStyle: { ...asRecord(current.labelStyle), color: okButtonLabelColor } }
        }
        props.bottomStyle = { ...bottom, ...next }
        cfg.dropdownProperties = props
      })
    }} /> },
    { id: 'time', label: L('时间样式', 'Time Style'), content: <SelectFields value={asRecord(dd.timeStyle)} fields={timeFields} locale={locale} onChange={(patch) => patchNested('timeStyle', patch)} /> },
    { id: 'option', label: L('快捷选项', 'Quick Options'), content: <SelectFields value={asRecord(dd.optionStyle)} fields={optionFields} locale={locale} onChange={(patch) => patchNested('optionStyle', patch)} /> },
    {
      id: 'state',
      label: L('状态样式', 'State Styles'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.hoverStyle)} fields={hoverFields} locale={locale} onChange={(patch) => patchNested('hoverStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.selectStyle)} fields={selectFields} locale={locale} onChange={(patch) => patchNested('selectStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.disabledStyle)} fields={disabledFields} locale={locale} onChange={(patch) => patchNested('disabledStyle', patch)} />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
    { id: 'functions', label: L('函数', 'Functions'), content: <SelectFields value={dd} fields={functionFields} locale={locale} onChange={patchDropdown} /> },
  ]
  return (
    <>
      <InspectorSubLayerTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <InspectorSubLayer
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        sections={sections.map((section) => ({ id: section.id, label: section.label, content: section.content }))}
        preview={<DatePickerLivePreview node={node} locale={locale} />}
      />
    </>
  )
}
