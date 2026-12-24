import { Bold, Italic } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { ColorArrayField, DashPatternField } from '@/components/inspector/ArrayEditorFields'
import { CollapseImageDropField, CollapseSpacingField } from '@/components/inspector/CollapseStyleTables'
import { DropdownOptionsDialog, DropdownOptionsTrigger } from '@/components/inspector/DropdownOptionsDialog'
import { CommonFunctionField } from '@/components/inspector/ComponentFunctionFields'
import {
  buildNodeComponentEventPatch,
  cloneSideMenuValue,
  parseSideMenuFont,
  resolveNodeComponentEventCode,
  resolveSideMenuConfig,
  serializeSideMenuFont,
  type SideMenuSpacing,
} from '@twin-studio/engine-2d'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type PatchConfig = (mutator: (config: Record<string, any>) => void) => void

type FieldDef =
  | { kind: 'bool'; key: string; label: string }
  | { kind: 'number'; key: string; label: string; min?: number; max?: number; step?: number }
  | { kind: 'color'; key: string; label: string; fallback: string }
  | { kind: 'select'; key: string; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'text'; key: string; label: string; placeholder?: string }
  | { kind: 'multiline'; key: string; label: string; placeholder?: string; rows?: number }
  | { kind: 'image'; key: string; label: string; icon?: boolean }
  | { kind: 'font'; key: string; label: string; fallback?: string }
  | { kind: 'spacing'; key: string; label: string; corner?: boolean; fallback: SideMenuSpacing }
  | { kind: 'colorList'; key: string; label: string; placeholder?: string }
  | { kind: 'numberList'; key: string; label: string; placeholder?: string }
  | { kind: 'function'; key: string; label: string; args: string; sample?: string }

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

function Row({ children }: { children: ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{children}</div>
}

function NumberRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (v: number) => void
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <DraftNumberInput
        value={value}
        min={min}
        max={max}
        step={step ?? 1}
        onValueChange={onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )
}

function BoolRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="accent-sky-500" />
      <span>{label}</span>
    </label>
  )
}

function SelectRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (v: string) => void
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ColorRow({
  label,
  value,
  fallback,
  locale,
  onChange,
}: {
  label: string
  value: string
  fallback: string
  locale: string
  onChange: (v: string) => void
}) {
  const raw = value || fallback
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[10px] text-slate-300">{label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500">
          {formatPaintDisplay(raw, fallback, locale)}
        </span>
        <GradientColorPicker
          value={raw}
          fallback={fallback}
          allowGradient
          onChange={onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

function TextRow({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  onChange: (v: string) => void
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </label>
  )
}

function MultiRow({
  label,
  value,
  placeholder,
  rows = 3,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  rows?: number
  onChange: (v: string) => void
}) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </label>
  )
}


