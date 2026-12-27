import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import {
  getAISettings,
  testAIImageModel,
  testAIModel,
  updateAIModel,
  updateAISettings,
  type AIModelPayload,
  type AISettings,
} from '@/api/ai-api'
import { showErrorToast, toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'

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

const inputBase =
  'h-8 w-full rounded border border-border-strong bg-surface px-2.5 text-sm text-fg placeholder:text-faint transition-colors hover:border-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60'
const labelBase = 'block text-[13px] leading-5 font-medium text-muted'

function validEndpoint(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function SecretInput({
  value,
  placeholder,
  readOnly = false,
  autoComplete,
  onChange,
  transparent = false,
}: {
  value: string
  placeholder?: string
  readOnly?: boolean
  autoComplete?: string
  onChange?: (value: string) => void
  transparent?: boolean
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative min-w-0">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        placeholder={placeholder}
        readOnly={readOnly}
        autoComplete={autoComplete}
        onChange={(event) => onChange?.(event.target.value)}
        className={
          transparent
            ? 'h-8 w-full border-0 bg-transparent pr-8 font-mono text-[13px] text-fg outline-none'
            : `${inputBase} pr-9`
        }
      />
      <button
        type="button"
        aria-label={visible ? '隐藏明文' : '显示明文'}
        title={visible ? '隐藏明文' : '显示明文'}
        onClick={() => setVisible((current) => !current)}
        className="absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded text-faint transition-colors hover:bg-surface-2 hover:text-fg"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

function ToggleSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed ${
        checked
          ? 'border-primary bg-primary'
          : 'border-border-strong bg-surface-3 disabled:opacity-50'
      }`}
    >
      <span
        className={`inline-block size-4 rounded-full shadow-sm transition-transform ${
          checked ? 'translate-x-5 bg-white' : 'translate-x-0.75 bg-surface-2'
        }`}
      />
    </button>
  )
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1">
        <label className={labelBase}>
          {label}
          {required ? <span className="ml-0.5 align-super text-xs leading-none text-danger">*</span> : null}
        </label>
      </div>
      {children}
      {error ? <p className="text-[13px] leading-[18px] text-danger">{error}</p> : null}
    </div>
  )
}

export function AIModelsPage() {
  const { locale } = useI18n()
  const L = (zh: string, en: string) => (locale === 'en-US' ? en : zh)
  const [settings, setSettings] = useState<AISettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<AIModelPayload>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [savingSettings, setSavingSettings] = useState(false)
  const [savingModel, setSavingModel] = useState(false)
  const [testing, setTesting] = useState(false)
  const [copiedToken, setCopiedToken] = useState(false)

  const applyModelToForm = (data: AISettings) => {
    setForm({
      name: data.name,
      remark: data.remark,
      model: data.model,
      endpointUrl: data.endpointUrl,
      apiKey: '',
      imageModel: data.imageModel,
      imageEndpointUrl: data.imageEndpointUrl,
      imageApiKey: '',
    })
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    void getAISettings()
      .then((data) => {
        if (cancelled) return
        setSettings(data)
        applyModelToForm(data)
        const hasSaved = Boolean(data.hasApiKey || data.name || data.model || data.endpointUrl)
        setEditing(!hasSaved)
      })
      .catch((error) => {
        if (cancelled) return
        const msg = error instanceof Error ? error.message : L('加载 AI 配置失败', 'Failed to load AI settings')
        setLoadError(msg)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const assistantEnabled = settings?.assistantEnabled ?? false
  const visionEnabled = settings?.visionEnabled ?? false
  const mcpEnabled = settings?.mcpEnabled ?? false
  const token = settings?.mcpToken ?? ''
  const hasExistingApiKey = Boolean(settings?.hasApiKey)
  const hasExistingImageApiKey = Boolean(settings?.hasImageApiKey)
  const hasSavedModel = Boolean(
    settings?.hasApiKey || settings?.name || settings?.model || settings?.endpointUrl,
  )

  const updateSwitches = async (next: {
    assistantEnabled: boolean
    visionEnabled: boolean
    mcpEnabled: boolean
  }) => {
    if (!settings || savingSettings) return
    setSavingSettings(true)
    try {
      const updated = await updateAISettings(next)
      setSettings(updated)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('twin-studio:ai-settings-changed', {
            detail: { assistantEnabled: updated.assistantEnabled },
          }),
        )
      }
      if (next.assistantEnabled !== assistantEnabled) {
        toast.success(next.assistantEnabled ? L('大模型已开启', 'Model enabled') : L('大模型已关闭', 'Model disabled'))
      }
      if (next.mcpEnabled !== mcpEnabled) {
        toast.success(next.mcpEnabled ? L('MCP 已开启', 'MCP enabled') : L('MCP 已关闭', 'MCP disabled'))
      }
      if (next.visionEnabled !== visionEnabled) {
        toast.success(
          next.visionEnabled ? L('多模态已开启', 'Multimodal enabled') : L('多模态已关闭', 'Multimodal disabled'),
        )
      }
    } catch (error) {
      showErrorToast(error, L('保存 AI 开关失败', 'Failed to save AI switches'))
    } finally {
      setSavingSettings(false)
    }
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
    if (!name) next.name = L('请填写名称', 'Name is required')
    if (!model) next.model = L('请填写模型', 'Model is required')
    if (!endpointUrl || !validEndpoint(endpointUrl)) {
      next.endpointUrl = L('请填写合法的 http/https 接口地址', 'Enter a valid http/https URL')
    }
    if (!hasExistingApiKey && !apiKey) {
      next.apiKey = L('请填写 API Key', 'API Key is required')
    }
    if (visionEnabled) {
      if (!imageModel) next.imageModel = L('请填写图片模型', 'Image model is required')
      if (!imageEndpointUrl || !validEndpoint(imageEndpointUrl)) {
        next.imageEndpointUrl = L('请填写合法的 http/https 接口地址', 'Enter a valid http/https URL')
      }
      if (!hasExistingImageApiKey && !imageApiKey) {
        next.imageApiKey = L('请填写图片模型 API Key', 'Image model API Key is required')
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

  const saveModel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editing) return
    const payload = validate()
    if (!payload) return
    setSavingModel(true)
    try {
      const updated = await updateAIModel(payload)
      setSettings(updated)
      applyModelToForm(updated)
      setErrors({})
      setEditing(false)
      toast.success(L('模型配置已更新', 'Model configuration updated'))
    } catch (error) {
      showErrorToast(error, L('保存模型配置失败', 'Failed to save model configuration'))
    } finally {
      setSavingModel(false)
    }
  }

  const testModel = async () => {
    const payload = validate()
    if (!payload) return
    setTesting(true)
    try {
      await testAIModel(payload)
      if (visionEnabled) {
        await testAIImageModel({
          name: payload.name,
          remark: '',
          model: payload.imageModel ?? '',
          endpointUrl: payload.imageEndpointUrl ?? '',
          ...(payload.imageApiKey ? { apiKey: payload.imageApiKey } : {}),
        })
      }
      toast.success(L('模型连接成功', 'Model connection succeeded'))
    } catch (error) {
      showErrorToast(error, L('模型连接测试失败', 'Model connection test failed'))
    } finally {
      setTesting(false)
    }
  }

  const startEdit = () => {
    if (settings) applyModelToForm(settings)
    setErrors({})
    setEditing(true)
  }

  const cancelEdit = () => {
    if (settings) applyModelToForm(settings)
    setErrors({})
    setEditing(false)
  }

  const copyToken = () => {
    if (!token) return
    void navigator.clipboard
      ?.writeText(token)
      .then(() => {
        setCopiedToken(true)
        window.setTimeout(() => setCopiedToken(false), 1500)
      })
      .catch(() => undefined)
  }

  if (loading) {
    return (
      <div className="mx-auto grid w-full max-w-[1600px] gap-4 p-5 xl:grid-cols-2">
        <div className="h-80 animate-pulse rounded-lg border border-border bg-surface" />
        <div className="h-28 animate-pulse rounded-lg border border-border bg-surface" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col p-5">
        <div className="rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          <div>{loadError}</div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 h-8 rounded border border-border-strong bg-surface px-3 text-sm text-fg transition-colors hover:bg-surface-2"
          >
            {L('重试', 'Retry')}
          </button>
        </div>
      </div>
    )
  }

  const cardClass = 'rounded-lg border border-border bg-surface'
  const cardStyle = { boxShadow: 'var(--card-shadow)' }
  const outlineButtonClass =
    'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded border border-border-strong bg-surface px-3 text-sm font-medium text-fg transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50'
  const primaryButtonClass =
    'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded bg-primary px-3 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50'
  const ghostIconClass =
    'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-fg'

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-4 overflow-y-auto p-5">
      <div className="grid gap-4 xl:grid-cols-2">
        <section className={cardClass} style={cardStyle}>
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-muted">{L('大模型配置', 'Model Configuration')}</p>
              <ToggleSwitch
                checked={assistantEnabled}
                disabled={savingSettings}
                label={L('大模型配置开关', 'Model configuration switch')}
                onChange={(checked) => void updateSwitches({ assistantEnabled: checked, visionEnabled, mcpEnabled })}
              />
            </div>

            {assistantEnabled ? (
              <>
              <form className="space-y-4 border-t border-border pt-4" onSubmit={saveModel}>
                <Field label={L('名称', 'Name')} required error={errors.name}>
                  <input
                    value={form.name}
                    disabled={!editing}
                    placeholder={L('例如：生产环境 OpenAI', 'Example: Production OpenAI')}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className={inputBase}
                  />
                </Field>

                <Field
                  label={L('API Key', 'API Key')}
                  required={editing && !hasExistingApiKey}
                  error={errors.apiKey}
                >
                  {editing ? (
                    <SecretInput
                      autoComplete="new-password"
                      value={form.apiKey ?? ''}
                      placeholder={
                        hasExistingApiKey
                          ? L('留空则保持原 API Key', 'Leave blank to keep the existing API Key')
                          : 'sk-...'
                      }
                      onChange={(value) => setForm({ ...form, apiKey: value })}
                    />
                  ) : (
                    <input
                      type="text"
                      value={hasExistingApiKey ? settings?.apiKey || '********' : ''}
                      placeholder="sk-..."
                      disabled
                      className={inputBase}
                    />
                  )}
                </Field>

                <Field label={L('模型', 'Model')} required error={errors.model}>
                  <input
                    value={form.model}
                    disabled={!editing}
                    placeholder={L('例如：gpt-4.1-mini', 'Example: gpt-4.1-mini')}
                    onChange={(event) => setForm({ ...form, model: event.target.value })}
                    className={inputBase}
                  />
                </Field>

                <Field label={L('请求地址', 'Request URL')} required error={errors.endpointUrl}>
                  <input
                    value={form.endpointUrl}
                    disabled={!editing}
                    placeholder="https://api.openai.com/v1/chat/completions"
                    onChange={(event) => setForm({ ...form, endpointUrl: event.target.value })}
                    className={inputBase}
                  />
                </Field>

                <div className="flex items-center gap-1.5 border-t border-border pt-4">
                  <span className={labelBase}>{L('多模态', 'Multimodal')}</span>
                  <div
                    role="group"
                    aria-label={L('多模态开关', 'Multimodal switch')}
                    className="inline-flex rounded-md border border-border-strong bg-surface-2 p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={visionEnabled}
                      disabled={savingSettings}
                      onClick={() => {
                        if (!visionEnabled) {
                          void updateSwitches({ assistantEnabled, visionEnabled: true, mcpEnabled })
                        }
                      }}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        visionEnabled
                          ? 'bg-primary text-primary-fg shadow-sm'
                          : 'text-muted hover:text-fg'
                      }`}
                    >
                      {L('开启', 'On')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={!visionEnabled}
                      disabled={savingSettings}
                      onClick={() => {
                        if (visionEnabled) {
                          void updateSwitches({ assistantEnabled, visionEnabled: false, mcpEnabled })
                        }
                      }}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        !visionEnabled
                          ? 'bg-primary text-primary-fg shadow-sm'
                          : 'text-muted hover:text-fg'
                      }`}
                    >
                      {L('关闭', 'Off')}
                    </button>
                  </div>
                </div>

                {visionEnabled ? (
                  <div className="space-y-4 border-t border-border pt-4">
                    <Field label={L('图片模型', 'Image model')} required error={errors.imageModel}>
                      <input
                        value={form.imageModel ?? ''}
                        disabled={!editing}
                        placeholder={L('例如：gpt-image-1', 'Example: gpt-image-1')}
                        onChange={(event) => setForm({ ...form, imageModel: event.target.value })}
                        className={inputBase}
                      />
                    </Field>

                    <Field
                      label={L('图片模型请求地址', 'Image model request URL')}
                      required
                      error={errors.imageEndpointUrl}
                    >
                      <input
                        value={form.imageEndpointUrl ?? ''}
                        disabled={!editing}
                        placeholder="https://api.openai.com/v1/images/edits"
                        onChange={(event) => setForm({ ...form, imageEndpointUrl: event.target.value })}
                        className={inputBase}
                      />
                    </Field>

                    <Field
                      label={L('图片模型 API Key', 'Image model API Key')}
                      required={editing && !hasExistingImageApiKey}
                      error={errors.imageApiKey}
                    >
                      {editing ? (
                        <SecretInput
                          autoComplete="new-password"
                          value={form.imageApiKey ?? ''}
                          placeholder={
                            hasExistingImageApiKey
                              ? L('留空则保持原 API Key', 'Leave blank to keep the existing API Key')
                              : 'sk-...'
                          }
                          onChange={(value) => setForm({ ...form, imageApiKey: value })}
                        />
                      ) : (
                        <input
                          type="text"
                          value={hasExistingImageApiKey ? settings?.imageApiKey || '********' : ''}
                          placeholder="sk-..."
                          disabled
                          className={inputBase}
                        />
                      )}
                    </Field>
                  </div>
                ) : null}

                <Field label={L('备注', 'Remark')}>
                  <textarea
                    value={form.remark}
                    rows={3}
                    disabled={!editing}
                    onChange={(event) => setForm({ ...form, remark: event.target.value })}
                    className={`${inputBase} h-auto min-h-20 resize-none py-2`}
                  />
                </Field>

                <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                  {editing ? (
                    <>
                      {hasSavedModel ? (
                        <button
                          type="button"
                          disabled={savingModel || testing}
                          onClick={cancelEdit}
                          className={outlineButtonClass}
                        >
                          {L('取消', 'Cancel')}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={savingModel || testing}
                        onClick={() => void testModel()}
                        className={outlineButtonClass}
                      >
                        {testing ? <Loader2 className="size-4 animate-spin" /> : null}
                        {L('测试连接', 'Test Connection')}
                      </button>
                      <button
                        type="submit"
                        disabled={savingModel || testing}
                        className={primaryButtonClass}
                      >
                        {savingModel ? <Loader2 className="size-4 animate-spin" /> : null}
                        {L('保存', 'Save')}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={testing}
                        onClick={() => void testModel()}
                        className={outlineButtonClass}
                      >
                        {testing ? <Loader2 className="size-4 animate-spin" /> : null}
                        {L('测试连接', 'Test Connection')}
                      </button>
                      <button
                        type="button"
                        disabled={testing}
                        onClick={startEdit}
                        className={primaryButtonClass}
                      >
                        {L('编辑', 'Edit')}
                      </button>
                    </>
                  )}
                </div>
              </form>
              </>
            ) : null}
          </div>
        </section>

        <section className={`${cardClass} h-fit`} style={cardStyle}>
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-muted">{L('MCP 配置', 'MCP Configuration')}</p>
              <ToggleSwitch
                checked={mcpEnabled}
                disabled={savingSettings}
                label={L('MCP 配置开关', 'MCP configuration switch')}
                onChange={(checked) =>
                  void updateSwitches({ assistantEnabled, visionEnabled, mcpEnabled: checked })
                }
              />
            </div>
            {mcpEnabled ? (
              <div className="space-y-3 border-t border-border pt-4">
                {token ? (
                  <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                    <span className="text-sm font-medium text-muted">Token</span>
                    <div className="flex min-w-0 items-center gap-2 rounded border border-border bg-surface-2 px-2">
                      <SecretInput value={token} readOnly transparent />
                      <button
                        type="button"
                        aria-label={L('复制 Token', 'Copy token')}
                        title={L('复制 Token', 'Copy token')}
                        onClick={copyToken}
                        className={ghostIconClass}
                      >
                        {copiedToken ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

      </div>
    </div>
  )
}

