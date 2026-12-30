import { useState } from 'react'
import { Copy, KeyRound, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Pagination,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  formatDateTime,
  showErrorToast,
  useI18n,
} from '@harns/core'
import {
  useAPIClients,
  useDeleteAPIClient,
  useRotateAPIClientSecret,
} from '@/api/hooks'
import type { APIClientInfo } from '@/api/types'
import { PlatformStatusBadge } from '@/components/shared/PlatformStatusBadge'
import { APIClientFormDialog } from './APIClientFormDialog'

export function APIClientsPage() {
  const { t } = useI18n()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<APIClientInfo | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<APIClientInfo | null>(null)
  const [rotateTarget, setRotateTarget] = useState<APIClientInfo | null>(null)

  const clients = useAPIClients({ page, pageSize, keyword: keyword || undefined })
  const deleteMutation = useDeleteAPIClient()
  const rotateMutation = useRotateAPIClientSecret()

  const list = clients.data?.list ?? []
  const total = clients.data?.total ?? 0

  const applySearch = () => {
    setKeyword(keywordInput.trim())
    setPage(1)
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setPage(1)
  }

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t('apiclient.copied'))
    } catch {
      showErrorToast(new Error(t('apiclient.copied')))
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success(t('apiclient.deletedToast', { name: deleteTarget.name }))
      setDeleteTarget(null)
    } catch (error) {
      showErrorToast(error)
    }
  }

  const confirmRotate = async () => {
    if (!rotateTarget) return
    try {
      await rotateMutation.mutateAsync(rotateTarget.id)
      toast.success(t('apiclient.rotatedToast'))
      setRotateTarget(null)
    } catch (error) {
      showErrorToast(error)
    }
  }

  return (
    <div>
      <PageHeader
        title={t('apiclient.title')}
        description={t('apiclient.description')}
        actions={
          <Button
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            {t('apiclient.create')}
          </Button>
        }
      />

      <Card className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <Field label={t('common.action.search')} className="min-w-56 flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
            <Input
              value={keywordInput}
              placeholder={t('apiclient.searchPlaceholder')}
              className="pl-9"
              onChange={(event) => setKeywordInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applySearch()
              }}
            />
          </div>
        </Field>
        <Button variant="outline" onClick={applySearch}>
          {t('common.action.query')}
        </Button>
        <Button variant="ghost" onClick={resetSearch}>
          {t('common.action.reset')}
        </Button>
      </Card>

      <Card className="overflow-hidden">
        {clients.isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : clients.isError ? (
          <div className="p-5">
            <ErrorState error={clients.error} onRetry={clients.refetch} compact />
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="size-5" />}
            title={keyword ? t('apiclient.emptyMatch') : t('apiclient.emptyNone')}
            description={
              keyword ? t('apiclient.emptyMatchDescription') : t('apiclient.emptyNoneDescription')
            }
            action={
              keyword ? (
                <Button variant="outline" onClick={resetSearch}>
                  {t('common.action.reset')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditing(undefined)
                    setFormOpen(true)
                  }}
                >
                  {t('apiclient.create')}
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>{t('apiclient.table.name')}</TH>
                  <TH>{t('apiclient.table.clientId')}</TH>
                  <TH>{t('apiclient.table.clientSecret')}</TH>
                  <TH>{t('apiclient.table.expiresAt')}</TH>
                  <TH>{t('apiclient.table.status')}</TH>
                  <TH>{t('apiclient.table.updatedAt')}</TH>
                  <TH className="text-right">{t('common.field.actions')}</TH>
                </tr>
              </THead>
              <TBody>
                {list.map((item) => (
                  <TR key={item.id}>
                    <TD>
                      <p className="font-medium">{item.name}</p>
                      {item.remark ? (
                        <Badge tone="neutral" className="mt-1">
                          {item.remark}
                        </Badge>
                      ) : null}
                    </TD>
                    <TD className="font-mono text-xs text-muted">
                      <div className="flex items-center gap-1">
                        <span>{item.clientId}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t('apiclient.copy')}
                          onClick={() => void copy(item.clientId)}
                        >
                          <Copy className="size-3.5" />
                        </Button>
                      </div>
                    </TD>
                    <TD className="font-mono text-xs text-muted">
                      <div className="flex items-center gap-1">
                        <span className="max-w-48 truncate" title={item.clientSecret}>
                          {item.clientSecret}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t('apiclient.copy')}
                          onClick={() => void copy(item.clientSecret)}
                        >
                          <Copy className="size-3.5" />
                        </Button>
                      </div>
                    </TD>
                    <TD className="text-xs text-muted">
                      {item.expiresAt ? formatDateTime(item.expiresAt) : t('apiclient.neverExpires')}
                    </TD>
                    <TD>
                      <PlatformStatusBadge status={item.status} />
                    </TD>
                    <TD className="text-xs text-muted">{formatDateTime(item.updatedTime)}</TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(item)
                            setFormOpen(true)
                          }}
                        >
                          {t('common.action.edit')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRotateTarget(item)}>
                          {t('apiclient.rotate')}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`${t('common.action.delete')} ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="size-3.5 text-danger" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
              disabled={clients.isFetching}
            />
          </>
        )}
      </Card>

      {formOpen ? (
        <APIClientFormDialog
          open={formOpen}
          client={editing}
          onClose={() => setFormOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('apiclient.deleteTitle')}
        description={
          deleteTarget
            ? t('apiclient.deleteDescription', { name: deleteTarget.name })
            : undefined
        }
        confirmText={t('common.action.delete')}
        danger
        loading={deleteMutation.isPending}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(rotateTarget)}
        title={t('apiclient.rotateTitle')}
        description={
          rotateTarget
            ? t('apiclient.rotateDescription', { name: rotateTarget.name })
            : undefined
        }
        confirmText={t('apiclient.rotate')}
        loading={rotateMutation.isPending}
        onConfirm={() => void confirmRotate()}
        onClose={() => setRotateTarget(null)}
      />
    </div>
  )
}
