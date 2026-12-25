import { Database, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { listDatasources } from '@/api/datasource-api'
import { listDatasets } from '@/api/dataset-api'
import type { DatasourceType } from '@/api/datasource-api'

const STREAM_DATASOURCE_TYPES: Array<{ value: DatasourceType; label: string }> = [
  { value: 'harnsGateway', label: 'Harns Gateway' },
  { value: 'harnsIot', label: 'Harns IoT' },
  { value: 'websocket', label: 'WebSocket' },
  { value: 'mqtt', label: 'MQTT' },
  { value: 'kafka', label: 'Kafka' },
]

interface PickerDataset {
  id: string
  name: string
  datasourceType: string
  datasourceName: string
}

export interface SelectedConnectionDataset {
  id: string
  name: string
  type: string
}

export function ConnectionDatasetPicker({
  open,
  value,
  onSelect,
  onClose,
}: {
  open: boolean
  value?: string
  onSelect: (dataset: SelectedConnectionDataset) => void
  onClose: () => void
}) {
  const [datasets, setDatasets] = useState<PickerDataset[]>([])
  const [activeType, setActiveType] = useState<DatasourceType>('harnsGateway')
  const [selectedId, setSelectedId] = useState(value ?? '')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setSelectedId(value ?? '')
    setQuery('')
    let cancelled = false
    setLoading(true)
    void Promise.all([
      listDatasources({ page: 1, pageSize: 100, status: '1' }),
      listDatasets({ page: 1, pageSize: 100, status: '1' }),
    ])
      .then(([dsRes, dsetRes]) => {
        if (cancelled) return
        const dsMap = new Map<string, { name: string; type: string }>()
        for (const ds of dsRes?.list ?? []) dsMap.set(ds.id, { name: ds.name, type: ds.type })
        const remote = (dsetRes?.list ?? []).map<PickerDataset>((item) => {
          const meta = dsMap.get(item.datasourceId)
          return {
            id: item.id,
            name: item.name || item.id,
            datasourceType: meta?.type ?? item.type,
            datasourceName: meta?.name ?? item.datasourceId,
          }
        })
        setDatasets(remote)
        if (value) {
          const current = remote.find((d) => d.id === value)
          if (current && STREAM_DATASOURCE_TYPES.some((t) => t.value === current.datasourceType)) {
            setActiveType(current.datasourceType as DatasourceType)
            return
          }
        }
        const firstWithData = STREAM_DATASOURCE_TYPES.find((t) =>
          remote.some((d) => d.datasourceType === t.value),
        )
        if (firstWithData) setActiveType(firstWithData.value)
      })
      .catch(() => {
        if (!cancelled) setDatasets([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, value])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return datasets.filter(
      (d) =>
        d.datasourceType === activeType &&
        (!q || d.name.toLowerCase().includes(q) || d.datasourceName.toLowerCase().includes(q)),
    )
  }, [activeType, datasets, query])

  if (!open || typeof document === 'undefined') return null

  const handleConfirm = () => {
    const selected = datasets.find((d) => d.id === selectedId)
    if (!selected) return
    onSelect({ id: selected.id, name: selected.name, type: selected.datasourceType })
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="flex h-[420px] w-full max-w-[640px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-fg">
            <Database className="size-4 text-primary" />
            选择数据集
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-36 shrink-0 flex-col gap-1 border-r border-border bg-surface-2/50 p-2">
            {STREAM_DATASOURCE_TYPES.map(({ value: type, label }) => {
              const active = activeType === type
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setActiveType(type)
                    setSelectedId('')
                  }}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium transition ${
                    active
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  <Database className="size-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </aside>
          <div className="flex min-w-0 flex-1 flex-col p-3">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索数据集或数据源…"
                className="h-8 w-full rounded border border-border bg-bg pr-2 pl-7 text-[11px] text-fg outline-none focus:border-primary"
              />
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto">
              {loading ? (
                <div className="py-8 text-center text-[11px] text-muted">加载中…</div>
              ) : filtered.length === 0 ? (
                <div className="py-8 text-center text-[11px] text-muted">该数据源类型下暂无数据集</div>
              ) : (
                filtered.map((ds) => {
                  const active = selectedId === ds.id
                  return (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => setSelectedId(ds.id)}
                      onDoubleClick={() => {
                        setSelectedId(ds.id)
                        onSelect({ id: ds.id, name: ds.name, type: ds.datasourceType })
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-[11px] transition ${
                        active
                          ? 'border-primary bg-primary-soft text-primary'
                          : 'border-transparent text-fg hover:bg-surface-2'
                      }`}
                    >
                      <span className="min-w-0 truncate font-medium">{ds.name}</span>
                      <span className="max-w-[140px] shrink-0 truncate text-[10px] text-muted">
                        {ds.datasourceName}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!selectedId}
            onClick={handleConfirm}
            className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
          >
            确定
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
