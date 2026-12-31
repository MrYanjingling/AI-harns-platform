import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button, Dialog, Field, Input, showErrorToast, useI18n } from '@harns/core'
import { useCreateScreen, useUpdateScreen } from '@/api/hooks'
import type { ScreenItem } from '@/api/types'

interface ScreenFormDialogProps {
  open: boolean
  screen?: ScreenItem
  onClose: () => void
}

function validURL(value: string): boolean {
  try {
    const parsed = new URL(value)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.host)
  } catch {
    return false
  }
}

export function ScreenFormDialog({ open, screen, onClose }: ScreenFormDialogProps) {
  const { t } = useI18n()
  const createScreen = useCreateScreen()
  const updateScreen = useUpdateScreen()
  const [nameZh, setNameZh] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [url, setUrl] = useState('')
  const [errors, setErrors] = useState<{ nameZh?: string; nameEn?: string; url?: string }>({})

  useEffect(() => {
    if (!open) return
    setNameZh(screen?.nameZh ?? '')
    setNameEn(screen?.nameEn ?? '')
    setUrl(screen?.url ?? '')
    setErrors({})
  }, [open, screen])

  const submitting = createScreen.isPending || updateScreen.isPending

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    const nextNameZh = nameZh.trim()
    const nextNameEn = nameEn.trim()
    const nextURL = url.trim()
    if (!nextNameZh) nextErrors.nameZh = t('gateway.screens.validation.nameZhRequired')
    else if ([...nextNameZh].length > 128) nextErrors.nameZh = t('gateway.screens.validation.nameZhTooLong')
    if ([...nextNameEn].length > 128) nextErrors.nameEn = t('gateway.screens.validation.nameEnTooLong')
    if (!nextURL) nextErrors.url = t('gateway.screens.validation.urlRequired')
    else if (!validURL(nextURL)) nextErrors.url = t('gateway.screens.validation.urlInvalid')
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload = { nameZh: nextNameZh, nameEn: nextNameEn, url: nextURL }
    const onSuccess = () => {
      toast.success(
        t(screen ? 'gateway.screens.toast.updated' : 'gateway.screens.toast.created'),
      )
      onClose()
    }
    if (screen) {
      updateScreen.mutate({ id: screen.id, payload }, { onSuccess, onError: showErrorToast })
      return
    }
    createScreen.mutate(payload, { onSuccess, onError: showErrorToast })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t(screen ? 'gateway.screens.edit' : 'gateway.screens.create')}
      size="sm"
      className="rounded-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button type="submit" form="gateway-screen-form" variant="primary" loading={submitting}>
            {t('common.action.save')}
          </Button>
        </>
      }
    >
      <form id="gateway-screen-form" className="space-y-3" onSubmit={submit}>
        <Field
          label={t('gateway.screens.form.nameZh')}
          htmlFor="gateway-screen-name-zh"
          labelClassName="text-sm"
          error={errors.nameZh}
          required
        >
          <Input
            id="gateway-screen-name-zh"
            value={nameZh}
            placeholder={t('gateway.screens.form.nameZhPlaceholder')}
            onChange={(event) => setNameZh(event.target.value)}
            maxLength={128}
          />
        </Field>
        <Field
          label={t('gateway.screens.form.nameEn')}
          htmlFor="gateway-screen-name-en"
          labelClassName="text-sm"
          error={errors.nameEn}
        >
          <Input
            id="gateway-screen-name-en"
            value={nameEn}
            placeholder={t('gateway.screens.form.nameEnPlaceholder')}
            onChange={(event) => setNameEn(event.target.value)}
            maxLength={128}
          />
        </Field>
        <Field
          label={t('gateway.screens.form.url')}
          htmlFor="gateway-screen-url"
          labelClassName="text-sm"
          error={errors.url}
          required
        >
          <Input
            id="gateway-screen-url"
            value={url}
            placeholder={t('gateway.screens.form.urlPlaceholder')}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={2048}
          />
        </Field>
      </form>
    </Dialog>
  )
}
