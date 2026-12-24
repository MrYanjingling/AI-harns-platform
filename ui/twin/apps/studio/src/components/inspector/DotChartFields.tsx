import type { ReactNode } from 'react'

import {
  LineChartBaseFields,
  LineChartControlFields,
  LineChartFunctionFields,
  LineChartTooltipFields,
} from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { resolveDotChartConfig, toDotLineRenderConfig } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}

function DotConfigAdapter({
  node,
  onChange,
  children,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode
}) {
  const config = resolveDotChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = {
    ...node,
    type: 'chart-dot',
    widgetConfig: {
      ...(node.widgetConfig ?? {}),
      lineChartConfig: toDotLineRenderConfig(config),
    },
  } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      const { horizontal: _horizontal, ...dotConfig } = asRecord(lineChartConfig)
      void _horizontal
      onChange({
        ...patch,
        widgetConfig: {
          ...(node.widgetConfig ?? {}),
          ...rest,
          dotChartConfig: dotConfig,
        } as Node2D['widgetConfig'],
      })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}

export function DotChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <DotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartBaseFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="dot" />}</DotConfigAdapter>
}
export function DotChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <DotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartControlFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</DotConfigAdapter>
}
export function DotChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <DotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="dot" />}</DotConfigAdapter>
}
export function DotChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <DotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="dot" />}</DotConfigAdapter>
}
export function DotChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <DotConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</DotConfigAdapter>
}
