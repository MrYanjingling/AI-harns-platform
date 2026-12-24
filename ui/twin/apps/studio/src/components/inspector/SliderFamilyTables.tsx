import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { SliderMarksEditor } from '@/components/inspector/SliderStyleTables'
import {
  cloneSliderConfig,
  resolveSliderConfig,
  sliderClampValue,
  sliderMaxValue,
  sliderMinValue,
  type SliderConfig,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function patchSliderConfig(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: SliderConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = cloneSliderConfig(resolveSliderConfig(wc))
  mutator(next)
  onChange({ widgetConfig: { ...wc, sliderConfig: next } as unknown as Node2D['widgetConfig'] })
}

function SliderRangeValuesEditor({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveSliderConfig(wc)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const rawLo = num(wc.rangeMin, min + (max - min) * 0.25)
  const rawHi = num(wc.rangeMax, min + (max - min) * 0.75)
  const lo = sliderClampValue(Math.min(rawLo, rawHi), min, max, config.step)
  const hi = sliderClampValue(Math.max(rawLo, rawHi), min, max, config.step)
  const fields: FieldDef[] = [
    { kind: 'number', key: 'rangeMin', label: L('开始值', 'Start Value'), step: config.step > 0 ? config.step : 1, fallback: min },
    { kind: 'number', key: 'rangeMax', label: L('结束值', 'End Value'), step: config.step > 0 ? config.step : 1, fallback: max },
  ]
  return (
    <SelectFields
      value={{ ...config, rangeMin: lo, rangeMax: hi }}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        let nextLo = lo
        let nextHi = hi
        if ('rangeMin' in patch) nextLo = num(patch.rangeMin, lo)
        if ('rangeMax' in patch) nextHi = num(patch.rangeMax, hi)
        nextLo = sliderClampValue(Math.min(nextLo, nextHi), min, max, config.step)
        nextHi = sliderClampValue(Math.max(nextLo, nextHi), min, max, config.step)
        onChange({ widgetConfig: { ...wc, rangeMin: nextLo, rangeMax: nextHi } as unknown as Node2D['widgetConfig'] })
      }}
    />
  )
}

function SliderCommonControlFields({
  node,
  onChange,
  locale = 'zh-CN',
  kind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  kind: 'range-slider' | 'multi-slider' | 'arc-slider' | 'arc-range-slider'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveSliderConfig(wc)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const disabled = Boolean(node.disabled || config.disabled)
  const value = sliderClampValue(node.value, min, max, config.step)
  const lo = sliderClampValue(num(wc.rangeMin, min + (max - min) * 0.25), min, max, config.step)
  const hi = sliderClampValue(num(wc.rangeMax, min + (max - min) * 0.75), min, max, config.step)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
    ...(kind === 'range-slider' || kind === 'arc-slider' || kind === 'arc-range-slider' ? [{ kind: 'bool' as const, key: 'instant', label: L('即时', 'Instant'), fallback: true }] : []),
    ...(kind === 'range-slider' || kind === 'arc-range-slider' ? [{ kind: 'bool' as const, key: 'trackDraggable', label: L('可范围拖拽', 'Range Drag'), fallback: true }] : []),
    { kind: 'number', key: 'min', label: L('最小值', 'Min'), step: 1, fallback: -10 },
    { kind: 'number', key: 'max', label: L('最大值', 'Max'), step: 1, fallback: 10 },
    { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, max: 10000, step: 1, fallback: 0 },
    ...(kind === 'multi-slider' ? [{ kind: 'text' as const, key: 'valueName', label: L('值名', 'Value Name'), placeholder: 'value' }] : []),
    ...(kind === 'range-slider' || kind === 'arc-range-slider' ? [{ kind: 'number' as const, key: 'minRange', label: L('最小范围', 'Minimum Range'), min: 0, max: 10000, step: 1, fallback: 0 }] : []),
  ]
  return (
    <SelectFields
      value={{ ...config, disabled, min, max, rangeMin: lo, rangeMax: hi, value }}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        const nextCfg = cloneSliderConfig(config)
        const nodePatch: Partial<Node2D> = {}
        let cfgChanged = false
        if ('disabled' in patch) {
          const flag = Boolean(patch.disabled)
          nextCfg.disabled = flag
          nodePatch.disabled = flag
          cfgChanged = true
        }
        if ('instant' in patch) { nextCfg.instant = Boolean(patch.instant); cfgChanged = true }
        if ('trackDraggable' in patch) { nextCfg.trackDraggable = Boolean(patch.trackDraggable); cfgChanged = true }
        if ('step' in patch) { nextCfg.step = Math.max(0, num(patch.step, nextCfg.step)); cfgChanged = true }
        if ('valueName' in patch) { nextCfg.valueName = String(patch.valueName ?? 'value'); cfgChanged = true }
        if ('minRange' in patch) { nextCfg.minRange = Math.max(0, num(patch.minRange, nextCfg.minRange)); cfgChanged = true }
        let nextMin = min
        let nextMax = max
        if ('min' in patch) nextMin = num(patch.min, min)
        if ('max' in patch) nextMax = num(patch.max, max)
        if (nextMax <= nextMin) nextMax = nextMin + 1
        const minChanged = 'min' in patch || 'max' in patch
        if (minChanged) {
          nodePatch.minValue = nextMin
          nodePatch.maxValue = nextMax
        }
        if (kind === 'range-slider' || kind === 'arc-range-slider') {
          let nextLo = sliderClampValue(lo, nextMin, nextMax, nextCfg.step)
          let nextHi = sliderClampValue(hi, nextMin, nextMax, nextCfg.step)
          if (nextHi - nextLo < nextCfg.minRange) nextHi = Math.min(nextMax, nextLo + nextCfg.minRange)
          nodePatch.widgetConfig = { ...wc, sliderConfig: nextCfg, rangeMin: nextLo, rangeMax: nextHi } as unknown as Node2D['widgetConfig']
        } else if (kind === 'multi-slider') {
          const nextVal = sliderClampValue(value, nextMin, nextMax, nextCfg.step)
          nodePatch.value = nextVal
          if (minChanged || cfgChanged) nodePatch.widgetConfig = { ...wc, sliderConfig: nextCfg } as unknown as Node2D['widgetConfig']
        } else {
          nodePatch.value = sliderClampValue(value, nextMin, nextMax, nextCfg.step)
          if (minChanged || cfgChanged) nodePatch.widgetConfig = { ...wc, sliderConfig: nextCfg } as unknown as Node2D['widgetConfig']
        }
        if (Object.keys(nodePatch).length > 0) onChange(nodePatch)
      }}
    />
  )
}

