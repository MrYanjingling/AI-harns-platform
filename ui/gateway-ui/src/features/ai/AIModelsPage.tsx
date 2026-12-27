import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  Card,
  CardContent,
  CopyButton,
  ErrorState,
  Field,
  Input,
  cn,
  Skeleton,
  Switch,
  Textarea,
  showErrorToast,
  useI18n,
} from '@harns/core'
import {
  useAISettings,
  useTestAIImageModel,
  useTestAIModel,
  useUpdateAIModel,
  useUpdateAISettings,
} from '@/api/hooks'
import type { AIModelPayload, AISettings } from '@/api/types'

const EMPTY_FORM: AIModelPayload = {
  name: '',
  remark: '',
  model: '',
  apiKey: '',
  endpointUrl: '',
  imageModel: '',
  imageEndpointUrl: '',
  imageApiKey: '',
}

function formFromSettings(data: AISettings): AIModelPayload {
  return {
    name: data.name,
    remark: data.remark,
    model: data.model,
    endpointUrl: data.endpointUrl,
    apiKey: '',
    imageModel: data.imageModel,
    imageEndpointUrl: data.imageEndpointUrl,
    imageApiKey: '',
  }
}

function validEndpoint(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function SecretInput({
  id,
  value,
  placeholder,
  autoComplete,
  readOnly = false,
  onChange,
  className,
  inputClassName,
}: {
  id: string
  value: string
  placeholder?: string
  autoComplete?: string
  readOnly?: boolean
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void
  className?: string
  inputClassName?: string
}) {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  return (
    <div className={cn('relative', className)}>
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        readOnly={readOnly}
        className={cn('pr-9', inputClassName)}
        onChange={onChange}
      />
      <button
        type="button"
        aria-label={t(visible ? 'gateway.ai.hideSecret' : 'gateway.ai.showSecret')}
        title={t(visible ? 'gateway.ai.hideSecret' : 'gateway.ai.showSecret')}
        onClick={() => setVisible((current) => !current)}
        className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-faint transition-colors hover:bg-surface-2 hover:text-fg"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function AIModelsPage() {
  const { t } = useI18n()
  const settings = useAISettings()
  const updateSettings = useUpdateAISettings()
  const updateModel = useUpdateAIModel()
  const testModel = useTestAIModel()
  const testImageModel = useTestAIImageModel()
  const [form, setForm] = useState<AIModelPayload>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<boolean | null>(null)

  const hasSavedModel = Boolean(
    settings.data?.hasApiKey ||
      settings.data?.name.trim() ||
      settings.data?.model.trim() ||
      settings.data?.endpointUrl.trim(),
  )
  const isEditing = editing ?? !hasSavedModel

  useEffect(() => {
    if (!settings.data) return
    if (editing === null) {
      setEditing(!hasSavedModel)
    }
    if (editing !== true) {
      setForm(formFromSettings(settings.data))
      setErrors({})
    }
  }, [editing, hasSavedModel, settings.data])

  const assistantEnabled = settings.data?.assistantEnabled ?? false
  const visionEnabled = settings.data?.visionEnabled ?? false
  const mcpEnabled = settings.data?.mcpEnabled ?? false
  const token = settings.data?.mcpToken ?? ''
  const hasExistingApiKey = Boolean(settings.data?.hasApiKey)
  const hasExistingImageApiKey = Boolean(settings.data?.hasImageApiKey)
  const testing = testModel.isPending || testImageModel.isPending

  const startEdit = () => {
    if (settings.data) {
      setForm(formFromSettings(settings.data))
    }
    setErrors({})
    setEditing(true)
  }

  const cancelEdit = () => {
    if (settings.data) {
      setForm(formFromSettings(settings.data))
    }
    setErrors({})
    setEditing(false)
  }

  const updateSwitches = (next: {
    assistantEnabled: boolean
    visionEnabled: boolean
    mcpEnabled: boolean
  }) => {
    updateSettings.mutate(next, {
      onSuccess: () => {
        if (next.assistantEnabled !== assistantEnabled) {
          toast.success(
            t(
              next.assistantEnabled
                ? 'gateway.ai.models.enabledToast'
                : 'gateway.ai.models.disabledToast',
            ),
          )
        }
        if (next.mcpEnabled !== mcpEnabled) {
          toast.success(
            t(next.mcpEnabled ? 'gateway.ai.mcp.enabledToast' : 'gateway.ai.mcp.disabledToast'),
          )
        }
        if (next.visionEnabled !== visionEnabled) {
          toast.success(
            t(
              next.visionEnabled
                ? 'gateway.ai.vision.enabledToast'
                : 'gateway.ai.vision.disabledToast',
            ),
          )
        }
      },
      onError: showErrorToast,
    })
  }

  const validate = (): AIModelPayload | undefined => {
    const next: Record<string, string> = {}
    const name = form.name.trim()
    const model = form.model.trim()
    const endpointUrl = form.endpointUrl.trim()
    const apiKey = form.apiKey?.trim() ?? ''
    const imageModel = form.imageModel?.trim() ?? ''
    const imageEndpointUrl = form.imageEndpointUrl?.trim() ?? ''
    const imageApiKey = form.imageApiKey?.trim() ?? ''
    if (!name) next.name = t('gateway.ai.validation.nameRequired')
    if (!model) next.model = t('gateway.ai.validation.modelRequired')
    if (!endpointUrl || !validEndpoint(endpointUrl)) {
      next.endpointUrl = t('gateway.ai.validation.endpointInvalid')
    }
    if (!hasExistingApiKey && !apiKey) {
      next.apiKey = t('gateway.ai.validation.apiKeyRequired')
    }
    if (visionEnabled) {
      if (!imageModel) next.imageModel = t('gateway.ai.validation.imageModelRequired')
      if (!imageEndpointUrl || !validEndpoint(imageEndpointUrl)) {
        next.imageEndpointUrl = t('gateway.ai.validation.imageEndpointInvalid')
      }
      if (!hasExistingImageApiKey && !imageApiKey) {
        next.imageApiKey = t('gateway.ai.validation.imageApiKeyRequired')
      }
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return undefined
    return {
      name,
      remark: form.remark.trim(),
      model,
      endpointUrl,
      ...(apiKey ? { apiKey } : {}),
      imageModel,
      imageEndpointUrl,
      ...(imageApiKey ? { imageApiKey } : {}),
    }
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isEditing) return
    const payload = validate()
    if (!payload) return
    updateModel.mutate(payload, {
      onSuccess: (updated) => {
        setForm(formFromSettings(updated))
        setErrors({})
        setEditing(false)
        toast.success(t('gateway.ai.toast.updated'))
      },
      onError: showErrorToast,
    })
  }

  const test = () => {
    const payload = validate()
    if (!payload) return
    testModel.mutate(payload, {
      onSuccess: () => {
        if (!visionEnabled) {
          toast.success(t('gateway.ai.models.testSuccess'))
          return
        }
        testImageModel.mutate(
          {
            name: payload.name,
            remark: '',
            model: payload.imageModel ?? '',
            endpointUrl: payload.imageEndpointUrl ?? '',
            ...(payload.imageApiKey ? { apiKey: payload.imageApiKey } : {}),
          },
          {
            onSuccess: () => toast.success(t('gateway.ai.models.testSuccess')),
            onError: showErrorToast,
          },
        )
      },
      onError: showErrorToast,
    })
  }

  if (settings.isLoading) {
    return (
      <div className="mx-auto grid w-full max-w-[1600px] gap-4 xl:grid-cols-2">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }

  if (settings.isError) {
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col">
        <ErrorState error={settings.error} onRetry={settings.refetch} compact />
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-muted">
                {t('gateway.ai.models.enable')}
              </p>
              <Switch
                checked={assistantEnabled}
                label={t('gateway.ai.models.enable')}
                disabled={updateSettings.isPending}
                onChange={(checked) =>
                  updateSwitches({ assistantEnabled: checked, visionEnabled, mcpEnabled })
                }
              />
            </div>

            {assistantEnabled ? (
              <>
              <form
                id="gateway-ai-model-form"
                className="space-y-4 border-t border-border pt-4"
                onSubmit={save}
              >
                <Field
                  label={t('gateway.ai.field.name')}
                  htmlFor="gateway-ai-config-name"
                  labelClassName="text-sm"
                  error={errors.name}
                  required
                >
                  <Input
                    id="gateway-ai-config-name"
                    value={form.name}
                    placeholder={t('gateway.ai.placeholder.name')}
                    disabled={!isEditing}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </Field>
                <Field
                  label={t('gateway.ai.field.apiKey')}
                  htmlFor="gateway-ai-model-key"
                  labelClassName="text-sm"
                  error={errors.apiKey}
                  required={isEditing && !hasExistingApiKey}
                >
                  {isEditing ? (
                    <SecretInput
                      id="gateway-ai-model-key"
                      autoComplete="new-password"
                      value={form.apiKey ?? ''}
                      placeholder={
                        hasExistingApiKey
                          ? t('gateway.ai.placeholder.apiKeyKeep')
                          : 'sk-...'
                      }
                      onChange={(event) => setForm({ ...form, apiKey: event.target.value })}
                    />
                  ) : (
                    <Input
                      id="gateway-ai-model-key"
                      type="text"
                      value={hasExistingApiKey ? (settings.data?.apiKey || '********') : ''}
                      placeholder="sk-..."
                      disabled
                    />
                  )}
                </Field>
                <Field
                  label={t('gateway.ai.field.model')}
                  htmlFor="gateway-ai-model-name"
                  labelClassName="text-sm"
                  error={errors.model}
                  required
                >
                  <Input
                    id="gateway-ai-model-name"
                    value={form.model}
                    placeholder={t('gateway.ai.placeholder.model')}
                    disabled={!isEditing}
                    onChange={(event) => setForm({ ...form, model: event.target.value })}
                  />
                </Field>
                <Field
                  label={t('gateway.ai.field.endpointUrl')}
                  htmlFor="gateway-ai-model-endpoint"
                  labelClassName="text-sm"
                  error={errors.endpointUrl}
                  required
                >
                  <Input
                    id="gateway-ai-model-endpoint"
                    value={form.endpointUrl}
                    placeholder="https://api.openai.com/v1/chat/completions"
                    disabled={!isEditing}
                    onChange={(event) =>
                      setForm({ ...form, endpointUrl: event.target.value })
                    }
                  />
                </Field>
                <div className="flex items-center gap-1.5 border-t border-border pt-4">
                  <span className="text-sm font-medium text-muted">
                    {t('gateway.ai.vision.enable')}
                  </span>
                  <div
                    role="group"
                    aria-label={t('gateway.ai.vision.enable')}
                    className="inline-flex rounded-md border border-border-strong bg-surface-2 p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={visionEnabled}
                      disabled={updateSettings.isPending}
                      onClick={() => {
                        if (!visionEnabled) {
                          updateSwitches({ assistantEnabled, visionEnabled: true, mcpEnabled })
                        }
                      }}
                      className={cn(
                        'rounded px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                        visionEnabled
                          ? 'bg-primary text-primary-fg shadow-sm'
                          : 'text-muted hover:text-fg',
                      )}
                    >
                      {t('gateway.ai.vision.on')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={!visionEnabled}
                      disabled={updateSettings.isPending}
                      onClick={() => {
                        if (visionEnabled) {
                          updateSwitches({ assistantEnabled, visionEnabled: false, mcpEnabled })
                        }
                      }}
                      className={cn(
                        'rounded px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                        !visionEnabled
                          ? 'bg-primary text-primary-fg shadow-sm'
                          : 'text-muted hover:text-fg',
                      )}
                    >
                      {t('gateway.ai.vision.off')}
                    </button>
                  </div>
                </div>
                {visionEnabled ? (
                  <div className="space-y-4 border-t border-border pt-4">
                    <Field
                      label={t('gateway.ai.imageModels.model')}
                      htmlFor="gateway-ai-image-model-name"
                      labelClassName="text-sm"
                      error={errors.imageModel}
                      required
                    >
                      <Input
                        id="gateway-ai-image-model-name"
                        value={form.imageModel ?? ''}
                        placeholder="gpt-image-1"
                        disabled={!isEditing}
                        onChange={(event) =>
                          setForm({ ...form, imageModel: event.target.value })
                        }
                      />
                    </Field>
                    <Field
                      label={t('gateway.ai.imageModels.endpointUrl')}
                      htmlFor="gateway-ai-image-model-endpoint"
                      labelClassName="text-sm"
                      error={errors.imageEndpointUrl}
                      required
                    >
                      <Input
                        id="gateway-ai-image-model-endpoint"
                        value={form.imageEndpointUrl ?? ''}
                        placeholder="https://api.openai.com/v1/images/edits"
                        disabled={!isEditing}
                        onChange={(event) =>
                          setForm({ ...form, imageEndpointUrl: event.target.value })
                        }
                      />
                    </Field>
                    <Field
                      label={t('gateway.ai.imageModels.apiKey')}
                      htmlFor="gateway-ai-image-model-key"
                      labelClassName="text-sm"
                      error={errors.imageApiKey}
                      required={isEditing && !hasExistingImageApiKey}
                    >
                      {isEditing ? (
                        <SecretInput
                          id="gateway-ai-image-model-key"
                          autoComplete="new-password"
                          value={form.imageApiKey ?? ''}
                          placeholder={
                            hasExistingImageApiKey
                              ? t('gateway.ai.placeholder.apiKeyKeep')
                              : 'sk-...'
                          }
                          onChange={(event) =>
                            setForm({ ...form, imageApiKey: event.target.value })
                          }
                        />
                      ) : (
                        <Input
                          id="gateway-ai-image-model-key"
                          type="text"
                          value={
                            hasExistingImageApiKey
                              ? settings.data?.imageApiKey || '********'
                              : ''
                          }
                          placeholder="sk-..."
                          disabled
                        />
                      )}
                    </Field>
                  </div>
                ) : null}
                <Field
                  label={t('common.field.remark')}
                  htmlFor="gateway-ai-model-remark"
                  labelClassName="text-sm"
                >
                  <Textarea
                    id="gateway-ai-model-remark"
                    value={form.remark}
                    rows={3}
                    className="min-h-20 resize-none"
                    disabled={!isEditing}
                    onChange={(event) => setForm({ ...form, remark: event.target.value })}
                  />
                </Field>
                <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                  {isEditing ? (
                    <>
                      {hasSavedModel ? (
                        <Button
                          variant="outline"
                          disabled={updateModel.isPending || testing}
                          onClick={cancelEdit}
                        >
                          {t('common.action.cancel')}
                        </Button>
                      ) : null}
                      <Button
                        variant="outline"
                        loading={testing}
                        disabled={updateModel.isPending}
                        onClick={test}
                      >
                        {t('gateway.ai.models.test')}
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={updateModel.isPending}
                        disabled={testing}
                      >
                        {t('common.action.save')}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        loading={testing}
                        onClick={test}
                      >
                        {t('gateway.ai.models.test')}
                      </Button>
                      <Button
                        variant="primary"
                        disabled={testing}
                        onClick={startEdit}
                      >
                        {t('common.action.edit')}
                      </Button>
                    </>
                  )}
                </div>
              </form>
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardContent className="space-y-4 p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-muted">{t('gateway.ai.mcp.enable')}</p>
              <Switch
                checked={mcpEnabled}
                label={t('gateway.ai.mcp.enable')}
                disabled={updateSettings.isPending}
                onChange={(checked) =>
                  updateSwitches({ assistantEnabled, visionEnabled, mcpEnabled: checked })
                }
              />
            </div>
            {mcpEnabled ? (
              <div className="space-y-3 border-t border-border pt-4">
                {token ? (
                  <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                    <span className="text-sm font-medium text-muted">
                      {t('gateway.ai.mcp.token')}
                    </span>
                    <div className="flex min-w-0 items-center gap-2 rounded border border-border bg-surface-2 px-2">
                      <SecretInput
                        id="gateway-ai-mcp-token"
                        value={token}
                        readOnly
                        className="min-w-0 flex-1"
                        inputClassName="h-8 border-0 bg-transparent font-mono text-[13px] focus:ring-0"
                      />
                      <CopyButton value={token} />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

      </div>

    </div>
  )
}