function FontRow({
  label,
  value,
  locale,
  fallback = '14px arial, sans-serif',
  onChange,
}: {
  label: string
  value: string
  locale: string
  fallback?: string
  onChange: (v: string) => void
}) {
  const en = locale === 'en-US'
  const parts = parseSideMenuFont(value || fallback, 14)
  const update = (patch: Partial<typeof parts>) => onChange(serializeSideMenuFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={locale}
          />
        </label>
        <button
          type="button"
          aria-label={en ? 'Bold' : '加粗'}
          aria-pressed={parts.fontWeight === 'bold'}
          onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontWeight === 'bold'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={en ? 'Italic' : '倾斜'}
          aria-pressed={parts.fontStyle === 'italic'}
          onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontStyle === 'italic'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="flex items-center gap-2">
        <span className="w-12 shrink-0 text-[10px] text-slate-400">{en ? 'Font Size' : '字号'}</span>
        <input
          type="range"
          min={6}
          max={96}
          step={1}
          value={parts.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          className="min-w-0 flex-1 accent-sky-500"
        />
        <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}

function StyleFields({
  value,
  fields,
  locale,
  onChange,
}: {
  value: Record<string, any>
  fields: FieldDef[]
  locale: string
  onChange: (patch: Record<string, any>) => void
}) {
  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const key = field.key
        const raw = value[key]
        const set = (next: unknown) => onChange({ [key]: next })
        if (field.kind === 'bool') {
          return (
            <Row key={key}>
              <BoolRow label={field.label} value={bool(raw, false)} onChange={set} />
            </Row>
          )
        }
        if (field.kind === 'number') {
          return (
            <Row key={key}>
              <NumberRow
                label={field.label}
                value={num(raw, 0)}
                min={field.min}
                max={field.max}
                step={field.step}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'color') {
          return (
            <Row key={key}>
              <ColorRow
                label={field.label}
                value={str(raw, field.fallback)}
                fallback={field.fallback}
                locale={locale}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'select') {
          return (
            <Row key={key}>
              <SelectRow
                label={field.label}
                value={str(raw, field.options[0]?.value ?? '')}
                options={field.options}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'text') {
          return (
            <Row key={key}>
              <TextRow
                label={field.label}
                value={str(raw, '')}
                placeholder={field.placeholder}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'multiline') {
          return (
            <Row key={key}>
              <MultiRow
                label={field.label}
                value={str(raw, '')}
                placeholder={field.placeholder}
                rows={field.rows}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'image') {
          return (
            <Row key={key}>
              <CollapseImageDropField
                label={field.label}
                value={str(raw, '')}
                locale={locale}
                kind={field.icon ? 'icon' : 'image'}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'font') {
          return (
            <Row key={key}>
              <FontRow
                label={field.label}
                value={str(raw, field.fallback ?? '14px arial, sans-serif')}
                locale={locale}
                fallback={field.fallback}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'spacing') {
          return (
            <Row key={key}>
              <CollapseSpacingField
                label={field.label}
                value={raw ?? field.fallback}
                locale={locale}
                corner={field.corner}
                onChange={(next) => set(next)}
              />
            </Row>
          )
        }
        if (field.kind === 'colorList') {
          const list = Array.isArray(raw) ? raw.map(String) : []
          return (
            <Row key={key}>
              <ColorArrayField
                label={field.label}
                value={list}
                locale={locale}
                placeholder={field.placeholder}
                onChange={(next) => set(next)}
              />
            </Row>
          )
        }
        if (field.kind === 'numberList') {
          const list = Array.isArray(raw) ? raw.map((v) => Number(v)).filter((v) => Number.isFinite(v)) : []
          return (
            <Row key={key}>
              <DashPatternField
                label={field.label}
                value={list}
                locale={locale}
                placeholder={field.placeholder}
                onChange={(next) => set(next)}
              />
            </Row>
          )
        }
        if (field.kind === 'function') {
          return (
            <Row key={key}>
              <CommonFunctionField
                fieldKey={key}
                label={field.label}
                value={str(raw, '')}
                locale={locale}
                functionArgs={field.args}
                sampleCode={field.sample}
                onChange={(next) => set(next || undefined)}
              />
            </Row>
          )
        }
        return null
      })}
    </div>
  )
}

function styleTable(
  title: string,
  node: Node2D,
  key: string,
  defaults: Record<string, any>,
  fields: FieldDef[],
  locale: string,
  patchConfig: PatchConfig,
  nested = false,
) {
  const config = resolveSideMenuConfig(node.widgetConfig as Record<string, any>)
  const current = nested ? { ...defaults, ...asRecord(asRecord(config.dropdownProperties)[key]) } : { ...defaults, ...asRecord(config[key]) }
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <StyleFields
        value={current}
        fields={fields}
        locale={locale}
        onChange={(patch) => {
          patchConfig((cfg) => {
            if (nested) {
              cfg.dropdownProperties = asRecord(cfg.dropdownProperties)
              cfg.dropdownProperties[key] = { ...current, ...patch }
            } else {
              cfg[key] = { ...current, ...patch }
            }
          })
        }}
      />
    </CollapsibleInspectorGroup>
  )
}

export function SideMenuStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const patchConfig: PatchConfig = (mutator) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const overflowOptions = [
    { value: 'clip', label: L('裁剪', 'Clip') },
    { value: 'ellipsis', label: L('省略', 'Ellipsis') },
    { value: 'break', label: L('换行', 'Break') },
    { value: 'breakWord', label: L('按词换行', 'Break Word') },
    { value: 'scroll', label: L('滚动', 'Scroll') },
  ]
  const capOptions = [
    { value: 'butt', label: L('平头', 'Butt') },
    { value: 'round', label: L('圆头', 'Round') },
    { value: 'square', label: L('方头', 'Square') },
  ]
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'crosshair', label: L('十字型', 'Crosshair') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const labelFields = (): FieldDef[] => [
    { kind: 'select', key: 'overflow', label: L('文本溢出', 'Text Overflow'), options: overflowOptions },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format'), placeholder: L('格式化模板，如 {a}', 'Formatter template, e.g. {a}'), rows: 2 },
    { kind: 'multiline', key: 'rich', label: L('富文本', 'Rich Text'), placeholder: L('JSON 数组', 'JSON array'), rows: 2 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#63a4ff' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '#000000' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 200, step: 0.1 },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X') },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y') },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view', sample: 'return data.displayName;' },
    { kind: 'function', key: 'getColor', label: L('颜色函数', 'Color Function'), args: 'info, data, view', sample: "return '#63a4ff';" },
  ]
  const stateFields = (withCursor: boolean, withTrigger: boolean): FieldDef[] => [
    ...(withTrigger ? [{ kind: 'bool' as const, key: 'triggerEvent', label: L('触发事件', 'Trigger Event') }] : []),
    ...(withCursor ? [{ kind: 'select' as const, key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: cursorOptions }] : []),
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: '#ffffff' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,106,255,0.70)' },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影', 'Label Shadow'), fallback: '#000000' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
  ]
  const scrollFields: FieldDef[] = [
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width') },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable') },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable') },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding') },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling') },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling') },
    { kind: 'bool', key: 'resetWhenClear', label: L('清空时重置', 'Reset When Empty') },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1 },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1 },
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
  ]
  const functionDef = (key: string, label: string, args: string, sample?: string): FieldDef => ({
    kind: 'function',
    key,
    label,
    args,
    sample,
  })
  const rowLineFields: FieldDef[] = [
    { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), options: capOptions },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, step: 0.5 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
    { kind: 'numberList', key: 'pattern', label: L('虚线样式', 'Drama Style'), placeholder: '5, 3' },
  ]
  const rowDragFields: FieldDef[] = [
    { kind: 'bool', key: 'rowDraggable', label: L('可整行拖拽', 'Can Be Dragged In The Whole Line') },
    { kind: 'bool', key: 'droppable', label: L('可拖放', 'Drag And Dropable') },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: cursorOptions },
    { kind: 'number', key: 'draggingRowOpacity', label: L('拖拽行透明度', 'Drag Line Transparency'), min: 0, max: 1, step: 0.05 },
    { kind: 'color', key: 'dropLineColor', label: L('拖拽提示颜色', 'Drag To Prompt Color'), fallback: 'rgba(0,106,255,0.70)' },
    functionDef('isDraggable', L('可拖拽函数', 'Draggable Function'), 'info, data, view'),
    functionDef('isDroppable', L('可拖放函数', 'Droppable Function'), 'info, data, view'),
  ]
  const emptyFields: FieldDef[] = [
    { kind: 'image', key: 'image', label: L('图片', 'Picture') },
    { kind: 'multiline', key: 'label', label: L('文本', 'Text'), rows: 2 },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
  ]
  const titleFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(164,190,222)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(191,233,255,0.20)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'indent', label: L('缩进', 'Indent'), min: 0 },
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Rowheight'), min: 1 },
  ]
  const labelConfig = resolveSideMenuConfig(node.widgetConfig as Record<string, any>)
  const labelStyle = { ...labelConfig.labelStyle, ...asRecord(labelConfig.dropdownProperties?.labelStyle) }
  void labelStyle

  return (
    <div className="space-y-2">
      {styleTable(
        L('文本样式', 'Text Style'),
        node,
        'labelStyle',
        { color: 'rgb(99,164,255)', font: '14px arial, sans-serif', lineHeight: 1.2, overflow: 'clip', rich: [], formatter: '', getFormatter: '', getColor: '', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
        labelFields(),
        locale,
        patchConfig,
      )}
      {styleTable(
        L('悬浮样式', 'Hover Style'),
        node,
        'hoverStyle',
        { labelColor: 'rgb(99,164,255)', font: '', background: 'rgba(99,164,255,0.30)', rowBackgroundImage: '', labelShadowColor: '', cursor: '' },
        stateFields(true, false),
        locale,
        patchConfig,
      )}
      {styleTable(
        L('选中样式', 'Select Style'),
        node,
        'selectStyle',
        { labelColor: 'rgb(204,231,255)', font: '', background: 'rgba(0,106,255,0.70)', rowBackgroundImage: '', labelShadowColor: '' },
        stateFields(false, false),
        locale,
        patchConfig,
      )}
      {styleTable(
        L('禁用样式', 'Disabled Style'),
        node,
        'disabledStyle',
        { labelColor: 'rgba(130,138,161,0.38)', font: '', background: 'rgba(184,203,255,0.05)', rowBackgroundImage: '', labelShadowColor: '', triggerEvent: false, cursor: 'not-allowed' },
        stateFields(true, true),
        locale,
        patchConfig,
      )}
      {styleTable(
        L('图标样式', 'Icon Style'),
        node,
        'iconStyle',
        { icon: '', iconBlend: '', width: 10, height: 10, offsetX: 0, offsetY: 0, rightGap: 6, mask: true, getIcon: '' },
        [
          { kind: 'bool', key: 'mask', label: L('图标占位', 'Icon Occupancy') },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
          { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Interval'), min: 0 },
          { kind: 'color', key: 'iconBlend', label: L('图标染色', 'Icon Dyeing'), fallback: '#ffffff' },
          { kind: 'image', key: 'icon', label: L('图标', 'Icon'), icon: true },
          functionDef('getIcon', L('图标函数', 'Icon Function'), 'info, data, view'),
        ],
        locale,
        patchConfig,
      )}
      {styleTable(
        L('徽章样式', 'Badge Style'),
        node,
        'badgeStyle',
        { width: 16, height: 16, gap: 6, color: '', rightGap: 10, float: false, getBadges: '' },
        [
          { kind: 'bool', key: 'float', label: L('向右浮动', 'Floating To The Right') },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0 },
          { kind: 'number', key: 'gap', label: L('间距', 'Pitch'), min: 0 },
          { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Interval'), min: 0 },
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
          functionDef('getBadges', L('徽章函数', 'Badge Function'), 'info, data, view'),
        ],
        locale,
        patchConfig,
      )}
      {styleTable(
        L('行线样式', 'Line Style'),
        node,
        'rowLineStyle',
        { width: 0, color: 'rgba(0,0,0,0)', pattern: [], cap: 'butt' },
        rowLineFields,
        locale,
        patchConfig,
      )}
      {styleTable(
        L('展开图标样式', 'Expand Icon Style'),
        node,
        'expandIconStyle',
        { expandIcon: 'drawing.triangle', collapseIcon: '', loadingIcon: 'drawing.loading', rightGap: 6, width: 8, height: 8, offsetX: 0, offsetY: 0, expandRotation: 0, collapseRotation: 3.14159, iconColor: '', triggerByIcon: false },
        [
          { kind: 'bool', key: 'triggerByIcon', label: L('点图标触发', 'Dot Icon Trigger') },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1 },
          { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Interval'), min: 0 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
          { kind: 'number', key: 'expandRotation', label: L('展开图标角度', 'Expand Icon Angle'), step: 0.01 },
          { kind: 'number', key: 'collapseRotation', label: L('折叠图标角度', 'Folding Icon Angle'), step: 0.01 },
          { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: '#63a4ff' },
          { kind: 'image', key: 'expandIcon', label: L('展开', 'Expand'), icon: true },
          { kind: 'image', key: 'collapseIcon', label: L('折叠', 'Fold'), icon: true },
          { kind: 'image', key: 'loadingIcon', label: L('加载中', 'Loading'), icon: true },
        ],
        locale,
        patchConfig,
      )}
      {styleTable(
        L('分隔符样式', 'Separator Style'),
        node,
        'separatorStyle',
        { width: 0.8, color: 'rgba(145,175,255,0.30)', pattern: [], cap: 'round', padding: [8, 20, 8, 20] },
        [
          { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), options: capOptions },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, step: 0.1 },
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
          { kind: 'numberList', key: 'pattern', label: L('虚线样式', 'Drama Style'), placeholder: '5, 3' },
          { kind: 'spacing', key: 'padding', label: L('内边距', 'Inner Margin'), fallback: [8, 20, 8, 20] },
        ],
        locale,
        patchConfig,
      )}
      {styleTable(
        L('行拖拽样式', 'Row Dragging Style'),
        node,
        'rowDragStyle',
        { draggingRowOpacity: 0.5, dropLineColor: 'rgba(0,106,255,0.70)', cursor: 'move', rowDraggable: false, droppable: true, isDraggable: '', isDroppable: '' },
        rowDragFields,
        locale,
        patchConfig,
      )}
      {styleTable(
        L('空数据样式', 'Empty Data Style'),
        node,
        'emptyStyle',
        { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 },
        emptyFields,
        locale,
        patchConfig,
      )}
      {styleTable(
        L('标题样式', 'Title Style'),
        node,
        'titleStyle',
        { color: 'rgb(164,190,222)', font: '', indent: 0, rowHeight: 40, background: 'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(178,219,255,0.12) 90%, rgba(168,200,255,0.10) 100%)' },
        titleFields,
        locale,
        patchConfig,
      )}
      {(() => {
        const cfg = resolveSideMenuConfig(node.widgetConfig as Record<string, any>)
        const scrollCurrent = {
          scrollbarColor: 'rgba(23,139,255,0.60)',
          scrollbarGap: 0,
          scrollbarWidth: 4,
          scrollbarWidthAbsolute: false,
          scrollbarInteractiveSize: 6,
          scrollSpeed: 1,
          padding: [0, 0, 0, 0],
          trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
          autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
          scrollable: true,
          pannable: true,
          autoHideScrollbar: false,
          momentumScroll: true,
          stopPropagation: false,
          resetWhenClear: true,
          ...asRecord(cfg.scrollbarStyle),
        }
        return (
          <CollapsibleInspectorGroup title={L('滚动样式', 'Scrolling Style')} defaultOpen={false}>
            <StyleFields
              value={scrollCurrent}
              fields={scrollFields}
              locale={locale}
              onChange={(patch) =>
                patchConfig((next) => {
                  next.scrollbarStyle = { ...scrollCurrent, ...patch }
                })
              }
            />
            <div className="mt-2 space-y-2">
              <SideMenuScrollbarExtras node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      })()}
    </div>
  )
}

