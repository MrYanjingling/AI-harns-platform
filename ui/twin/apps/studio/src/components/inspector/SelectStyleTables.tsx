import { useState, type ReactNode } from 'react'

import { DataBindingFontField } from '@/components/DataBindingFontField'
import { DropdownOptionsDialog, DropdownOptionsTrigger, type DropdownOptionsTab } from '@/components/inspector/DropdownOptionsDialog'
import { NumberInput } from '@/components/NumberInput'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { ColorArrayField, DashPatternField } from '@/components/inspector/ArrayEditorFields'
import { PaletteField } from '@/components/inspector/PaletteField'
import { CollapseImageDropField, CollapseSpacingField } from '@/components/inspector/CollapseStyleTables'
import { CommonFunctionField } from '@/components/inspector/ComponentFunctionFields'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import {
  DEFAULT_SELECT_BORDER_STYLE,
  DEFAULT_SELECT_CONFIG,
  DEFAULT_SELECT_DISABLED_STYLE,
  DEFAULT_SELECT_DROPDOWN_ICON_STYLE,
  DEFAULT_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_SELECT_HOVER_STYLE,
  DEFAULT_SELECT_LABEL_STYLE,
  DEFAULT_SELECT_SELECT_STYLE,
  DEFAULT_SELECT_TRANSITION,
  DEFAULT_SELECT_WARN_STYLE,
  buildNodeComponentEventPatch,
  cloneSelectValue,
  createDefaultSelectData,
  normalizeSelectData,
  resolveNodeComponentEventCode,
  resolveSelectConfig,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type PatchConfig = (mutator: (config: Record<string, any>) => void) => void
type Localized = (zh: string, enText: string) => string

export type FieldDef =
  | { kind: 'bool'; key: string; label: string; fallback?: boolean }
  | { kind: 'number'; key: string; label: string; min?: number; max?: number; step?: number; fallback?: number }
  | { kind: 'color'; key: string; label: string; fallback: string }
  | { kind: 'select'; key: string; label: string; options: Array<{ value: string; label: string }>; fallback?: string }
  | { kind: 'text'; key: string; label: string; placeholder?: string }
  | { kind: 'multiline'; key: string; label: string; placeholder?: string; rows?: number }
  | { kind: 'font'; key: string; label: string; fallback?: string }
  | { kind: 'image'; key: string; label: string; showBuiltinIcon?: boolean }
  | { kind: 'icon'; key: string; label: string; showBuiltinIcon?: boolean }
  | { kind: 'function'; key: string; label: string; args: string; sample?: string }
  | { kind: 'spacing'; key: string; label: string; fallback: [number, number, number, number]; corner?: boolean }
  | { kind: 'dashPattern'; key: string; label: string }
  | { kind: 'colorList'; key: string; label: string }
  | { kind: 'palette'; key: string; label: string; presetMode?: 'color' | 'gradient' }

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function useConfigPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void): PatchConfig {
  return (mutator) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const next = cloneSelectValue(resolveSelectConfig(wc)) as Record<string, any>
    mutator(next)
    onChange({ widgetConfig: { ...wc, selectConfig: next } as Node2D['widgetConfig'] })
  }
}

