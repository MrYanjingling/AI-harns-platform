import { useEffect, useState } from 'react'

import type { TLSClientConfig } from '@/api/datasource-api'

export interface TLSFormValue {
  enabled: boolean
  skipTlsVerify: boolean
  serverName: string
  caCert: string
  mutualTls: boolean
  clientCert: string
  clientKey: string
  clearClientKey: boolean
  hasExistingClientKey: boolean
}

export const TLS_CLIENT_KEY_MASK = '******'

function isSchemeLinkedType(dsType: string): boolean {
  return ['http', 'websocket', 'mqtt', 'harnsGateway', 'harnsIot'].includes(dsType)
}

function urlHasTLSScheme(dsType: string, rawUrl: string | undefined): boolean {
  const url = (rawUrl ?? '').trim().toLowerCase()
  if (!url) return false
  if (dsType === 'http' || dsType === 'harnsGateway' || dsType === 'harnsIot') {
    return url.startsWith('https://')
  }
  if (dsType === 'websocket') {
    return url.startsWith('wss://')
  }
  if (dsType === 'mqtt') {
    return url.startsWith('ssl://') || url.startsWith('tls://') || url.startsWith('mqtts://') || url.startsWith('wss://')
  }
  return false
}

function replaceURLScheme(url: string, scheme: string): string {
  const trimmed = url.trim()
  const match = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//)
  if (!match) return url
  return scheme + '://' + trimmed.slice(match[0].length)
}

function convertURLForTLS(dsType: string, rawUrl: string, enabled: boolean): string {
  const url = rawUrl.trim()
  if (!url) return rawUrl
  const lower = url.toLowerCase()
  if (dsType === 'http' || dsType === 'harnsGateway' || dsType === 'harnsIot') {
    if (enabled) {
      if (lower.startsWith('http://')) return replaceURLScheme(url, 'https')
      return rawUrl
    }
    if (lower.startsWith('https://')) return replaceURLScheme(url, 'http')
    return rawUrl
  }
  if (dsType === 'websocket') {
    if (enabled) {
      if (lower.startsWith('ws://')) return replaceURLScheme(url, 'wss')
      return rawUrl
    }
    if (lower.startsWith('wss://')) return replaceURLScheme(url, 'ws')
    return rawUrl
  }
  if (dsType === 'mqtt') {
    if (enabled) {
      if (lower.startsWith('tcp://') || lower.startsWith('mqtt://')) return replaceURLScheme(url, 'ssl')
      if (lower.startsWith('ws://')) return replaceURLScheme(url, 'wss')
      return rawUrl
    }
    if (lower.startsWith('ssl://') || lower.startsWith('tls://') || lower.startsWith('mqtts://')) {
      return replaceURLScheme(url, 'tcp')
    }
    if (lower.startsWith('wss://')) return replaceURLScheme(url, 'ws')
    return rawUrl
  }
  return rawUrl
}

export function emptyTLSConfig(): TLSFormValue {
  return {
    enabled: false,
    skipTlsVerify: false,
    serverName: '',
    caCert: '',
    mutualTls: false,
    clientCert: '',
    clientKey: '',
    clearClientKey: false,
    hasExistingClientKey: false,
  }
}

export function parseTLSConfig(raw: Record<string, unknown> | undefined, dsType?: string): TLSFormValue {
  const base = emptyTLSConfig()
  const rawTls = raw?.tls
  if (!rawTls || typeof rawTls !== 'object' || Array.isArray(rawTls)) {
    if (dsType && isSchemeLinkedType(dsType)) {
      const rawUrl =
        dsType === 'http'
          ? (raw?.baseUrl as string | undefined)
          : dsType === 'websocket'
            ? (raw?.url as string | undefined)
            : dsType === 'mqtt'
              ? (raw?.brokerUrl as string | undefined)
              : (raw?.serverUrl as string | undefined)
      base.enabled = urlHasTLSScheme(dsType, rawUrl)
    }
    return base
  }
  const tlsObj = rawTls as Record<string, unknown>
  base.enabled = Boolean(tlsObj.enabled)
  if (dsType && isSchemeLinkedType(dsType)) {
    const rawUrl =
      dsType === 'http'
        ? (raw?.baseUrl as string | undefined)
        : dsType === 'websocket'
          ? (raw?.url as string | undefined)
          : dsType === 'mqtt'
            ? (raw?.brokerUrl as string | undefined)
            : (raw?.serverUrl as string | undefined)
    base.enabled = urlHasTLSScheme(dsType, rawUrl)
  }
  base.skipTlsVerify = Boolean(tlsObj.skipTlsVerify)
  base.serverName = typeof tlsObj.serverName === 'string' ? tlsObj.serverName : ''
  base.caCert = typeof tlsObj.caCert === 'string' ? tlsObj.caCert : ''
  base.mutualTls = Boolean(tlsObj.mutualTls)
  base.clientCert = typeof tlsObj.clientCert === 'string' ? tlsObj.clientCert : ''
  const existingKey = typeof tlsObj.clientKey === 'string' ? tlsObj.clientKey : ''
  base.hasExistingClientKey = existingKey !== '' && existingKey !== TLS_CLIENT_KEY_MASK
  return base
}

