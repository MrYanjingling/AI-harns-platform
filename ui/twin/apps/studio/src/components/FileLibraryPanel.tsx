import {
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Pagination } from '@harns/core/pagination'
import {
  batchDeleteRemoteFiles,
  createRemoteFile,
  deleteRemoteFile,
  deleteUploadedObject,
  listRemoteFiles,
  updateRemoteFile,
  type RemoteFileAsset,
} from '@/api/resource-file-api'
import { uploadRemoteFile } from '@/api/resource-api'
import { IconActionButton } from '@/components/IconActionButton'
import { StandardSelect } from '@/components/StandardSelect'
import { showErrorToast, toast } from '@/components/ToastHost'
import { TruncatedCell } from '@/components/TruncatedCell'
import { useI18n } from '@/providers/I18nProvider'
import { formatDateTime } from '@/utils/date-format'
import {
  FILE_TYPE_OPTIONS,
  baseNameFromFileName,
  detectFileTypeFromFile,
  fileTypeLabel,
  formatFileSize,
  isPreviewableFileType,
  postfixFromFileName,
  type FileLibraryType,
} from '@/utils/file-types'

const thClass =
  "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
const tdClass =
  'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

export function FileLibraryPanel() {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)

  const [files, setFiles] = useState<RemoteFileAsset[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [fileTypeFilter, setFileTypeFilter] = useState('')
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadName, setUploadName] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadType, setUploadType] = useState<FileLibraryType>('other')
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [editTarget, setEditTarget] = useState<RemoteFileAsset | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editType, setEditType] = useState<FileLibraryType>('other')
  const [savingEdit, setSavingEdit] = useState(false)

  const [deleteIds, setDeleteIds] = useState<string[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [previewFile, setPreviewFile] = useState<RemoteFileAsset | null>(null)
  const [previewText, setPreviewText] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)

  const fileTypeFilterOptions = useMemo(
    () => [
      { value: '', label: L('全部类型', 'All types') },
      ...FILE_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: isEn ? opt.labelEn : opt.labelZh,
      })),
    ],
    [isEn],
  )

  const typeOptions = useMemo(
    () =>
      FILE_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: isEn ? opt.labelEn : opt.labelZh,
      })),
    [isEn],
  )

  const fetchList = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listRemoteFiles({
        keyword: keyword.trim() || undefined,
        fileType: fileTypeFilter || undefined,
        page,
        pageSize,
      })
      setFiles(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      showErrorToast(err, L('获取文件列表失败', 'Failed to load files'))
    } finally {
      setLoading(false)
    }
  }, [fileTypeFilter, keyword, page, pageSize, reloadToken, isEn])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  useEffect(() => {
    setSelectedIds([])
  }, [page, pageSize, keyword, fileTypeFilter])

  useEffect(() => {
    if (!previewFile || !isPreviewableFileType(previewFile.fileType)) {
      setPreviewText('')
      setPreviewLoading(false)
      return
    }
    if (previewFile.fileType !== 'text' && previewFile.fileType !== 'markdown') {
      setPreviewText('')
      setPreviewLoading(false)
      return
    }
    if (!previewFile.fileUrl) {
      setPreviewText('')
      setPreviewLoading(false)
      return
    }
    let cancelled = false
    setPreviewLoading(true)
    void fetch(previewFile.fileUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.text()
      })
      .then((text) => {
        if (!cancelled) setPreviewText(text)
      })
      .catch(() => {
        if (!cancelled) setPreviewText('')
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [previewFile])

  const applySearch = () => {
    setPage(1)
    setKeyword(keywordInput.trim())
    setReloadToken((t) => t + 1)
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setFileTypeFilter('')
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  const refresh = () => setReloadToken((t) => t + 1)

  const openUpload = () => {
    setUploadFile(null)
    setUploadName('')
    setUploadDescription('')
    setUploadType('other')
    setUploading(false)
    setUploadOpen(true)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handlePickUploadFile = async (file: File | undefined) => {
    if (!file) return
    setUploadFile(file)
    setUploadName(baseNameFromFileName(file.name))
    const detected = await detectFileTypeFromFile(file)
    setUploadType(detected)
  }

  const handleUpload = async () => {
    if (uploading) return
    if (!uploadFile) {
      toast.warning(L('请选择要上传的文件', 'Please select a file'))
      return
    }
    setUploading(true)
    try {
      const info = await uploadRemoteFile(uploadFile, 'file')
      try {
        await createRemoteFile({
          name: uploadName.trim() || baseNameFromFileName(uploadFile.name),
          description: uploadDescription.trim(),
          fileName: info.originalName || uploadFile.name,
          filePath: info.path,
          fileSize: info.sizeBytes ?? uploadFile.size,
          fileType: uploadType,
          postfix: postfixFromFileName(uploadFile.name),
          mimeType: info.mimeType || uploadFile.type,
        })
      } catch (createErr) {
        if (info.path) {
          await deleteUploadedObject(info.path).catch(() => undefined)
        }
        throw createErr
      }
      setUploadOpen(false)
      refresh()
      toast.success(L('上传成功', 'Uploaded'))
    } catch (err) {
      showErrorToast(err, L('上传失败', 'Upload failed'))
    } finally {
      setUploading(false)
    }
  }

  const openEdit = (file: RemoteFileAsset) => {
    setEditTarget(file)
    setEditName(file.name)
    setEditDescription(file.description ?? '')
    setEditType((FILE_TYPE_OPTIONS.some((opt) => opt.value === file.fileType) ? file.fileType : 'other') as FileLibraryType)
  }

  const handleSaveEdit = async () => {
    if (!editTarget || savingEdit) return
    if (!editName.trim()) {
      toast.warning(L('请输入文件显示名称', 'Please enter a display name'))
      return
    }
    setSavingEdit(true)
    try {
      await updateRemoteFile(editTarget.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        fileType: editType,
      })
      setEditTarget(null)
      refresh()
      toast.success(L('修改成功', 'Updated'))
    } catch (err) {
      showErrorToast(err, L('修改失败', 'Update failed'))
    } finally {
      setSavingEdit(false)
    }
  }

  const openDelete = (ids: string[]) => {
    if (ids.length === 0) return
    setDeleteIds(ids)
    setDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (deleting || deleteIds.length === 0) return
    setDeleting(true)
    try {
      if (deleteIds.length === 1) {
        await deleteRemoteFile(deleteIds[0]!)
      } else {
        const res = await batchDeleteRemoteFiles(deleteIds)
        if (res?.failed?.length) {
          toast.warning(
            L(
              `已删除 ${res.succeededIds.length} 个，失败 ${res.failed.length} 个`,
              `Deleted ${res.succeededIds.length}, failed ${res.failed.length}`,
            ),
          )
        }
      }
      setDeleteOpen(false)
      setDeleteIds([])
      setSelectedIds([])
      setSelectionMode(false)
      refresh()
      toast.success(L('删除成功', 'Deleted'))
    } catch (err) {
      showErrorToast(err, L('删除失败', 'Delete failed'))
    } finally {
      setDeleting(false)
    }
  }

  const pageIds = files.map((f) => f.id)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((current) => current.filter((id) => !pageIds.includes(id)))
    } else {
      setSelectedIds((current) => Array.from(new Set([...current, ...pageIds])))
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const openPreview = (file: RemoteFileAsset) => {
    if (!isPreviewableFileType(file.fileType)) return
    setPreviewText('')
    setPreviewFile(file)
  }

  const downloadFile = (file: RemoteFileAsset) => {
    const url = file.fileUrl || `/api/v1/files/${file.filePath}`
    const link = document.createElement('a')
    link.href = url
    link.download = file.fileName || file.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const colSpan = selectionMode ? 8 : 7

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg px-5 pt-5 pb-0">
      {/* 顶部工具栏（对齐数据源/数据集列表） */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <div className="flex w-[280px]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
            <input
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
        <StandardSelect
          value={fileTypeFilter}
          options={fileTypeFilterOptions}
          onChange={(value) => {
            setPage(1)
            setFileTypeFilter(value)
          }}
          ariaLabel={L('文件类型', 'File type')}
          className="w-[150px]"
        />
        <button
          type="button"
          onClick={refresh}
          className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          {L('刷新', 'Refresh')}
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {selectionMode ? (
            <>
              <span className="px-1 text-[12px] text-muted">
                {L(`已选择 ${selectedIds.length} 个文件`, `${selectedIds.length} selected`)}
              </span>
              <button
                type="button"
                onClick={() => openDelete(selectedIds)}
                disabled={selectedIds.length === 0}
                className="flex h-9 items-center gap-1.5 rounded-md border border-danger/40 bg-surface px-3.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                {L('批量删除', 'Batch delete')}{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectionMode(false)
                  setSelectedIds([])
                }}
                className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
              >
                {L('取消', 'Cancel')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([])
                setSelectionMode(true)
              }}
              className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
            >
              {L('批量操作', 'Batch select')}
            </button>
          )}
          <button
            type="button"
            onClick={openUpload}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Upload className="size-3.5" />
            {L('上传文件', 'Upload')}
          </button>
        </div>
      </div>

      {/* 列表表格（对齐数据源/数据集表格样式） */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[980px] table-fixed border-collapse text-left text-sm">
            <thead className="sticky top-0 z-[3] bg-surface-2">
              <tr>
                {selectionMode ? (
                  <th className={`${thClass} w-10`}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="accent-primary"
                      aria-label={L('全选当前页', 'Select current page')}
                    />
                  </th>
                ) : null}
                <th className={`${thClass} w-[190px]`}>{L('名称', 'Name')}</th>
                <th className={`${thClass} w-[220px]`}>{L('原始文件名', 'File name')}</th>
                <th className={`${thClass} w-[120px]`}>{L('类型', 'Type')}</th>
                <th className={`${thClass} w-[100px]`}>{L('大小', 'Size')}</th>
                <th className={`${thClass} w-[110px]`}>{L('创建人', 'Created by')}</th>
                <th className={`${thClass} w-[170px]`}>{L('更新时间', 'Updated at')}</th>
                <th className={`${thClass} w-[130px]`}>{L('操作', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && files.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('正在加载文件…', 'Loading files…')}
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-4 py-12 text-center text-xs text-muted">
                    空
                  </td>
                </tr>
              ) : (
                files.map((file) => (
                  <tr key={file.id} className="transition-colors hover:bg-surface-2">
                    {selectionMode ? (
                      <td className={`${tdClass} w-10`}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(file.id)}
                          onChange={() => toggleSelect(file.id)}
                          className="accent-primary"
                          aria-label={file.name}
                        />
                      </td>
                    ) : null}
                    <td className={tdClass}>
                      <button
                        type="button"
                        onClick={() => openPreview(file)}
                        disabled={!isPreviewableFileType(file.fileType)}
                        className="block w-full text-left disabled:cursor-default"
                        title={file.description || file.name}
                      >
                        <TruncatedCell text={file.name} className="font-medium" />
                      </button>
                    </td>
                    <td className={tdClass}>
                      <TruncatedCell text={file.fileName} className="font-mono text-muted" />
                    </td>
                    <td className={tdClass}>
                      <span className="flex min-w-0 items-center gap-1">
                        <FileText className="size-3.5 shrink-0 text-primary" />
                        <TruncatedCell text={fileTypeLabel(file.fileType, isEn)} className="min-w-0 flex-1" />
                        {isPreviewableFileType(file.fileType) ? (
                          <IconActionButton
                            label={L('预览', 'Preview')}
                            icon={<Eye className="size-3.5" />}
                            onClick={() => openPreview(file)}
                          />
                        ) : null}
                      </span>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap text-muted`}>{formatFileSize(file.fileSize)}</td>
                    <td className={`${tdClass} whitespace-nowrap text-muted`}>
                      <TruncatedCell text={file.createdBy || '—'} />
                    </td>
                    <td className={`${tdClass} whitespace-nowrap text-muted`}>{formatDateTime(file.updatedAt)}</td>
                    <td className={tdClass}>
                      <div className="inline-flex items-center gap-1">
                        <IconActionButton
                          label={L('下载', 'Download')}
                          icon={<Download className="size-3.5" />}
                          onClick={() => downloadFile(file)}
                        />
                        <IconActionButton
                          label={L('编辑', 'Edit')}
                          icon={<Pencil className="size-3.5" />}
                          onClick={() => openEdit(file)}
                        />
                        <IconActionButton
                          label={L('删除', 'Delete')}
                          danger
                          icon={<Trash2 className="size-3.5" />}
                          onClick={() => openDelete([file.id])}
                        />
                      </div>
                    </td>
                  </tr>
                ))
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

      {uploadOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!uploading) setUploadOpen(false)
          }}
        >
          <div
            className="modal-form-surface w-full max-w-[420px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
              <div className="text-sm font-semibold text-fg">{L('上传文件', 'Upload file')}</div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-3">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  void handlePickUploadFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  {L('选择文件', 'Select file')} <span className="text-danger">*</span>
                </span>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-bg px-3 py-3 text-center text-xs text-muted transition-colors hover:border-primary hover:text-fg disabled:opacity-50"
                >
                  <Upload className="size-4" />
                  {uploadFile ? (
                    <>
                      <span className="max-w-full truncate font-medium text-fg">{uploadFile.name}</span>
                      <span className="text-[11px] text-muted">{formatFileSize(uploadFile.size)}</span>
                    </>
                  ) : (
                    <span>{L('点击选择单个文件', 'Click to select one file')}</span>
                  )}
                </button>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('显示名称', 'Display name')}</span>
                <input
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder={L('默认使用文件名（不含后缀）', 'Defaults to file name without extension')}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">{L('文件类型', 'File type')}</span>
                <StandardSelect
                  value={uploadType}
                  options={typeOptions}
                  onChange={(value) => setUploadType(value as FileLibraryType)}
                  ariaLabel={L('文件类型', 'File type')}
                  searchable
                  className="w-full"
                />
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('描述（可选）', 'Description (optional)')}</span>
                <textarea
                  rows={2}
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  placeholder={L('输入文件用途或备注说明…', 'Enter file usage or remarks…')}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg disabled:opacity-50"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={uploading || !uploadFile}
                onClick={() => void handleUpload()}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
                {uploading ? L('上传中…', 'Uploading…') : L('上传', 'Upload')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editTarget ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="modal-form-surface w-full max-w-[420px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
              <div className="text-sm font-semibold text-fg">{L('编辑文件', 'Edit file')}</div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-3">
              <div className="rounded-lg border border-border bg-bg px-3 py-2 text-[11px] text-muted">
                <div className="truncate text-fg">{editTarget.fileName}</div>
                <div className="mt-1">
                  {formatFileSize(editTarget.fileSize)} · {fileTypeLabel(editTarget.fileType, isEn)}
                </div>
              </div>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">
                  {L('显示名称', 'Display name')} <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveEdit()
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">{L('文件类型', 'File type')}</span>
                <StandardSelect
                  value={editType}
                  options={typeOptions}
                  onChange={(value) => setEditType(value as FileLibraryType)}
                  ariaLabel={L('文件类型', 'File type')}
                  searchable
                  className="w-full"
                />
              </div>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-fg">{L('描述（可选）', 'Description (optional)')}</span>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveEdit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {savingEdit ? L('保存中…', 'Saving…') : L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!deleting) setDeleteOpen(false)
          }}
        >
          <div
            className="modal-form-surface w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 text-sm font-semibold text-fg">
              {deleteIds.length > 1 ? L('批量删除文件', 'Batch delete files') : L('删除文件', 'Delete file')}
            </div>
            <div className="px-4 py-3 text-xs leading-relaxed text-muted">
              {deleteIds.length > 1
                ? L(`确认删除选中的 ${deleteIds.length} 个文件吗？`, `Delete ${deleteIds.length} selected files?`)
                : L('确认删除该文件吗？', 'Delete this file?')}
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg disabled:opacity-50"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="flex items-center gap-1.5 rounded-lg bg-danger px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                {deleting ? L('删除中…', 'Deleting…') : L('删除', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewFile ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-fg">{previewFile.name}</div>
                <div className="mt-0.5 truncate text-[11px] text-muted">
                  {previewFile.fileName} · {fileTypeLabel(previewFile.fileType, isEn)} · {formatFileSize(previewFile.fileSize)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-surface-2 p-4">
              {previewFile.fileType === 'image' || previewFile.fileType === 'svg' ? (
                <div className="flex h-[64vh] items-center justify-center">
                  <img
                    src={previewFile.fileUrl}
                    alt={previewFile.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : previewFile.fileType === 'pdf' ? (
                <iframe
                  src={previewFile.fileUrl}
                  title={previewFile.name}
                  className="h-[64vh] w-full rounded border border-border bg-white"
                />
              ) : previewLoading ? (
                <div className="flex h-48 items-center justify-center text-xs text-muted">
                  {L('加载中…', 'Loading…')}
                </div>
              ) : (
                <pre className="max-h-[64vh] overflow-auto rounded border border-border bg-surface p-3 text-xs leading-relaxed whitespace-pre-wrap text-fg">
                  {previewText || L('无法预览该文件内容', 'Unable to preview file content')}
                </pre>
              )}
            </div>
            {previewFile.description ? (
              <div className="border-t border-border px-4 py-2.5 text-[11px] leading-relaxed text-muted">
                {previewFile.description}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
