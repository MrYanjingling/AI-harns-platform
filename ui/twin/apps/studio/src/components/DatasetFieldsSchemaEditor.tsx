import { Plus, Trash2 } from 'lucide-react'

import type { DatasetFieldSchema } from '@/api/dataset-api'

const VALUE_TYPES = ['string', 'number', 'boolean', 'object', 'array']

export function DatasetFieldsSchemaEditor({
  fields,
  locale = 'zh-CN',
  onChange,
  onParseFields,
}: {
  fields: DatasetFieldSchema[]
  locale?: string
  onChange: (next: DatasetFieldSchema[]) => void
  onParseFields?: () => void
}) {
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const patchField = (idx: number, patch: Partial<DatasetFieldSchema>) =>
    onChange(fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)))
  const sampleText = (value: unknown) => {
    if (value === undefined || value === null) return '—'
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value)
      } catch {
        return String(value)
      }
    }
    return String(value)
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-fg">
          {L('解析字段列表', 'Fields Schema')} ({fields.length})
        </span>
        <div className="flex items-center gap-1.5">
          {onParseFields ? (
            <button
              type="button"
              onClick={onParseFields}
              className="flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-1 text-[11px] text-primary hover:border-primary"
            >
              {L('解析字段', 'Parse Fields')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onChange([...fields, { fieldKey: '', fieldName: '', valueType: 'string', unit: '' }])}
            className="flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-1 text-[11px] text-primary hover:border-primary"
          >
            <Plus className="size-3" /> {L('手动新增字段', 'Add Field')}
          </button>
        </div>
      </div>
      <div className="max-h-60 overflow-auto rounded-lg border border-border bg-bg/40">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead className="sticky top-0 border-b border-border bg-surface text-muted">
            <tr>
              <th className="px-2.5 py-2 font-medium">{L('原始字段', 'Field Key')}</th>
              <th className="px-2.5 py-2 font-medium">{L('字段显示名', 'Display Name')}</th>
              <th className="px-2.5 py-2 font-medium">{L('数据类型', 'Type')}</th>
              <th className="px-2.5 py-2 font-medium">{L('单位', 'Unit')}</th>
              <th className="px-2.5 py-2 font-medium">{L('示例值', 'Sample')}</th>
              <th className="w-10 px-2 py-2 text-center font-medium">{L('删', 'Del')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {fields.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-muted">
                  {L('暂无字段，请同步 Schema 或手动新增字段', 'No fields. Sync schema or add manually.')}
                </td>
              </tr>
            ) : (
              fields.map((field, idx) => (
                <tr key={`${field.fieldKey}-${idx}`}>
                  <td className="px-2 py-1.5">
                    <input
                      value={field.fieldKey}
                      onChange={(e) => patchField(idx, { fieldKey: e.target.value })}
                      placeholder="field_key"
                      className="h-7 w-full rounded border border-border bg-surface px-2 font-mono text-[11px] text-fg"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      value={field.fieldName}
                      onChange={(e) => patchField(idx, { fieldName: e.target.value })}
                      placeholder={L('中文显示名称', 'Display name')}
                      className="h-7 w-full rounded border border-border bg-surface px-2 text-[11px] text-fg"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={field.valueType || 'string'}
                      onChange={(e) => patchField(idx, { valueType: e.target.value })}
                      className="h-7 w-28 rounded border border-border bg-surface px-2 text-[11px] text-fg"
                    >
                      {VALUE_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      value={field.unit ?? ''}
                      onChange={(e) => patchField(idx, { unit: e.target.value })}
                      placeholder={L('如 ℃ / kW', 'e.g. kW')}
                      className="h-7 w-20 rounded border border-border bg-surface px-2 text-[11px] text-fg"
                    />
                  </td>
                  <td className="max-w-[140px] truncate px-2 py-1.5 font-mono text-[10px] text-muted">
                    {sampleText(field.sampleValue)}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onChange(fields.filter((_, i) => i !== idx))}
                      className="rounded p-1 text-muted hover:text-rose-500"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
