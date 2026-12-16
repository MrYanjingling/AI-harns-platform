import type { CustomProperty, CustomPropertyType } from '@twin-studio/schema'
import { Check, Link2, Plus, Search, Trash2, X, Zap } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

const PROP_TYPE_OPTIONS: Array<{ value: CustomPropertyType; label: string }> = [
  { value: 'string', label: '字符串' },
  { value: 'number', label: '数字' },
  { value: 'int', label: '整数' },
  { value: 'boolean', label: '布尔' },
  { value: 'color', label: '颜色' },
  { value: 'percentage', label: '百分比' },
  { value: 'opacity', label: '透明度' },
  { value: 'angle', label: '角度 (°)' },
  { value: 'enum', label: '枚举' },
  { value: 'stringArray', label: '字符串数组' },
  { value: 'object', label: '对象 (JSON)' },
]

const ACCESS_TYPE_OPTIONS: Array<{ value: 'input' | 'output' | 'inout'; label: string }> = [
  { value: 'inout', label: '读写' },
  { value: 'input', label: '输入' },
  { value: 'output', label: '输出' },
]

function defaultValueForPropType(type: CustomPropertyType): string | number | boolean {
  if (type === 'boolean') return false
  if (type === 'number' || type === 'int' || type === 'angle') return 0
  if (type === 'percentage') return 50
  if (type === 'opacity') return 1
  if (type === 'color') return '#38bdf8'
  if (type === 'stringArray') return '[]'
  if (type === 'object') return '{}'
  return ''
}

function formatPropDefaultValue(prop: CustomProperty): string {
  const val = prop.value
  if (val === undefined || val === null || val === '') return '—'
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val)
    } catch {
      return String(val)
    }
  }
  return String(val)
}

export interface PropertyBindingResult {
  /** 绑定的第一个主属性键（不含 attr@ 前缀），空字符串表示解除绑定 */
  primaryAttr: string
  /** 绑定的全部属性键列表（对应 v1, v2, ...） */
  boundAttrs: string[]
  /** 绑定表达式/函数体（如 return v1;） */
  expression: string
}

interface PropertyBindingDialogProps {
  open: boolean
  title: string
  targetProperty: string
  valueType: CustomProperty['type']
  defaultValue?: string | number | boolean
  availableProps: CustomProperty[]
  initialAttrs: string[]
  initialExpression?: string
  onCreateProp?: (prop: CustomProperty) => void
  onClose: () => void
  onConfirm: (result: PropertyBindingResult) => void
}