export function buildTLSConfigPayload(value: TLSFormValue, dsType?: string): TLSClientConfig | undefined {
  const hasAny =
    value.enabled ||
    value.skipTlsVerify ||
    value.serverName.trim() !== '' ||
    value.caCert.trim() !== '' ||
    value.mutualTls ||
    value.clientCert.trim() !== '' ||
    value.clientKey.trim() !== '' ||
    value.hasExistingClientKey ||
    value.clearClientKey
  const autoTLS = !dsType || isSchemeLinkedType(dsType)
  if (!hasAny && !autoTLS) return undefined
  const out: TLSClientConfig = {}
  if (value.enabled) out.enabled = true
  if (value.skipTlsVerify) out.skipTlsVerify = true
  if (value.serverName.trim()) out.serverName = value.serverName.trim()
  if (value.caCert.trim()) out.caCert = value.caCert
  if (value.mutualTls) out.mutualTls = true
  if (value.clientCert.trim()) out.clientCert = value.clientCert
  if (value.clientKey.trim()) {
    out.clientKey = value.clientKey
  } else if (value.hasExistingClientKey && !value.clearClientKey) {
    out.clientKey = TLS_CLIENT_KEY_MASK
  } else if (value.clearClientKey) {
    out.clientKey = ''
    out.clearClientKey = true
  }
  return out
}

export function validateTLSForm(value: TLSFormValue, isEn: boolean): string | null {
  if (!value.enabled) return null
  const caCert = value.caCert.trim()
  const clientCert = value.clientCert.trim()
  const clientKey = value.clientKey.trim()
  const hasExistingKey = value.hasExistingClientKey && !value.clearClientKey
  if (caCert && !caCert.includes('-----BEGIN CERTIFICATE-----')) {
    return isEn ? 'CA certificate must be PEM text' : 'CA 证书必须为 PEM 文本'
  }
  const needsClientPair = value.mutualTls || clientCert !== '' || clientKey !== '' || value.clearClientKey
  if (!needsClientPair) return null
  if (!clientCert) {
    return isEn ? 'Client certificate is required for mutual TLS' : '启用双向 TLS 时必须填写客户端证书'
  }
  if (!clientCert.includes('-----BEGIN CERTIFICATE-----')) {
    return isEn ? 'Client certificate must be PEM text' : '客户端证书必须为 PEM 文本'
  }
  if (!clientKey && !hasExistingKey) {
    return isEn ? 'Client private key is required for mutual TLS' : '启用双向 TLS 时必须填写客户端私钥'
  }
  if (clientKey && !/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(clientKey)) {
    return isEn ? 'Client private key must be PEM text' : '客户端私钥必须为 PEM 文本'
  }
  return null
}