function FieldRow({ children }: { children: ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{children}</div>
}


export function SelectFields({ value, fields, locale, onChange }: { value: Record<string, any>; fields: FieldDef[]; locale: string; onChange: (patch: Record<string, unknown>) => void }) {
  const en = locale === 'en-US'
  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const key = field.key
        const raw = value[key]
        const set = (next: unknown) => onChange({ [key]: next })
        if (field.kind === 'bool') {
          return (
            <FieldRow key={key}>
              <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                <input type="checkbox" checked={bool(raw, field.fallback ?? false)} onChange={(e) => set(e.target.checked)} className="accent-sky-500" />
                <span className="min-w-0 whitespace-normal break-words leading-tight">{field.label}</span>
              </label>
            </FieldRow>
          )
        }
        if (field.kind === 'number') {
          return (
            <FieldRow key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>{field.label}</span>
                <NumberInput min={field.min} max={field.max} step={field.step ?? 1} value={num(raw, field.fallback ?? 0)} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) set(n) }} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
              </label>
            </FieldRow>
          )
        }
        if (field.kind === 'color') {
          const paint = str(raw, '') || field.fallback
          const display = formatPaintDisplay(paint, field.fallback, locale)
          return (
            <FieldRow key={key}>
              <div className="space-y-1">
                <span className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={field.label}>{field.label}</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 whitespace-normal break-all text-left font-mono text-[9px] leading-3 text-slate-500" title={display}>{display}</span>
                  <GradientColorPicker value={paint} fallback={field.fallback} allowGradient onChange={set} className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent" />
                </div>
              </div>
            </FieldRow>
          )
        }
        if (field.kind === 'select') {
          return (
            <FieldRow key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>{field.label}</span>
                <select value={str(raw, field.fallback ?? field.options[0]?.value ?? '')} onChange={(e) => set(e.target.value)} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
                  {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
            </FieldRow>
          )
        }
        if (field.kind === 'text') {
          return (
            <FieldRow key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>{field.label}</span>
                <input value={str(raw, '')} placeholder={field.placeholder} onChange={(e) => set(e.target.value)} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
              </label>
            </FieldRow>
          )
        }
        if (field.kind === 'multiline') {
          return (
            <FieldRow key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>{field.label}</span>
                <textarea rows={field.rows ?? 3} value={str(raw, '')} placeholder={field.placeholder} onChange={(e) => set(e.target.value)} className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
              </label>
            </FieldRow>
          )
        }
        if (field.kind === 'font') {
          return (
            <FieldRow key={key}>
              <DataBindingFontField label={field.label} value={str(raw, field.fallback ?? '14px arial, sans-serif')} locale={locale} onChange={set} />
            </FieldRow>
          )
        }
        if (field.kind === 'image' || field.kind === 'icon') {
          return (
            <FieldRow key={key}>
              <CollapseImageDropField label={field.label} value={str(raw, '')} locale={locale} kind={field.kind === 'icon' ? 'icon' : 'image'} showBuiltinIcon={field.showBuiltinIcon} onChange={(next) => set(next || undefined)} />
            </FieldRow>
          )
        }
        if (field.kind === 'function') {
          return (
            <FieldRow key={key}>
              <CommonFunctionField
                fieldKey={key}
                label={field.label}
                value={str(raw, '')}
                locale={locale}
                functionArgs={field.args}
                sampleCode={field.sample}
                onChange={(next) => set(next || undefined)}
              />
            </FieldRow>
          )
        }
        if (field.kind === 'spacing') {
          return (
            <FieldRow key={key}>
              <CollapseSpacingField label={field.label} value={raw ?? field.fallback} locale={locale} corner={field.corner} onChange={(next) => set(next)} />
            </FieldRow>
          )
        }
        if (field.kind === 'dashPattern') {
          return (
            <FieldRow key={key}>
              <DashPatternField label={field.label} value={Array.isArray(raw) ? raw.map((v: unknown) => num(v, 0)) : []} locale={locale} onChange={(next) => set(next)} />
            </FieldRow>
          )
        }
        if (field.kind === 'colorList') {
          const list = Array.isArray(raw) ? raw.map((v: unknown) => String(v ?? '')) : []
          return (
            <FieldRow key={key}>
              <ColorArrayField label={field.label} value={list} locale={locale} onChange={(next) => set(next)} />
            </FieldRow>
          )
        }
        if (field.kind === 'palette') {
          const list = Array.isArray(raw) ? raw : []
          return (
            <FieldRow key={key}>
              <PaletteField label={field.label} value={list} locale={locale} presetMode={field.presetMode ?? 'gradient'} onChange={(next) => set(next)} />
            </FieldRow>
          )
        }
        return null
      })}
      {!en && fields.length === 0 ? <div className="text-[10px] text-slate-500">暂无属性</div> : null}
    </div>
  )
}