export function PropertyBindingDialog({
  open,
  title,
  targetProperty,
  valueType,
  defaultValue,
  availableProps,
  initialAttrs,
  initialExpression,
  onCreateProp,
  onClose,
  onConfirm,
}: PropertyBindingDialogProps) {
  const [search, setSearch] = useState('')
  const [selectedAttrs, setSelectedAttrs] = useState<string[]>(() => initialAttrs.filter(Boolean))
  const [code, setCode] = useState<string>(() => {
    if (initialExpression && initialExpression.trim()) return initialExpression
    return initialAttrs.length > 0 ? 'return v1;' : ''
  })
  const [propDraft, setPropDraft] = useState<CustomProperty | null>(null)
  const [propModalError, setPropModalError] = useState<string | null>(null)

  if (!open || typeof document === 'undefined') return null

  const q = search.trim().toLowerCase()
  const filteredProps = availableProps.filter(
    (p) => !q || p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q),
  )

  const toggleAttr = (key: string) => {
    setSelectedAttrs((prev) => {
      const exists = prev.includes(key)
      const next = exists ? prev.filter((k) => k !== key) : [...prev, key]
      // 如果代码框为空或是默认 return v1;，自动同步
      setCode((prevCode) => {
        const trimmed = prevCode.trim()
        if (next.length === 0 && (trimmed === 'return v1;' || trimmed === '')) return ''
        if (next.length > 0 && trimmed === '') return 'return v1;'
        return prevCode
      })
      return next
    })
  }

  const handleQuickBind = () => {
    // 快速绑定：自动在场景属性中创建同名属性并选中绑定 return v1;
    const baseKey = targetProperty.replace(/[^a-zA-Z0-9_]/g, '_')
    const existing = availableProps.find((p) => p.key === baseKey)
    let keyToUse = baseKey
    if (!existing && onCreateProp) {
      const parsedVal =
        valueType === 'number'
          ? Number(defaultValue ?? 0) || 0
          : valueType === 'boolean'
            ? Boolean(defaultValue)
            : String(defaultValue ?? '')
      onCreateProp({
        key: keyToUse,
        label: title,
        type: valueType,
        value: parsedVal,
        accessType: 'inout',
        group: '属性',
        bindable: true,
      })
    } else if (existing) {
      keyToUse = existing.key
    }
    setSelectedAttrs((prev) => (prev.includes(keyToUse) ? prev : [keyToUse, ...prev]))
    setCode('return v1;')
  }

  const handleClearBind = () => {
    setSelectedAttrs([])
    setCode('')
  }

  const openAddPropModal = () => {
    setPropModalError(null)
    setPropDraft({
      key: '',
      label: '',
      type: valueType,
      value: defaultValue !== undefined ? defaultValue : defaultValueForPropType(valueType),
      accessType: 'inout',
      group: '',
      description: '',
      bindable: true,
      enumOptions: valueType === 'enum' ? ['正常', '预警', '告警'] : undefined,
    })
  }

  const handleCreateCustomProp = () => {
    if (!propDraft) return
    const key = propDraft.key.trim()
    if (!key) {
      setPropModalError('请填写属性名 (attr)')
      return
    }
    if (availableProps.some((p) => p.key === key)) {
      setPropModalError(`属性名「${key}」已存在，请更换`)
      return
    }
    const created: CustomProperty = {
      ...propDraft,
      key,
      label: propDraft.label.trim() || key,
      group: propDraft.group?.trim() || undefined,
      description: propDraft.description?.trim() || undefined,
      bindable: true,
    }
    onCreateProp?.(created)
    setSelectedAttrs((prev) => (prev.includes(key) ? prev : [...prev, key]))
    if (!code.trim()) setCode('return v1;')
    setPropDraft(null)
    setPropModalError(null)
  }

  const handleConfirm = () => {
    onConfirm({
      primaryAttr: selectedAttrs[0] ?? '',
      boundAttrs: selectedAttrs,
      expression: code.trim(),
    })
  }

  const resolvePropMeta = (key: string) => availableProps.find((p) => p.key === key)

  return createPortal(
    <>
      <div className="designer-shell fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
        <div className="flex h-[600px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
          {/* 顶部标题栏 */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Link2 className="size-4 text-sky-400" />
              <span className="text-sm font-medium text-slate-100">数据绑定 - {title}</span>
              <code className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                {targetProperty}
              </code>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* 主体左右分栏（左：场景自定义属性表，右：变量映射 + 函数编辑器） */}
          <div className="flex min-h-0 flex-1 gap-3 p-3.5">
            {/* 左栏：场景里面定义的属性 */}
            <div className="flex w-[430px] shrink-0 flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
              <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
                <span className="text-[11px] font-medium text-sky-400">自定义属性（场景属性）</span>
                <span className="text-[10px] text-slate-500">{availableProps.length} 项</span>
              </div>

              <div className="flex items-center gap-1.5 border-b border-slate-800 p-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="输入名称或属性键搜索…"
                    className="w-full rounded border border-slate-700 bg-slate-900 py-1 pr-2 pl-7 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                {onCreateProp ? (
                  <button
                    type="button"
                    title="新增场景自定义属性"
                    onClick={openAddPropModal}
                    className="flex shrink-0 items-center gap-0.5 rounded bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
                  >
                    <Plus className="size-3.5" />
                  </button>
                ) : null}
              </div>

              {/* 左侧属性表格 */}
              <div className="grid grid-cols-[24px_1fr_80px_54px_82px] border-b border-slate-800 bg-slate-900/70 px-2 py-1.5 text-[10px] font-medium text-slate-400">
                <span />
                <span>名称</span>
                <span>属性</span>
                <span>类型</span>
                <span>默认值</span>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
                {filteredProps.length === 0 ? (
                  <div className="px-3 py-8 text-center text-[11px] text-slate-500">
                    {availableProps.length === 0
                      ? '场景中暂无自定义属性，可点击上方「+」新建或点击右侧「快速绑定」自动创建。'
                      : '没有匹配的场景属性。'}
                  </div>
                ) : (
                  filteredProps.map((prop) => {
                    const checked = selectedAttrs.includes(prop.key)
                    const formattedDefault = formatPropDefaultValue(prop)
                    return (
                      <button
                        key={prop.key}
                        type="button"
                        onClick={() => toggleAttr(prop.key)}
                        className={`grid w-full grid-cols-[24px_1fr_80px_54px_82px] items-center px-2 py-1.5 text-left text-[11px] transition ${
                          checked ? 'bg-sky-500/15 text-sky-200' : 'text-slate-300 hover:bg-slate-800/50'
                        }`}
                      >
                        <span
                          className={`flex size-4 items-center justify-center rounded border ${
                            checked
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-600 bg-slate-900'
                          }`}
                        >
                          {checked ? <Check className="size-3" /> : null}
                        </span>
                        <span className="truncate pr-1 font-medium" title={prop.label}>
                          {prop.label}
                        </span>
                        <span className="truncate pr-1 font-mono text-[10px] text-sky-300" title={prop.key}>
                          {prop.key}
                        </span>
                        <span className="truncate pr-1 text-[10px] text-slate-400">{prop.type}</span>
                        <span
                          className="flex items-center gap-1 truncate font-mono text-[10px] text-slate-300"
                          title={formattedDefault}
                        >
                          {prop.type === 'color' && typeof prop.value === 'string' && prop.value ? (
                            <span
                              className="inline-block size-2.5 shrink-0 rounded-xs border border-slate-600"
                              style={{ backgroundColor: prop.value }}
                            />
                          ) : null}
                          <span className={formattedDefault === '—' ? 'truncate text-slate-500' : 'truncate'}>
                            {formattedDefault}
                          </span>
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>

          {/* 右栏：快速绑定 / 已选变量表 / 代码编辑区 */}
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickBind}
                className="flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
              >
                <Zap className="size-3.5" />
                快速绑定
              </button>
              <button
                type="button"
                onClick={handleClearBind}
                className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                清除绑定
              </button>
              <span className="ml-auto text-[10px] text-slate-500">
                在左侧勾选属性即可作为变量 v1, v2… 引用
              </span>
            </div>

            {/* 已选变量表 */}
            <div className="overflow-hidden rounded border border-slate-800 bg-slate-900/60">
              <div className="grid grid-cols-[52px_1fr_1fr_40px] border-b border-slate-800 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-400">
                <span>变量</span>
                <span>名称</span>
                <span>绑定属性</span>
                <span className="text-center">移除</span>
              </div>
              <div className="max-h-28 overflow-y-auto divide-y divide-slate-800/60">
                {selectedAttrs.length === 0 ? (
                  <div className="px-2 py-3 text-center text-[10px] text-slate-500">
                    尚未选择变量（请从左侧勾选场景属性，或点击「快速绑定」）
                  </div>
                ) : (
                  selectedAttrs.map((attrKey, idx) => {
                    const meta = resolvePropMeta(attrKey)
                    return (
                      <div
                        key={attrKey}
                        className="grid grid-cols-[52px_1fr_1fr_40px] items-center px-2 py-1 text-[11px]"
                      >
                        <span className="font-mono font-semibold text-emerald-400">v{idx + 1}</span>
                        <span className="truncate pr-1 text-slate-200">{meta?.label ?? attrKey}</span>
                        <span className="truncate pr-1 font-mono text-[10px] text-sky-300">attr@{attrKey}</span>
                        <button
                          type="button"
                          onClick={() => toggleAttr(attrKey)}
                          className="mx-auto rounded p-0.5 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* 函数代码编辑器（对标 CDP function(data, view) { ... }） */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-slate-800 bg-slate-950">
              <div className="border-b border-slate-800/80 bg-slate-900/70 px-3 py-1.5 font-mono text-[11px] text-sky-300">
                {'function(data, view) {'}
              </div>
              {selectedAttrs.length > 0 ? (
                <div className="border-b border-slate-800/60 bg-slate-950/90 px-3 py-1 font-mono text-[10px] text-slate-500">
                  {selectedAttrs.map((k, i) => `const v${i + 1} = data.a('${k}');`).join('  ')}
                </div>
              ) : null}
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={'return v1;'}
                spellCheck={false}
                className="min-h-0 flex-1 resize-none bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100 outline-none"
              />
              <div className="border-t border-slate-800/80 bg-slate-900/70 px-3 py-1 font-mono text-[11px] text-sky-300">
                {'}'}
              </div>
            </div>
          </div>
        </div>

        {/* 底部确认栏 */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 px-3.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
          >
            确定
          </button>
        </div>
      </div>
    </div>

      {/* 新增场景自定义属性弹框（与场景面板「新增属性」弹框一致） */}
      {propDraft && onCreateProp ? (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => {
            setPropDraft(null)
            setPropModalError(null)
          }}
        >
          <div
            className="flex w-full max-w-[460px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
              <span className="text-sm font-medium text-slate-100">新增属性</span>
              <button
                type="button"
                onClick={() => {
                  setPropDraft(null)
                  setPropModalError(null)
                }}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">属性名 (attr) *</span>
                  <input
                    autoFocus
                    value={propDraft.key}
                    onChange={(e) => {
                      setPropDraft({ ...propDraft, key: e.target.value })
                      if (propModalError) setPropModalError(null)
                    }}
                    placeholder="如：running / temp"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">显示名</span>
                  <input
                    value={propDraft.label}
                    onChange={(e) => setPropDraft({ ...propDraft, label: e.target.value })}
                    placeholder="如：运行状态"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">值类型</span>
                  <select
                    value={propDraft.type}
                    onChange={(e) => {
                      const nextType = e.target.value as CustomPropertyType
                      setPropDraft({
                        ...propDraft,
                        type: nextType,
                        value: defaultValueForPropType(nextType),
                        enumOptions:
                          nextType === 'enum' && !propDraft.enumOptions?.length
                            ? ['正常', '预警', '告警']
                            : propDraft.enumOptions,
                      })
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                  >
                    {PROP_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">访问类型</span>
                  <select
                    value={propDraft.accessType ?? 'inout'}
                    onChange={(e) =>
                      setPropDraft({
                        ...propDraft,
                        accessType: e.target.value as 'input' | 'output' | 'inout',
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                  >
                    {ACCESS_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400">默认值</span>
                {propDraft.type === 'boolean' ? (
                  <label className="flex items-center gap-2 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(propDraft.value)}
                      onChange={(e) => setPropDraft({ ...propDraft, value: e.target.checked })}
                      className="accent-sky-500"
                    />
                    <span>{propDraft.value ? 'true（开启）' : 'false（关闭）'}</span>
                  </label>
                ) : propDraft.type === 'color' ? (
                  <div className="flex items-center gap-2 rounded border border-slate-700 bg-slate-950 px-2.5 py-1">
                    <input
                      type="color"
                      value={
                        typeof propDraft.value === 'string' && propDraft.value.startsWith('#')
                          ? propDraft.value
                          : '#38bdf8'
                      }
                      onChange={(e) => setPropDraft({ ...propDraft, value: e.target.value })}
                      className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <span className="font-mono text-slate-300">{String(propDraft.value)}</span>
                  </div>
                ) : propDraft.type === 'enum' ? (
                  <select
                    value={String(propDraft.value)}
                    onChange={(e) => setPropDraft({ ...propDraft, value: e.target.value })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                  >
                    {(propDraft.enumOptions ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : propDraft.type === 'number' ||
                  propDraft.type === 'int' ||
                  propDraft.type === 'percentage' ||
                  propDraft.type === 'opacity' ||
                  propDraft.type === 'angle' ? (
                  <input
                    type="number"
                    step={propDraft.type === 'opacity' ? 0.05 : propDraft.type === 'int' ? 1 : 0.1}
                    value={Number(propDraft.value) || 0}
                    onChange={(e) => setPropDraft({ ...propDraft, value: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                ) : (
                  <input
                    value={String(propDraft.value)}
                    onChange={(e) => setPropDraft({ ...propDraft, value: e.target.value })}
                    placeholder="输入默认值"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                )}
              </div>

              {propDraft.type === 'enum' ? (
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">枚举项（逗号分隔）</span>
                  <input
                    value={(propDraft.enumOptions ?? []).join(', ')}
                    onChange={(e) => {
                      const opts = e.target.value
                        .split(/[,，]/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                      setPropDraft({ ...propDraft, enumOptions: opts })
                    }}
                    placeholder="正常, 预警, 告警"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </label>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">分组</span>
                  <input
                    value={propDraft.group ?? ''}
                    onChange={(e) => setPropDraft({ ...propDraft, group: e.target.value })}
                    placeholder="可选分组，如：基础"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">描述</span>
                  <input
                    value={propDraft.description ?? ''}
                    onChange={(e) => setPropDraft({ ...propDraft, description: e.target.value })}
                    placeholder="属性用途说明"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </label>
              </div>

              {propModalError ? (
                <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
                  {propModalError}
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-2.5">
              <button
                type="button"
                onClick={() => {
                  setPropDraft(null)
                  setPropModalError(null)
                }}
                className="rounded border border-slate-700 px-3.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCreateCustomProp}
                className="rounded bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  )
}
