import type { Canvas2DEventAction } from '@twin-studio/schema'
import { Code2, Plus, Trash2 } from 'lucide-react'
import { type KeyboardEvent, type ReactNode } from 'react'

export const INPUT_CLS =
  'w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500'

const TARGET_RELATIONS: Array<{ value: string; label: string }> = [
  { value: 'self', label: '自己' },
  { value: 'children', label: '孩子' },
  { value: 'siblings', label: '兄弟' },
  { value: 'descendant', label: '子孙' },
  { value: 'parent', label: '父亲' },
  { value: 'host', label: '吸附' },
  { value: 'attaches', label: '附着' },
]

const STRETCH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'fill', label: '填充' },
  { value: 'uniform', label: '等比' },
  { value: 'centerUniform', label: '中心等比' },
  { value: 'center', label: '中心' },
]

export function getParamStr(act: Canvas2DEventAction, key: string, fallback = ''): string {
  const v = act.params?.[key]
  return typeof v === 'string' ? v : fallback
}

export function getParamNum(act: Canvas2DEventAction, key: string, fallback: number): number {
  const v = act.params?.[key]
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

export function getParamBool(act: Canvas2DEventAction, key: string, fallback = false): boolean {
  const v = act.params?.[key]
  return typeof v === 'boolean' ? v : fallback
}

export function getParamStrArray(act: Canvas2DEventAction, key: string, fallback: string[] = []): string[] {
  const v = act.params?.[key]
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : fallback
}

export interface KeyValuePair {
  key: string
  value: string
  isScript?: boolean
}

export function getParamPairs(act: Canvas2DEventAction, key: string): KeyValuePair[] {
  const raw = act.params?.[key]
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      key: typeof item.key === 'string' ? item.key : '',
      value: typeof item.value === 'string' ? item.value : '',
      isScript: Boolean(item.isScript),
    }))
}

/** 带行号、Tab 缩进、函数签名提示的深色代码编辑器 */
export function InlineCodeEditor({
  value,
  onChange,
  headerLabel,
  placeholder,
  rows = 10,
}: {
  value: string
  onChange: (next: string) => void
  headerLabel?: string
  placeholder?: string
  rows?: number
}) {
  const lineCount = Math.max(rows, value.split('\n').length)

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = e.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = `${value.slice(0, start)}  ${value.slice(end)}`
      onChange(next)
      requestAnimationFrame(() => {
        el.selectionStart = start + 2
        el.selectionEnd = start + 2
      })
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1.5 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5 font-mono text-sky-300">
          <Code2 className="size-3.5" />
          <span>{headerLabel || 'JavaScript 代码编辑器'}</span>
        </span>
        <span className="text-[10px] text-slate-500">Tab 缩进 · 实时生效</span>
      </div>
      <div className="flex max-h-[260px] overflow-auto font-mono text-xs leading-5">
        <div
          aria-hidden
          className="select-none border-r border-slate-800/80 bg-slate-900/50 px-2.5 py-2 text-right text-[11px] text-slate-600"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          rows={rows}
          value={value}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-[120px] w-full flex-1 resize-none bg-transparent p-2 font-mono text-xs leading-5 text-emerald-200 outline-none placeholder:text-slate-600"
        />
      </div>
    </div>
  )
}

/** CDP 二次确认配置块（dbCheck + 弹窗标题 + 提示信息） */
export function DbCheckFields({
  action,
  onUpdate,
  extraRight,
}: {
  action: Canvas2DEventAction
  onUpdate: (patch: Partial<Canvas2DEventAction>) => void
  extraRight?: ReactNode
}) {
  const checked = Boolean(action.dbCheck)
  return (
    <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onUpdate({ dbCheck: e.target.checked })}
            className="size-3.5 accent-sky-500"
          />
          <span>二次确认</span>
          <span className="text-[10px] text-slate-500">执行前弹出确认框</span>
        </label>
        {extraRight}
      </div>
      {checked ? (
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>弹窗标题</span>
            <input
              value={action.dbCheckTitle ?? ''}
              onChange={(e) => onUpdate({ dbCheckTitle: e.target.value })}
              placeholder="例如：操作确认"
              className={INPUT_CLS}
            />
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>提示信息</span>
            <input
              value={action.dbCheckMessage ?? ''}
              onChange={(e) => onUpdate({ dbCheckMessage: e.target.value })}
              placeholder="例如：确定执行该操作吗？"
              className={INPUT_CLS}
            />
          </label>
        </div>
      ) : null}
    </div>
  )
}

