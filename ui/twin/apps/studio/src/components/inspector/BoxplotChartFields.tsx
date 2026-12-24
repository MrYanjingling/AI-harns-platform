import type { ReactNode } from 'react'

import { LineChartBaseFields, LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { resolveBoxplotChartConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}
function BoxplotConfigAdapter({ node, onChange, children }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode }) {
  const config = resolveBoxplotChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = { ...node, widgetConfig: { ...(node.widgetConfig ?? {}), lineChartConfig: config } } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      onChange({ ...patch, widgetConfig: { ...(node.widgetConfig ?? {}), ...rest, boxplotChartConfig: lineChartConfig } as Node2D['widgetConfig'] })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}
export function BoxplotChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</BoxplotConfigAdapter>
}
export function BoxplotChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFocusFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BoxplotConfigAdapter>
}
export function BoxplotChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartVisualMapFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BoxplotConfigAdapter>
}
export function BoxplotChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BoxplotConfigAdapter>
}
export function BoxplotChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BoxplotConfigAdapter>
}
export function BoxplotChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BoxplotConfigAdapter>
}
export function BoxplotChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BoxplotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</BoxplotConfigAdapter>
}
