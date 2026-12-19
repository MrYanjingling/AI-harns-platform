import { Code2 } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'

export const COMPONENT_EVENT_FUNCTION_KEYS = new Set<string>([
  'handleEvent',
  'areaSelectEventHandler',
  'vBoxEventHandler',
  'hBoxEventHandler',
  'collapseEventHandler',
  'tabBoxEventHandler',
  'flowBoxEventHandler',
  'rotatePanelEventHandler',
  'menuEventHandler',
  'calendarEventHandler',
  'timelineEventHandler',
  'carouselEventHandler',
  'transferEventHandler',
  'buttonEventCode',
  'inputHandleEventCode',
  'searchHandleEventCode',
  'toggleClickCode',
])

export const SELECTABLE_FUNCTION_KEYS = new Set<string>(['isSelectable'])

export function isComponentEventFunctionKey(key: string): boolean {
  return COMPONENT_EVENT_FUNCTION_KEYS.has(key)
}

export function isSelectableFunctionKey(key: string): boolean {
  return SELECTABLE_FUNCTION_KEYS.has(key)
}

type FunctionFieldProps = {
  label?: string
  value: string
  locale?: string
  sampleCode?: string
  onChange: (value: string) => void
}

function FunctionField({
  label,
  value,
  locale = 'zh-CN',
  functionArgs,
  defaultLabel,
  defaultSample,
  sampleCode,
  onChange,
}: FunctionFieldProps & {
  functionArgs: string
  defaultLabel: string
  defaultSample: string
}) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const hasValue = value.trim().length > 0
  const resolvedLabel = label || defaultLabel

  return (
    <div className="space-y-1">
      <span
        className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300"
        title={resolvedLabel}
      >
        {resolvedLabel}
      </span>
      <div className="flex items-center justify-between gap-2">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${
              hasValue
                ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
            }`}
          >
            <Code2 className="size-3" />
            {hasValue
              ? en
                ? 'Edit Function'
                : '编辑函数'
              : en
                ? 'Set Function'
                : '配置函数'}
          </button>
          {hasValue ? (
            <button
              type="button"
              title={en ? 'Clear' : '清空'}
              onClick={() => onChange('')}
              className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
      <CodeEditorModal
        open={open}
        title={resolvedLabel}
        mode="function"
        functionArgs={functionArgs}
        value={value}
        sampleCode={sampleCode || defaultSample}
        onClose={() => setOpen(false)}
        onSave={(next) => {
          onChange(next)
          setOpen(false)
        }}
      />
    </div>
  )
}

export function ComponentEventFunctionField(props: FunctionFieldProps) {
  const en = (props.locale || 'zh-CN') === 'en-US'
  return (
    <FunctionField
      {...props}
      functionArgs="event, data, view"
      defaultLabel={en ? 'Component Event' : '组件事件'}
      defaultSample={`  console.log('${en ? 'Component Event' : '组件事件'}:', event, data, view);`}
    />
  )
}

export function SelectableFunctionField(props: FunctionFieldProps) {
  const en = (props.locale || 'zh-CN') === 'en-US'
  return (
    <FunctionField
      {...props}
      functionArgs="info, data, view"
      defaultLabel={en ? 'Optional Function' : '可选中函数'}
      defaultSample={`  // ${en ? 'Return false to make the item unselectable' : '返回 false 表示不可选中'}\n  console.log('${en ? 'Selectable Function' : '可选中函数'}:', info, data, view);\n  return true;`}
    />
  )
}
