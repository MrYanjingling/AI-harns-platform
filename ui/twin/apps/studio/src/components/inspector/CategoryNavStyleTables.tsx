import { Bold, Code2, Italic } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { CollapseImageDropField, CollapseSpacingField } from '@/components/inspector/CollapseStyleTables'
import { ComponentEventFunctionField, SelectableFunctionField, isComponentEventFunctionKey, isSelectableFunctionKey } from '@/components/inspector/ComponentFunctionFields'
import {
  cloneCategoryValue,
  parseCategoryFont,
  resolveCategoryConfig,
  serializeCategoryFont,
} from '@twin-studio/engine-2d'
import { GradientColorPicker, formatPaintDisplay, normalizeCategoryColumnStyle } from '@twin-studio/engine-2d'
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
  | { kind: 'spacing'; key: string; label: string; fallback: [number, number, number, number] }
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
function NumberRow({ label, value, min, max, step, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <DraftNumberInput value={value} min={min} max={max} step={step ?? 1} onValueChange={onChange} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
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
function SelectRow({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
function ColorRow({ label, value, fallback, locale, onChange }: { label: string; value: string; fallback: string; locale: string; onChange: (v: string) => void }) {
  const raw = value || fallback
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={label}>{label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500">{formatPaintDisplay(raw, fallback, locale)}</span>
        <GradientColorPicker value={raw} fallback={fallback} allowGradient onChange={onChange} className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function MultiRow({ label, value, placeholder, rows = 3, onChange }: { label: string; value: string; placeholder?: string; rows?: number; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <textarea rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function FunctionRow({ label, value, locale, functionArgs, sampleCode, onChange }: { label: string; value: string; locale: string; functionArgs: string; sampleCode?: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const hasValue = value.trim().length > 0
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={label}>{label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setOpen(true)} className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${hasValue ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'}`}>
          <Code2 className="size-3" />
          {hasValue ? (en ? 'Edit Function' : '编辑函数') : en ? 'Set Function' : '配置函数'}
        </button>
        {hasValue ? <button type="button" title={en ? 'Clear' : '清空'} onClick={() => onChange('')} className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400">×</button> : null}
      </div>
      <CodeEditorModal open={open} title={label} mode="function" functionArgs={functionArgs} value={value} sampleCode={sampleCode} onClose={() => setOpen(false)} onSave={(next) => { onChange(next); setOpen(false) }} />
    </div>
  )
}
function FontRow({ label, value, locale, fallback = '14px arial, sans-serif', onChange }: { label: string; value: string; locale: string; fallback?: string; onChange: (v: string) => void }) {
  const en = locale === 'en-US'
  const parts = parseCategoryFont(value || fallback, 14)
  const update = (patch: Partial<typeof parts>) => onChange(serializeCategoryFont({ ...parts, ...patch }))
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
        <button type="button" aria-label={en ? 'Bold' : '加粗'} aria-pressed={parts.fontWeight === 'bold'} onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })} className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontWeight === 'bold' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Bold className="size-3.5" />
        </button>
        <button type="button" aria-label={en ? 'Italic' : '倾斜'} aria-pressed={parts.fontStyle === 'italic'} onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })} className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontStyle === 'italic' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="flex items-center gap-2">
        <span className="w-12 shrink-0 text-[10px] text-slate-400">{en ? 'Font Size' : '字号'}</span>
        <input type="range" min={6} max={96} step={1} value={parts.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} className="min-w-0 flex-1 accent-sky-500" />
        <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}

function StyleFields({ value, fields, locale, onChange }: { value: Record<string, any>; fields: FieldDef[]; locale: string; onChange: (patch: Record<string, any>) => void }) {
  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const key = field.key
        const raw = value[key]
        const set = (next: unknown) => onChange({ [key]: next })
        if (field.kind === 'bool') return <Row key={key}><BoolRow label={field.label} value={bool(raw, false)} onChange={set} /></Row>
        if (field.kind === 'number') return <Row key={key}><NumberRow label={field.label} value={num(raw, 0)} min={field.min} max={field.max} step={field.step} onChange={set} /></Row>
        if (field.kind === 'color') return <Row key={key}><ColorRow label={field.label} value={str(raw, field.fallback)} fallback={field.fallback} locale={locale} onChange={set} /></Row>
        if (field.kind === 'select') return <Row key={key}><SelectRow label={field.label} value={str(raw, field.options[0]?.value ?? '')} options={field.options} onChange={set} /></Row>
        if (field.kind === 'text') return <Row key={key}><TextRow label={field.label} value={str(raw, '')} placeholder={field.placeholder} onChange={set} /></Row>
        if (field.kind === 'multiline') return <Row key={key}><MultiRow label={field.label} value={str(raw, '')} placeholder={field.placeholder} rows={field.rows} onChange={set} /></Row>
        if (field.kind === 'image') return <Row key={key}><CollapseImageDropField label={field.label} value={str(raw, '')} locale={locale} kind={field.icon ? 'icon' : 'image'} onChange={set} /></Row>
        if (field.kind === 'font') return <Row key={key}><FontRow label={field.label} value={str(raw, field.fallback ?? '14px arial, sans-serif')} locale={locale} fallback={field.fallback} onChange={set} /></Row>
        if (field.kind === 'spacing') return <Row key={key}><CollapseSpacingField label={field.label} value={raw ?? field.fallback} locale={locale} onChange={(next) => set(next)} /></Row>
        if (field.kind === 'function') {
          return (
            <Row key={key}>
              {isComponentEventFunctionKey(key) ? (
                <ComponentEventFunctionField label={field.label} value={str(raw, '')} locale={locale} sampleCode={field.sample} onChange={(next) => set(next || undefined)} />
              ) : isSelectableFunctionKey(key) ? (
                <SelectableFunctionField label={field.label} value={str(raw, '')} locale={locale} sampleCode={field.sample} onChange={(next) => set(next || undefined)} />
              ) : (
                <FunctionRow label={field.label} value={str(raw, '')} locale={locale} functionArgs={field.args} sampleCode={field.sample} onChange={(next) => set(next || undefined)} />
              )}
            </Row>
          )
        }
        return null
      })}
    </div>
  )
}

function useConfigPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void): PatchConfig {
  return (mutator) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const next = cloneCategoryValue(resolveCategoryConfig(wc))
    mutator(next)
    onChange({ widgetConfig: { ...wc, categoryConfig: next } })
  }
}

export function CategoryNavComponentFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveCategoryConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const fields: FieldDef[] = [
    { kind: 'number', key: 'hGap', label: L('横间距', 'Horizontal Gap'), min: 0, max: 400 },
    { kind: 'number', key: 'vGap', label: L('纵间距', 'Vertical Gap'), min: 0, max: 400 },
    { kind: 'number', key: 'paddingTop', label: L('上边距', 'Top Padding'), min: 0, max: 200 },
    { kind: 'number', key: 'paddingBottom', label: L('下边距', 'Bottom Padding'), min: 0, max: 200 },
    { kind: 'number', key: 'columnLineWidth', label: L('列线宽', 'Column Line Width'), min: 0, max: 24, step: 0.5 },
    { kind: 'bool', key: 'columnLineSplit', label: L('列线分段', 'Column Line Split') },
    { kind: 'color', key: 'columnLineColor', label: L('列线颜色', 'Column Line Color'), fallback: 'linear-gradient(180deg, rgb(61,168,255) 0%, rgb(120,87,250) 100%)' },
  ]
  return <StyleFields value={config} fields={fields} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
}