export function RadioRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (next: string) => void
}) {
  return (
    <div className="space-y-1">
      {label ? <div className="text-[11px] text-slate-400">{label}</div> : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`rounded border px-2.5 py-1 text-[11px] transition ${
                active
                  ? 'border-sky-500 bg-sky-500/20 font-medium text-sky-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function TargetRelationPicker({
  value,
  onChange,
}: {
  value: string[]
  onChange: (next: string[]) => void
}) {
  const active = value.length > 0 ? value : ['self']
  const toggle = (key: string) => {
    const exists = active.includes(key)
    const next = exists ? active.filter((k) => k !== key) : [...active, key]
    onChange(next.length > 0 ? next : ['self'])
  }

  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-400">目标关系（多选）</div>
      <div className="flex flex-wrap gap-1.5">
        {TARGET_RELATIONS.map((rel) => {
          const selected = active.includes(rel.value)
          return (
            <button
              key={rel.value}
              type="button"
              onClick={() => toggle(rel.value)}
              className={`rounded border px-2 py-1 text-[11px] transition ${
                selected
                  ? 'border-sky-500 bg-sky-500/20 font-medium text-sky-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {rel.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** CDP scriptTogglable 字段（常量输入 / fx 脚本表达式双模式） */
export function ScriptableInput({
  label,
  value,
  isScript,
  placeholder,
  type = 'text',
  onValueChange,
  onToggleScript,
}: {
  label: string
  value: string
  isScript: boolean
  placeholder?: string
  type?: 'text' | 'number'
  onValueChange: (next: string) => void
  onToggleScript: (next: boolean) => void
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{label}</span>
        <button
          type="button"
          title="切换为表达式脚本 (fx)"
          onClick={() => onToggleScript(!isScript)}
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
            isScript
              ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-300'
              : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          fx
        </button>
      </div>
      <input
        type={isScript ? 'text' : type}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={isScript ? '{{ data.a("value") }}' : placeholder}
        className={`${INPUT_CLS} ${isScript ? 'font-mono text-emerald-200' : ''}`}
      />
    </div>
  )
}

/** CDP 弹窗背景 / 标题背景 1:1 控件（颜色 | 图标 + 颜色选择 / 图标与拉伸） */
export function BackgroundStyleBlock({
  title,
  bgType,
  color,
  image,
  stretch,
  iconAssets,
  onChangeType,
  onChangeColor,
  onChangeImage,
  onChangeStretch,
}: {
  title: string
  bgType: string
  color: string
  image: string
  stretch: string
  iconAssets: Array<{ id: string; name: string }>
  onChangeType: (next: string) => void
  onChangeColor: (next: string) => void
  onChangeImage: (next: string) => void
  onChangeStretch: (next: string) => void
}) {
  return (
    <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
      <RadioRow
        label={title}
        value={bgType}
        options={[
          { value: 'color', label: '颜色' },
          { value: 'symbol', label: '图标' },
        ]}
        onChange={onChangeType}
      />
      {bgType === 'symbol' ? (
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>图标</span>
            <div className="flex gap-1.5">
              <input
                value={image}
                onChange={(e) => onChangeImage(e.target.value)}
                placeholder="输入图标地址或从右侧选择"
                className={INPUT_CLS}
              />
              {iconAssets.length > 0 ? (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) onChangeImage(e.target.value)
                  }}
                  className="w-24 shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-300 outline-none focus:border-sky-500"
                >
                  <option value="">图标库</option>
                  {iconAssets.map((ic) => (
                    <option key={ic.id} value={`asset:${ic.id}`}>
                      {ic.name}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>拉伸</span>
            <select value={stretch} onChange={(e) => onChangeStretch(e.target.value)} className={INPUT_CLS}>
              {STRETCH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">颜色</span>
          <input
            type="color"
            value={color.startsWith('#') && color.length === 7 ? color : '#0f172a'}
            onChange={(e) => onChangeColor(e.target.value)}
            className="h-7 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
          />
          <input
            value={color}
            onChange={(e) => onChangeColor(e.target.value)}
            placeholder="例如：#0f172a 或 rgba(15,23,42,0.9)"
            className={INPUT_CLS}
          />
        </div>
      )}
    </div>
  )
}

export function KeyValueListEditor({
  label,
  pairs,
  keyPlaceholder = '参数名',
  valuePlaceholder = '参数值',
  allowScript = false,
  onChange,
}: {
  label: string
  pairs: KeyValuePair[]
  keyPlaceholder?: string
  valuePlaceholder?: string
  allowScript?: boolean
  onChange: (next: KeyValuePair[]) => void
}) {
  return (
    <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-400">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...pairs, { key: '', value: '', isScript: false }])}
          className="flex items-center gap-1 rounded border border-sky-500/50 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/20"
        >
          <Plus className="size-3" /> 添加项
        </button>
      </div>
      {pairs.length === 0 ? (
        <div className="text-[11px] text-slate-500">暂无参数映射</div>
      ) : (
        <div className="space-y-1.5">
          {pairs.map((pair, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                value={pair.key}
                onChange={(e) =>
                  onChange(pairs.map((p, i) => (i === idx ? { ...p, key: e.target.value } : p)))
                }
                placeholder={keyPlaceholder}
                className="w-36 shrink-0 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
              <input
                value={pair.value}
                onChange={(e) =>
                  onChange(pairs.map((p, i) => (i === idx ? { ...p, value: e.target.value } : p)))
                }
                placeholder={pair.isScript ? '{{ 表达式 }}' : valuePlaceholder}
                className={`min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs outline-none focus:border-sky-500 ${
                  pair.isScript ? 'font-mono text-emerald-200' : 'text-slate-100'
                }`}
              />
              {allowScript ? (
                <button
                  type="button"
                  title="切换为表达式脚本"
                  onClick={() =>
                    onChange(pairs.map((p, i) => (i === idx ? { ...p, isScript: !p.isScript } : p)))
                  }
                  className={`rounded border px-1.5 py-1 font-mono text-[10px] ${
                    pair.isScript
                      ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  fx
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onChange(pairs.filter((_, i) => i !== idx))}
                className="rounded p-1 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
