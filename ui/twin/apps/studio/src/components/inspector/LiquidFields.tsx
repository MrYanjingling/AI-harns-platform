import { Bold, Italic } from 'lucide-react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { FunctionField } from '@/components/inspector/ComponentFunctionFields'
import { CollapsibleInspectorGroup, FontFamilySelect, compactSelectClass } from '@/components/inspector/common'
import {
  DEFAULT_LIQUID_BACKGROUND,
  DEFAULT_LIQUID_BORDER_STYLE,
  DEFAULT_LIQUID_LABEL_STYLE,
  LIQUID_EASING_OPTIONS,
  formatPaintDisplay,
  GradientColorPicker,
  normalizeDashPattern,
  normalizeLiquidTransition,
  normalizeLiquidPadding,
  parseLiquidFont,
  resolveLiquidStyle,
  serializeLiquidFont,
  type LiquidBorderStyle,
  type LiquidLabelStyle,
  type LiquidWave,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type Props = {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}

function useLiquidConfig(node: Node2D, onChange: (patch: Partial<Node2D>) => void) {
  const patchChartConfig = (key: string, value: unknown) => {
    onChange({
      chartConfig: {
        ...(node.chartConfig ?? {}),
        [key]: value,
      },
    })
  }
  return { patchChartConfig }
}

function ColorRow({
  label,
  value,
  fallback,
  locale,
  onChange,
}: {
  label: string
  value: string | undefined
  fallback: string
  locale: string
  onChange: (next: string) => void
}) {
  const raw = value && value.trim() ? value : fallback
  const display = formatPaintDisplay(raw, fallback, locale)
  return (
    <div className="space-y-1">
      <span className="block text-[10px] text-slate-400">{label}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-500" title={display}>
          {display}
        </span>
        <GradientColorPicker
          value={raw}
          fallback={fallback}
          onChange={onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

function NumberRow({
  label,
  value,
  min,
  max,
  step,
  locale,
  clearable,
  onChange,
}: {
  label: string
  value: number | undefined
  min?: number
  max?: number
  step?: number
  locale: string
  clearable?: boolean
  onChange: (next: number | undefined) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 break-words text-[11px] text-slate-300" title={label}>
        {label}
      </span>
      <DraftNumberInput
        min={min}
        max={max}
        step={step ?? 1}
        value={value ?? 0}
        onValueChange={(next) => {
          if (clearable && next <= 0) onChange(undefined)
          else onChange(next)
        }}
        className="w-24 shrink-0 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100 outline-none focus:border-sky-500"
      />
      {clearable && value === undefined ? (
        <span className="sr-only">{locale === 'en-US' ? 'Auto' : '自动'}</span>
      ) : null}
    </label>
  )
}

const DASH_PRESETS = [
  { value: '', zh: '无', en: 'None' },
  { value: '16,16', zh: '16,16', en: '16,16' },
  { value: '32,32', zh: '32,32', en: '32,32' },
  { value: '3,3', zh: '3,3', en: '3,3' },
  { value: '6,6', zh: '6,6', en: '6,6' },
  { value: '8,8', zh: '8,8', en: '8,8' },
]

function DashPatternField({
  label,
  value,
  locale,
  onChange,
}: {
  label: string
  value: number[]
  locale: string
  onChange: (next: number[]) => void
}) {
  const text = value.join(',')
  const preset = DASH_PRESETS.find((item) => item.value === text)
  const selectValue = preset ? preset.value : 'custom'
  return (
    <div className="space-y-1">
      <span className="block text-[10px] text-slate-400" title={label}>
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <select
          value={selectValue}
          onChange={(e) => {
            if (e.target.value === 'custom') return
            onChange(normalizeDashPattern(e.target.value))
          }}
          className={`${compactSelectClass} min-w-0 flex-1`}
          title={label}
        >
          {DASH_PRESETS.map((item) => (
            <option key={item.value || 'none'} value={item.value}>
              {locale === 'en-US' ? item.en : item.zh}
            </option>
          ))}
          {selectValue === 'custom' ? (
            <option value="custom">{locale === 'en-US' ? 'Custom' : '自定义'}</option>
          ) : null}
        </select>
        <input
          value={text}
          placeholder="16,16"
          onChange={(e) => onChange(normalizeDashPattern(e.target.value))}
          className="h-7 w-24 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
        />
      </div>
    </div>
  )
}

function WavesEditor({
  waves,
  locale,
  onChange,
}: {
  waves: LiquidWave[]
  locale: string
  onChange: (next: LiquidWave[]) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const palette = [
    'linear-gradient(180deg, rgba(50,211,235,0.63) 0%, rgba(79,234,255,0) 100%)',
    'linear-gradient(180deg, rgba(96,172,252,0.6) 0%, rgba(110,216,255,0.12) 100%)',
    'linear-gradient(180deg, rgb(51,153,255) 0%, rgba(66,117,255,0) 100%)',
  ]
  const updateWave = (idx: number, patch: Partial<LiquidWave>) => {
    onChange(waves.map((wave, i) => (i === idx ? { ...wave, ...patch } : wave)))
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-400">{L('水波配置', 'Water Wave Configuration')}</span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...waves,
              {
                color: palette[waves.length % palette.length]!,
                speed: 1,
                height: 6,
                length: 26,
              },
            ])
          }
          className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
        >
          + {L('添加水波', 'Add Wave')}
        </button>
      </div>
      {waves.map((wave, idx) => (
        <div key={idx} className="space-y-2 rounded border border-slate-800 bg-slate-950/70 p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-200">
              {L('水波', 'Wave')} #{idx + 1}
            </span>
            <button
              type="button"
              onClick={() => onChange(waves.filter((_, i) => i !== idx))}
              className="text-[10px] text-rose-400 hover:underline"
            >
              {L('删除', 'Delete')}
            </button>
          </div>
          <ColorRow
            label={L('颜色', 'Color')}
            value={wave.color}
            fallback="#38bdf8"
            locale={locale}
            onChange={(next) => updateWave(idx, { color: next })}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-0.5">
              <span className="block text-[9px] text-slate-400">{L('速度', 'Speed')}</span>
              <DraftNumberInput
                min={0.1}
                max={6}
                step={0.1}
                value={wave.speed}
                onValueChange={(next) => updateWave(idx, { speed: next })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-0.5">
              <span className="block text-[9px] text-slate-400">{L('波高', 'Waveheight')}</span>
              <DraftNumberInput
                min={0.1}
                step={0.1}
                value={wave.height}
                onValueChange={(next) => updateWave(idx, { height: next })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
          </div>
          <label className="block space-y-0.5">
            <span className="block text-[9px] text-slate-400">{L('波长', 'Wavelength')}</span>
            <DraftNumberInput
              min={1}
              value={wave.length}
              onValueChange={(next) => updateWave(idx, { length: next })}
              className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        </div>
      ))}
    </div>
  )
}

export function LiquidComponentFields({ node, onChange, locale = 'zh-CN' }: Props) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const style = resolveLiquidStyle(node)
  const { patchChartConfig } = useLiquidConfig(node, onChange)
  const min = style.min
  const max = style.max > min ? style.max : min + 1
  const rangeStep = max - min <= 10 ? 0.1 : 1
  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>{L('值', 'Value')}</span>
          <span className="tabular-nums text-sky-300">{Number.isInteger(style.value) ? style.value : style.value.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={rangeStep}
          value={Math.max(min, Math.min(max, style.value))}
          onChange={(e) => onChange({ value: Number(e.target.value) })}
          className="w-full accent-sky-500"
        />
      </label>

      <WavesEditor
        waves={style.waves}
        locale={locale}
        onChange={(next) => patchChartConfig('liquidWaves', next)}
      />

      <ColorRow
        label={L('背景', 'Background')}
        value={node.fill}
        fallback={DEFAULT_LIQUID_BACKGROUND}
        locale={locale}
        onChange={(next) => onChange({ fill: next })}
      />

      <div className="space-y-1">
        <span className="block text-[10px] text-slate-400">{L('裁切类型', 'Cutting Type')}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            { value: 'rect', label: L('矩形', 'Rectangular') },
            { value: 'circle', label: L('圆', 'Circle') },
          ] as const).map((option) => {
            const selected = style.clipType === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => patchChartConfig('liquidShape', option.value)}
                className={`h-7 rounded border text-[10px] transition-colors ${
                  selected
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function LiquidControlFields({ node, onChange, locale = 'zh-CN' }: Props) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const style = resolveLiquidStyle(node)
  const { patchChartConfig } = useLiquidConfig(node, onChange)
  const transition = normalizeLiquidTransition(node.chartConfig?.liquidTransition)
  const patchTransition = (patch: Partial<typeof transition>) => {
    patchChartConfig('liquidTransition', { ...transition, ...patch })
  }
  return (
    <div className="space-y-2">
      <NumberRow
        label={L('最小值', 'Minimum')}
        value={node.minValue ?? style.min}
        step={1}
        locale={locale}
        onChange={(next) => onChange({ minValue: next ?? 0 })}
      />
      <NumberRow
        label={L('最大值', 'Maximum')}
        value={node.maxValue ?? style.max}
        step={1}
        locale={locale}
        onChange={(next) => onChange({ maxValue: next ?? 100 })}
      />
      <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
        <input
          type="checkbox"
          checked={Boolean(node.chartConfig?.liquidReverse)}
          onChange={(e) => patchChartConfig('liquidReverse', e.target.checked)}
          className="accent-sky-500"
        />
        <span>{L('反向', 'Reverse')}</span>
      </label>
      <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={transition.enabled}
              onChange={(e) => patchTransition({ enabled: e.target.checked })}
              className="accent-sky-500"
            />
            <span>{L('启用', 'Available')}</span>
          </label>
          <NumberRow
            label={L('周期', 'Cycle')}
            value={transition.duration}
            min={0}
            step={50}
            locale={locale}
            onChange={(next) => patchTransition({ duration: next ?? 0 })}
          />
          <NumberRow
            label={L('帧数（优先）', 'Frame Number (priority)')}
            value={transition.frames}
            min={0}
            step={1}
            clearable
            locale={locale}
            onChange={(next) => patchTransition({ frames: next })}
          />
          <label className="block space-y-1">
            <span className="text-[10px] text-slate-400">{L('缓动', 'Easing')}</span>
            <select
              value={transition.easing}
              onChange={(e) => patchTransition({ easing: e.target.value })}
              className={compactSelectClass}
            >
              {LIQUID_EASING_OPTIONS.map((option) => (
                <option key={option.value || 'none'} value={option.value}>
                  {en ? option.en : option.zh}
                </option>
              ))}
            </select>
          </label>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

function LabelStyleFields({
  labelStyle,
  locale,
  onChange,
}: {
  labelStyle: LiquidLabelStyle
  locale: string
  onChange: (patch: Partial<LiquidLabelStyle>) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fontParts = parseLiquidFont(labelStyle.font)
  const padding = normalizeLiquidPadding(labelStyle.padding)
  const updateFont = (patch: Partial<typeof fontParts>) => {
    onChange({ font: serializeLiquidFont({ ...fontParts, ...patch }, labelStyle.font) })
  }
  const cornerRadiusValue = Array.isArray(labelStyle.cornerRadius)
    ? labelStyle.cornerRadius[0] ?? 0
    : labelStyle.cornerRadius
  const numInputClass =
    'w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-right text-[11px] text-slate-100 outline-none focus:border-sky-500'
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={labelStyle.visible}
              onChange={(e) => onChange({ visible: e.target.checked })}
              className="accent-sky-500"
            />
            <span>{L('可见', 'Visible')}</span>
          </label>

          <ColorRow
            label={L('颜色', 'Color')}
            value={labelStyle.color}
            fallback={DEFAULT_LIQUID_LABEL_STYLE.color}
            locale={locale}
            onChange={(next) => onChange({ color: next })}
          />

          <div className="space-y-1.5">
            <span className="block text-[10px] text-slate-400">{L('字体', 'Font')}</span>
            <div className="flex items-end gap-1.5">
              <label className="block min-w-0 flex-1">
                <FontFamilySelect
                  value={fontParts.fontFamily}
                  onChange={(value) => updateFont({ fontFamily: value })}
                  locale={locale}
                />
              </label>
              <button
                type="button"
                title={L('加粗', 'Bold')}
                aria-label={L('加粗', 'Bold')}
                aria-pressed={fontParts.fontWeight === 'bold'}
                onClick={() => updateFont({ fontWeight: fontParts.fontWeight === 'bold' ? 'normal' : 'bold' })}
                className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                  fontParts.fontWeight === 'bold'
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                <Bold className="size-3.5" />
              </button>
              <button
                type="button"
                title={L('倾斜', 'Italic')}
                aria-label={L('倾斜', 'Italic')}
                aria-pressed={fontParts.fontStyle === 'italic'}
                onClick={() => updateFont({ fontStyle: fontParts.fontStyle === 'italic' ? 'normal' : 'italic' })}
                className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                  fontParts.fontStyle === 'italic'
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                <Italic className="size-3.5" />
              </button>
            </div>
            <label className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-[10px] text-slate-400">{L('字号', 'Size')}</span>
              <input
                type="range"
                min={6}
                max={96}
                step={1}
                value={fontParts.fontSize}
                onChange={(e) => updateFont({ fontSize: Number(e.target.value) })}
                className="min-w-0 flex-1 accent-sky-500"
              />
              <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{fontParts.fontSize}px</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">{L('对齐', 'Align')}</span>
                <select
                  value={labelStyle.align}
                  onChange={(e) => onChange({ align: e.target.value as LiquidLabelStyle['align'] })}
                  className={compactSelectClass}
                >
                  <option value="auto">{L('自动', 'Auto')}</option>
                  <option value="left">{L('左对齐', 'Left')}</option>
                  <option value="center">{L('居中', 'Center')}</option>
                  <option value="right">{L('右对齐', 'Right')}</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">{L('垂直对齐', 'VAlign')}</span>
                <select
                  value={labelStyle.vAlign}
                  onChange={(e) => onChange({ vAlign: e.target.value as LiquidLabelStyle['vAlign'] })}
                  className={compactSelectClass}
                >
                  <option value="auto">{L('自动', 'Auto')}</option>
                  <option value="top">{L('顶部', 'Top')}</option>
                  <option value="middle">{L('居中', 'Center')}</option>
                  <option value="bottom">{L('底部', 'Bottom')}</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('文本溢出', 'Text Overflow')}</span>
              <select
                value={labelStyle.overflow}
                onChange={(e) => onChange({ overflow: e.target.value as LiquidLabelStyle['overflow'] })}
                className={compactSelectClass}
              >
                <option value="clip">{L('裁剪', 'Clip')}</option>
                <option value="ellipsis">{L('省略', 'Ellipsis')}</option>
                <option value="break">{L('换行', 'Break')}</option>
                <option value="breakWord">{L('按词换行', 'Break Word')}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('横偏移', 'Horizontal Offset')}</span>
              <DraftNumberInput
                value={labelStyle.offsetX}
                onValueChange={(next) => onChange({ offsetX: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('纵偏移', 'Vertical Offset')}</span>
              <DraftNumberInput
                value={labelStyle.offsetY}
                onValueChange={(next) => onChange({ offsetY: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('旋转', 'Rotating')}</span>
              <DraftNumberInput
                value={labelStyle.rotate}
                step={1}
                onValueChange={(next) => onChange({ rotate: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('文本行高', 'Text Line High')}</span>
              <DraftNumberInput
                min={0}
                value={labelStyle.lineHeight ?? 0}
                onValueChange={(next) => onChange({ lineHeight: next > 0 ? next : undefined })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('精度', 'Precision')}</span>
              <DraftNumberInput
                min={0}
                max={4}
                step={1}
                value={labelStyle.precision}
                onValueChange={(next) => onChange({ precision: Math.max(0, Math.min(4, Math.round(next))) })}
                className={numInputClass}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('溢出省略符', 'Overflow Ellipsis')}</span>
              <input
                value={labelStyle.ellipsis}
                onChange={(e) => onChange({ ellipsis: e.target.value })}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[11px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('格式化', 'Format')}</span>
              <input
                value={labelStyle.formatter}
                placeholder="{a} / {b}"
                onChange={(e) => onChange({ formatter: e.target.value })}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[11px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
          </div>

          <FunctionField
            label={L('格式化函数', 'Formatting Function')}
            value={labelStyle.getFormatter}
            locale={locale}
            functionArgs="info, data, view"
            defaultSample={L(
              "  // 返回格式化后的文本\n  return info.value.toFixed(1) + '%';",
              "  // Return formatted text\n  return info.value.toFixed(1) + '%';",
            )}
            onChange={(next) => onChange({ getFormatter: next })}
          />
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('文本块', 'Text Block')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="space-y-1">
            <span className="block text-[10px] text-slate-400">{L('内边距', 'Inner Margin')}</span>
            <div className="grid grid-cols-4 gap-1">
              {(['上', '右', '下', '左'] as const).map((side, idx) => (
                <label key={side} className="space-y-0.5">
                  <span className="block text-[9px] text-slate-500">
                    {locale === 'en-US' ? ['Top', 'Right', 'Bottom', 'Left'][idx] : side}
                  </span>
                  <DraftNumberInput
                    min={0}
                    value={padding[idx] ?? 0}
                    onValueChange={(next) =>
                      onChange({ padding: padding.map((p, i) => (i === idx ? next : p)) })
                    }
                    className={numInputClass}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <NumberRow
              label={L('宽度', 'Width')}
              value={labelStyle.width}
              min={0}
              clearable
              locale={locale}
              onChange={(next) => onChange({ width: next })}
            />
            <NumberRow
              label={L('高度', 'Height')}
              value={labelStyle.height}
              min={0}
              clearable
              locale={locale}
              onChange={(next) => onChange({ height: next })}
            />
          </div>

          <ColorRow
            label={L('背景', 'Background')}
            value={labelStyle.background}
            fallback="rgba(0,0,0,0)"
            locale={locale}
            onChange={(next) => onChange({ background: next })}
          />

          <FunctionField
            label={L('绘制', 'Drawing')}
            value={labelStyle.draw}
            locale={locale}
            functionArgs="ctx, info, data, view"
            defaultSample={L(
              "  // 自定义绘制文本\n  ctx.fillText(info.text, info.rect.x, info.rect.y);",
              "  // Draw label manually\n  ctx.fillText(info.text, info.rect.x, info.rect.y);",
            )}
            onChange={(next) => onChange({ draw: next })}
          />
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('文本块边框', 'Text Block Border')} defaultOpen={false}>
        <div className="space-y-2">
          <ColorRow
            label={L('边框颜色', 'Border Color')}
            value={labelStyle.borderColor}
            fallback="#ffffff"
            locale={locale}
            onChange={(next) => onChange({ borderColor: next })}
          />

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('边框宽度', 'Border Width')}</span>
              <DraftNumberInput
                min={0}
                value={labelStyle.borderWidth}
                onValueChange={(next) => onChange({ borderWidth: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('虚线偏移', 'Dash Offset')}</span>
              <DraftNumberInput
                value={labelStyle.borderDashOffset}
                onValueChange={(next) => onChange({ borderDashOffset: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('圆角半径', 'Rounded Corner Radius')}</span>
              <DraftNumberInput
                min={0}
                value={cornerRadiusValue}
                onValueChange={(next) => onChange({ cornerRadius: next })}
                className={numInputClass}
              />
            </label>
          </div>

          <DashPatternField
            label={L('虚线样式', 'Dash Pattern')}
            value={labelStyle.borderPattern}
            locale={locale}
            onChange={(next) => onChange({ borderPattern: next })}
          />
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
        <div className="space-y-2">
          <ColorRow
            label={L('阴影颜色', 'Shadow Color')}
            value={labelStyle.shadowColor}
            fallback="#000000"
            locale={locale}
            onChange={(next) => onChange({ shadowColor: next })}
          />

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('阴影模糊', 'Shadow Blur')}</span>
              <DraftNumberInput
                min={0}
                value={labelStyle.shadowBlur}
                onValueChange={(next) => onChange({ shadowBlur: Math.max(0, next) })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('阴影横偏移', 'Shadow Offset X')}</span>
              <DraftNumberInput
                value={labelStyle.shadowOffsetX}
                onValueChange={(next) => onChange({ shadowOffsetX: next })}
                className={numInputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400">{L('阴影纵偏移', 'Shadow Offset Y')}</span>
              <DraftNumberInput
                value={labelStyle.shadowOffsetY}
                onValueChange={(next) => onChange({ shadowOffsetY: next })}
                className={numInputClass}
              />
            </label>
          </div>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

function BorderStyleFields({
  borderStyle,
  locale,
  onChange,
}: {
  borderStyle: LiquidBorderStyle
  locale: string
  onChange: (patch: Partial<LiquidBorderStyle>) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-[10px] text-slate-400">{L('边框宽度', 'Border Width')}</span>
        <DraftNumberInput
          min={0}
          value={borderStyle.width}
          onValueChange={(next) => onChange({ width: Math.max(0, next) })}
          className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-right text-[11px] text-slate-100 outline-none focus:border-sky-500"
        />
      </label>
      <ColorRow
        label={L('边框颜色', 'Border Color')}
        value={borderStyle.color}
        fallback={DEFAULT_LIQUID_BORDER_STYLE.color}
        locale={locale}
        onChange={(next) => onChange({ color: next })}
      />
      <DashPatternField
        label={L('虚线样式', 'Dash Pattern')}
        value={borderStyle.pattern}
        locale={locale}
        onChange={(next) => onChange({ pattern: next })}
      />
      <label className="block space-y-1">
        <span className="text-[10px] text-slate-400">{L('线帽样式', 'Cap Style')}</span>
        <select
          value={borderStyle.cap}
          onChange={(e) => onChange({ cap: e.target.value as LiquidBorderStyle['cap'] })}
          className={compactSelectClass}
        >
          <option value="butt">{L('平直', 'Butt')}</option>
          <option value="round">{L('圆形', 'Round')}</option>
          <option value="square">{L('方形', 'Square')}</option>
        </select>
      </label>
    </div>
  )
}

export function LiquidStyleTables({ node, onChange, locale = 'zh-CN' }: Props) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const style = resolveLiquidStyle(node)
  const patchLabelStyle = (patch: Partial<LiquidLabelStyle>) => {
    onChange({
      chartConfig: {
        ...(node.chartConfig ?? {}),
        liquidLabelStyle: {
          ...style.labelStyle,
          ...patch,
        },
      },
    })
  }
  const patchBorderStyle = (patch: Partial<LiquidBorderStyle>) => {
    onChange({
      chartConfig: {
        ...(node.chartConfig ?? {}),
        liquidBorderStyle: {
          ...style.borderStyle,
          ...patch,
        },
      },
    })
  }
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
        <LabelStyleFields labelStyle={style.labelStyle} locale={locale} onChange={patchLabelStyle} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <BorderStyleFields borderStyle={style.borderStyle} locale={locale} onChange={patchBorderStyle} />
      </CollapsibleInspectorGroup>
    </div>
  )
}
