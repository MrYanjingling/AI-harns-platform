import { FolderOpen, Loader2, Search, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { Pagination } from '@harns/core/pagination'
import { listRemoteFiles, type RemoteFileAsset } from '@/api/resource-file-api'
import { TruncatedCell } from '@/components/TruncatedCell'
import { showErrorToast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'
import { formatDateTime } from '@/utils/date-format'
import { fileTypeLabel, formatFileSize } from '@/utils/file-types'

const thClass =
  "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
const tdClass =
  'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

export function FileLibraryPickerModal({
  open,
  title,
  allowedTypes,
  value,
  onClose,
  onSelect,
}: {
  open: boolean
  title?: string
  allowedTypes: string[]
  value?: string
  onClose: () => void
  onSelect: (file: RemoteFileAsset) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [files, setFiles] = useState<RemoteFileAsset[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(false)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const singleType = allowedTypes.length === 1 ? allowedTypes[0] : ''

  const fetchList = useCallback(async () => {
    if (!open) return
    setLoading(true)
    try {
      const res = await listRemoteFiles({
        keyword: keyword.trim() || undefined,
        fileType: singleType || undefined,
        page,
        pageSize,
      })
      let list = res?.list ?? []
      if (allowedTypes.length > 1) {
        list = list.filter((file) => allowedTypes.includes(file.fileType))
      }
      setFiles(list)
      setTotal(allowedTypes.length > 1 ? list.length : res?.total ?? 0)
    } catch (err) {
      showErrorToast(err, L('获取文件库列表失败', 'Failed to load file library'))
    } finally {
      setLoading(false)
    }
  }, [open, keyword, page, pageSize, singleType, allowedTypes, isEn])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  useEffect(() => {
    if (open) {
      setPage(1)
      setKeywordInput('')
      setKeyword('')
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  const applySearch = () => {
    setPage(1)
    setKeyword(keywordInput.trim())
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setPage(1)
  }

  const selectFile = (file: RemoteFileAsset) => {
    onSelect(file)
    onClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="flex max-h-[78vh] w-full max-w-[980px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3.5">
          <div className="text-sm font-semibold text-fg">
            {title || L('从文件库选择', 'Select from file library')}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
          <div className="flex w-[280px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
              <input
                autoFocus
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applySearch()
                }}
                placeholder={L('搜索文件名称或原始文件名…', 'Search name or file name…')}
                className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={applySearch}
              className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              {L('查询', 'Search')}
            </button>
          </div>
          <button
            type="button"
            onClick={resetSearch}
            className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            {L('重置', 'Reset')}
          </button>
          <span className="ml-auto text-[11px] text-muted">
            {allowedTypes.map((type) => fileTypeLabel(type, isEn)).join(' / ')}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-sm">
            <thead className="sticky top-0 z-[3] bg-surface-2">
              <tr>
                <th className={`${thClass} w-[220px]`}>{L('名称', 'Name')}</th>
                <th className={`${thClass} w-[240px]`}>{L('原始文件名', 'File name')}</th>
                <th className={`${thClass} w-[120px]`}>{L('类型', 'Type')}</th>
                <th className={`${thClass} w-[100px]`}>{L('大小', 'Size')}</th>
                <th className={`${thClass} w-[170px]`}>{L('更新时间', 'Updated at')}</th>
                <th className={`${thClass} w-[90px]`}>{L('操作', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && files.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('正在加载文件…', 'Loading files…')}
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-muted">
                    空
                  </td>
                </tr>
              ) : (
                files.map((file) => {
                  const fileUrl = file.fileUrl || `/api/v1/files/${file.filePath}`
                  const selected = Boolean(value && (value === fileUrl || value === file.filePath))
                  return (
                    <tr
                      key={file.id}
                      onDoubleClick={() => selectFile(file)}
                      className={`cursor-pointer transition-colors hover:bg-surface-2 ${
                        selected ? 'bg-primary-soft/50' : ''
                      }`}
                    >
                      <td className={tdClass}>
                        <TruncatedCell text={file.name} className="font-medium" />
                      </td>
                      <td className={tdClass}>
                        <TruncatedCell text={file.fileName} className="font-mono text-muted" />
                      </td>
                      <td className={`${tdClass} text-muted`}>{fileTypeLabel(file.fileType, isEn)}</td>
                      <td className={`${tdClass} whitespace-nowrap text-muted`}>{formatFileSize(file.fileSize)}</td>
                      <td className={`${tdClass} whitespace-nowrap text-muted`}>{formatDateTime(file.updatedAt)}</td>
                      <td className={tdClass}>
                        <button
                          type="button"
                          onClick={() => selectFile(file)}
                          className="rounded-md border border-primary/40 bg-primary-soft px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary hover:text-primary-fg"
                        >
                          {L('选择', 'Select')}
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-border bg-surface px-4 py-2.5">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function MediaFilePickerField({
  label,
  value,
  allowedTypes,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  allowedTypes: string[]
  placeholder?: string
  onChange: (next: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-1">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs text-slate-100 outline-none"
        />
        {value ? (
          <button
            type="button"
            title={L('清除', 'Clear')}
            aria-label={L('清除', 'Clear')}
            onClick={() => onChange('')}
            className="flex h-7 w-7 shrink-0 items-center justify-center border-l border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          title={L('从文件库选择', 'Pick from file library')}
          aria-label={L('从文件库选择', 'Pick from file library')}
          onClick={() => setOpen(true)}
          className="flex h-7 w-7 shrink-0 items-center justify-center border-l border-slate-700 text-sky-300 hover:bg-slate-800"
        >
          <FolderOpen className="size-3.5" />
        </button>
      </div>
      <FileLibraryPickerModal
        open={open}
        title={L('从文件库选择', 'Select from file library')}
        allowedTypes={allowedTypes}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(file) => onChange(file.fileUrl || `/api/v1/files/${file.filePath}`)}
      />
    </div>
  )
}

export function VideoWallUrlListField({
  label,
  urls,
  rows,
  cols,
  onChange,
}: {
  label: string
  urls: string[]
  rows: number
  cols: number
  onChange: (index: number, value: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [pickerIndex, setPickerIndex] = useState<number | null>(null)
  const count = rows * cols

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
        <span title={label}>{label}</span>
        <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-sky-300">
          {rows}×{cols} = {count}
        </span>
      </div>
      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
        {Array.from({ length: count }, (_, idx) => (
          <div key={idx} className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 p-1.5">
            <span className="w-12 shrink-0 text-[10px] text-sky-400">
              {isEn ? `Screen ${idx + 1}` : `画面 ${idx + 1}`}
            </span>
            <input
              type="text"
              value={urls[idx] ?? ''}
              title={urls[idx] || undefined}
              onChange={(e) => onChange(idx, e.target.value)}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
            />
            {urls[idx] ? (
              <button
                type="button"
                title={L('清除', 'Clear')}
                aria-label={L('清除', 'Clear')}
                onClick={() => onChange(idx, '')}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-700 text-slate-400 hover:border-rose-400 hover:bg-slate-800 hover:text-rose-400"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              title={L('从文件库选择视频', 'Pick video from file library')}
              aria-label={L('从文件库选择视频', 'Pick video from file library')}
              onClick={() => setPickerIndex(idx)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-700 text-sky-300 hover:border-sky-500 hover:bg-slate-800"
            >
              <FolderOpen className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      <FileLibraryPickerModal
        open={pickerIndex !== null}
        title={L('从文件库选择视频', 'Select video from file library')}
        allowedTypes={['video']}
        value={pickerIndex !== null ? urls[pickerIndex] : undefined}
        onClose={() => setPickerIndex(null)}
        onSelect={(file) => {
          if (pickerIndex !== null) {
            onChange(pickerIndex, file.fileUrl || `/api/v1/files/${file.filePath}`)
          }
        }}
      />
    </div>
  )
}
