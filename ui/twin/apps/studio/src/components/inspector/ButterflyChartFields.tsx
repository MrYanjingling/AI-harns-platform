import type { ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { VisualMapFields } from '@/components/inspector/VisualMapFields'
import { resolveButterflyChartConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }
function ButterflyConfigAdapter({ node, onChange, children }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode }) {
  const config = resolveButterflyChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = { ...node, widgetConfig: { ...(node.widgetConfig ?? {}), lineChartConfig: config } } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      onChange({ ...patch, widgetConfig: { ...(node.widgetConfig ?? {}), ...rest, butterflyChartConfig: lineChartConfig } as Node2D['widgetConfig'] })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}
export function ButterflyChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveButterflyChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, any>) => {
    const wc = asRecord(node.widgetConfig)
    onChange({ widgetConfig: { ...wc, butterflyChartConfig: { ...asRecord(wc.butterflyChartConfig), ...p } } as Node2D['widgetConfig'] })
  }
  return (
    <SelectFields value={config} locale={locale} onChange={patch} fields={[
      { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
      { kind: 'palette', key: 'colors', label: L('取色板', 'Color Palette') },
      { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
      { kind: 'bool', key: 'seriesModelUseTheme', label: L('系列使用主题', 'Series Use Theme'), fallback: false },
      { kind: 'text', key: 'mainAxisProperty', label: L('主坐标属性', 'Main Axis Property') },
      { kind: 'image', key: 'leftBackgroundImage', label: L('左背景图片', 'Left Background Image') },
      { kind: 'image', key: 'rightBackgroundImage', label: L('右背景图片', 'Right Background Image') },
    ]} />
  )
}

export function ButterflyChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveButterflyChartConfig(asRecord(node.widgetConfig), node)
  const wc = asRecord(node.widgetConfig)
  const patch = (mutator: (cfg: Record<string, any>) => void) => {
    const next = { ...asRecord(wc.butterflyChartConfig) }
    mutator(next)
    onChange({ widgetConfig: { ...wc, butterflyChartConfig: next } as Node2D['widgetConfig'] })
  }
  const patchNested = (key: 'loadingStyle' | 'transition' | 'focusStyle', p: Record<string, any>) => patch((cfg) => { cfg[key] = { ...asRecord(cfg[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={(p) => patch((cfg) => Object.assign(cfg, p))} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
      <CollapsibleInspectorGroup title={L('聚焦样式', 'Focus Style')} defaultOpen={false}>
        <SelectFields
          value={asRecord(config.focusStyle)}
          locale={locale}
          onChange={(p) => patchNested('focusStyle', p)}
          fields={[
            { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
            { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
          ]}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('视觉映射', 'Visual Map')} defaultOpen={false}>
        <VisualMapFields value={config.visualMap} locale={locale} onChange={(next) => patch((cfg) => { cfg.visualMap = next })} />
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function ButterflyChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <ButterflyConfigAdapter node={node} onChange={onChange}>{(p, c) => <LineChartFocusFields node={p} onChange={c} locale={locale} />}</ButterflyConfigAdapter>
}
export function ButterflyChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <ButterflyConfigAdapter node={node} onChange={onChange}>{(p, c) => <LineChartVisualMapFields node={p} onChange={c} locale={locale} />}</ButterflyConfigAdapter>
}
export function ButterflyChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <ButterflyConfigAdapter node={node} onChange={onChange}>{(p, c) => <LineChartStyleFields node={p} onChange={c} locale={locale} variant="butterfly" />}</ButterflyConfigAdapter>
}
export function ButterflyChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <ButterflyConfigAdapter node={node} onChange={onChange}>{(p, c) => <LineChartTooltipFields node={p} onChange={c} locale={locale} />}</ButterflyConfigAdapter>
}
export function ButterflyChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <ButterflyConfigAdapter node={node} onChange={onChange}>{(p, c) => <LineChartFunctionFields node={p} onChange={c} locale={locale} />}</ButterflyConfigAdapter>
}
