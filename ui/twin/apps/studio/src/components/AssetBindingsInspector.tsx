import { NumberInput } from '@/components/NumberInput'
import type { BindingSlot, CustomProperty } from '@twin-studio/schema'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { Database, Link2, Unlink } from 'lucide-react'
import { useMemo, useState } from 'react'

import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'

export interface AssetBindingsInspectorProps {
  /** 资产名称（图标/面板/模型名） */
  assetName?: string
  /** 资产类型标签（图标 / 面板 / 模型 / 组件） */
  assetKindLabel?: string
  /** 来自资产定义的对外属性清单（资源设计态 asset.dataBindings） */
  assetDefinitions?: CustomProperty[]
  /** 节点实例自身的 customProperties（保存实例覆盖值或兼容旧节点） */
  instanceProperties: CustomProperty[]
  /** 节点实例的绑定槽位列表（node.bindings） */
  bindings: BindingSlot[]
  /** 更新节点实例的属性值（写入 customProperties） */
  onChangeProperties: (next: CustomProperty[]) => void
  /** 更新节点实例的数据源绑定槽位（写入 node.bindings） */
  onChangeBindings: (next: BindingSlot[]) => void
  /** 隐藏分组标题（用于嵌入组件数据绑定面板） */
  hideGroupHeader?: boolean
}

/**
 * 合并资产设计态定义的 dataBindings 与场景实例上的 customProperties：
 * - 资产定义了哪些属性，就以资产定义为权威清单（顺序、名称、类型、分组、枚举项均跟随资产设计）；
 * - 实例上已修改过的值保留覆盖；
 * - 若节点未关联资产，则回退展示节点自身的 customProperties。
 */
function mergeAssetProperties(
  assetDefs: CustomProperty[] | undefined,
  instanceProps: CustomProperty[],
): CustomProperty[] {
  if (!assetDefs || assetDefs.length === 0) {
    return instanceProps
  }
  const instMap = new Map(instanceProps.map((p) => [p.key, p]))
  return assetDefs.map((def) => {
    const inst = instMap.get(def.key)
    return inst ? { ...def, value: inst.value } : def
  })
}