export function TLSConfigFields({
  value,
  onChange,
  isEn,
  dsType,
  linkedUrl,
  onLinkedUrlChange,
}: {
  value: TLSFormValue
  onChange: (next: TLSFormValue) => void
  isEn: boolean
  dsType: string
  linkedUrl?: string
  onLinkedUrlChange?: (next: string) => void
}) {
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (value.enabled) setOpen(true)
  }, [value.enabled])

  const patch = (p: Partial<TLSFormValue>) => onChange({ ...value, ...p })
  const handleEnabledChange = (enabled: boolean) => {
    onChange({ ...value, enabled })
    if (onLinkedUrlChange && linkedUrl !== undefined) {
      const nextUrl = convertURLForTLS(dsType, linkedUrl, enabled)
      if (nextUrl !== linkedUrl) onLinkedUrlChange(nextUrl)
    }
  }
  const mutualRequired =
    value.enabled && (value.mutualTls || value.clientCert.trim() !== '' || value.clientKey.trim() !== '' || value.clearClientKey)
  const inputCls =
    'h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary'
  const areaCls =
    'w-full rounded-lg border border-border bg-surface p-2.5 font-mono text-[11px] text-fg outline-none focus:border-primary'

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-fg">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => handleEnabledChange(e.target.checked)}
          className="accent-primary"
        />
        <span>{isEn ? 'Enable TLS' : '启用 TLS'}</span>
      </label>
      {value.enabled ? (
        <details
          open={open}
          onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
          className="rounded-lg border border-border bg-bg/50 p-3.5"
        >
        <summary className="cursor-pointer select-none text-[11px] font-semibold text-primary">
          {isEn ? 'TLS configuration' : 'TLS 配置'}
        </summary>
        <div className="mt-3 space-y-3">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
            <input
              type="checkbox"
              checked={value.skipTlsVerify}
              onChange={(e) => patch({ skipTlsVerify: e.target.checked })}
              className="accent-primary"
            />
            <span>{isEn ? 'Skip TLS certificate verification' : '跳过 TLS 证书校验'}</span>
          </label>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-fg">
              {isEn ? 'Server name' : 'Server Name'}
            </label>
            <input
              value={value.serverName}
              onChange={(e) => patch({ serverName: e.target.value })}
              placeholder="mqtt.example.com"
              className={inputCls}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-fg">
              {isEn ? 'CA certificate (PEM text)' : 'CA 证书（粘贴 PEM 文本）'}
            </label>
            <textarea
              rows={3}
              value={value.caCert}
              onChange={(e) => patch({ caCert: e.target.value })}
              placeholder="-----BEGIN CERTIFICATE-----"
              spellCheck={false}
              className={areaCls}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
            <input
              type="checkbox"
              checked={value.mutualTls}
              onChange={(e) => patch({ mutualTls: e.target.checked })}
              className="accent-primary"
            />
            <span>{isEn ? 'Mutual TLS (client certificate)' : '双向 TLS（客户端证书）'}</span>
          </label>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-fg">
              {isEn ? 'Client certificate (PEM text)' : '客户端证书（粘贴 PEM 文本）'} {mutualRequired ? <span className="text-rose-500">*</span> : null}
            </label>
            <textarea
              rows={3}
              value={value.clientCert}
              onChange={(e) => patch({ clientCert: e.target.value })}
              placeholder="-----BEGIN CERTIFICATE-----"
              spellCheck={false}
              className={areaCls}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-fg">
              {isEn ? 'Client private key (PEM text)' : '客户端私钥（粘贴 PEM 文本）'} {mutualRequired ? <span className="text-rose-500">*</span> : null}
            </label>
            <textarea
              rows={3}
              value={value.clientKey}
              disabled={value.clearClientKey}
              onChange={(e) => patch({ clientKey: e.target.value, clearClientKey: false })}
              placeholder={
                value.hasExistingClientKey && !value.clearClientKey
                  ? isEn
                    ? 'Private key already configured; leave blank to keep it'
                    : '已配置私钥，留空则保持不变'
                  : '-----BEGIN PRIVATE KEY-----'
              }
              spellCheck={false}
              className={`${areaCls} disabled:opacity-50`}
            />
            {value.hasExistingClientKey ? (
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                <input
                  type="checkbox"
                  checked={value.clearClientKey}
                  onChange={(e) =>
                    patch({ clearClientKey: e.target.checked, clientKey: e.target.checked ? '' : value.clientKey })
                  }
                  className="accent-primary"
                />
                <span>{isEn ? 'Clear stored private key' : '清除已保存的私钥'}</span>
              </label>
            ) : null}
          </div>
        </div>
        </details>
      ) : null}
    </div>
  )
}
