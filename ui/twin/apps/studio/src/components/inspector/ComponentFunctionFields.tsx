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

export const SELECTABLE_FUNCTION_KEYS = new Set<string>([
  'isSelectable',
  'dateSelectableFunc',
  'monthSelectableFunc',
  'yearSelectableFunc',
  'weekSelectableFunc',
  'quarterSelectableFunc',
  'halfYearSelectableFunc',
])

export function isComponentEventFunctionKey(key: string): boolean {
  return COMPONENT_EVENT_FUNCTION_KEYS.has(key)
}

export function isSelectableFunctionKey(key: string): boolean {
  return SELECTABLE_FUNCTION_KEYS.has(key)
}

export type InspectorFunctionFieldProps = {
  label?: string
  value: string
  locale?: string
  sampleCode?: string
  onChange: (value: string) => void
}

export type FunctionFieldProps = InspectorFunctionFieldProps & {
  functionArgs: string
  defaultLabel?: string
  defaultSample?: string
}

export function FunctionField({
  label,
  value,
  locale = 'zh-CN',
  functionArgs,
  defaultLabel,
  defaultSample,
  sampleCode,
  onChange,
}: FunctionFieldProps) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const hasValue = value.trim().length > 0
  const resolvedLabel = label || defaultLabel || (en ? 'Function' : '函数')

  return (
    <div className="flex items-center justify-between gap-2">
      <span
        className="min-w-0 flex-1 break-words text-[10px] leading-tight text-slate-300"
        title={resolvedLabel}
      >
        {resolvedLabel}
      </span>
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

type SemanticFunctionFieldDefaults = {
  labelZh: string
  labelEn: string
  args: string
  sampleZh: string
  sampleEn: string
}

function semanticFunctionField(
  props: InspectorFunctionFieldProps,
  defaults: SemanticFunctionFieldDefaults,
) {
  const en = (props.locale || 'zh-CN') === 'en-US'
  return (
    <FunctionField
      {...props}
      functionArgs={defaults.args}
      defaultLabel={en ? defaults.labelEn : defaults.labelZh}
      defaultSample={en ? defaults.sampleEn : defaults.sampleZh}
    />
  )
}

export function ComponentEventFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '组件事件',
    labelEn: 'Component Event',
    args: 'event, data, view, rt',
    sampleZh: "  // 组件事件触发时执行\n  console.log('组件事件:', event, data, view, rt);",
    sampleEn: "  // Runs when the component event fires\n  console.log('Component Event:', event, data, view, rt);",
  })
}

export function SelectableFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '可选中函数',
    labelEn: 'Selectable Function',
    args: 'info, data, view',
    sampleZh: "  // 返回 false 表示不可选中\n  return true;",
    sampleEn: '  // Return false to make the item unselectable\n  return true;',
  })
}

export function FormatterFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '格式化函数',
    labelEn: 'Formatter Function',
    args: 'info, data, view',
    sampleZh: "  // 返回格式化后的显示文本\n  return info?.label ?? '';",
    sampleEn: "  // Return the formatted display text\n  return info?.label ?? '';",
  })
}

export function TooltipFormatterFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '提示格式化函数',
    labelEn: 'Tooltip Formatter Function',
    args: 'info, data, view',
    sampleZh: "  // 返回提示文本\n  return info?.label ?? '';",
    sampleEn: "  // Return the tooltip text\n  return info?.label ?? '';",
  })
}

export function TooltipSizeFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '提示大小函数',
    labelEn: 'Tooltip Size Function',
    args: 'info, data, view',
    sampleZh: "  // 返回提示框尺寸\n  return { width: 120, height: 32 };",
    sampleEn: "  // Return the tooltip size\n  return { width: 120, height: 32 };",
  })
}

export function TooltipAttrFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '提示数据函数',
    labelEn: 'Tooltip Data Function',
    args: 'info, data, view',
    sampleZh: "  // 返回提示框样式\n  return { background: '#0f172a', color: '#e2e8f0' };",
    sampleEn: "  // Return the tooltip style\n  return { background: '#0f172a', color: '#e2e8f0' };",
  })
}

