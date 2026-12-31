import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  ColumnResizeHandle,
  ConfirmDialog,
  CopyButton,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeadCell,
  DataTableRow,
  ErrorState,
  ListTableCard,
  Pagination,
  Switch,
  TableActionButton,
  TableActions,
  TableSkeleton,
  showErrorToast,
  useColumnResize,
  useI18n,
} from '@harns/core'
import {
  useDeleteScreen,
  useScreenSettings,
  useScreens,
  useUpdateScreenSettings,
} from '@/api/hooks'
import { TruncatedCell } from '@/components/TruncatedCell'
import type { ScreenItem } from '@/api/types'
import { ScreenFormDialog } from './ScreenFormDialog'

export function ScreenManagePage() {
  const { t } = useI18n()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ScreenItem | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<ScreenItem | null>(null)

  const settings = useScreenSettings()
  const screens = useScreens({ page, pageSize })
  const updateSettings = useUpdateScreenSettings()
  const deleteScreen = useDeleteScreen()

  const enabled = settings.data?.enabled ?? false
  const list = screens.data?.list ?? []
  const total = screens.data?.total ?? 0
  const { widths, totalWidth, resize } = useColumnResize({
    order: 80,
    nameZh: 220,
    nameEn: 220,
    url: 400,
    actions: 140,
  })

  const openCreate = () => {
    if (!enabled) return
    setEditing(undefined)
    setFormOpen(true)
  }

  const openEdit = (item: ScreenItem) => {
    if (!enabled) return
    setEditing(item)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteScreen.mutateAsync(deleteTarget.id)
      toast.success(t('gateway.screens.toast.deleted'))
      setDeleteTarget(null)
      if (list.length === 1 && page > 1) setPage((current) => current - 1)
    } catch (error) {
      showErrorToast(error)
    }
  }

  const toggleEnabled = (checked: boolean) => {
    updateSettings.mutate(checked, {
      onSuccess: () => {
        toast.success(
          t(checked ? 'gateway.screens.toast.enabled' : 'gateway.screens.toast.disabled'),
        )
      },
      onError: showErrorToast,
    })
  }

  if (settings.isLoading) {
    return <TableSkeleton rows={6} cols={5} />
  }
  if (settings.isError) {
    return (
      <div className="p-5">
        <ErrorState error={settings.error} onRetry={settings.refetch} compact />
      </div>
    )
  }

  return (
    <div>
      <div className="app-page-toolbar">
        <Button
          variant="primary"
          className="h-9"
          icon={<Plus className="size-3.5" />}
          disabled={!enabled}
          onClick={openCreate}
        >
          {t('gateway.screens.create')}
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm font-medium text-muted">{t('gateway.screens.enable')}</span>
          <Switch
            checked={enabled}
            label={t('gateway.screens.enable')}
            disabled={updateSettings.isPending}
            onChange={toggleEnabled}
          />
        </div>
      </div>

      <ListTableCard
        className="h-[calc(100dvh-212px)] min-h-[420px]"
        pagination={
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            disabled={screens.isFetching || screens.isLoading}
          />
        }
      >
        {screens.isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : screens.isError ? (
          <div className="p-5">
            <ErrorState error={screens.error} onRetry={screens.refetch} compact />
          </div>
        ) : list.length === 0 ? null : (
          <DataTable
            style={{
              tableLayout: 'fixed',
              width: `max(100%, ${totalWidth}px)`,
            }}
          >
            <colgroup>
              <col style={{ width: widths.order }} />
              <col style={{ width: widths.nameZh }} />
              <col style={{ width: widths.nameEn }} />
              <col style={{ width: widths.url }} />
              <col style={{ width: widths.actions }} />
            </colgroup>
            <DataTableHead>
              <tr>
                <DataTableHeadCell className="text-center">
                  {t('common.field.order')}
                  <ColumnResizeHandle column="order" width={widths.order} onResize={resize} />
                </DataTableHeadCell>
                <DataTableHeadCell>
                  {t('gateway.screens.table.nameZh')}
                  <ColumnResizeHandle column="nameZh" width={widths.nameZh} onResize={resize} />
                </DataTableHeadCell>
                <DataTableHeadCell>
                  {t('gateway.screens.table.nameEn')}
                  <ColumnResizeHandle column="nameEn" width={widths.nameEn} onResize={resize} />
                </DataTableHeadCell>
                <DataTableHeadCell>
                  {t('gateway.screens.table.url')}
                  <ColumnResizeHandle column="url" width={widths.url} onResize={resize} />
                </DataTableHeadCell>
                <DataTableHeadCell className="text-left">
                  {t('common.field.actions')}
                  <ColumnResizeHandle
                    column="actions"
                    width={widths.actions}
                    onResize={resize}
                  />
                </DataTableHeadCell>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {list.map((item, index) => (
                <DataTableRow key={item.id}>
                  <DataTableCell className="text-center">
                    {(page - 1) * pageSize + index + 1}
                  </DataTableCell>
                  <DataTableCell>
                    <TruncatedCell text={item.nameZh} />
                  </DataTableCell>
                  <DataTableCell>
                    <TruncatedCell text={item.nameEn} />
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex min-w-0 items-center gap-1">
                      <div className="min-w-0 flex-1">
                        <TruncatedCell
                          text={item.url}
                          className="cursor-pointer hover:text-primary"
                        />
                      </div>
                      <CopyButton value={item.url} className="size-6" />
                    </div>
                  </DataTableCell>
                  <DataTableCell>
                    <TableActions>
                      <TableActionButton
                        label={t('common.action.edit')}
                        icon={<Pencil />}
                        disabled={!enabled}
                        onClick={() => openEdit(item)}
                      />
                      <TableActionButton
                        label={t('common.action.delete')}
                        icon={<Trash2 />}
                        disabled={!enabled}
                        onClick={() => setDeleteTarget(item)}
                      />
                    </TableActions>
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        )}
      </ListTableCard>

      <ScreenFormDialog open={formOpen} screen={editing} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('gateway.screens.deleteTitle')}
        description={
          deleteTarget
            ? t('gateway.screens.deleteDescription', {
                name: deleteTarget.nameZh || deleteTarget.nameEn,
              })
            : undefined
        }
        confirmText={t('common.action.delete')}
        danger
        loading={deleteScreen.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