function SideMenuScrollbarExtras({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSideMenuConfig(wc)
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const scroll = asRecord(config.scrollbarStyle)
  const track = asRecord(scroll.trackStyle)
  const auto = asRecord(scroll.autoScrollStyle)
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
        <div className="space-y-2">
          <StyleFields
            value={track}
            locale={locale}
            fields={[
              { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0 },
              { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extended Size'), min: 0 },
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
            ]}
            onChange={(patch) => patchConfig((cfg) => { cfg.scrollbarStyle.trackStyle = { ...track, ...patch } })}
          />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('自动滚动样式', 'Automatic Scrolling Style')} defaultOpen={false}>
        <div className="space-y-2">
          <StyleFields
            value={auto}
            locale={locale}
            fields={[
              { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮时暂停', 'Pause When Suspended') },
              { kind: 'select', key: 'direction', label: L('方向', 'Direction'), options: [
                { value: '', label: L('无', 'None') },
                { value: 'h', label: L('横向', 'Horizontal') },
                { value: 'v', label: L('纵向', 'Vertical') },
              ] },
              { kind: 'select', key: 'animationType', label: L('动画类型', 'Animation Type'), options: [
                { value: 'loop', label: L('循环', 'Loop') },
                { value: 'pingpong', label: L('往复', 'Ping Pong') },
                { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
              ] },
              { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, step: 0.1 },
              { kind: 'number', key: 'walkDistance', label: L('每次滚动距离', 'Each Rolling Distance'), min: 1 },
              { kind: 'number', key: 'pauseDuration', label: L('暂停时长(ms)', 'Pause Duration'), min: 0, step: 50 },
            ]}
            onChange={(patch) => patchConfig((cfg) => { cfg.scrollbarStyle.autoScrollStyle = { ...auto, ...patch } })}
          />
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function SideMenuComponentFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSideMenuConfig(wc)
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'rowBackgroundByLevel', label: L('行背景按层级', 'Background Based Level') },
    { kind: 'number', key: 'indent', label: L('缩进', 'Indent'), min: 0, max: 400 },
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Rowheight'), min: 1, max: 400 },
    { kind: 'number', key: 'rowClipRadius', label: L('行裁切圆角', 'Line Cutting Rounded Corners'), min: 0, max: 400 },
    { kind: 'spacing', key: 'rowPadding', label: L('行内边距', 'Line Margin'), fallback: [0, 12, 0, 12] },
    { kind: 'colorList', key: 'rowBackgroundPattern', label: L('行背景样式', 'Row Background Style'), placeholder: 'rgba(...), #...' },
  ]
  return (
    <StyleFields
      value={config}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function SideMenuControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSideMenuConfig(wc)
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const transition = asRecord(config.transition)
  const loadingStyle = asRecord(config.loadingStyle)
  return (
    <div className="space-y-2">
      <StyleFields
        value={config}
        locale={locale}
        fields={[
          { kind: 'bool', key: 'collapsed', label: L('折叠', 'Fold') },
          { kind: 'bool', key: 'syncSize', label: L('同步大小', 'Sync Size') },
          { kind: 'bool', key: 'popupByDOM', label: L('DOM元素弹出', 'DOM Element Pops Up') },
          { kind: 'bool', key: 'loading', label: L('加载中', 'Loading') },
        ]}
        onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
      />
      <CollapsibleInspectorGroup title={L('加载样式', 'Loading Style')} defaultOpen={false}>
        <StyleFields
          value={loadingStyle}
          locale={locale}
          fields={[
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1 },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
            { kind: 'image', key: 'image', label: L('图片', 'Picture'), icon: true },
          ]}
          onChange={(patch) => patchConfig((cfg) => { cfg.loadingStyle = { ...loadingStyle, ...patch } })}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
        <StyleFields
          value={transition}
          locale={locale}
          fields={[
            { kind: 'bool', key: 'enabled', label: L('启用', 'Available') },
            { kind: 'number', key: 'duration', label: L('周期', 'Cycle'), min: 0, max: 60000 },
            { kind: 'number', key: 'frames', label: L('帧数(优先)', 'Frame Number (priority)'), min: 0 },
            { kind: 'select', key: 'easing', label: L('缓动', 'Easing'), options: [
              { value: '', label: L('无', 'None') },
              { value: 'easeIn', label: 'easeIn' },
              { value: 'easeOut', label: 'easeOut' },
              { value: 'easeBoth', label: 'easeBoth' },
              { value: 'bounceOut', label: 'bounceOut' },
            ] },
          ]}
          onChange={(patch) => patchConfig((cfg) => { cfg.transition = { ...transition, ...patch } })}
        />
      </CollapsibleInspectorGroup>
      <SideMenuDropdownEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

function SideMenuDropdownEditor({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSideMenuConfig(wc)
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const dropdown = asRecord(config.dropdownProperties)
  const patchDropdown = (patch: Record<string, any>) =>
    patchConfig((cfg) => { cfg.dropdownProperties = { ...asRecord(cfg.dropdownProperties), ...patch } })
  const patchNested = (key: string, patch: Record<string, any>) =>
    patchConfig((cfg) => {
      const current = asRecord(cfg.dropdownProperties?.[key])
      cfg.dropdownProperties = {
        ...asRecord(cfg.dropdownProperties),
        [key]: { ...current, ...patch },
      }
    })
  const boxFields: FieldDef[] = [
    { kind: 'number', key: 'box.borderWidth', label: L('边框宽度', 'Border Width'), min: 0 },
    { kind: 'number', key: 'box.cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0 },
    { kind: 'number', key: 'box.shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0 },
    { kind: 'number', key: 'box.shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X') },
    { kind: 'number', key: 'box.shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y') },
    { kind: 'number', key: 'box.popupGap', label: L('弹出间距', 'Popup Gap'), min: 0 },
    { kind: 'number', key: 'box.minHeight', label: L('最小高度', 'Min Height'), min: 0 },
    { kind: 'number', key: 'box.maxHeight', label: L('最大高度', 'Maximum Height'), min: 0 },
    { kind: 'select', key: 'box.vAlign', label: L('垂直对齐', 'Vertical Alignment'), options: [
      { value: 'top', label: L('顶部', 'Top') },
      { value: 'middle', label: L('居中', 'Middle') },
      { value: 'bottom', label: L('底部', 'Bottom') },
    ] },
    { kind: 'select', key: 'box.popupDirection', label: L('弹出方向', 'Pop-up direction'), options: [
      { value: 'left', label: L('向左', 'Left') },
      { value: 'right', label: L('向右', 'Right') },
    ] },
    { kind: 'color', key: 'box.background', label: L('背景', 'Background'), fallback: 'rgb(38,40,46)' },
    { kind: 'color', key: 'box.borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(255,255,255,0.2)' },
    { kind: 'color', key: 'box.shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0.80)' },
    { kind: 'bool', key: 'box.shadow', label: L('阴影', 'Shadow') },
    { kind: 'image', key: 'box.nextArrowImage', label: L('下一箭头图片', 'Next Arrow Image'), icon: true },
    { kind: 'image', key: 'image', label: L('图片', 'Picture') },
  ]
  const rowFields = (includeList: boolean): FieldDef[] => includeList
    ? [
        { kind: 'bool', key: 'rowDraggable', label: L('可整行拖拽', 'Can Be Dragged In The Whole Line') },
        { kind: 'bool', key: 'droppable', label: L('可拖放', 'Drag And Dropable') },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: [
          { value: 'default', label: L('默认', 'Default') },
          { value: 'move', label: 'move' },
          { value: 'pointer', label: 'pointer' },
        ] },
        { kind: 'number', key: 'draggingRowOpacity', label: L('拖拽行透明度', 'Drag Line Transparency'), min: 0, max: 1, step: 0.05 },
        { kind: 'color', key: 'dropLineColor', label: L('拖拽提示颜色', 'Drag To Prompt Color'), fallback: 'rgb(63,131,255)' },
        { kind: 'function', key: 'isDraggable', label: L('可拖拽函数', 'Draggable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isDroppable', label: L('可拖放函数', 'Droppable Function'), args: 'info, data, view' },
      ]
    : []
  const ddLabelFields = (): FieldDef[] => [
    { kind: 'select', key: 'overflow', label: L('文本溢出', 'Text Overflow'), options: [
      { value: 'clip', label: L('裁剪', 'Clip') },
      { value: 'ellipsis', label: L('省略', 'Ellipsis') },
      { value: 'break', label: L('换行', 'Break') },
      { value: 'breakWord', label: L('按词换行', 'Break Word') },
      { value: 'scroll', label: L('滚动', 'Scroll') },
    ] },
    { kind: 'select', key: 'align', label: L('对齐方式', 'Alignment'), options: [
      { value: 'left', label: L('左对齐', 'Left') },
      { value: 'center', label: L('居中', 'Center') },
      { value: 'right', label: L('右对齐', 'Right') },
    ] },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format'), rows: 2 },
    { kind: 'multiline', key: 'rich', label: L('富文本', 'Rich Text'), rows: 2 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(63,131,255)' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '#000000' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, step: 0.1 },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X') },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y') },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getColor', label: L('颜色函数', 'Color Function'), args: 'info, data, view' },
  ]
  const ddStateFields = (withCursor: boolean, withTrigger: boolean): FieldDef[] => [
    ...(withTrigger ? [{ kind: 'bool' as const, key: 'triggerEvent', label: L('触发事件', 'Trigger Event') }] : []),
    ...(withCursor ? [{ kind: 'select' as const, key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: [
      { value: 'default', label: L('默认', 'Default') },
      { value: 'pointer', label: 'pointer' },
      { value: 'not-allowed', label: 'not-allowed' },
    ] }] : []),
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: '#ffffff' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,128,255,0.20)' },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影', 'Label Shadow'), fallback: '#000000' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
  ]
  const [open, setOpen] = useState(false)
  const tabs = [
    {
      id: 'container' as const,
      label: L('容器', 'Container'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('弹框样式', 'Box Style')} defaultOpen={false}>
                    <StyleFields
                      value={dropdown}
                      fields={boxFields}
                      locale={locale}
                      onChange={(patch) => patchDropdown(patch)}
                    />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'basic' as const,
      label: L('基础', 'Basic'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('基础样式', 'Basic Style')} defaultOpen={false}>
                    <StyleFields
                      value={dropdown}
                      fields={[
                        { kind: 'number', key: 'rowHeight', label: L('行高', 'Rowheight'), min: 1 },
                        { kind: 'spacing', key: 'rowPadding', label: L('行内边距', 'Line Margin'), fallback: [0, 20, 0, 20] },
                        { kind: 'colorList', key: 'rowBackgroundPattern', label: L('行背景样式', 'Row Background Style') },
                        { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Line Background Picture') },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchDropdown(patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('行线样式', 'Line Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().rowLineStyle), ...asRecord(dropdown.rowLineStyle) }}
                      fields={[
                        { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), options: [
                          { value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' },
                        ] },
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, step: 0.5 },
                        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
                        { kind: 'numberList', key: 'pattern', label: L('虚线样式', 'Drama Style') },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('rowLineStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().borderStyle), ...asRecord(dropdown.borderStyle) }}
                      fields={[
                        { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), options: [{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }] },
                        { kind: 'select', key: 'join', label: L('交汇样式', 'Join Style'), options: [{ value: 'miter', label: 'miter' }, { value: 'round', label: 'round' }, { value: 'bevel', label: 'bevel' }] },
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, step: 0.5 },
                        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), min: 0 },
                        { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0 },
                        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
                        { kind: 'numberList', key: 'pattern', label: L('虚线样式', 'Drama Style') },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('borderStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('分隔符样式', 'Separator Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().separatorStyle), ...asRecord(dropdown.separatorStyle) }}
                      fields={[
                        { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), options: [{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }] },
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, step: 0.1 },
                        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
                        { kind: 'numberList', key: 'pattern', label: L('虚线样式', 'Drama Style') },
                        { kind: 'spacing', key: 'padding', label: L('内边距', 'Inner Margin'), fallback: [8, 20, 8, 20] },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('separatorStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'control' as const,
      label: L('控制', 'Control'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('行拖拽样式', 'Row Dragging Style')} defaultOpen={false}>
                    <StyleFields value={{ ...asRecord(DEFAULT_DD().rowDragStyle), ...asRecord(dropdown.rowDragStyle) }} fields={rowFields(true)} locale={locale} onChange={(patch) => patchNested('rowDragStyle', patch)} />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().transition), ...asRecord(dropdown.transition) }}
                      fields={[
                        { kind: 'bool', key: 'enabled', label: L('启用', 'Available') },
                        { kind: 'number', key: 'duration', label: L('周期', 'Cycle'), min: 0, max: 60000 },
                        { kind: 'number', key: 'frames', label: L('帧数(优先)', 'Frame Number (priority)'), min: 0 },
                        { kind: 'select', key: 'easing', label: L('缓动', 'Easing'), options: [
                          { value: '', label: L('无', 'None') },
                          { value: 'easeIn', label: 'easeIn' },
                          { value: 'easeOut', label: 'easeOut' },
                          { value: 'bounceOut', label: 'bounceOut' },
                        ] },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('transition', patch)}
                    />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'selection' as const,
      label: L('选择', 'Selection'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
                    <StyleFields value={{ ...asRecord(DEFAULT_DD().hoverStyle), ...asRecord(dropdown.hoverStyle) }} fields={ddStateFields(true, false)} locale={locale} onChange={(patch) => patchNested('hoverStyle', patch)} />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
                    <StyleFields value={{ ...asRecord(DEFAULT_DD().selectStyle), ...asRecord(dropdown.selectStyle) }} fields={ddStateFields(false, false)} locale={locale} onChange={(patch) => patchNested('selectStyle', patch)} />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
                    <StyleFields value={{ ...asRecord(DEFAULT_DD().disabledStyle), ...asRecord(dropdown.disabledStyle) }} fields={ddStateFields(true, true)} locale={locale} onChange={(patch) => patchNested('disabledStyle', patch)} />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'style' as const,
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().labelStyle), ...asRecord(dropdown.labelStyle) }}
                      fields={ddLabelFields()}
                      locale={locale}
                      onChange={(patch) => patchNested('labelStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().iconStyle), ...asRecord(dropdown.iconStyle) }}
                      fields={[
                        { kind: 'bool', key: 'mask', label: L('图标占位', 'Icon Occupancy') },
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0 },
                        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0 },
                        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
                        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
                        { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Interval'), min: 0 },
                        { kind: 'color', key: 'iconBlend', label: L('图标染色', 'Icon Dyeing'), fallback: '#ffffff' },
                        { kind: 'image', key: 'icon', label: L('图标', 'Icon'), icon: true },
                        { kind: 'function', key: 'getIcon', label: L('图标函数', 'Icon Function'), args: 'info, data, view' },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('iconStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('徽章样式', 'Badge Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().badgeStyle), ...asRecord(dropdown.badgeStyle) }}
                      fields={[
                        { kind: 'bool', key: 'float', label: L('向右浮动', 'Floating To The Right') },
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0 },
                        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0 },
                        { kind: 'number', key: 'gap', label: L('间距', 'Pitch'), min: 0 },
                        { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Interval'), min: 0 },
                        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
                        { kind: 'function', key: 'getBadges', label: L('徽章函数', 'Badge Function'), args: 'info, data, view' },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('badgeStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('标题样式', 'Title Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().titleStyle), ...asRecord(dropdown.titleStyle) }}
                      fields={[
                        { kind: 'number', key: 'indent', label: L('缩进', 'Indent'), min: 0 },
                        { kind: 'number', key: 'rowHeight', label: L('行高', 'Rowheight'), min: 1 },
                        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(164,190,222)' },
                        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(191,233,255,0.20)' },
                        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('titleStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('空数据样式', 'Empty Data Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().emptyStyle), ...asRecord(dropdown.emptyStyle) }}
                      fields={[
                        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1 },
                        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1 },
                        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset') },
                        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset') },
                        { kind: 'image', key: 'image', label: L('图片', 'Picture') },
                        { kind: 'multiline', key: 'label', label: L('文本', 'Text'), rows: 2 },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('emptyStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('滚动样式', 'Scrolling Style')} defaultOpen={false}>
                    <StyleFields
                      value={{ ...asRecord(DEFAULT_DD().scrollbarStyle), ...asRecord(dropdown.scrollbarStyle) }}
                      fields={[
                        { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width') },
                        { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable') },
                        { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable') },
                        { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding') },
                        { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling') },
                        { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling') },
                        { kind: 'bool', key: 'resetWhenClear', label: L('清空时重置', 'Reset When Empty') },
                        { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0 },
                        { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1 },
                        { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0 },
                        { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1 },
                        { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: '#0097f7' },
                        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                      ]}
                      locale={locale}
                      onChange={(patch) => patchNested('scrollbarStyle', patch)}
                    />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'functions' as const,
      label: L('函数', 'Functions'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('函数', 'Functions')} defaultOpen={false}>
                    <StyleFields
                      value={dropdown}
                      locale={locale}
                      fields={[
                        { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sorting Function'), args: 'data1, data2' },
                        { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disable Function'), args: 'info, data, view' },
                        { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Optional Function'), args: 'info, data, view' },
                        { kind: 'function', key: 'getRowHeight', label: L('行高函数', 'Row Height Function'), args: 'info, data, view' },
                        { kind: 'function', key: 'drawRowBackground', label: L('行背景绘制', 'Drawing Background'), args: 'g, info, data, view' },
                        { kind: 'function', key: 'drawRow', label: L('行绘制', 'Drawing'), args: 'g, info, data, view' },
                        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
                      ]}
                      onChange={(patch) => patchDropdown(patch)}
                    />
                  </CollapsibleInspectorGroup>
        </div>
      ),
    },
  ]
  return (
    <>
      <DropdownOptionsTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <DropdownOptionsDialog
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        node={node}
        kind="side-menu"
        tabs={tabs}
      />
    </>
  )
}

function DEFAULT_DD(): Record<string, any> {
  return {
    labelStyle: { color: 'rgb(63,131,255)', font: '14px arial, sans-serif', align: 'left', lineHeight: 1.2, overflow: 'clip', rich: [], formatter: '', getFormatter: '', getColor: '', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
    hoverStyle: { labelColor: 'rgb(184,209,255)', font: '', background: 'rgba(0,128,255,0.20)', rowBackgroundImage: '', labelShadowColor: '', cursor: '' },
    selectStyle: { labelColor: 'rgb(138,200,255)', font: '', background: 'rgba(0,81,255,0.30)', rowBackgroundImage: '', labelShadowColor: '' },
    disabledStyle: { labelColor: 'rgb(161,161,161)', font: '', background: 'rgba(201,201,201,0.20)', rowBackgroundImage: '', labelShadowColor: '', triggerEvent: false, cursor: 'not-allowed' },
    iconStyle: { icon: '', iconBlend: '', width: 12, height: 12, offsetX: 0, offsetY: 0, rightGap: 6, mask: true, getIcon: '' },
    badgeStyle: { width: 16, height: 16, gap: 6, color: '', rightGap: 10, float: false, getBadges: '' },
    rowLineStyle: { width: 0, color: 'rgba(0,0,0,0)', pattern: [], cap: 'butt' },
    rowDragStyle: { draggingRowOpacity: 0.5, dropLineColor: 'rgb(63,131,255)', cursor: 'move', rowDraggable: false, droppable: true, isDraggable: '', isDroppable: '' },
    borderStyle: { color: '', width: 0, pattern: [], dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: 0 },
    separatorStyle: { width: 0.8, color: 'rgba(145,175,255,0.30)', pattern: [], cap: 'round', padding: [8, 20, 8, 20] },
    titleStyle: { color: 'rgb(164,190,222)', font: '', indent: 0, rowHeight: 40, background: 'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(178,219,255,0.12) 90%, rgba(168,200,255,0.10) 100%)' },
    emptyStyle: { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 },
    scrollbarStyle: { scrollbarColor: 'rgba(23,139,255,0.60)', scrollbarGap: 0, scrollbarWidth: 6, scrollbarWidthAbsolute: false, scrollbarInteractiveSize: 6, scrollSpeed: 1, padding: [0, 0, 0, 0], trackStyle: {}, autoScrollStyle: {}, scrollable: true, pannable: true, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false, resetWhenClear: true },
    transition: { enabled: false, duration: 500, frames: 0, easing: '' },
    sortFunc: '',
    isDisabled: '',
    isSelectable: '',
    getRowHeight: '',
    drawRowBackground: '',
    drawRow: '',
    handleEvent: '',
  }
}

export function SideMenuTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveSideMenuConfig(wc)
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  return (
    <StyleFields
      value={config}
      locale={locale}
      fields={[
        { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Available') },
        { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}', rows: 2 },
        { kind: 'image', key: 'toolTipImage', label: L('图标', 'Icon'), icon: true },
        { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Prompt Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Prompt Data Function'), args: 'info, data, view' },
      ]}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function SideMenuFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = {
    ...resolveSideMenuConfig(wc),
    handleEvent: resolveNodeComponentEventCode(node),
  }
  const patchConfig: PatchConfig = (mutator) => {
    const next = cloneSideMenuValue(resolveSideMenuConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, sideMenuConfig: next } })
  }
  const fields: FieldDef[] = [
    { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sorting Function'), args: 'data1, data2' },
    { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Optional Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isEditable', label: L('可编辑函数', 'Editable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getRowHeight', label: L('行高函数', 'Row Height Function'), args: 'info, data, view' },
    { kind: 'function', key: 'drawRowBackground', label: L('行背景绘制', 'Drawing Background'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawRow', label: L('行绘制', 'Drawing'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawBottomPainter', label: L('底层绘制', 'Bottom Drawing'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawTopPainter', label: L('顶层绘制', 'Top-level Drawing'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt', sample: "if (event.kind === 'clickData') return;" },
  ]
  return (
    <StyleFields
      value={config}
      locale={locale}
      fields={fields}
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