export function CategoryNavStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveCategoryConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const patchNested = (key: string, patch: Record<string, any>) =>
    patchConfig((cfg) => {
      cfg[key] = { ...asRecord(cfg[key]), ...patch }
    })
  const patchStateColumn = (key: string, index: number, patch: Record<string, any>) =>
    patchConfig((cfg) => {
      const state = asRecord(cfg[key])
      const columns = Array.isArray(state.column) ? [...state.column] : []
      while (columns.length <= index) columns.push({})
      columns[index] = { ...asRecord(columns[index]), ...patch }
      cfg[key] = { ...state, column: columns }
    })
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]
  const vAlignOptions = [
    { value: 'top', label: L('顶部', 'Top') },
    { value: 'middle', label: L('居中', 'Middle') },
    { value: 'bottom', label: L('底部', 'Bottom') },
  ]
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const columnFields = (): FieldDef[] => [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
    { kind: 'bool', key: 'selectable', label: L('可选中', 'Selectable') },
    { kind: 'bool', key: 'multiple', label: L('多选', 'Multiple') },
    { kind: 'bool', key: 'cancelableWhenSingle', label: L('单选可取消', 'Cancelable When Single') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 0.01 },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), options: alignOptions },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), options: vAlignOptions },
    { kind: 'number', key: 'itemHGap', label: L('项横间距', 'Item Horizontal Gap'), min: 0, max: 400 },
    { kind: 'number', key: 'itemVGap', label: L('项纵间距', 'Item Vertical Gap'), min: 0, max: 400 },
    { kind: 'color', key: 'itemBackground', label: L('背景', 'Background'), fallback: 'rgba(184,203,255,0.05)' },
    { kind: 'number', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 100 },
    { kind: 'number', key: 'itemCornerRadius', label: L('项圆角', 'Item Corner Radius'), min: 0, max: 400 },
    { kind: 'number', key: 'itemBorderWidth', label: L('项边框宽度', 'Item Border Width'), min: 0, max: 100 },
    { kind: 'color', key: 'itemBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(201,221,255,0.10)' },
    { kind: 'number', key: 'itemWidth', label: L('项宽度', 'Item Width'), min: 0, max: 4000 },
    { kind: 'number', key: 'itemHeight', label: L('项高度', 'Item Height'), min: 0, max: 4000 },
    { kind: 'number', key: 'areaXExtend', label: L('左右内边距', 'Left Right Padding'), min: 0, max: 400 },
    { kind: 'number', key: 'areaYExtend', label: L('上下内边距', 'Top Bottom Padding'), min: 0, max: 400 },
  ]
  const stateColumnFields = (): FieldDef[] => [
    { kind: 'color', key: 'itemBackground', label: L('背景', 'Background'), fallback: 'rgba(184,203,255,0.16)' },
    { kind: 'function', key: 'drawItemBackground', label: L('绘制背景', 'Draw Background'), args: 'g, info, data, view' },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(90,134,196)' },
  ]

  const scroll = asRecord(config.scrollbarStyle)
  const track = asRecord(scroll.trackStyle)
  const auto = asRecord(scroll.autoScrollStyle)

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('列样式', 'Column Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400">{L('列配置(按层级)', 'Column config (by depth)')}</span>
            <button
              type="button"
              onClick={() =>
                patchConfig((cfg) => {
                  const list = Array.isArray(cfg.columnStyle) ? [...cfg.columnStyle] : []
                  list.push(normalizeCategoryColumnStyle({}))
                  cfg.columnStyle = list
                })
              }
              className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
            >
              + {L('列', 'Column')}
            </button>
          </div>
          {config.columnStyle.map((col, idx) => (
            <CollapsibleInspectorGroup key={idx} title={L(`列 ${idx + 1}`, `Column ${idx + 1}`)} defaultOpen={false}>
              <div className="space-y-2">
                <StyleFields
                  value={col}
                  fields={columnFields()}
                  locale={locale}
                  onChange={(patch) =>
                    patchConfig((cfg) => {
                      const list = Array.isArray(cfg.columnStyle) ? [...cfg.columnStyle] : []
                      list[idx] = normalizeCategoryColumnStyle({ ...asRecord(list[idx]), ...patch })
                      cfg.columnStyle = list
                    })
                  }
                />
                {config.columnStyle.length > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      patchConfig((cfg) => {
                        const list = Array.isArray(cfg.columnStyle) ? [...cfg.columnStyle] : []
                        list.splice(idx, 1)
                        cfg.columnStyle = list
                      })
                    }
                    className="w-full rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-400 hover:bg-rose-500/10"
                  >
                    {L('删除此列', 'Delete Column')}
                  </button>
                ) : null}
              </div>
            </CollapsibleInspectorGroup>
          ))}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
        <StyleFields
          value={asRecord(config.labelStyle)}
          fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(130,138,161)' },
            { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 1, max: 400 },
          ]}
          locale={locale}
          onChange={(patch) => patchNested('labelStyle', patch)}
        />
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <StyleFields
          value={asRecord(config.iconStyle)}
          fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
            { kind: 'image', key: 'icon', label: L('图标', 'Icon'), icon: true },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 400 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 400 },
          ]}
          locale={locale}
          onChange={(patch) => patchNested('iconStyle', patch)}
        />
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <StyleFields
            value={asRecord(config.hoverStyle)}
            fields={[{ kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: cursorOptions }]}
            locale={locale}
            onChange={(patch) => patchNested('hoverStyle', patch)}
          />
          <CollapsibleInspectorGroup title={L('列样式', 'Column Style')} defaultOpen={false}>
            <div className="space-y-2">
              {Array.from({ length: Math.max(1, config.columnStyle.length) }, (_, idx) => (
                <CollapsibleInspectorGroup key={idx} title={L(`列 ${idx + 1}`, `Column ${idx + 1}`)} defaultOpen={false}>
                  <StyleFields
                    value={asRecord((asRecord(config.hoverStyle).column as any[] | undefined)?.[idx])}
                    fields={stateColumnFields()}
                    locale={locale}
                    onChange={(patch) => patchStateColumn('hoverStyle', idx, patch)}
                  />
                </CollapsibleInspectorGroup>
              ))}
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <CollapsibleInspectorGroup title={L('列样式', 'Column Style')} defaultOpen={false}>
          <div className="space-y-2">
            {Array.from({ length: Math.max(1, config.columnStyle.length) }, (_, idx) => (
              <CollapsibleInspectorGroup key={idx} title={L(`列 ${idx + 1}`, `Column ${idx + 1}`)} defaultOpen={false}>
                <StyleFields
                  value={asRecord((asRecord(config.selectStyle).column as any[] | undefined)?.[idx])}
                  fields={stateColumnFields()}
                  locale={locale}
                  onChange={(patch) => patchStateColumn('selectStyle', idx, patch)}
                />
              </CollapsibleInspectorGroup>
            ))}
          </div>
        </CollapsibleInspectorGroup>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <StyleFields
            value={asRecord(config.disabledStyle)}
            fields={[
              { kind: 'bool', key: 'triggerEvent', label: L('触发事件', 'Trigger Event') },
              { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor Style'), options: cursorOptions },
            ]}
            locale={locale}
            onChange={(patch) => patchNested('disabledStyle', patch)}
          />
          <CollapsibleInspectorGroup title={L('列样式', 'Column Style')} defaultOpen={false}>
            <div className="space-y-2">
              {Array.from({ length: Math.max(1, config.columnStyle.length) }, (_, idx) => (
                <CollapsibleInspectorGroup key={idx} title={L(`列 ${idx + 1}`, `Column ${idx + 1}`)} defaultOpen={false}>
                  <StyleFields
                    value={asRecord((asRecord(config.disabledStyle).column as any[] | undefined)?.[idx])}
                    fields={stateColumnFields()}
                    locale={locale}
                    onChange={(patch) => patchStateColumn('disabledStyle', idx, patch)}
                  />
                </CollapsibleInspectorGroup>
              ))}
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动样式', 'Scrolling Style')} defaultOpen={false}>
        <div className="space-y-2">
          <StyleFields
            value={scroll}
            fields={[
              { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
              { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0 },
              { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1 },
              { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width') },
              { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0 },
              { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1 },
              { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
              { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable') },
              { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable') },
              { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding') },
              { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling') },
              { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling') },
            ]}
            locale={locale}
            onChange={(patch) => patchNested('scrollbarStyle', patch)}
          />
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <StyleFields
              value={track}
              fields={[
                { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
                { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0 },
                { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extended Size'), min: 0 },
              ]}
              locale={locale}
              onChange={(patch) =>
                patchConfig((cfg) => {
                  cfg.scrollbarStyle = {
                    ...asRecord(cfg.scrollbarStyle),
                    trackStyle: { ...asRecord(asRecord(cfg.scrollbarStyle).trackStyle), ...patch },
                  }
                })
              }
            />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Automatic Scrolling Style')} defaultOpen={false}>
            <StyleFields
              value={auto}
              fields={[
                { kind: 'select', key: 'direction', label: L('方向', 'Direction'), options: [{ value: '', label: L('无', 'None') }, { value: 'h', label: L('横向', 'Horizontal') }, { value: 'v', label: L('纵向', 'Vertical') }] },
                { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, step: 0.1 },
                { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮时暂停', 'Pause When Suspended') },
                { kind: 'select', key: 'animationType', label: L('动画类型', 'Animation Type'), options: [{ value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往复', 'Ping Pong') }, { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') }] },
                { kind: 'number', key: 'walkDistance', label: L('每次滚动距离', 'Each Rolling Distance'), min: 1 },
                { kind: 'number', key: 'pauseDuration', label: L('暂停时长(ms)', 'Pause Duration'), min: 0, step: 50 },
              ]}
              locale={locale}
              onChange={(patch) =>
                patchConfig((cfg) => {
                  cfg.scrollbarStyle = {
                    ...asRecord(cfg.scrollbarStyle),
                    autoScrollStyle: { ...asRecord(asRecord(cfg.scrollbarStyle).autoScrollStyle), ...patch },
                  }
                })
              }
            />
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function CategoryNavTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveCategoryConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  return (
    <StyleFields
      value={config}
      fields={[
        { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Available') },
        { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}', rows: 2 },
        { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'image', key: 'toolTipImage', label: L('图标', 'Icon'), icon: true },
        { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
      ]}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function CategoryNavFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveCategoryConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  return (
    <StyleFields
      value={config}
      fields={[
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view', sample: "if (event.kind === 'clickData') return;" },
      ]}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}
