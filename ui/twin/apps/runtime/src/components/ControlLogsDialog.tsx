import { Loader2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pagination } from '@harns/core/pagination'

import {
  listControlLogs,
  listRuntimeScenes,
  type ControlLogItem,
} from '@/api/admin-api'
import { listDatasources, type DatasourceItem } from '@/api/datasource-api'
import { listDatasets, type DatasetItem } from '@/api/dataset-api'
import { DateTimePicker } from '@/components/DateTimePicker'
import { StandardSelect } from '@/components/StandardSelect'
import { errorMessage, toast } from '@/components/Toast'
import { formatRuntimeDateTime, useI18n } from '@/providers/I18nProvider'

interface ControlLogFilters {
  sceneId: string
  datasourceId: string
  datasetId: string
  resultStatus: string
  startTime: string
  endTime: string
}

const EMPTY_FILTERS: ControlLogFilters = {
  sceneId: '',
  datasourceId: '',
  datasetId: '',
  resultStatus: '',
  startTime: '',
  endTime: '',
}

export function ControlLogsDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { t, locale } = useI18n()
  const [logs, setLogs] = useState<ControlLogItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [scenes, setScenes] = useState<Array<{ id: string; name: string }>>([])
  const [datasources, setDatasources] = useState<DatasourceItem[]>([])
  const [datasets, setDatasets] = useState<DatasetItem[]>([])
  const [filters, setFilters] = useState<ControlLogFilters>(EMPTY_FILTERS)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (nextPage: number, nextSize: number, filters: ControlLogFilters) => {
    setLoading(true)
    try {
      const res = await listControlLogs({
        page: nextPage,
        pageSize: nextSize,
        sceneId: filters.sceneId || undefined,
        datasourceId: filters.datasourceId || undefined,
        datasetId: filters.datasetId || undefined,
        resultStatus: filters.resultStatus || undefined,
        startTime: filters.startTime ? new Date(filters.startTime).toISOString() : undefined,
        endTime: filters.endTime ? new Date(filters.endTime).toISOString() : undefined,
      })
      setLogs(Array.isArray(res?.list) ? res.list : [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(errorMessage(err, t('controlLogs.toast.loadFailed')))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    if (!open) return
    setFilters(EMPTY_FILTERS)
    setPage(1)
    setPageSize(10)
    void load(1, 10, EMPTY_FILTERS)
    void Promise.all([
      listRuntimeScenes().catch(() => null),
      listDatasources({}, locale).catch(() => null),
      listDatasets({}, locale).catch(() => null),
    ]).then(([sceneRes, dsRes, dtRes]) => {
      setScenes(Array.isArray(sceneRes?.list) ? sceneRes.list : [])
      setDatasources(Array.isArray(dsRes?.list) ? dsRes.list : [])
      setDatasets(Array.isArray(dtRes?.list) ? dtRes.list : [])
    })
  }, [load, open])

  const filteredDatasets = useMemo(
    () =>
      filters.datasourceId
        ? datasets.filter((item) => item.datasourceId === filters.datasourceId)
        : datasets,
    [datasets, filters.datasourceId],
  )

  if (!open) return null

  const apply = (partial: Partial<ControlLogFilters>) => {
    const next = { ...filters, ...partial }
    setFilters(next)
    setPage(1)
    void load(1, pageSize, next)
  }

  const reset = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
    void load(1, pageSize, EMPTY_FILTERS)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="flex h-[86vh] max-h-[760px] w-full max-w-[1400px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3">
          <div className="text-sm font-semibold text-fg">{t('controlLogs.title')}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            title={t('common.close')}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border bg-surface-2/60 px-5 py-3">
          <StandardSelect
            value={filters.sceneId}
            options={[
              { value: '', label: t('controlLogs.filter.allScenes') },
              ...scenes.map((item) => ({ value: item.id, label: item.name || item.id })),
            ]}
            onChange={(value) => apply({ sceneId: value })}
            ariaLabel={t('controlLogs.col.scene')}
            searchable
            className="w-[150px] shrink-0"
          />
          <StandardSelect
            value={filters.datasourceId}
            options={[
              { value: '', label: t('controlLogs.filter.allDatasources') },
              ...datasources.map((item) => ({ value: item.id, label: item.name || item.id })),
            ]}
            onChange={(value) => apply({ datasourceId: value, datasetId: '' })}
            ariaLabel={t('controlLogs.col.datasource')}
            searchable
            className="w-[150px] shrink-0"
          />
          <StandardSelect
            value={filters.datasetId}
            options={[
              { value: '', label: t('controlLogs.filter.allDatasets') },
              ...filteredDatasets.map((item) => ({ value: item.id, label: item.name || item.id })),
            ]}
            onChange={(value) => apply({ datasetId: value })}
            ariaLabel={t('controlLogs.col.dataset')}
            searchable
            className="w-[150px] shrink-0"
          />
          <StandardSelect
            value={filters.resultStatus}
            options={[
              { value: '', label: t('controlLogs.filter.allResults') },
              { value: 'success', label: t('controlLogs.status.success') },
              { value: 'failed', label: t('controlLogs.status.failed') },
              { value: 'denied', label: t('controlLogs.status.denied') },
            ]}
            onChange={(value) => apply({ resultStatus: value })}
            ariaLabel={t('controlLogs.col.result')}
            className="w-[110px] shrink-0"
          />
          <div className="w-[175px] shrink-0">
            <DateTimePicker
              value={filters.startTime}
              onChange={(value) => apply({ startTime: value })}
              placeholder={t('controlLogs.filter.startTime')}
            />
          </div>
          <div className="w-[175px] shrink-0">
            <DateTimePicker
              value={filters.endTime}
              onChange={(value) => apply({ endTime: value })}
              placeholder={t('controlLogs.filter.endTime')}
            />
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-9 shrink-0 rounded-md border border-border-strong bg-surface px-3 text-[13px] font-medium text-fg hover:bg-surface-2"
          >
            {t('common.reset')}
          </button>
          <span className="ml-auto shrink-0 text-[11px] text-muted">
            {t('controlLogs.total', { total })}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1000px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-[2] bg-surface-2 text-[11px] text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.time')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.scene')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.clientIp')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.sessionId')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.datasource')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.dataset')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.property')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.target')}</th>
                <th className="px-4 py-2.5 font-medium">{t('controlLogs.col.result')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-muted">
                    <Loader2 className="mx-auto mb-2 size-4 animate-spin text-primary" />
                    {t('controlLogs.loading')}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-muted">{t('common.empty')}</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted">{formatRuntimeDateTime(log.createdTime, locale)}</td>
                    <td className="px-4 py-2.5 text-fg">{log.sceneName || log.sceneId || '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-muted">{log.clientIp || '—'}</td>
                    <td className="max-w-[160px] truncate px-4 py-2.5 font-mono text-[11px] text-muted" title={log.sessionId}>
                      {log.sessionId || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-fg">{log.datasourceName || log.datasourceId || '—'}</td>
                    <td className="px-4 py-2.5 text-fg">{log.datasetName || log.datasetId || '—'}</td>
                    <td className="px-4 py-2.5 text-fg">{log.propertySummary || '—'}</td>
                    <td className="px-4 py-2.5 text-fg">{log.targetSummary || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${log.resultStatus === 'success' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'}`}>
                        {log.resultStatus === 'success'
                          ? t('controlLogs.status.success')
                          : log.resultStatus === 'denied'
                            ? t('controlLogs.status.denied')
                            : t('controlLogs.status.failed')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex shrink-0 items-center justify-end border-t border-border bg-surface px-5 py-2.5">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            disabled={loading}
            onPageChange={(next) => {
              setPage(next)
              void load(next, pageSize, filters)
            }}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setPage(1)
              void load(1, nextSize, filters)
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