function RangeBase({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false },
    { kind: 'bool', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <SliderRangeValuesEditor node={node} onChange={onChange} locale={locale} />
      <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, patch))} />
      <SliderMarksEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

function MultiBase({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false },
    { kind: 'bool', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, patch))} />
      <SliderMarksEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

function ArcAnglesFields({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const fields: FieldDef[] = [
    { kind: 'number', key: 'startAngle', label: L('起始角', 'Start Angle'), min: -360, max: 360, step: 5, fallback: -180 },
    { kind: 'number', key: 'endAngle', label: L('结束角', 'End Angle'), min: -360, max: 720, step: 5, fallback: 0 },
    { kind: 'number', key: 'arcPadding', label: L('内边距', 'Padding'), min: 0, max: 100, step: 1, fallback: 10 },
  ]
  return <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, patch))} />
}

function ArcSliderBase({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const value = sliderClampValue(node.value, min, max, config.step)
  const fields: FieldDef[] = [
    { kind: 'number', key: 'value', label: L('当前值', 'Value'), step: config.step > 0 ? config.step : 1, fallback: 0 },
    { kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false },
    { kind: 'bool', key: 'included', label: L('显示值区域', 'Display Value Area'), fallback: true },
  ]
  return (
    <div className="space-y-2">
      <SelectFields
        value={{ ...config, value }}
        fields={fields}
        locale={locale}
        onChange={(patch) => {
          if ('value' in patch) {
            onChange({ value: sliderClampValue(patch.value, min, max, config.step) })
            const rest = { ...patch }
            delete rest.value
            if (Object.keys(rest).length > 0) patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, rest))
            return
          }
          patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, patch))
        }}
      />
      <ArcAnglesFields node={node} onChange={onChange} locale={locale} />
      <SliderMarksEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

function ArcRangeBase({ node, onChange, locale }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveSliderConfig(asRecord(node.widgetConfig))
  const fields: FieldDef[] = [{ kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false }]
  return (
    <div className="space-y-2">
      <SliderRangeValuesEditor node={node} onChange={onChange} locale={locale} />
      <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchSliderConfig(node, onChange, (cfg) => Object.assign(cfg, patch))} />
      <ArcAnglesFields node={node} onChange={onChange} locale={locale} />
      <SliderMarksEditor node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

export const RangeSliderBaseFields = (props: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => <RangeBase {...props} locale={props.locale ?? 'zh-CN'} />
export const MultiSliderBaseFields = (props: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => <MultiBase {...props} locale={props.locale ?? 'zh-CN'} />
export const ArcSliderBaseFields = (props: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => <ArcSliderBase {...props} locale={props.locale ?? 'zh-CN'} />
export const ArcRangeSliderBaseFields = (props: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => <ArcRangeBase {...props} locale={props.locale ?? 'zh-CN'} />

export function RangeSliderControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <SliderCommonControlFields node={node} onChange={onChange} locale={locale} kind="range-slider" />
}
export function MultiSliderControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <SliderCommonControlFields node={node} onChange={onChange} locale={locale} kind="multi-slider" />
}
export function ArcSliderControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <SliderCommonControlFields node={node} onChange={onChange} locale={locale} kind="arc-slider" />
}
export function ArcRangeSliderControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <SliderCommonControlFields node={node} onChange={onChange} locale={locale} kind="arc-range-slider" />
}
