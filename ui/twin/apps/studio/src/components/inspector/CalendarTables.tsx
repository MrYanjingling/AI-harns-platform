import { Bold, Code2, Italic } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { GradientColorPicker, formatPaintDisplay, parseSideMenuFont, serializeSideMenuFont } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const HEAD_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)'
const BODY_BG = 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)'
const HOVER_BTN_BG = 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)'
const HOVER_CELL_BG = 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)'
const SELECT_CELL_BG = HOVER_BTN_BG

const DEFAULTS: Record<string, Record<string, unknown>> = {
  headStyle: {
    visible: true,
    height: 75,
    background: HEAD_BG,
    bottomSplitLineWidth: 1,
    bottomSplitLineColor: '',
    draw: '',
    labelFont: 'bold 20px sans-serif, Arial',
    labelColor: '#ffffff',
    labelOffsetX: 20,
    labelOffsetY: 0,
    buttonHeight: 32,
    buttonBackground: '',
    buttonOffsetX: -16,
    buttonOffsetY: 0,
    buttonBorderWidth: 1,
    buttonBorderColor: 'rgba(91,181,249,0.2)',
    buttonCornerRadius: 2,
    preMonthButtonWidth: 30,
    preMonthIconSize: 12,
    preMonthIconColor: 'rgba(163,215,255,0.6)',
    todayButtonWidth: 60,
    todayLabelFont: '12px arial, sans-serif',
    todayLabelColor: 'rgba(163,215,255,0.6)',
    nextMonthButtonWidth: 32,
    nextMonthIconSize: 12,
    nextMonthIconColor: 'rgba(163,215,255,0.6)',
  },
  bodyStyle: {
    rowLineWidth: 1,
    rowLineColor: 'rgba(138,204,255,0.2)',
    columnLineWidth: 1,
    columnLineColor: 'rgba(138,204,255,0.2)',
    background: BODY_BG,
    weekHeight: 48,
    weekLabelFont: '14px sans-serif, Arial',
    weekLabelColor: 'rgba(163,215,255,0.6)',
    weekLabelOffsetX: 0,
    weekLabelOffsetY: 0,
    cellWidth: 130,
    cellHeight: 100,
    dateLabelFont: '14px arial, sans-serif',
    dateLabelColor: '#ffffff',
    otherDateLabelColor: 'rgba(255,255,255,0.5)',
    dateLabelOffsetX: -50,
    dateLabelOffsetY: -35,
    cellDraw: '',
  },
  hoverStyle: {
    cursor: 'pointer',
    headButtonBackground: HOVER_BTN_BG,
    headButtonColor: '#ffffff',
    dateLabelFont: '14px arial, sans-serif',
    dateLabelColor: '#ffffff',
    dateCellBackground: HOVER_CELL_BG,
  },
  selectStyle: {
    dateLabelFont: '14px arial, sans-serif',
    dateLabelColor: '#ffffff',
    dateCellBackground: SELECT_CELL_BG,
  },
  disabledStyle: {
    cursor: 'not-allowed',
    dateLabelFont: '14px arial, sans-serif',
    dateLabelColor: 'rgba(164,190,222,0.6)',
    dateCellBackground: '',
  },
  locales: {
    language: 'zh',
    date: 'Y 年 M 月',
    today: '今天',
    sunday: '日',
    monday: '一',
    tuesday: '二',
    wednesday: '三',
    thursday: '四',
    friday: '五',
    saturday: '六',
  },
}
const WEEKDAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <DraftNumberInput value={props.value} min={props.min} max={props.max} step={props.step ?? 1} onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
    </label>
  )
}
function BoolRow(props: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={props.value} onChange={(e) => props.onChange(e.target.checked)} className="mt-0.5 accent-sky-500" />
      <span className="min-w-0 break-words leading-3" title={props.label}>{props.label}</span>
    </label>
  )
}
function SelectRow(props: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
        {props.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
function ColorRow(props: { label: string; value: string; fallback: string; locale?: string; onChange: (v: string) => void }) {
  const raw = props.value || props.fallback
  return (
    <div className="space-y-1">
      <span className="block break-words text-[10px] leading-3 text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[9px] leading-4 text-slate-400" title={formatPaintDisplay(raw, props.fallback, props.locale)}>
          {formatPaintDisplay(raw, props.fallback, props.locale)}
        </span>
        <GradientColorPicker value={raw} fallback={props.fallback} allowGradient onChange={props.onChange}
          className="h-7 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function TextRow(props: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <input value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function FunctionRow(props: { label: string; value: string; locale: string; functionArgs: string; sampleCode?: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const en = props.locale === 'en-US'
  const hasValue = props.value.trim().length > 0
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 break-words text-[10px] leading-3 text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setOpen(true)}
          className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${hasValue ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'}`}>
          <Code2 className="size-3" />
          {hasValue ? (en ? 'Edit Function' : '编辑函数') : en ? 'Set Function' : '配置函数'}
        </button>
        {hasValue ? <button type="button" title={en ? 'Clear' : '清空'} onClick={() => props.onChange('')} className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400">×</button> : null}
      </div>
      <CodeEditorModal open={open} title={props.label} mode="function" functionArgs={props.functionArgs} value={props.value} sampleCode={props.sampleCode}
        onClose={() => setOpen(false)} onSave={(next) => { props.onChange(next); setOpen(false) }} />
    </div>
  )
}
function FontRow(props: { label: string; value: string; locale: string; fallback?: string; onChange: (v: string) => void }) {
  const en = props.locale === 'en-US'
  const parts = parseSideMenuFont(props.value || props.fallback || '14px arial, sans-serif', 14)
  const update = (patch: Partial<typeof parts>) => props.onChange(serializeSideMenuFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={props.locale}
          />
        </label>
        <button type="button" aria-label={en ? 'Bold' : '加粗'} aria-pressed={parts.fontWeight === 'bold'} onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontWeight === 'bold' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Bold className="size-3.5" />
        </button>
        <button type="button" aria-label={en ? 'Italic' : '倾斜'} aria-pressed={parts.fontStyle === 'italic'} onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontStyle === 'italic' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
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

export function CalendarBaseTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const rawLocales = asRecord(wc.locales)
  const current = { ...DEFAULTS.locales, ...rawLocales }
  const patchLocales = (next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...wc, locales: { ...rawLocales, ...next } } })
  const language = str(current.language, 'zh')
  const weekLabels: Record<string, string> = en
    ? { sunday: 'Sun', monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat' }
    : { sunday: '日', monday: '一', tuesday: '二', wednesday: '三', thursday: '四', friday: '五', saturday: '六' }
  return (
    <CollapsibleInspectorGroup title={L('国际化', 'Locales')} defaultOpen={false}>
      <div className="space-y-2">
        <Row>
          <SelectRow label={L('语言', 'Language')} value={language} options={[
            { value: 'zh', label: L('中文', 'Chinese') },
            { value: 'en', label: L('英文', 'English') },
            { value: 'custom', label: L('自定义', 'Custom') },
          ]} onChange={(v) => patchLocales({ language: v })} />
        </Row>
        {language === 'custom' ? (
          <>
            <Row><TextRow label={L('日期', 'Date')} value={str(current.date, 'Y 年 M 月')} placeholder="Y 年 M 月" onChange={(v) => patchLocales({ date: v })} /></Row>
            <Row><TextRow label={L('今天', 'Today')} value={str(current.today, '今天')} placeholder={L('今天', 'Today')} onChange={(v) => patchLocales({ today: v })} /></Row>
            <div className="grid grid-cols-2 gap-1.5">
              {WEEKDAY_KEYS.map((key) => (
                <Row key={key}>
                  <TextRow label={L(`${key === 'sunday' ? '星期日' : key === 'monday' ? '星期一' : key === 'tuesday' ? '星期二' : key === 'wednesday' ? '星期三' : key === 'thursday' ? '星期四' : key === 'friday' ? '星期五' : '星期六'}`, `${key[0]!.toUpperCase()}${key.slice(1)}`)}
                    value={str(current[key], weekLabels[key] ?? '')} onChange={(v) => patchLocales({ [key]: v })} />
                </Row>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function CalendarStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const get = (key: string) => ({ ...DEFAULTS[key], ...asRecord(wc[key]) })
  const patch = (key: string, next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...asRecord(wc[key]), ...next } } as Node2D['widgetConfig'] })
  const head = get('headStyle')
  const body = get('bodyStyle')
  const hover = get('hoverStyle')
  const select = get('selectStyle')
  const disabled = get('disabledStyle')
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'crosshair', label: L('十字型', 'Crosshair') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const cursorValue = (value: unknown, fallback: string) => {
    const v = str(value, fallback)
    return v === '' ? 'default' : v
  }
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('头部样式', 'Head Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={bool(head.visible, true)} onChange={(v) => patch('headStyle', { visible: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('高度', 'Height')} value={num(head.height, 75)} min={1} onChange={(v) => patch('headStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('分隔线宽度', 'Split Line Width')} value={num(head.bottomSplitLineWidth, 1)} min={0} onChange={(v) => patch('headStyle', { bottomSplitLineWidth: v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(head.background, HEAD_BG)} fallback={HEAD_BG} locale={locale} onChange={(v) => patch('headStyle', { background: v })} /></Row>
          <Row><ColorRow label={L('分隔线颜色', 'Separator Color')} value={str(head.bottomSplitLineColor, '')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patch('headStyle', { bottomSplitLineColor: v })} /></Row>
          <Row><FunctionRow label={L('绘制', 'Drawing')} value={str(head.draw, '')} locale={locale} functionArgs="ctx, info, data, view"
            sampleCode={"ctx.fillStyle = '#5bb5f9'; ctx.fillRect(info.rect.x, info.rect.y, info.rect.width, info.rect.height);"}
            onChange={(v) => patch('headStyle', { draw: v || undefined })} /></Row>
          <Row><FontRow label={L('文本字体', 'Text Font')} value={str(head.labelFont, 'bold 20px sans-serif, Arial')} locale={locale} fallback="bold 20px sans-serif, Arial" onChange={(v) => patch('headStyle', { labelFont: v })} /></Row>
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(head.labelColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('headStyle', { labelColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('横偏移', 'Horizontal Offset')} value={num(head.labelOffsetX, 20)} onChange={(v) => patch('headStyle', { labelOffsetX: v })} /></Row>
            <Row><NumberRow label={L('纵偏移', 'Vertical Offset')} value={num(head.labelOffsetY, 0)} onChange={(v) => patch('headStyle', { labelOffsetY: v })} /></Row>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('按钮高度', 'Button Height')} value={num(head.buttonHeight, 32)} min={1} onChange={(v) => patch('headStyle', { buttonHeight: v })} /></Row>
            <Row><NumberRow label={L('按钮圆角半径', 'Button Corner Radius')} value={num(head.buttonCornerRadius, 2)} min={0} onChange={(v) => patch('headStyle', { buttonCornerRadius: v })} /></Row>
            <Row><NumberRow label={L('按钮横偏移', 'Button Offset X')} value={num(head.buttonOffsetX, -16)} onChange={(v) => patch('headStyle', { buttonOffsetX: v })} /></Row>
            <Row><NumberRow label={L('按钮纵偏移', 'Button Offset Y')} value={num(head.buttonOffsetY, 0)} onChange={(v) => patch('headStyle', { buttonOffsetY: v })} /></Row>
          </div>
          <Row><ColorRow label={L('按钮背景', 'Button Background')} value={str(head.buttonBackground, '')} fallback={HOVER_BTN_BG} locale={locale} onChange={(v) => patch('headStyle', { buttonBackground: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('按钮边框宽度', 'Button Border Width')} value={num(head.buttonBorderWidth, 1)} min={0} onChange={(v) => patch('headStyle', { buttonBorderWidth: v })} /></Row>
          </div>
          <Row><ColorRow label={L('按钮边框颜色', 'Button Border Color')} value={str(head.buttonBorderColor, 'rgba(91,181,249,0.2)')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(v) => patch('headStyle', { buttonBorderColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('上月按钮宽度', 'Premonthbutton Width')} value={num(head.preMonthButtonWidth, 30)} min={1} onChange={(v) => patch('headStyle', { preMonthButtonWidth: v })} /></Row>
            <Row><NumberRow label={L('上月图标尺寸', 'Premonth Icon Size')} value={num(head.preMonthIconSize, 12)} min={1} onChange={(v) => patch('headStyle', { preMonthIconSize: v })} /></Row>
          </div>
          <Row><ColorRow label={L('上月图标颜色', 'Premonth Icon Color')} value={str(head.preMonthIconColor, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patch('headStyle', { preMonthIconColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('今日按钮宽度', 'Today Button Width')} value={num(head.todayButtonWidth, 60)} min={1} onChange={(v) => patch('headStyle', { todayButtonWidth: v })} /></Row>
            <Row><NumberRow label={L('下月按钮宽度', 'Next Month Button Width')} value={num(head.nextMonthButtonWidth, 32)} min={1} onChange={(v) => patch('headStyle', { nextMonthButtonWidth: v })} /></Row>
          </div>
          <Row><FontRow label={L('今日文本字体', "Today's Text Font")} value={str(head.todayLabelFont, '12px arial, sans-serif')} locale={locale} onChange={(v) => patch('headStyle', { todayLabelFont: v })} /></Row>
          <Row><ColorRow label={L('今日文本颜色', "Today's Text Color")} value={str(head.todayLabelColor, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patch('headStyle', { todayLabelColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('下月图标尺寸', 'Next Month Icon Size')} value={num(head.nextMonthIconSize, 12)} min={1} onChange={(v) => patch('headStyle', { nextMonthIconSize: v })} /></Row>
          </div>
          <Row><ColorRow label={L('下月图标颜色', 'Next Month Icon Color')} value={str(head.nextMonthIconColor, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patch('headStyle', { nextMonthIconColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('主体样式', 'Body Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('行线宽度', 'Row Line Width')} value={num(body.rowLineWidth, 1)} min={0} step={0.1} onChange={(v) => patch('bodyStyle', { rowLineWidth: v })} /></Row>
            <Row><NumberRow label={L('列线宽度', 'Column Line Width')} value={num(body.columnLineWidth, 1)} min={0} step={0.1} onChange={(v) => patch('bodyStyle', { columnLineWidth: v })} /></Row>
            <Row><NumberRow label={L('星期高度', 'Week Height')} value={num(body.weekHeight, 48)} min={1} onChange={(v) => patch('bodyStyle', { weekHeight: v })} /></Row>
            <Row><NumberRow label={L('日期格宽度', 'Cell Width')} value={num(body.cellWidth, 130)} min={1} onChange={(v) => patch('bodyStyle', { cellWidth: v })} /></Row>
            <Row><NumberRow label={L('日期格高度', 'Cell Height')} value={num(body.cellHeight, 100)} min={1} onChange={(v) => patch('bodyStyle', { cellHeight: v })} /></Row>
          </div>
          <Row><ColorRow label={L('行线颜色', 'Row Line Color')} value={str(body.rowLineColor, 'rgba(138,204,255,0.2)')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patch('bodyStyle', { rowLineColor: v })} /></Row>
          <Row><ColorRow label={L('列线颜色', 'Column Line Color')} value={str(body.columnLineColor, 'rgba(138,204,255,0.2)')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patch('bodyStyle', { columnLineColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(body.background, BODY_BG)} fallback={BODY_BG} locale={locale} onChange={(v) => patch('bodyStyle', { background: v })} /></Row>
          <Row><FontRow label={L('星期字体', 'Week Font')} value={str(body.weekLabelFont, '14px sans-serif, Arial')} locale={locale} fallback="14px sans-serif, Arial" onChange={(v) => patch('bodyStyle', { weekLabelFont: v })} /></Row>
          <Row><ColorRow label={L('星期颜色', 'Week Color')} value={str(body.weekLabelColor, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patch('bodyStyle', { weekLabelColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('星期横偏移', 'Week Offset X')} value={num(body.weekLabelOffsetX, 0)} onChange={(v) => patch('bodyStyle', { weekLabelOffsetX: v })} /></Row>
            <Row><NumberRow label={L('星期纵偏移', 'Week Offset Y')} value={num(body.weekLabelOffsetY, 0)} onChange={(v) => patch('bodyStyle', { weekLabelOffsetY: v })} /></Row>
          </div>
          <Row><FontRow label={L('本月日期字体', 'Date Font Of This Month')} value={str(body.dateLabelFont, '14px arial, sans-serif')} locale={locale} fallback="14px arial, sans-serif" onChange={(v) => patch('bodyStyle', { dateLabelFont: v })} /></Row>
          <Row><ColorRow label={L('本月日期颜色', 'Date Color Of This Month')} value={str(body.dateLabelColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('bodyStyle', { dateLabelColor: v })} /></Row>
          <Row><ColorRow label={L('非本月日期颜色', "Non-this month's Date Color")} value={str(body.otherDateLabelColor, 'rgba(255,255,255,0.5)')} fallback="rgba(255,255,255,0.5)" locale={locale} onChange={(v) => patch('bodyStyle', { otherDateLabelColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('日期横偏移', 'Date Offset X')} value={num(body.dateLabelOffsetX, -50)} onChange={(v) => patch('bodyStyle', { dateLabelOffsetX: v })} /></Row>
            <Row><NumberRow label={L('日期纵偏移', 'Date Offset Y')} value={num(body.dateLabelOffsetY, -35)} onChange={(v) => patch('bodyStyle', { dateLabelOffsetY: v })} /></Row>
          </div>
          <Row><FunctionRow label={L('绘制', 'Drawing')} value={str(body.cellDraw, '')} locale={locale} functionArgs="ctx, info, data, view"
            sampleCode={"ctx.fillStyle = '#5bb5f9'; ctx.fillRect(info.rect.x, info.rect.y, info.rect.width, info.rect.height);"}
            onChange={(v) => patch('bodyStyle', { cellDraw: v || undefined })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('鼠标样式', 'Cursor Style')} value={cursorValue(hover.cursor, 'pointer')} options={cursorOptions} onChange={(v) => patch('hoverStyle', { cursor: v })} /></Row>
          <Row><ColorRow label={L('按钮背景', 'Button Background')} value={str(hover.headButtonBackground, HOVER_BTN_BG)} fallback={HOVER_BTN_BG} locale={locale} onChange={(v) => patch('hoverStyle', { headButtonBackground: v })} /></Row>
          <Row><ColorRow label={L('按钮颜色', 'Button Color')} value={str(hover.headButtonColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('hoverStyle', { headButtonColor: v })} /></Row>
          <Row><FontRow label={L('日期字体', 'Date Font')} value={str(hover.dateLabelFont, '14px arial, sans-serif')} locale={locale} fallback="14px arial, sans-serif" onChange={(v) => patch('hoverStyle', { dateLabelFont: v })} /></Row>
          <Row><ColorRow label={L('日期颜色', 'Date Color')} value={str(hover.dateLabelColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('hoverStyle', { dateLabelColor: v })} /></Row>
          <Row><ColorRow label={L('单元格背景', 'Cell Background')} value={str(hover.dateCellBackground, HOVER_CELL_BG)} fallback={HOVER_CELL_BG} locale={locale} onChange={(v) => patch('hoverStyle', { dateCellBackground: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><FontRow label={L('日期字体', 'Date Font')} value={str(select.dateLabelFont, '14px arial, sans-serif')} locale={locale} fallback="14px arial, sans-serif" onChange={(v) => patch('selectStyle', { dateLabelFont: v })} /></Row>
          <Row><ColorRow label={L('日期颜色', 'Date Color')} value={str(select.dateLabelColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('selectStyle', { dateLabelColor: v })} /></Row>
          <Row><ColorRow label={L('单元格背景', 'Cell Background')} value={str(select.dateCellBackground, SELECT_CELL_BG)} fallback={SELECT_CELL_BG} locale={locale} onChange={(v) => patch('selectStyle', { dateCellBackground: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('鼠标样式', 'Cursor Style')} value={cursorValue(disabled.cursor, 'not-allowed')} options={cursorOptions} onChange={(v) => patch('disabledStyle', { cursor: v })} /></Row>
          <Row><FontRow label={L('日期字体', 'Date Font')} value={str(disabled.dateLabelFont, '14px arial, sans-serif')} locale={locale} fallback="14px arial, sans-serif" onChange={(v) => patch('disabledStyle', { dateLabelFont: v })} /></Row>
          <Row><ColorRow label={L('日期颜色', 'Date Color')} value={str(disabled.dateLabelColor, 'rgba(164,190,222,0.6)')} fallback="rgba(164,190,222,0.6)" locale={locale} onChange={(v) => patch('disabledStyle', { dateLabelColor: v })} /></Row>
          <Row><ColorRow label={L('单元格背景', 'Cell Background')} value={str(disabled.dateCellBackground, '')} fallback="rgba(0,0,0,0)" locale={locale} onChange={(v) => patch('disabledStyle', { dateCellBackground: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