export function VisibleFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '可见函数',
    labelEn: 'Visible Function',
    args: 'info, data, view',
    sampleZh: '  // 返回 true 表示可见\n  return true;',
    sampleEn: '  // Return true to show the item\n  return true;',
  })
}

export function DisabledFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '禁用函数',
    labelEn: 'Disabled Function',
    args: 'info, data, view',
    sampleZh: '  // 返回 true 表示禁用\n  return false;',
    sampleEn: '  // Return true to disable the item\n  return false;',
  })
}

export function EditableFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '可编辑函数',
    labelEn: 'Editable Function',
    args: 'info, data, view',
    sampleZh: '  // 返回 true 表示可编辑\n  return true;',
    sampleEn: '  // Return true to make the item editable\n  return true;',
  })
}

export function DraggableFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '可拖拽函数',
    labelEn: 'Draggable Function',
    args: 'info, data, view',
    sampleZh: '  // 返回 true 表示可拖拽\n  return true;',
    sampleEn: '  // Return true to make the item draggable\n  return true;',
  })
}

export function SortFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '排序函数',
    labelEn: 'Sort Function',
    args: 'data1, data2',
    sampleZh: '  // 返回负数、0 或正数决定排序顺序\n  return 0;',
    sampleEn: '  // Return a negative, zero, or positive number to sort\n  return 0;',
  })
}

export function RowHeightFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '行高函数',
    labelEn: 'Row Height Function',
    args: 'info, data, view',
    sampleZh: '  // 返回当前行的高度\n  return 32;',
    sampleEn: '  // Return the current row height\n  return 32;',
  })
}

export function BadgesFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '徽章函数',
    labelEn: 'Badges Function',
    args: 'info, data, view',
    sampleZh: '  // 返回当前项显示的徽章列表\n  return [];',
    sampleEn: '  // Return the badges shown for the item\n  return [];',
  })
}

export function IconFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '图标函数',
    labelEn: 'Icon Function',
    args: 'info, data, view',
    sampleZh: "  // 返回图标名称或图片地址\n  return info?.icon ?? '';",
    sampleEn: "  // Return an icon name or image URL\n  return info?.icon ?? '';",
  })
}

export function ColorFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '颜色函数',
    labelEn: 'Color Function',
    args: 'info, data, view',
    sampleZh: "  // 返回当前项的颜色\n  return '#63a4ff';",
    sampleEn: "  // Return the color for the item\n  return '#63a4ff';",
  })
}

export function ConfirmableFunctionField(props: InspectorFunctionFieldProps) {
  return semanticFunctionField(props, {
    labelZh: '可确认函数',
    labelEn: 'Confirmable Function',
    args: 'pane, info, data, view',
    sampleZh: '  // 返回 true 表示允许确认\n  return true;',
    sampleEn: '  // Return true to allow confirmation\n  return true;',
  })
}

export function CommonFunctionField({
  fieldKey,
  ...props
}: FunctionFieldProps & { fieldKey?: string }) {
  const key = fieldKey ?? ''
  if (isComponentEventFunctionKey(key)) return <ComponentEventFunctionField {...props} />
  if (isSelectableFunctionKey(key)) return <SelectableFunctionField {...props} />
  if (key === 'getFormatter') return <FormatterFunctionField {...props} />
  if (key === 'getToolTipFormatter') return <TooltipFormatterFunctionField {...props} />
  if (key === 'getToolTipSize') return <TooltipSizeFunctionField {...props} />
  if (key === 'getToolTipAttr') return <TooltipAttrFunctionField {...props} />
  if (key === 'isVisible') return <VisibleFunctionField {...props} />
  if (key === 'isDisabled') return <DisabledFunctionField {...props} />
  if (key === 'isEditable') return <EditableFunctionField {...props} />
  if (key === 'isDraggable') return <DraggableFunctionField {...props} />
  if (key === 'sortFunc') return <SortFunctionField {...props} />
  if (key === 'getRowHeight') return <RowHeightFunctionField {...props} />
  if (key === 'getBadges') return <BadgesFunctionField {...props} />
  if (key === 'getIcon') return <IconFunctionField {...props} />
  if (key === 'getColor') return <ColorFunctionField {...props} />
  if (key === 'confirmableFunc') return <ConfirmableFunctionField {...props} />
  return <FunctionField {...props} />
}
