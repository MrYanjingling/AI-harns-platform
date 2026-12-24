import type { ReactNode } from 'react'

import { LineChartBaseFields, LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { resolveCandlestickChartConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}
function CandlestickConfigAdapter({ node, onChange, children }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode }) {
  const config = resolveCandlestickChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = { ...node, widgetConfig: { ...(node.widgetConfig ?? {}), lineChartConfig: config } } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      onChange({ ...patch, widgetConfig: { ...(node.widgetConfig ?? {}), ...rest, candlestickChartConfig: lineChartConfig } as Node2D['widgetConfig'] })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}
export function CandlestickChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</CandlestickConfigAdapter>
}
export function CandlestickChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFocusFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</CandlestickConfigAdapter>
}
export function CandlestickChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartVisualMapFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</CandlestickConfigAdapter>
}
export function CandlestickChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</CandlestickConfigAdapter>
}
export function CandlestickChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</CandlestickConfigAdapter>
}
export function CandlestickChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</CandlestickConfigAdapter>
}
export function CandlestickChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <CandlestickConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</CandlestickConfigAdapter>
}
