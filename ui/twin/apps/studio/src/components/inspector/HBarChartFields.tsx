import type { ReactNode } from 'react'

import { LineChartBaseFields, LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { resolveHBarChartConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}

function HBarConfigAdapter({
  node,
  onChange,
  children,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode
}) {
  const config = resolveHBarChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = { ...node, widgetConfig: { ...(node.widgetConfig ?? {}), lineChartConfig: config } } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      onChange({ ...patch, widgetConfig: { ...(node.widgetConfig ?? {}), ...rest, hbarChartConfig: lineChartConfig } as Node2D['widgetConfig'] })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}

export function HBarChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</HBarConfigAdapter>
}
export function HBarChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFocusFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</HBarConfigAdapter>
}
export function HBarChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartVisualMapFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</HBarConfigAdapter>
}
export function HBarChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</HBarConfigAdapter>
}
export function HBarChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</HBarConfigAdapter>
}
export function HBarChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</HBarConfigAdapter>
}
export function HBarChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <HBarConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bar" />}</HBarConfigAdapter>
}
