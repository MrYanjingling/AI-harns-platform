import type { CustomProperty, Node2D, ResourceAsset } from '@twin-studio/schema'
import { Code2, Link2, Table2, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { AssetBindingsInspector } from '@/components/AssetBindingsInspector'
import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'

function mergeResourceProperties(
  assetDefs: CustomProperty[] | undefined,
  instanceProps: CustomProperty[],
): CustomProperty[] {
  if (!assetDefs || assetDefs.length === 0) return instanceProps
  const instMap = new Map(instanceProps.map((prop) => [prop.key, prop]))
  return assetDefs.map((def) => {
    const inst = instMap.get(def.key)
    return inst ? { ...def, value: inst.value } : def
  })
}

function coercePropertyValue(
  type: CustomProperty['type'],
  raw: unknown,
): string | number | boolean {
  if (type === 'boolean') {
    if (typeof raw === 'boolean') return raw
    if (typeof raw === 'number') return raw !== 0
    if (typeof raw === 'string') {
      const value = raw.trim().toLowerCase()
      return !['', 'false', '0', 'no', 'off', 'null', 'undefined'].includes(value)
    }
    return Boolean(raw)
  }
  if (
    type === 'number' ||
    type === 'int' ||
    type === 'percentage' ||
    type === 'opacity' ||
    type === 'angle'
  ) {
    const numeric = Number(raw)
    if (!Number.isFinite(numeric)) return 0
    return type === 'int' ? Math.trunc(numeric) : numeric
  }
  if (typeof raw === 'string') return raw
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw)
  try {
    return JSON.stringify(raw)
  } catch {
    return ''
  }
}

export function ResourceInstanceDataBindingPanel({
  node,
  asset,
  onChange,
}: {
  node: Node2D
  asset?: ResourceAsset
  onChange: (patch: Partial<Node2D>) => void
}) {
  const [editFormat, setEditFormat] = useState<'list' | 'json'>('list')
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const mergedProps = useMemo(
    () => mergeResourceProperties(asset?.dataBindings, node.customProperties ?? []),
    [asset?.dataBindings, node.customProperties],
  )
  const bindingSlot = node.chartData?.bindingSlot
  const bindingSummary = formatBindingSlotSummary(bindingSlot)
  const isBound = Boolean(
    bindingSlot && (bindingSummary || bindingSlot.sourceId || bindingSlot.expression),
  )
  const boundDisplayLabel =
    bindingSummary || bindingSlot?.displayLabel || bindingSlot?.sourceId || '已绑定'

  const getStaticJsonPayload = () => {
    const payload: Record<string, string | number | boolean> = {}
    for (const prop of mergedProps) payload[prop.key] = prop.value
    return payload
  }

  const switchToJson = () => {
    setJsonDraft(JSON.stringify(getStaticJsonPayload(), null, 2))
    setJsonError(null)
    setEditFormat('json')
  }

  const applyJsonDraft = () => {
    try {
      const parsed = JSON.parse(jsonDraft) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setJsonError('JSON 需为对象，键为图标属性名')
        return
      }
      const values = parsed as Record<string, unknown>
      const nextProps = mergedProps.map((prop) =>
        Object.prototype.hasOwnProperty.call(values, prop.key)
          ? { ...prop, value: coercePropertyValue(prop.type, values[prop.key]) }
          : prop,
      )
      onChange({ customProperties: nextProps })
      setJsonError(null)
    } catch {
      setJsonError('JSON 格式错误，请检查括号与引号')
    }
  }

  const clearOverallBinding = () => {
    onChange({
      chartData: {
        ...(node.chartData ?? {}),
        sourceMode: 'static',
        bindingSlot: undefined,
      },
    })
  }

  return (
    <div className="space-y-2.5 text-xs">
      <section className="space-y-2 rounded-lg border border-slate-800/90 bg-slate-950/40 p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium text-sky-400">数据模型</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title={isBound ? `已绑定：${boundDisplayLabel}` : '绑定数据模型到数据源（数据集/点位/设备）'}
              onClick={() => setDialogOpen(true)}
              className={`rounded border p-1 transition ${
                isBound
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              <Link2 className="size-3" />
            </button>
            <div className="flex rounded border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setEditFormat('list')}
                className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 ${
                  editFormat === 'list' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Table2 className="size-3" /> 列表
              </button>
              <button
                type="button"
                onClick={switchToJson}
                className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 ${
                  editFormat === 'json' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="size-3" /> JSON
              </button>
            </div>
          </div>
        </div>

        {isBound ? (
          <div className="flex items-center justify-between gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300">
            <span className="truncate">整体已绑定：{boundDisplayLabel}</span>
            <button
              type="button"
              title="解除数据绑定"
              onClick={clearOverallBinding}
              className="flex shrink-0 items-center gap-0.5 text-rose-300 hover:underline"
            >
              <X className="size-3" /> 解绑
            </button>
          </div>
        ) : null}

        {editFormat === 'json' ? (
          <div className="space-y-1.5">
            <textarea
              rows={9}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 p-2 font-mono text-[10px] text-slate-200 outline-none focus:border-sky-500"
            />
            {jsonError ? <p className="text-[10px] text-rose-400">{jsonError}</p> : null}
            <button
              type="button"
              onClick={applyJsonDraft}
              className="w-full rounded bg-sky-600 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
            >
              应用 JSON 数据
            </button>
          </div>
        ) : null}
      </section>

      {editFormat === 'list' ? (
        <AssetBindingsInspector
          assetKindLabel={asset?.kind === 'panel' ? '面板' : '图标'}
          assetDefinitions={asset?.dataBindings}
          instanceProperties={node.customProperties ?? []}
          bindings={node.bindings ?? []}
          hideGroupHeader
          onChangeProperties={(customProperties) => onChange({ customProperties })}
          onChangeBindings={(bindings) => onChange({ bindings, customProperties: mergedProps })}
        />
      ) : null}

      {dialogOpen ? (
        <DataSourceBindingDialog
          key={`${node.id}-resource-data-model`}
          open
          title={`${node.name || asset?.name || '图标'} · 数据模型`}
          targetProperty="dataModel"
          valueType="object"
          initialBinding={bindingSlot}
          onClose={() => setDialogOpen(false)}
          onConfirm={(slot) => {
            onChange({
              chartData: {
                ...(node.chartData ?? {}),
                sourceMode: slot ? 'datasource' : 'static',
                bindingSlot: slot ?? undefined,
              },
            })
            setDialogOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}
