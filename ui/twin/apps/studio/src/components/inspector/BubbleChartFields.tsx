import type { ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { PaletteField } from '@/components/inspector/PaletteField'
import { AxisListEditor, LineChartFunctionFields, LineChartTooltipFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { VisualMapFields } from '@/components/inspector/VisualMapFields'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_BUBBLE_LOADING_STYLE,
  DEFAULT_BUBBLE_TRANSITION,
  DEFAULT_LINE_FOCUS_STYLE,
  resolveBubbleChartConfig,
  toBubbleLineRenderConfig,
  type BubbleChartConfig,
  type LineRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function bubbleConfigRecord(config: BubbleChartConfig): Record<string, unknown> {
  const { horizontal: _horizontal, ...rest } = config as unknown as Record<string, unknown>
  void _horizontal
  return rest
}
function patchBubble(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: BubbleChartConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveBubbleChartConfig(wc, node))
  mutator(next)
  onChange({
    widgetConfig: {
      ...wc,
      bubbleChartConfig: bubbleConfigRecord(next),
    } as Node2D['widgetConfig'],
  })
}
function BubbleConfigAdapter({
  node,
  onChange,
  children,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  children: (proxyNode: Node2D, proxyOnChange: (patch: Partial<Node2D>) => void) => ReactNode
}) {
  const config = resolveBubbleChartConfig(asRecord(node.widgetConfig), node)
  const proxyNode = {
    ...node,
    type: 'chart-bubble',
    widgetConfig: {
      ...(node.widgetConfig ?? {}),
      lineChartConfig: toBubbleLineRenderConfig(config),
    },
  } as Node2D
  const proxyOnChange = (patch: Partial<Node2D>) => {
    const wc = patch.widgetConfig as Record<string, any> | undefined
    if (wc && wc.lineChartConfig) {
      const { lineChartConfig, ...rest } = wc
      const { horizontal: _horizontal, ...nextConfig } = asRecord(lineChartConfig)
      void _horizontal
      const nextHandleEvent = typeof wc.handleEvent === 'string' ? wc.handleEvent : undefined
      onChange({
        ...patch,
        widgetConfig: {
          ...(node.widgetConfig ?? {}),
          ...rest,
          bubbleChartConfig: {
            ...nextConfig,
            ...(nextHandleEvent !== undefined ? { handleEvent: nextHandleEvent } : {}),
            colors: config.colors,
          },
        } as Node2D['widgetConfig'],
      })
      return
    }
    onChange(patch)
  }
  return children(proxyNode, proxyOnChange)
}

export function BubbleChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveBubbleChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchBubble(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchAxisList = (key: 'xAxisList' | 'yAxisList', list: LineRecord[]) =>
    patchBubble(node, onChange, (cfg) => { (cfg as any)[key] = list })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
      ]} />
      <AxisListEditor axisKey="xAxisList" axes={config.xAxisList} locale={locale} onChange={(list) => patchAxisList('xAxisList', list)} />
      <AxisListEditor axisKey="yAxisList" axes={config.yAxisList} locale={locale} onChange={(list) => patchAxisList('yAxisList', list)} />
      <PaletteField
        label={L('取色板', 'Color Palette')}
        value={config.colors}
        locale={locale}
        presetMode="gradient"
        onChange={(colors) => patchBubble(node, onChange, (cfg) => { cfg.colors = colors })}
      />
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
        { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
        { kind: 'bool', key: 'seriesModelUseTheme', label: L('系列使用主题', 'Series Use Theme'), fallback: false },
        { kind: 'text', key: 'mainAxisProperty', label: L('主坐标属性', 'Main Axis Property') },
        { kind: 'bool', key: 'yAsMainAxis', label: L('Y 轴为主轴', 'Y As Main Axis'), fallback: false },
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable
        value={{ ...clone(DEFAULT_BUBBLE_LOADING_STYLE), ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchBubble(node, onChange, (cfg) => { (cfg as any).loadingStyle = { ...asRecord((cfg as any).loadingStyle), ...p } })}
      />
      <TransitionTable
        value={{ ...clone(DEFAULT_BUBBLE_TRANSITION), ...config.transition }}
        locale={locale}
        onChange={(p) => patchBubble(node, onChange, (cfg) => { (cfg as any).transition = { ...asRecord((cfg as any).transition), ...p } })}
      />
      <CollapsibleInspectorGroup title={L('聚焦样式', 'Focus Style')} defaultOpen={false}>
        <SelectFields
          value={{ ...clone(DEFAULT_LINE_FOCUS_STYLE), ...asRecord(config.focusStyle) }}
          locale={locale}
          onChange={(p) => patchBubble(node, onChange, (cfg) => { (cfg as any).focusStyle = { ...asRecord((cfg as any).focusStyle), ...p } })}
          fields={[
            { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
            { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
          ]}
        />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('视觉映射', 'Visual Map')} defaultOpen={false}>
        <VisualMapFields value={config.visualMap} locale={locale} onChange={(next) => patchBubble(node, onChange, (cfg) => { (cfg as any).visualMap = next })} />
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function BubbleChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveBubbleChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchBubble(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: LineRecord) =>
    patchBubble(node, onChange, (cfg) => { ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'seriesModelUseTheme', label: L('系列使用主题', 'Series Use Theme'), fallback: false },
        { kind: 'text', key: 'mainAxisProperty', label: L('主坐标属性', 'Main Axis Property') },
        { kind: 'bool', key: 'yAsMainAxis', label: L('Y 轴为主轴', 'Y As Main Axis'), fallback: false },
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable
        value={{ ...clone(DEFAULT_BUBBLE_LOADING_STYLE), ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={{ ...clone(DEFAULT_BUBBLE_TRANSITION), ...config.transition }}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
      />
    </div>
  )
}

export function BubbleChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BubbleConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartStyleFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bubble" />}</BubbleConfigAdapter>
}

export function BubbleChartTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BubbleConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartTooltipFields node={proxyNode} onChange={proxyOnChange} locale={locale} variant="bubble" />}</BubbleConfigAdapter>
}

export function BubbleChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return <BubbleConfigAdapter node={node} onChange={onChange}>{(proxyNode, proxyOnChange) => <LineChartFunctionFields node={proxyNode} onChange={proxyOnChange} locale={locale} />}</BubbleConfigAdapter>
}
