import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { LIQUID_EASING_OPTIONS } from '@twin-studio/engine-2d'

type RecordValue = Record<string, any>

function labels(locale: string) {
  const en = locale === 'en-US'
  return {
    L: (zh: string, enText: string) => (en ? enText : zh),
    en,
  }
}

export function LoadingStyleTable({
  value,
  locale,
  onChange,
  title,
  defaultOpen = false,
}: {
  value: RecordValue
  locale: string
  onChange: (patch: RecordValue) => void
  title?: string
  defaultOpen?: boolean
}) {
  const { L } = labels(locale)
  const fields: FieldDef[] = [
    { kind: 'image', key: 'image', label: L('图片', 'Image'), showBuiltinIcon: true },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 64 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 64 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
  ]
  return (
    <CollapsibleInspectorGroup title={title ?? L('加载样式', 'Loading Style')} defaultOpen={defaultOpen}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

export function TransitionTable({
  value,
  locale,
  onChange,
  title,
  defaultOpen = false,
  easingKind = 'select',
}: {
  value: RecordValue
  locale: string
  onChange: (patch: RecordValue) => void
  title?: string
  defaultOpen?: boolean
  easingKind?: 'select' | 'text'
}) {
  const { L, en } = labels(locale)
  const easingLabel = L('缓动函数', 'Easing')
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
    { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
    easingKind === 'text'
      ? { kind: 'text', key: 'easing', label: easingLabel }
      : {
          kind: 'select',
          key: 'easing',
          label: easingLabel,
          fallback: '',
          options: LIQUID_EASING_OPTIONS.map((o) => ({ value: o.value, label: en ? o.en : o.zh })),
        },
  ]
  return (
    <CollapsibleInspectorGroup title={title ?? L('过渡动画', 'Transition Animation')} defaultOpen={defaultOpen}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}