export function SelectBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSelectConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const data = normalizeSelectData(node.dropdownData ?? node.options, createDefaultSelectData())
  const value = node.selectedOption ?? config.value ?? ''
  const fields: FieldDef[] = [
    {
      kind: 'select',
      key: 'value',
      label: L('当前值', 'Value'),
      fallback: '',
      options: [
        { value: '', label: L('未选中', 'Unselected') },
        ...data.map((o) => ({ value: o.value, label: o.label })),
        ...(value && !data.some((o) => o.value === value || o.label === value) ? [{ value, label: value }] : []),
      ],
    },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_CONFIG.background },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: DEFAULT_SELECT_CONFIG.padding },
  ]
  return (
    <SelectFields
      value={{ ...config, value }}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        if ('value' in patch) onChange({ selectedOption: String(patch.value ?? '') })
        const rest = { ...patch }
        delete rest.value
        if (Object.keys(rest).length > 0) patchConfig((cfg) => Object.assign(cfg, rest))
      }}
    />
  )
}

export function SelectControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSelectConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'readonly', label: L('只读', 'Readonly'), fallback: false },
    { kind: 'bool', key: 'warning', label: L('告警状态', 'Warning'), fallback: false },
    { kind: 'bool', key: 'invalidValueVisible', label: L('显示无效值', 'Invalid Value Visible'), fallback: false },
    { kind: 'bool', key: 'selectable', label: L('可选中', 'Selectable'), fallback: true },
    { kind: 'bool', key: 'searchable', label: L('支持检索', 'Searchable'), fallback: false },
    { kind: 'number', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 0, max: 1000, fallback: 100 },
    { kind: 'bool', key: 'enterEndable', label: L('回车确认', 'Enter Confirm'), fallback: true },
    { kind: 'bool', key: 'escCancelable', label: L('Esc 取消', 'Esc Cancel'), fallback: true },
    { kind: 'bool', key: 'selectTextOnFocus', label: L('聚焦全选文本', 'Select Text On Focus'), fallback: true },
    { kind: 'bool', key: 'instant', label: L('即时生效', 'Instant'), fallback: true },
  ]
  return (
    <div className="space-y-2">
      <FieldRow>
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
      </FieldRow>
      <SelectFields value={config} fields={fields} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
      <SelectDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
      <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
        <SelectFields
          value={asRecord(config.transition)}
          locale={locale}
          fields={[
            { kind: 'bool', key: 'enabled', label: L('启用过渡动画', 'Enable Transition'), fallback: DEFAULT_SELECT_TRANSITION.enabled },
            { kind: 'number', key: 'duration', label: L('过渡时长(ms)', 'Duration (ms)'), min: 0, max: 60000, step: 10, fallback: DEFAULT_SELECT_TRANSITION.duration },
            { kind: 'number', key: 'frames', label: L('过渡帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: DEFAULT_SELECT_TRANSITION.frames },
            {
              kind: 'select',
              key: 'easing',
              label: L('缓动', 'Easing'),
              fallback: DEFAULT_SELECT_TRANSITION.easing,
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
    </div>
  )
}

function borderFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_BORDER_STYLE.color },
    { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: DEFAULT_SELECT_BORDER_STYLE.width },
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
    { kind: 'bool', key: 'simpleMode', label: L('简单模式', 'Simple Mode'), fallback: false },
  ]
}

function popoverFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  return [
    {
      kind: 'select',
      key: 'trigger',
      label: L('触发方式', 'Trigger'),
      fallback: 'hover',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'hover', label: L('悬浮', 'Hover') },
        { value: 'focus', label: L('聚焦', 'Focus') },
        { value: 'click', label: L('点击', 'Click') },
      ],
    },
    {
      kind: 'select',
      key: 'placement',
      label: L('弹出位置', 'Placement'),
      fallback: 'left',
      options: [
        { value: 'topLeft', label: L('左上', 'Top Left') },
        { value: 'top', label: L('上方', 'Top') },
        { value: 'topRight', label: L('右上', 'Top Right') },
        { value: 'rightTop', label: L('右上', 'Right Top') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'rightBottom', label: L('右下', 'Right Bottom') },
        { value: 'bottomRight', label: L('右下', 'Bottom Right') },
        { value: 'bottom', label: L('下方', 'Bottom') },
        { value: 'bottomLeft', label: L('左下', 'Bottom Left') },
        { value: 'leftBottom', label: L('左下', 'Left Bottom') },
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'leftTop', label: L('左上', 'Left Top') },
      ],
    },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'number', key: 'distance', label: L('与主体间距', 'Distance'), fallback: 0 },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, fallback: 0 },
    { kind: 'bool', key: 'hideLater', label: L('延迟隐藏', 'Hide Later'), fallback: true },
  ]
}