export function AssetBindingsInspector({
  assetName,
  assetKindLabel = '资产',
  assetDefinitions,
  instanceProperties,
  bindings,
  onChangeProperties,
  onChangeBindings,
  hideGroupHeader = false,
}: AssetBindingsInspectorProps) {
  const [bindingTarget, setBindingTarget] = useState<CustomProperty | null>(null)

  const mergedProps = useMemo(
    () => mergeAssetProperties(assetDefinitions, instanceProperties),
    [assetDefinitions, instanceProperties],
  )

  const groupedProps = useMemo(() => {
    const groups = new Map<string, CustomProperty[]>()
    for (const prop of mergedProps) {
      const g = prop.group?.trim() || `${assetKindLabel}属性`
      const list = groups.get(g) ?? []
      list.push(prop)
      groups.set(g, list)
    }
    return Array.from(groups.entries())
  }, [mergedProps, assetKindLabel])

  const getSlotForProp = (propKey: string): BindingSlot | undefined =>
    bindings.find((b) => b.property === `a:${propKey}` || b.property === propKey)

  const updatePropValue = (prop: CustomProperty, nextValue: string | number | boolean) => {
    const nextList = mergedProps.map((p) => (p.key === prop.key ? { ...p, value: nextValue } : p))
    onChangeProperties(nextList)
  }

  const saveBindingForProp = (propKey: string, nextSlot: BindingSlot | null) => {
    const targetKey = `a:${propKey}`
    const filtered = bindings.filter((b) => b.property !== targetKey && b.property !== propKey)
    if (!nextSlot) {
      onChangeBindings(filtered)
    } else {
      onChangeBindings([...filtered, { ...nextSlot, property: targetKey }])
    }
  }

  if (mergedProps.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/50 p-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 font-medium text-slate-300">
          <Database className="size-3.5 text-emerald-400" />
          <span>{assetName ? `${assetName} · 暂无对外属性` : '暂无可绑定数据属性'}</span>
        </div>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
          组件可绑定的属性由设计该{assetKindLabel}时定义的属性决定。如需绑定数据集/点位，请在资源库打开该{assetKindLabel}设计并添加属性。
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {assetName ? (
        <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 font-medium text-emerald-400">
            <Database className="size-3.5" />
            {assetName}
          </span>
          <span className="text-[10px] text-slate-400">共 {mergedProps.length} 项属性</span>
        </div>
      ) : null}

      {groupedProps.map(([groupName, items]) => (
        <section key={groupName} className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
          {!hideGroupHeader ? (
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
              <span>{groupName}</span>
              <span className="text-[10px] text-slate-500">{items.length}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            {items.map((prop) => {
              const slot = getSlotForProp(prop.key)
              const summary = formatBindingSlotSummary(slot)
              const isBound = Boolean(slot && summary)
              const bindable = prop.bindable !== false
              return (
                <div
                  key={prop.key}
                  className={`space-y-1 rounded border p-2 ${
                    isBound ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 flex-1">
                      <span className="truncate text-[11px] font-medium text-slate-200">
                        {prop.label || prop.key}
                      </span>
                      <code className="ml-1.5 font-mono text-[10px] text-slate-500">{prop.key}</code>
                    </div>
                    {bindable ? (
                      <div className="flex shrink-0 items-center gap-1">
                        {isBound ? (
                          <button
                            type="button"
                            title="解除数据源绑定"
                            onClick={() => saveBindingForProp(prop.key, null)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Unlink className="size-3" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          title={isBound ? `已绑定：${summary}（点击修改）` : '绑定数据源（数据集/点位/设备）'}
                          onClick={() => setBindingTarget(prop)}
                          className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] transition ${
                            isBound
                              ? 'bg-emerald-600/20 font-medium text-emerald-400 ring-1 ring-emerald-500/40 hover:bg-emerald-600/30'
                              : 'border border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                          }`}
                        >
                          <Link2 className="size-3" />
                          <span>{isBound ? '已绑定' : '绑定'}</span>
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {isBound ? (
                    <div className="truncate rounded bg-emerald-950/40 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                      {summary}
                    </div>
                  ) : null}

                  {/* 静态默认值 / 实例覆盖值编辑器 */}
                  <div className="pt-0.5">
                    {prop.type === 'boolean' ? (
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(prop.value)}
                          onChange={(e) => updatePropValue(prop, e.target.checked)}
                          className="accent-sky-500"
                        />
                        <span>{Boolean(prop.value) ? 'true' : 'false'}</span>
                      </label>
                    ) : prop.type === 'color' ? (
                      <div className="flex items-center gap-1.5">
                        <GradientColorPicker
                          value={typeof prop.value === 'string' ? prop.value : '#38bdf8'}
                          fallback="#38bdf8"
                          onChange={(next) => updatePropValue(prop, next)}
                          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
                        />
                        <input
                          value={String(prop.value ?? '')}
                          onChange={(e) => updatePropValue(prop, e.target.value)}
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-100"
                        />
                      </div>
                    ) : prop.type === 'enum' && prop.enumOptions && prop.enumOptions.length > 0 ? (
                      <select
                        value={String(prop.value ?? '')}
                        onChange={(e) => updatePropValue(prop, e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                      >
                        {prop.enumOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : prop.type === 'number' ||
                      prop.type === 'int' ||
                      prop.type === 'percentage' ||
                      prop.type === 'opacity' ||
                      prop.type === 'angle' ? (
                      <NumberInput
                        step={prop.type === 'opacity' ? 0.05 : prop.type === 'int' ? 1 : 'any'}
                        value={Number(prop.value ?? 0)}
                        onChange={(e) => updatePropValue(prop, Number(e.target.value))}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                      />
                    ) : (
                      <input
                        value={String(prop.value ?? '')}
                        onChange={(e) => updatePropValue(prop, e.target.value)}
                        placeholder={prop.description || '输入默认值…'}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                      />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ))}

      {bindingTarget ? (
        <DataSourceBindingDialog
          key={`asset-bind-${bindingTarget.key}`}
          open
          title={bindingTarget.label || bindingTarget.key}
          targetProperty={`a:${bindingTarget.key}`}
          valueType={bindingTarget.type}
          initialBinding={getSlotForProp(bindingTarget.key)}
          onClose={() => setBindingTarget(null)}
          onConfirm={(slot) => {
            saveBindingForProp(bindingTarget.key, slot)
            setBindingTarget(null)
          }}
        />
      ) : null}
    </div>
  )
}
