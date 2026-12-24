import type { ReactNode } from 'react'

import { LineChartBaseFields, LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { resolveAreaChartConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}

function AreaConfigAdapter({
  node,
  onChange,
  children,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode
}) {
  const config = resolveAreaChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = {
    ...node,
    widgetConfig: { ...(node.widgetConfig ?? {}), lineChartConfig: config },
  } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      onChange({
        ...patch,
        widgetConfig: {
          ...(node.widgetConfig ?? {}),
          ...rest,
          areaChartConfig: lineChartConfig,
        } as Node2D['widgetConfig'],
      })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}

export function AreaChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFocusFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartVisualMapFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
export function AreaChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <AreaConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</AreaConfigAdapter>
}
