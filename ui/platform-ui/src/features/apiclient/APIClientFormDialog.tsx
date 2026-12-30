import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Button,
  Dialog,
  Field,
  Input,
  Select,
  Textarea,
  showErrorToast,
  useI18n,
} from '@harns/core'
import { useCreateAPIClient, useUpdateAPIClient } from '@/api/hooks'
import type { APIClientInfo, PlatformStatus } from '@/api/types'

export function APIClientFormDialog({
  open,
  onClose,
  client,
}: {
  open: boolean
  onClose: () => void
  client?: APIClientInfo
}) {
  const { t } = useI18n()
  const createMutation = useCreateAPIClient()
  const updateMutation = useUpdateAPIClient()
  const [name, setName] = useState('')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [status, setStatus] = useState<PlatformStatus>('enabled')
  const [remark, setRemark] = useState('')

  useEffect(() => {
    if (!open) return
    setName(client?.name ?? '')
    setClientId(client?.clientId ?? '')
    setClientSecret('')
    setExpiresAt(client?.expiresAt ? client.expiresAt.slice(0, 16) : '')
    setStatus(client?.status ?? 'enabled')
    setRemark(client?.remark ?? '')
  }, [open, client])

  const pending = createMutation.isPending || updateMutation.isPending

  const submit = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error(t('apiclient.form.validation.nameRequired'))
      return
    }
    if (trimmedName.length > 128) {
      toast.error(t('apiclient.form.validation.nameMax'))
      return
    }
    if (remark.trim().length > 255) {
      toast.error(t('apiclient.form.validation.remarkMax'))
      return
    }
    const expires = expiresAt.trim() ? new Date(expiresAt).toISOString() : ''
    try {
      if (client) {
        await updateMutation.mutateAsync({
          id: client.id,
          payload: { name: trimmedName, expiresAt: expires, status, remark: remark.trim() },
        })
        toast.success(t('apiclient.form.updatedToast'))
      } else {
        await createMutation.mutateAsync({
          name: trimmedName,
          clientId: clientId.trim() || undefined,
          clientSecret: clientSecret.trim() || undefined,
          expiresAt: expires,
          status,
          remark: remark.trim() || undefined,
        })
        toast.success(t('apiclient.form.createdToast'))
      }
      onClose()
    } catch (error) {
      showErrorToast(error)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={client ? t('apiclient.form.editTitle') : t('apiclient.form.createTitle')}
      description={t('apiclient.form.description')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            {t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={pending} onClick={() => void submit()}>
            {client ? t('common.action.save') : t('common.action.create')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('apiclient.form.name')} htmlFor="apiclient-name" required>
            <Input id="apiclient-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label={t('apiclient.form.status')} htmlFor="apiclient-status">
            <Select
              id="apiclient-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as PlatformStatus)}
            >
              <option value="enabled">{t('common.field.enabled')}</option>
              <option value="disabled">{t('common.field.disabled')}</option>
            </Select>
          </Field>
          {!client ? (
            <>
              <Field label={t('apiclient.form.clientId')} htmlFor="apiclient-client-id">
                <Input
                  id="apiclient-client-id"
                  className="font-mono"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                />
              </Field>
              <Field label={t('apiclient.form.clientSecret')} htmlFor="apiclient-client-secret">
                <Input
                  id="apiclient-client-secret"
                  className="font-mono"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                />
              </Field>
            </>
          ) : (
            <Field
              label={t('apiclient.form.clientId')}
              htmlFor="apiclient-client-id-readonly"
            >
              <Input
                id="apiclient-client-id-readonly"
                className="font-mono"
                value={client.clientId}
                readOnly
              />
            </Field>
          )}
          <Field
            label={t('apiclient.form.expiresAt')}
            htmlFor="apiclient-expires"
            hint={t('apiclient.form.expiresHint')}
          >
            <Input
              id="apiclient-expires"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </Field>
        </div>
        <Field label={t('apiclient.form.remark')} htmlFor="apiclient-remark">
          <Textarea id="apiclient-remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  )
}
