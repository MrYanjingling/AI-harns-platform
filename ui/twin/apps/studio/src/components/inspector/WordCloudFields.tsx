import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  WORD_CLOUD_SHAPE_VALUES,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveWordCloudConfig,
  type WordCloudConfig,
  type WordCloudRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): WordCloudRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as WordCloudRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function Lf(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}

function patchWordCloud(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: WordCloudConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveWordCloudConfig(wc, node))
  mutator(next)
  onChange({
    widgetConfig: {
      ...wc,
      wordCloudConfig: next as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  })
}

function RangeField({
  label,
  value,
  fallback,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string
  value: unknown
  fallback: number
  min: number
  max: number
  step: number
  suffix?: string
  onChange: (next: number) => void
}) {
  const n = Number(value)
  const current = Number.isFinite(n) ? n : fallback
  const display = step < 1 ? Number(current.toFixed(2)) : Math.round(current)
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
        <span className="min-w-0 whitespace-normal break-words leading-tight">{label}</span>
        <span className="shrink-0 font-mono text-[10px] text-slate-400">
          {suffix === '%' ? `${Math.round(current * 100)}%` : `${display}${suffix ?? ''}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500"
      />
    </div>
  )
}

function AngleField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string
  value: unknown
  fallback: number
  onChange: (radians: number) => void
}) {
  const n = Number(value)
  const radians = Number.isFinite(n) ? n : fallback
  const degrees = Math.round((radians * 180) / Math.PI)
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
        <span className="min-w-0 whitespace-normal break-words leading-tight">{label}</span>
        <span className="shrink-0 font-mono text-[10px] text-slate-400">{degrees}°</span>
      </div>
      <input
        type="range"
        min={-180}
        max={180}
        step={1}
        value={Math.max(-180, Math.min(180, degrees))}
        onChange={(e) => onChange((Number(e.target.value) * Math.PI) / 180)}
        className="w-full accent-sky-500"
      />
    </div>
  )
}

export function WordCloudBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveWordCloudConfig(asRecord(node.widgetConfig), node)
  const patch = (p: WordCloudRecord) => patchWordCloud(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchValueOption = (p: WordCloudRecord) =>
    patchWordCloud(node, onChange, (cfg) => {
      cfg.valueOption = { ...asRecord(cfg.valueOption), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[{ kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') }]}
      />
      <CollapsibleInspectorGroup title={L('取值配置', 'Value Configuration')} defaultOpen={false}>
        <SelectFields
          value={config.valueOption}
          locale={locale}
          onChange={patchValueOption}
          fields={[
            { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'weight' },
            {
              kind: 'select',
              key: 'accessType',
              label: L('取值方式', 'Access Type'),
              fallback: 's',
              options: [
                { value: 'a', label: L('属性', 'Attr') },
                { value: 's', label: L('样式', 'Style') },
                { value: 'p', label: L('属性对象', 'Property') },
              ],
            },
            { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
          ]}
        />
      </CollapsibleInspectorGroup>
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          { kind: 'palette', key: 'colors', label: L('取色板', 'Swatches') },
          { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px sans-serif, Arial' },
        ]}
      />
    </div>
  )
}

export function WordCloudControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveWordCloudConfig(asRecord(node.widgetConfig), node)
  const patch = (p: WordCloudRecord) => patchWordCloud(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: WordCloudRecord) =>
    patchWordCloud(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const shapeLabels: Record<string, [string, string]> = {
    circle: ['椭圆', 'Elliptical'],
    square: ['正方形', 'Square'],
    'triangle-up': ['三角形-上', 'Triangle-up'],
    'triangle-right': ['三角形-右', 'Triangle-right'],
    pentagon: ['五边形', 'Pentagon'],
    star: ['星形', 'Star'],
    diamond: ['菱形', 'Diamond'],
    cardioid: ['心形', 'Heart-shaped'],
  }
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          {
            kind: 'select',
            key: 'shapeType',
            label: L('形状', 'Shape'),
            fallback: 'circle',
            options: WORD_CLOUD_SHAPE_VALUES.map((value) => {
              const pair = shapeLabels[value]!
              return { value, label: L(pair[0], pair[1]) }
            }),
          },
        ]}
      />
      <RangeField
        label={L('旋转概率', 'Rotation Probability')}
        value={config.rotateRatio}
        fallback={0.2}
        min={0}
        max={1}
        step={0.01}
        suffix="%"
        onChange={(next) => patch({ rotateRatio: next })}
      />
      <div className="space-y-2">
        <AngleField label={L('最小角度', 'Minimum Angle')} value={config.minRotation} fallback={-1.5708} onChange={(next) => patch({ minRotation: next })} />
        <AngleField label={L('最大角度', 'Maximum Angle')} value={config.maxRotation} fallback={1.5708} onChange={(next) => patch({ maxRotation: next })} />
      </div>
      <div className="space-y-2">
        <RangeField label={L('最小字号', 'Minimum Font Size')} value={config.minFontSize} fallback={6} min={1} max={200} step={1} suffix="px" onChange={(next) => patch({ minFontSize: next })} />
        <RangeField label={L('最大字号', 'The Largest Font Size')} value={config.maxFontSize} fallback={32} min={1} max={300} step={1} suffix="px" onChange={(next) => patch({ maxFontSize: next })} />
      </div>
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          { kind: 'bool', key: 'zoomToFit', label: L('自适应', 'Adaptive'), fallback: false },
          { kind: 'bool', key: 'randomSeedEnabled', label: L('随机种子可用', 'Random Seeds Available'), fallback: false },
          { kind: 'number', key: 'randomSeed', label: L('随机种子', 'Random Seed'), step: 1 },
          { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        ]}
      />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
    </div>
  )
}

export function WordCloudStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveWordCloudConfig(asRecord(node.widgetConfig), node)
  const hover = asRecord(config.hoverStyle)
  const patchHover = (p: WordCloudRecord) =>
    patchWordCloud(node, onChange, (cfg) => {
      cfg.hoverStyle = { ...asRecord(cfg.hoverStyle), ...p }
    })
  return (
    <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields
          value={hover}
          locale={locale}
          onChange={patchHover}
          fields={[
            { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
            {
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
            },
            { kind: 'number', key: 'scale', label: L('放大倍数', 'Scale'), step: 0.05, fallback: 1 },
          ]}
        />
        <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
          <SelectFields
            value={hover}
            locale={locale}
            onChange={patchHover}
            fields={[
              { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
              { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
              { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Offset X'), fallback: 3 },
              { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Offset Y'), fallback: 3 },
              { kind: 'function', key: 'getShadowColor', label: L('阴影颜色函数', 'Get Shadow Color'), args: 'info, data, view' },
            ]}
          />
        </CollapsibleInspectorGroup>
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function WordCloudTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveWordCloudConfig(asRecord(node.widgetConfig), node)
  const patch = (p: WordCloudRecord) => patchWordCloud(node, onChange, (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'TooltipEnabled'), fallback: true },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示尺寸函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attr Function'), args: 'info, data, view' },
  ]
  return <SelectFields value={config} locale={locale} onChange={patch} fields={fields} />
}

export function WordCloudFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveWordCloudConfig(asRecord(node.widgetConfig), node)
  const eventCode = resolveNodeComponentEventCode(node) || config.handleEvent
  const patch = (p: WordCloudRecord) => {
    if ('handleEvent' in p) {
      const code = String(p.handleEvent ?? '')
      const wc = asRecord(node.widgetConfig)
      const eventPatch = buildNodeComponentEventPatch(node, code)
      const nextWc = { ...wc, ...asRecord(eventPatch.widgetConfig), handleEvent: code }
      const cfg = clone(resolveWordCloudConfig(nextWc as Node2D['widgetConfig'], node))
      cfg.handleEvent = code
      onChange({
        ...eventPatch,
        widgetConfig: { ...nextWc, wordCloudConfig: cfg as unknown as Record<string, unknown> } as Node2D['widgetConfig'],
      })
      return
    }
    patchWordCloud(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return (
    <SelectFields
      value={{ ...config, handleEvent: eventCode }}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'function', key: 'getLabelColor', label: L('文本颜色函数', 'Text Color Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
      ]}
    />
  )
}