export function SelectStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSelectConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const patchNested = (key: string, patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      cfg[key] = { ...asRecord(cfg[key]), ...patch }
    })
  const patchDropdownNested = (key: string, patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      const dd = asRecord(cfg.dropdownProperties)
      dd[key] = { ...asRecord(dd[key]), ...patch }
      cfg.dropdownProperties = dd
    })

  const labelFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: DEFAULT_SELECT_LABEL_STYLE.color },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: DEFAULT_SELECT_LABEL_STYLE.font },
    {
      kind: 'select',
      key: 'align',
      label: L('水平对齐', 'Horizontal Alignment'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'textOverflow',
      label: L('文本溢出', 'Text Overflow'),
      fallback: 'clip',
      options: [
        { value: 'clip', label: L('裁剪', 'Clip') },
        { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
      ],
    },
    { kind: 'text', key: 'formatter', label: L('格式化', 'Format'), placeholder: '{a}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]

  const dropdownIconFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: DEFAULT_SELECT_DROPDOWN_ICON_STYLE.color },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, max: 100, fallback: 8 },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'pointer',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    },
  ]

  const iconFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
  ]

  const hoverFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_HOVER_STYLE.borderColor },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'text',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    },
  ]

  const selectStateFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_SELECT_STYLE.borderColor },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'text',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    },
  ]

  const warnFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_WARN_STYLE.borderColor },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_WARN_STYLE.background },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
  ]

  const disabledFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_DISABLED_STYLE.borderColor },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_DISABLED_STYLE.background },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: DEFAULT_SELECT_DISABLED_STYLE.labelColor },
    { kind: 'color', key: 'dropdownIconColor', label: L('下拉图标颜色', 'Dropdown Icon Color'), fallback: DEFAULT_SELECT_DISABLED_STYLE.dropdownIconColor },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'not-allowed',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    },
  ]

  const prefixFields: FieldDef[] = [
    { kind: 'text', key: 'text', label: L('前缀文本', 'Prefix Text') },
    { kind: 'font', key: 'textFont', label: L('文本字体', 'Text Font'), fallback: '14px arial, sans-serif' },
    { kind: 'color', key: 'textColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'textLeftGap', label: L('文本左间隔', 'Text Left Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'textRightGap', label: L('文本右间隔', 'Text Right Gap'), min: 0, fallback: 0 },
    { kind: 'color', key: 'textBackground', label: L('文本背景', 'Text Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'iconLeftGap', label: L('图标左间隔', 'Icon Left Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'iconRightGap', label: L('图标右间隔', 'Icon Right Gap'), min: 0, fallback: 0 },
  ]

  const dd = asRecord(config.dropdownProperties)
  const ddScroll = asRecord(dd.scrollbarStyle)
  const ddScrollFields: FieldDef[] = [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(255,255,255,0.1)' },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1, fallback: 4 },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width'), fallback: false },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling'), fallback: false },
    { kind: 'bool', key: 'resetWhenClear', label: L('清空时重置', 'Reset When Clear'), fallback: true },
  ]
  const ddAuto = asRecord(ddScroll.autoScrollStyle)
  const ddAutoFields: FieldDef[] = [
    { kind: 'select', key: 'direction', label: L('方向', 'Direction'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'h', label: L('横向', 'Horizontal') }, { value: 'v', label: L('纵向', 'Vertical') }] },
    { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮时暂停', 'Pause When Suspended'), fallback: true },
    { kind: 'select', key: 'animationType', label: L('动画类型', 'Animation Type'), fallback: 'loop', options: [{ value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往复', 'Ping Pong') }, { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') }] },
    { kind: 'number', key: 'walkDistance', label: L('每次滚动距离', 'Each Rolling Distance'), min: 1, fallback: 20 },
    { kind: 'number', key: 'pauseDuration', label: L('暂停时长(ms)', 'Pause Duration'), min: 0, step: 50, fallback: 1000 },
  ]
  const ddTrack = asRecord(ddScroll.trackStyle)
  const ddTrackFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0, fallback: 0 },
    { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extended Size'), min: 0, fallback: 0 },
  ]

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.borderStyle)} fields={borderFields(locale)} locale={locale} onChange={(patch) => patchNested('borderStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选项样式', 'Option Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={asRecord(config.labelStyle)} fields={labelFields} locale={locale} onChange={(patch) => patchNested('labelStyle', patch)} />
          <SelectFields value={{ iconLabelGap: config.iconLabelGap }} fields={[{ kind: 'number', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 100, fallback: 5 }]} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
          <SelectFields value={asRecord(config.iconStyle)} fields={iconFields} locale={locale} onChange={(patch) => patchNested('iconStyle', patch)} />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.dropdownIconStyle)} fields={dropdownIconFields} locale={locale} onChange={(patch) => patchNested('dropdownIconStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.hoverStyle)} fields={hoverFields} locale={locale} onChange={(patch) => patchNested('hoverStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.selectStyle)} fields={selectStateFields} locale={locale} onChange={(patch) => patchNested('selectStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('告警样式', 'Warning Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.warnStyle)} fields={warnFields} locale={locale} onChange={(patch) => patchNested('warnStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.disabledStyle)} fields={disabledFields} locale={locale} onChange={(patch) => patchNested('disabledStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('气泡弹窗样式', 'Popover Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.popoverStyle)} fields={popoverFields(locale)} locale={locale} onChange={(patch) => patchNested('popoverStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动样式', 'Scrolling Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={ddScroll} fields={ddScrollFields} locale={locale} onChange={(patch) => patchDropdownNested('scrollbarStyle', patch)} />
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <SelectFields value={ddTrack} fields={ddTrackFields} locale={locale} onChange={(patch) => patchDropdownNested('scrollbarStyle', { trackStyle: { ...asRecord(ddTrack), ...patch } })} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Automatic Scrolling Style')} defaultOpen={false}>
            <SelectFields value={ddAuto} fields={ddAutoFields} locale={locale} onChange={(patch) => patchDropdownNested('scrollbarStyle', { autoScrollStyle: { ...asRecord(ddAuto), ...patch } })} />
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('前缀样式', 'Prefix Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.prefixStyle)} fields={prefixFields} locale={locale} onChange={(patch) => patchNested('prefixStyle', patch)} />
      </CollapsibleInspectorGroup>

    </div>
  )
}


export function buildSelectDropdownOptionTabs({
  dd,
  locale = 'zh-CN',
  patchDropdown,
  patchDropdownNested,
  variant = 'select',
}: {
  dd: Record<string, any>
  locale?: string
  patchDropdown: (patch: Record<string, unknown>) => void
  patchDropdownNested: (key: string, patch: Record<string, unknown>) => void
  variant?: 'select' | 'multi' | 'top-menu'
}): DropdownOptionsTab[] {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const containerFields: FieldDef[] = [
    ...(variant === 'top-menu'
      ? [
          { kind: 'bool', key: 'box.widthFollow', label: L('宽度跟随', 'Width Follow'), fallback: false } as FieldDef,
          { kind: 'image', key: 'box.nextArrowImage', label: L('下一箭头图片', 'Next Arrow Image') } as FieldDef,
        ]
      : []),
    { kind: 'number', key: 'box.width', label: L('容器宽度', 'Box Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.minHeight', label: L('最小高度', 'Min Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.maxHeight', label: L('最大高度', 'Max Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.popupGap', label: L('弹出间距', 'Popup Gap'), min: 0, fallback: 0 },
    {
      kind: 'select',
      key: 'box.popupDirection',
      label: L('弹出方向', 'Popup Direction'),
      fallback: 'bottom',
      options: [
        { value: 'bottom', label: L('下方', 'Bottom') },
        { value: 'top', label: L('上方', 'Top') },
      ],
    },
    {
      kind: 'select',
      key: 'box.align',
      label: L('对齐方式', 'Alignment'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    { kind: 'number', key: 'box.borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
    { kind: 'color', key: 'box.borderColor', label: L('边框颜色', 'Border Color'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES['box.borderColor'] },
    { kind: 'number', key: 'box.cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, fallback: 4 },
    { kind: 'color', key: 'box.background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES['box.background'] },
    { kind: 'bool', key: 'box.shadow', label: L('阴影', 'Shadow'), fallback: true },
    { kind: 'color', key: 'box.shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES['box.shadowColor'] },
    { kind: 'number', key: 'box.shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 12 },
    { kind: 'number', key: 'box.shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'box.shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 4 },
    { kind: 'image', key: 'image', label: L('列表图片', 'List Image') },
    ...(variant === 'multi'
      ? [
          { kind: 'number', key: 'box.gap', label: L('弹出间距', 'Popup Gap'), min: 0, fallback: 0 } as FieldDef,
          { kind: 'image', key: 'box.nextArrowImage', label: L('下一箭头图片', 'Next Arrow Image') } as FieldDef,
          { kind: 'bool', key: 'box.triggerByHover', label: L('悬浮触发', 'Trigger By Hover'), fallback: false } as FieldDef,
        ]
      : []),
  ]
  const basicFields: FieldDef[] = [
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Row Height'), min: 1, fallback: 36 },
    { kind: 'spacing', key: 'rowPadding', label: L('行内边距', 'Row Padding'), fallback: [0, 20, 0, 20] },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'icon', key: 'rowIcon', label: L('行图标', 'Row Icon') },
    { kind: 'colorList', key: 'rowBackgroundPattern', label: L('行背景样式', 'Row Background Style') },
  ]
  const selectionFields: FieldDef[] = [
    { kind: 'bool', key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: true },
    { kind: 'bool', key: 'clearWhenHitBlank', label: L('点击空白清空', 'Clear When Hit Blank'), fallback: false },
  ]
  const transitionFields: FieldDef[] = [
    { kind: 'bool', key: 'enabled', label: L('启用过渡', 'Enable Transition'), fallback: false },
    { kind: 'number', key: 'duration', label: L('持续时间(ms)', 'Duration (ms)'), min: 0, fallback: 500 },
    { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, fallback: 0 },
    {
      kind: 'select',
      key: 'easing',
      label: L('缓动', 'Easing'),
      fallback: '',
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
  ]
  const ddLabelFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '#5bb5f9' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    {
      kind: 'select',
      key: 'align',
      label: L('水平对齐', 'Horizontal Alignment'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'overflow',
      label: L('文本溢出', 'Text Overflow'),
      fallback: 'clip',
      options: [
        { value: 'clip', label: L('裁剪', 'Clip') },
        { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
      ],
    },
  ]
  const ddHoverFields: FieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: '#acd9fb' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES.hoverStyle.background },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
  ]
  const ddSelectFields: FieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES.selectStyle.background },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
  ]
  const ddDisabledFields: FieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(181,204,255,0.40)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(209,230,255,0.04)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    {
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'not-allowed',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'text', label: L('文本', 'Text') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    },
  ]
  const ddCheckIconFields: FieldDef[] = [
    { kind: 'icon', key: 'checkIcon', label: L('选中图标', 'Check Icon') },
    { kind: 'icon', key: 'uncheckIcon', label: L('未选中图标', 'Uncheck Icon') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, fallback: 15 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, fallback: 15 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, fallback: 6 },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
  ]
  const ddIconFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, fallback: 12 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, fallback: 12 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, fallback: 6 },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
  ]
  const ddBadgeFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, fallback: 16 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, fallback: 16 },
    { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, fallback: 6 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, fallback: 10 },
    { kind: 'bool', key: 'float', label: L('靠右浮动', 'Float Right'), fallback: false },
    { kind: 'function', key: 'getBadges', label: L('徽章函数', 'Badges Function'), args: 'info, data, view' },
  ]
  const ddSeparatorFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0.8 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Flat') }, { value: 'round', label: L('圆形', 'Circular') }, { value: 'square', label: L('方型', 'Square') }] },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [8, 20, 8, 20] },
  ]
  const ddTitleFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(164,190,222)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'indent', label: L('缩进', 'Indent'), min: 0, fallback: 0 },
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Row Height'), min: 1, fallback: 40 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_SELECT_DROPDOWN_PROPERTIES.titleStyle.background },
  ]
  const ddEmptyFields: FieldDef[] = [
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'text', key: 'label', label: L('文本', 'Text') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, fallback: 130 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, fallback: 135 },
  ]
  const ddRowDragFields: FieldDef[] = [
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'move', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'move', label: L('移动', 'Move') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
    { kind: 'number', key: 'draggingRowOpacity', label: L('拖拽行透明度', 'Dragging Row Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
    { kind: 'color', key: 'dropLineColor', label: L('拖拽线颜色', 'Drop Line Color'), fallback: 'rgb(63,131,255)' },
  ]
  const ddScrollFields: FieldDef[] = [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1, fallback: 4 },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width'), fallback: false },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling'), fallback: false },
    { kind: 'bool', key: 'resetWhenClear', label: L('清空时重置', 'Reset When Clear'), fallback: true },
  ]
  const ddRowLineFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Flat') }, { value: 'round', label: L('圆形', 'Circular') }, { value: 'square', label: L('方型', 'Square') }] },
  ]
  const ddBorderFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Flat') }, { value: 'round', label: L('圆形', 'Circular') }, { value: 'square', label: L('方型', 'Square') }] },
    { kind: 'select', key: 'join', label: L('交汇样式', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
  ]
  const ddFunctionFields: FieldDef[] = [
    { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sorting Function'), args: 'data1, data2' },
    { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Optional Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getRowHeight', label: L('行高函数', 'Row Height Function'), args: 'info, data, view' },
    { kind: 'function', key: 'drawRowBackground', label: L('行背景绘制', 'Drawing Background'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawRow', label: L('行绘制', 'Drawing'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
    ...(variant === 'multi'
      ? [{ kind: 'function', key: 'box.isCheckable', label: L('可选函数', 'Checkable Function'), args: 'value' } as FieldDef]
      : []),
  ]
  const tabs = [
    {
      id: 'container' as const,
      label: L('容器', 'Container'),
      content: <SelectFields value={dd} fields={containerFields} locale={locale} onChange={patchDropdown} />,
    },
    {
      id: 'basic' as const,
      label: L('基础', 'Basic'),
      content: <SelectFields value={dd} fields={basicFields} locale={locale} onChange={patchDropdown} />,
    },
    {
      id: 'control' as const,
      label: L('控制', 'Control'),
      content: (
        <div className="space-y-2">
          <div className="text-[10px] text-slate-400">{L('过渡动画', 'Transition Animation')}</div>
          <SelectFields
            value={asRecord(dd.transition)}
            fields={transitionFields}
            locale={locale}
            onChange={(patch) => patchDropdownNested('transition', patch)}
          />
        </div>
      ),
    },
    {
      id: 'selection' as const,
      label: L('选择', 'Selection'),
      content: (
        <div className="space-y-2">
          <SelectFields value={dd} fields={selectionFields} locale={locale} onChange={patchDropdown} />
          <CollapsibleInspectorGroup title={L('选中图标样式', 'Selected Icon Style')} defaultOpen>
            <SelectFields
              value={asRecord(dd.checkIconStyle)}
              fields={ddCheckIconFields}
              locale={locale}
              onChange={(patch) => patchDropdownNested('checkIconStyle', patch)}
            />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'style' as const,
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('下拉文本样式', 'Dropdown Label Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.labelStyle)} fields={ddLabelFields} locale={locale} onChange={(patch) => patchDropdownNested('labelStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉悬浮样式', 'Dropdown Hover Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.hoverStyle)} fields={ddHoverFields} locale={locale} onChange={(patch) => patchDropdownNested('hoverStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉选中样式', 'Dropdown Select Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.selectStyle)} fields={ddSelectFields} locale={locale} onChange={(patch) => patchDropdownNested('selectStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉禁用样式', 'Dropdown Disabled Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.disabledStyle)} fields={ddDisabledFields} locale={locale} onChange={(patch) => patchDropdownNested('disabledStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.iconStyle)} fields={ddIconFields} locale={locale} onChange={(patch) => patchDropdownNested('iconStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉徽章样式', 'Dropdown Badge Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.badgeStyle)} fields={ddBadgeFields} locale={locale} onChange={(patch) => patchDropdownNested('badgeStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉分隔线样式', 'Dropdown Separator Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.separatorStyle)} fields={ddSeparatorFields} locale={locale} onChange={(patch) => patchDropdownNested('separatorStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉标题样式', 'Dropdown Title Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.titleStyle)} fields={ddTitleFields} locale={locale} onChange={(patch) => patchDropdownNested('titleStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉空状态样式', 'Dropdown Empty Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.emptyStyle)} fields={ddEmptyFields} locale={locale} onChange={(patch) => patchDropdownNested('emptyStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉拖拽样式', 'Dropdown Drag Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.rowDragStyle)} fields={ddRowDragFields} locale={locale} onChange={(patch) => patchDropdownNested('rowDragStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉行线样式', 'Dropdown Row Line Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.rowLineStyle)} fields={ddRowLineFields} locale={locale} onChange={(patch) => patchDropdownNested('rowLineStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('下拉边框样式', 'Dropdown Border Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.borderStyle)} fields={ddBorderFields} locale={locale} onChange={(patch) => patchDropdownNested('borderStyle', patch)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
            <SelectFields value={asRecord(dd.scrollbarStyle)} fields={ddScrollFields} locale={locale} onChange={(patch) => patchDropdownNested('scrollbarStyle', patch)} />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'functions' as const,
      label: L('函数', 'Functions'),
      content: <SelectFields value={dd} fields={ddFunctionFields} locale={locale} onChange={patchDropdown} />,
    },
  ]
  return tabs
}


export function SelectDropdownOptionsFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSelectConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const patchDropdown = (patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      cfg.dropdownProperties = { ...asRecord(cfg.dropdownProperties), ...patch }
    })
  const patchDropdownNested = (key: string, patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      const dd = asRecord(cfg.dropdownProperties)
      dd[key] = { ...asRecord(dd[key]), ...patch }
      cfg.dropdownProperties = dd
    })
  const dd = asRecord(config.dropdownProperties)
  const tabs = buildSelectDropdownOptionTabs({ dd, locale, patchDropdown, patchDropdownNested })
  return (
    <>
      <DropdownOptionsTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <DropdownOptionsDialog
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        node={node}
        kind="select"
        tabs={tabs}
      />
    </>
  )
}

export function SelectFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L: Localized = (zh, enText) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = {
    ...resolveSelectConfig(wc),
    handleEvent: resolveNodeComponentEventCode(node),
  }
  const patchConfig = useConfigPatch(node, onChange)
  const fields: FieldDef[] = [
    { kind: 'function', key: 'remoteSearchFunc', label: L('远程搜索函数', 'Remote Search Function'), args: 'event, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt', sample: "if (event.kind === 'change') return;" },
  ]
  return (
    <SelectFields
      value={config}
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
