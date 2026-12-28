import { NumberInput } from '@/components/NumberInput'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  Loader2,
  MoreHorizontal,
  Pencil,
  PlugZap,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { GatewaySelect } from '@/components/GatewaySelect'
import { IconActionButton } from '@/components/IconActionButton'
import { TruncatedCell } from '@/components/TruncatedCell'
import { toast } from '@/components/ToastHost'

import {
  createDatasource,
  deleteDatasource,
  listDatasources,
  syncDatasourceDatasets,
  testDatasourceById,
  testDatasourceConfig,
  updateDatasource,
  updateDatasourceStatus,
  type DatasourceItem,
  type DatasourceTestResult,
  type DatasourceType,
  type HarnsGatewayDatasourceConfig,
  type HarnsIoTDatasourceConfig,
  type HTTPDatasourceConfig,
} from '@/api/datasource-api'
import { useI18n } from '@/providers/I18nProvider'

interface HeaderRow {
  id: string
  key: string
  value: string
}

const DATASOURCE_TYPE_OPTIONS: Array<{
  value: DatasourceType
  label: string
  supported: boolean
}> = [
  { value: 'http', label: 'HTTP', supported: true },
  { value: 'harnsGateway', label: 'Harns Gateway', supported: true },
  { value: 'harnsIot', label: 'Harns IoT', supported: true },
  { value: 'database', label: 'Database', supported: false },
  { value: 'websocket', label: 'WebSocket', supported: false },
  { value: 'mqtt', label: 'MQTT', supported: true },
  { value: 'redis', label: 'Redis', supported: false },
  { value: 'kafka', label: 'Kafka', supported: false },
]

function formatTime(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('zh-CN', { hour12: false })
}

function getEndpointSummary(item: DatasourceItem): string {
  const cfg = item.config ?? {}
  if (item.type === 'http') {
    const base = typeof cfg.baseUrl === 'string' ? cfg.baseUrl : ''
    return base || '—'
  }
  if (item.type === 'harnsGateway' || item.type === 'harnsIot') {
    const server = typeof cfg.serverUrl === 'string' ? cfg.serverUrl : ''
    return server || '—'
  }
  if (typeof cfg.url === 'string' && cfg.url) return cfg.url
  if (typeof cfg.brokerUrl === 'string' && cfg.brokerUrl) return cfg.brokerUrl
  if (typeof cfg.host === 'string' && cfg.host) {
    const port = typeof cfg.port === 'number' ? `:${cfg.port}` : ''
    return `${cfg.host}${port}`
  }
  return '—'
}

function parseHTTPConfig(raw: Record<string, unknown> | undefined): {
  baseUrl: string
  healthPath: string
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
} {
  const baseUrl = typeof raw?.baseUrl === 'string' ? raw.baseUrl : ''
  const healthPath = typeof raw?.healthPath === 'string' ? raw.healthPath : ''
  const timeoutMs = typeof raw?.timeoutMs === 'number' && raw.timeoutMs > 0 ? raw.timeoutMs : 10000
  const skipTlsVerify =
    typeof raw?.skipTlsVerify === 'boolean'
      ? Boolean(raw.skipTlsVerify)
      : /^https:\/\//i.test(baseUrl.trim())
  const rawHeaders = raw?.headers && typeof raw.headers === 'object' ? (raw.headers as Record<string, unknown>) : {}
  const headers: HeaderRow[] = Object.entries(rawHeaders).map(([key, value], idx) => ({
    id: `hdr-${idx}-${key}`,
    key,
    value: typeof value === 'string' ? value : String(value ?? ''),
  }))
  return { baseUrl, healthPath, timeoutMs, skipTlsVerify, headers }
}

function buildHTTPConfig(form: {
  baseUrl: string
  healthPath: string
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
}): HTTPDatasourceConfig {
  const headers: Record<string, string> = {}
  for (const row of form.headers) {
    const k = row.key.trim()
    if (k) headers[k] = row.value
  }
  const cfg: HTTPDatasourceConfig = {
    baseUrl: form.baseUrl.trim(),
    timeoutMs: form.timeoutMs > 0 ? form.timeoutMs : 10000,
    skipTlsVerify: form.skipTlsVerify,
  }
  if (form.healthPath.trim()) cfg.healthPath = form.healthPath.trim()
  if (Object.keys(headers).length > 0) cfg.headers = headers
  return cfg
}

function parseHarnsGatewayConfig(raw: Record<string, unknown> | undefined): {
  serverUrl: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
} {
  const serverUrl = typeof raw?.serverUrl === 'string' ? raw.serverUrl : ''
  const healthUrl =
    typeof raw?.healthUrl === 'string' && raw.healthUrl.trim()
      ? raw.healthUrl
      : '/api/v1/health'
  const autoSyncDataset = Boolean(raw?.autoSyncDataset)
  const timeoutMs = typeof raw?.timeoutMs === 'number' && raw.timeoutMs > 0 ? raw.timeoutMs : 10000
  const skipTlsVerify = Boolean(raw?.skipTlsVerify)
  const rawHeaders =
    raw?.headers && typeof raw.headers === 'object' ? (raw.headers as Record<string, unknown>) : {}
  const headers: HeaderRow[] = Object.entries(rawHeaders).map(([key, value], idx) => ({
    id: `hdr-${idx}-${key}`,
    key,
    value: typeof value === 'string' ? value : String(value ?? ''),
  }))
  return { serverUrl, healthUrl, autoSyncDataset, timeoutMs, skipTlsVerify, headers }
}

function buildHarnsGatewayConfig(form: {
  serverUrl: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
}): HarnsGatewayDatasourceConfig {
  const headers: Record<string, string> = {}
  for (const row of form.headers) {
    const k = row.key.trim()
    if (k) headers[k] = row.value
  }
  const cfg: HarnsGatewayDatasourceConfig = {
    serverUrl: form.serverUrl.trim(),
    healthUrl: form.healthUrl.trim() || '/api/v1/health',
    autoSyncDataset: form.autoSyncDataset,
    timeoutMs: form.timeoutMs > 0 ? form.timeoutMs : 10000,
    skipTlsVerify: form.skipTlsVerify,
  }
  if (Object.keys(headers).length > 0) cfg.headers = headers
  return cfg
}

function parseHarnsIoTConfig(raw: Record<string, unknown> | undefined): {
  serverUrl: string
  authMode: 'account' | 'token'
  username: string
  password: string
  token: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
} {
  const serverUrl = typeof raw?.serverUrl === 'string' ? raw.serverUrl : ''
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const token = typeof raw?.token === 'string' ? raw.token : ''
  const authMode: 'account' | 'token' = token.trim() && !username.trim() ? 'token' : 'account'
  const healthUrl =
    typeof raw?.healthUrl === 'string' && raw.healthUrl.trim()
      ? raw.healthUrl
      : '/api/v1/health'
  const autoSyncDataset = raw?.autoSyncDataset !== false
  const timeoutMs = typeof raw?.timeoutMs === 'number' && raw.timeoutMs > 0 ? raw.timeoutMs : 10000
  const skipTlsVerify = Boolean(raw?.skipTlsVerify)
  const rawHeaders =
    raw?.headers && typeof raw.headers === 'object' ? (raw.headers as Record<string, unknown>) : {}
  const headers: HeaderRow[] = Object.entries(rawHeaders).map(([key, value], idx) => ({
    id: `hdr-${idx}-${key}`,
    key,
    value: typeof value === 'string' ? value : String(value ?? ''),
  }))
  return {
    serverUrl,
    authMode,
    username,
    password,
    token,
    healthUrl,
    autoSyncDataset,
    timeoutMs,
    skipTlsVerify,
    headers,
  }
}

function buildHarnsIoTConfig(form: {
  serverUrl: string
  authMode: 'account' | 'token'
  username: string
  password: string
  token: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
}): HarnsIoTDatasourceConfig {
  const headers: Record<string, string> = {}
  for (const row of form.headers) {
    const k = row.key.trim()
    if (k) headers[k] = row.value
  }
  const cfg: HarnsIoTDatasourceConfig = {
    serverUrl: form.serverUrl.trim(),
    healthUrl: form.healthUrl.trim() || '/api/v1/health',
    autoSyncDataset: form.autoSyncDataset,
    timeoutMs: form.timeoutMs > 0 ? form.timeoutMs : 10000,
    skipTlsVerify: form.skipTlsVerify,
  }
  if (form.authMode === 'token') {
    if (form.token.trim()) cfg.token = form.token.trim()
  } else {
    if (form.username.trim()) cfg.username = form.username.trim()
    if (form.password) cfg.password = form.password
  }
  if (Object.keys(headers).length > 0) cfg.headers = headers
  return cfg
}

function parseMQTTConfig(raw: Record<string, unknown> | undefined): {
  brokerUrl: string
  clientId: string
  username: string
  password: string
  keepAliveSec: number
  cleanSession: boolean
  qos: number
  skipTlsVerify: boolean
} {
  const brokerUrl = typeof raw?.brokerUrl === 'string' ? raw.brokerUrl : ''
  const clientId = typeof raw?.clientId === 'string' ? raw.clientId : ''
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const keepAliveSec = typeof raw?.keepAliveSec === 'number' && raw.keepAliveSec > 0 ? raw.keepAliveSec : 60
  const cleanSession = raw?.cleanSession !== false
  const qos = raw?.qos === 1 || raw?.qos === 2 ? raw.qos : 0
  const skipTlsVerify = Boolean(raw?.skipTlsVerify)
  return { brokerUrl, clientId, username, password, keepAliveSec, cleanSession, qos, skipTlsVerify }
}

function buildMQTTConfig(form: {
  brokerUrl: string
  clientId: string
  username: string
  password: string
  keepAliveSec: number
  cleanSession: boolean
  qos: number
  skipTlsVerify: boolean
}): Record<string, unknown> {
  const cfg: Record<string, unknown> = {
    brokerUrl: form.brokerUrl.trim(),
    keepAliveSec: form.keepAliveSec > 0 ? form.keepAliveSec : 60,
    cleanSession: form.cleanSession,
    qos: form.qos,
    skipTlsVerify: form.skipTlsVerify,
  }
  if (form.clientId.trim()) cfg.clientId = form.clientId.trim()
  if (form.username.trim()) cfg.username = form.username.trim()
  if (form.password) cfg.password = form.password
  return cfg
}

export function DatasourceManager({
  onOpenDatasets,
  onCreateDataset,
}: {
  onOpenDatasets?: (datasourceId: string) => void
  onCreateDataset?: (datasourceId: string, datasourceType: DatasourceType) => void
}) {
  const { locale } = useI18n()
  const apiLang = locale === 'en-US' ? 'en-US' : 'zh-CN'
  const isEn = locale === 'en-US'

  const [items, setItems] = useState<DatasourceItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DatasourceItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<DatasourceItem | null>(null)
  const [dsType, setDsType] = useState<DatasourceType>('http')
  const [name, setName] = useState('')
  const [idInput, setIdInput] = useState('')
  const [description, setDescription] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [healthPath, setHealthPath] = useState('')
  const [serverUrl, setServerUrl] = useState('')
  const [healthUrl, setHealthUrl] = useState('/api/v1/health')
  const [autoSyncDataset, setAutoSyncDataset] = useState(true)
  const [timeoutMs, setTimeoutMs] = useState(10000)
  const [skipTlsVerify, setSkipTlsVerify] = useState(false)
  const [headers, setHeaders] = useState<HeaderRow[]>([])
  const [iotAuthMode, setIotAuthMode] = useState<'account' | 'token'>('account')
  const [iotUsername, setIotUsername] = useState('')
  const [iotPassword, setIotPassword] = useState('')
  const [iotToken, setIotToken] = useState('')
  const [mqttBrokerUrl, setMqttBrokerUrl] = useState('')
  const [mqttClientId, setMqttClientId] = useState('')
  const [mqttUsername, setMqttUsername] = useState('')
  const [mqttPassword, setMqttPassword] = useState('')
  const [mqttKeepAliveSec, setMqttKeepAliveSec] = useState(60)
  const [mqttCleanSession, setMqttCleanSession] = useState(true)
  const [mqttQos, setMqttQos] = useState(0)
  const [mqttSkipTlsVerify, setMqttSkipTlsVerify] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testingForm, setTestingForm] = useState(false)
  const [testFeedback, setTestFeedback] = useState<DatasourceTestResult | null>(null)

  const pageSize = 20

  const fetchList = useCallback(async () => {
    setItems([])
    setTotal(0)
    setLoading(true)
    try {
      const res = await listDatasources(
        { page, pageSize, keyword, type: typeFilter, status: statusFilter },
        apiLang,
      )
      setItems(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '加载数据源列表失败')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, typeFilter, statusFilter, reloadToken, apiLang])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const applySearch = () => {
    setKeyword(keywordInput.trim())
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setTypeFilter('')
    setStatusFilter('')
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const openCreateModal = () => {
    setEditingItem(null)
    setDsType('http')
    setName('')
    setIdInput('')
    setDescription('')
    setBaseUrl('')
    setHealthPath('')
    setServerUrl('')
    setHealthUrl('/api/v1/health')
    setAutoSyncDataset(true)
    setTimeoutMs(10000)
    setSkipTlsVerify(false)
    setHeaders([])
    setIotAuthMode('account')
    setIotUsername('')
    setIotPassword('')
    setIotToken('')
    setMqttBrokerUrl('')
    setMqttClientId('')
    setMqttUsername('')
    setMqttPassword('')
    setMqttKeepAliveSec(60)
    setMqttCleanSession(true)
    setMqttQos(0)
    setMqttSkipTlsVerify(false)
    setTestFeedback(null)
    setModalOpen(true)
  }

  const openEditModal = (item: DatasourceItem) => {
    setEditingItem(item)
    setDsType(item.type)
    setName(item.name)
    setIdInput(item.id)
    setDescription(item.description ?? '')
    if (item.type === 'mqtt') {
      const parsed = parseMQTTConfig(item.config)
      setMqttBrokerUrl(parsed.brokerUrl)
      setMqttClientId(parsed.clientId)
      setMqttUsername(parsed.username)
      setMqttPassword(parsed.password)
      setMqttKeepAliveSec(parsed.keepAliveSec)
      setMqttCleanSession(parsed.cleanSession)
      setMqttQos(parsed.qos)
      setMqttSkipTlsVerify(parsed.skipTlsVerify)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setAutoSyncDataset(true)
      setTimeoutMs(10000)
      setSkipTlsVerify(false)
      setHeaders([])
    } else if (item.type === 'harnsGateway') {
      const parsed = parseHarnsGatewayConfig(item.config)
      setServerUrl(parsed.serverUrl)
      setHealthUrl(parsed.healthUrl)
      setAutoSyncDataset(parsed.autoSyncDataset)
      setTimeoutMs(parsed.timeoutMs)
      setSkipTlsVerify(parsed.skipTlsVerify)
      setHeaders(parsed.headers)
      setBaseUrl('')
      setHealthPath('')
    } else if (item.type === 'harnsIot') {
      const parsed = parseHarnsIoTConfig(item.config)
      setServerUrl(parsed.serverUrl)
      setIotAuthMode(parsed.authMode)
      setIotUsername(parsed.username)
      setIotPassword(parsed.password)
      setIotToken(parsed.token)
      setHealthUrl(parsed.healthUrl)
      setAutoSyncDataset(parsed.autoSyncDataset)
      setTimeoutMs(parsed.timeoutMs)
      setSkipTlsVerify(parsed.skipTlsVerify)
      setHeaders(parsed.headers)
      setBaseUrl('')
      setHealthPath('')
    } else {
      const parsed = parseHTTPConfig(item.config)
      setBaseUrl(parsed.baseUrl)
      setHealthPath(parsed.healthPath)
      setTimeoutMs(parsed.timeoutMs)
      setSkipTlsVerify(parsed.skipTlsVerify)
      setHeaders(parsed.headers)
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setAutoSyncDataset(true)
    }
    setTestFeedback(null)
    setModalOpen(true)
  }

  const addHeaderRow = (presetKey = '', presetValue = '') => {
    setHeaders((prev) => [
      ...prev,
      { id: `hdr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, key: presetKey, value: presetValue },
    ])
  }

  const updateHeaderRow = (id: string, patch: Partial<Pick<HeaderRow, 'key' | 'value'>>) => {
    setHeaders((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const removeHeaderRow = (id: string) => {
    setHeaders((prev) => prev.filter((row) => row.id !== id))
  }

  const buildCurrentConfig = (): Record<string, unknown> => {
    if (dsType === 'mqtt') {
      return buildMQTTConfig({
        brokerUrl: mqttBrokerUrl,
        clientId: mqttClientId,
        username: mqttUsername,
        password: mqttPassword,
        keepAliveSec: mqttKeepAliveSec,
        cleanSession: mqttCleanSession,
        qos: mqttQos,
        skipTlsVerify: mqttSkipTlsVerify,
      })
    }
    if (dsType === 'harnsGateway') {
      return buildHarnsGatewayConfig({
        serverUrl,
        healthUrl,
        autoSyncDataset,
        timeoutMs,
        skipTlsVerify,
        headers,
      }) as unknown as Record<string, unknown>
    }
    if (dsType === 'harnsIot') {
      return buildHarnsIoTConfig({
        serverUrl,
        authMode: iotAuthMode,
        username: iotUsername,
        password: iotPassword,
        token: iotToken,
        healthUrl,
        autoSyncDataset,
        timeoutMs,
        skipTlsVerify,
        headers,
      }) as unknown as Record<string, unknown>
    }
    return buildHTTPConfig({
      baseUrl,
      healthPath,
      timeoutMs,
      skipTlsVerify,
      headers,
    }) as unknown as Record<string, unknown>
  }

  const handleTestForm = async () => {
    if (dsType === 'http' && !baseUrl.trim()) {
      toast.error('请先填写服务器 URL')
      return
    }
    if (dsType === 'harnsGateway' && !serverUrl.trim()) {
      toast.error('请先填写 Harns Gateway 服务地址')
      return
    }
    if (dsType === 'harnsIot') {
      if (!serverUrl.trim()) {
        toast.error('请先填写 Harns IoT 平台服务地址')
        return
      }
      if (iotAuthMode === 'token' && !iotToken.trim()) {
        toast.error('请先填写 Harns IoT 访问 Token')
        return
      }
      if (iotAuthMode === 'account' && (!iotUsername.trim() || !iotPassword)) {
        toast.error('请先填写 Harns IoT 登录用户名和密码')
        return
      }
    }
    if (dsType === 'mqtt' && !mqttBrokerUrl.trim()) {
      toast.error('请先填写 MQTT Broker 地址')
      return
    }
    setTestingForm(true)
    setTestFeedback(null)
    try {
      const cfg = buildCurrentConfig()
      const res = await testDatasourceConfig({ type: dsType, config: cfg }, apiLang)
      setTestFeedback(res)
      const displayName = name.trim() || '数据源'
      if (res.connected) {
        toast.success(`${displayName} 健康检查通过`)
      } else {
        toast.error(`${displayName} 连接失败：${res.message}`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '连接测试失败')
    } finally {
      setTestingForm(false)
    }
  }

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('请填写数据源名称')
      return
    }
    if (dsType === 'http' && !baseUrl.trim()) {
      toast.error('请填写服务器 URL')
      return
    }
    if (dsType === 'harnsGateway' && !serverUrl.trim()) {
      toast.error('请填写 Harns Gateway 服务地址')
      return
    }
    if (dsType === 'harnsIot') {
      if (!serverUrl.trim()) {
        toast.error('请填写 Harns IoT 平台服务地址')
        return
      }
      if (iotAuthMode === 'token' && !iotToken.trim()) {
        toast.error('请填写 Harns IoT 访问 Token')
        return
      }
      if (iotAuthMode === 'account' && (!iotUsername.trim() || !iotPassword)) {
        toast.error('请填写 Harns IoT 登录用户名和密码')
        return
      }
    }
    if (dsType === 'mqtt' && !mqttBrokerUrl.trim()) {
      toast.error('请填写 MQTT Broker 地址')
      return
    }
    setSaving(true)
    try {
      const cfg = buildCurrentConfig()
      if (editingItem) {
        await updateDatasource(
          editingItem.id,
          {
            name: name.trim(),
            description: description.trim(),
            config: cfg,
          },
          apiLang,
        )
        toast.success('数据源更新成功')
      } else {
        await createDatasource(
          {
            id: idInput.trim() || undefined,
            name: name.trim(),
            type: dsType,
            description: description.trim(),
            config: cfg,
          },
          apiLang,
        )
        toast.success(
          dsType === 'harnsGateway' && autoSyncDataset
            ? '数据源创建成功，已同步网关采集通道数据集'
            : dsType === 'harnsIot' && autoSyncDataset
              ? '数据源创建成功，已同步物联网平台物模型数据集'
              : '数据源创建成功',
        )
      }
      setModalOpen(false)
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleSyncDatasets = async (item: DatasourceItem) => {
    setSyncingId(item.id)
    try {
      const res = await syncDatasourceDatasets(item.id, apiLang)
      toast.success(
        `「${item.name}」同步完成，新增 ${res.created} 个，更新 ${res.updated} 个`,
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '同步数据集失败')
    } finally {
      setSyncingId(null)
    }
  }

  const handleRowTest = async (item: DatasourceItem) => {
    setTestingId(item.id)
    try {
      const res = await testDatasourceById(item.id, apiLang)
      if (res.connected) {
        toast.success(`${item.name} 健康检查通过`)
      } else {
        toast.error(`${item.name} 连接失败：${res.message}`)
      }
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '测试连接失败')
    } finally {
      setTestingId(null)
    }
  }

  const handleToggleStatus = async (item: DatasourceItem) => {
    const nextStatus = item.status === 1 ? 0 : 1
    try {
      await updateDatasourceStatus(item.id, nextStatus, apiLang)
      toast.success(nextStatus === 1 ? '已启用数据源' : '已禁用数据源')
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '切换状态失败')
    }
  }

  const handleDelete = (item: DatasourceItem) => {
    setDeleteTarget(item)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteDatasource(deleteTarget.id, apiLang)
      toast.success('数据源已删除')
      setDeleteTarget(null)
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg p-5">
      {/* 顶部工具栏 */}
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
              placeholder="搜索数据源名称或描述…"
              className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={applySearch}
            className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            查询
          </button>
        </div>
        <button
          type="button"
          onClick={resetSearch}
          className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          重置
        </button>
        <GatewaySelect
          value={typeFilter}
          options={[
            { value: '', label: '全部类型' },
            ...DATASOURCE_TYPE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
          ]}
          onChange={(value) => {
            setTypeFilter(value)
            setPage(1)
          }}
          ariaLabel="数据源类型"
          className="w-[132px]"
        />
        <GatewaySelect
          value={statusFilter}
          options={[
            { value: '', label: '全部状态' },
            { value: '1', label: '已启用' },
            { value: '0', label: '已禁用' },
          ]}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(1)
          }}
          ariaLabel="数据源状态"
          className="w-[124px]"
        />
        <button
          type="button"
          onClick={() => void fetchList()}
          className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </button>
        <button
          type="button"
          onClick={openCreateModal}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          新建数据源
        </button>
      </div>

      {/* 列表表格 */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[820px] table-fixed border-collapse text-left text-sm">
            <thead className="sticky top-0 z-[3] bg-surface-2">
              <tr>
                <th className={`${thClass} w-[200px]`}>数据源名称</th>
                <th className={`${thClass} w-[130px]`}>类型</th>
                <th className={`${thClass} w-[260px]`}>连接地址</th>
                <th className={`${thClass} w-[120px]`}>连接状态</th>
                <th className={`${thClass} w-[160px]`}>最近连接时间</th>
                <th className={`${thClass} w-[80px]`}>启停</th>
                <th className={`${thClass} w-[110px]`}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    正在加载数据源…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    暂无数据
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const typeMeta = DATASOURCE_TYPE_OPTIONS.find((o) => o.value === item.type)
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-surface-2">
                      <td className={tdClass}>
                        <TruncatedCell text={item.name} className="font-medium" />
                      </td>
                      <td className={tdClass}>
                        <span className="flex min-w-0 items-center gap-1">
                          <Globe className="size-3.5 shrink-0 text-primary" />
                          <TruncatedCell text={typeMeta?.label ?? item.type} className="flex-1" />
                        </span>
                      </td>
                      <td className={tdClass}>
                        <TruncatedCell
                          text={getEndpointSummary(item)}
                          className="font-mono text-muted"
                        />
                      </td>
                      <td className={tdClass}>
                        {item.lastConnectStatus === 1 ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-3.5" /> 连接正常
                          </span>
                        ) : item.lastConnectStatus === 2 ? (
                          <span
                            title={item.lastConnectError || '连接失败'}
                            className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400"
                          >
                            <XCircle className="size-3.5" /> 连接异常
                          </span>
                        ) : (
                          <span className="text-muted">未测试</span>
                        )}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap text-muted`}>
                        {formatTime(item.lastConnectTime)}
                      </td>
                      <td className={tdClass}>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(item)}
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            item.status === 1 ? 'bg-emerald-500' : 'bg-border'
                          }`}
                          title={item.status === 1 ? '点击禁用' : '点击启用'}
                        >
                          <span
                            className={`size-4 rounded-full bg-white shadow transition-transform ${
                              item.status === 1 ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      <td className={tdClass}>
                        <div className="inline-flex items-center gap-1">
                          {onOpenDatasets ? (
                            <IconActionButton
                              label="查看数据集"
                              icon={<Table2 className="size-3.5" />}
                              onClick={() => onOpenDatasets(item.id)}
                            />
                          ) : null}
                          <IconActionButton
                            label="新增数据集"
                            icon={<Plus className="size-3.5" />}
                            onClick={() => onCreateDataset?.(item.id, item.type)}
                          />
                          <div className="relative">
                            <IconActionButton
                              label="更多"
                              active={openMenuId === item.id}
                              icon={<MoreHorizontal className="size-3.5" />}
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenMenuId((cur) => (cur === item.id ? null : item.id))
                              }}
                            />
                            {openMenuId === item.id ? (
                              <div
                                className="absolute right-0 top-full z-30 mt-1 w-32 rounded-lg border border-border bg-surface p-1 text-xs shadow-xl"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  disabled={testingId === item.id}
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    void handleRowTest(item)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2 disabled:opacity-50"
                                >
                                  {testingId === item.id ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <PlugZap className="size-3 text-primary" />
                                  )}
                                  <span>测试连接</span>
                                </button>
                                {item.type === 'harnsGateway' || item.type === 'harnsIot' ? (
                                  <button
                                    type="button"
                                    disabled={syncingId === item.id}
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      void handleSyncDatasets(item)
                                    }}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2 disabled:opacity-50"
                                  >
                                    {syncingId === item.id ? (
                                      <Loader2 className="size-3 animate-spin" />
                                    ) : (
                                      <RefreshCw className="size-3 text-primary" />
                                    )}
                                    <span>{item.type === 'harnsIot' ? '同步物模型' : '同步数据集'}</span>
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    openEditModal(item)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                                >
                                  <Pencil className="size-3 text-muted" />
                                  <span>编辑</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    void handleDelete(item)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                                >
                                  <Trash2 className="size-3" />
                                  <span>删除</span>
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏（对齐 Gateway Pagination） */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-border bg-surface px-4 py-2.5 text-[13px] text-muted">
          <span>共 {total} 条</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="上一页"
              className="flex size-8 items-center justify-center rounded border border-border-strong bg-surface text-fg transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-12 text-center text-[13px] text-fg">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="下一页"
              className="flex size-8 items-center justify-center rounded border border-border-strong bg-surface text-fg transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 新建 / 编辑数据源弹窗（全局主题自适应） */}
      {modalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-primary" />
                    <span className="text-sm font-semibold text-fg">
                      {editingItem ? '编辑数据源' : '新建数据源'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-hover hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {/* 数据源类型（编辑态锁定不可修改） */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-fg">
                      数据源类型 <span className="text-rose-500">*</span>
                      {editingItem ? <span className="ml-2 font-normal text-muted">（创建后不可修改）</span> : null}
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {DATASOURCE_TYPE_OPTIONS.map((opt) => {
                        const selected = dsType === opt.value
                        const disabled = Boolean(editingItem) || !opt.supported
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              if (!disabled) {
                                setDsType(opt.value)
                                setTestFeedback(null)
                              }
                            }}
                            className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition ${
                              selected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-bg text-fg hover:border-primary/50'
                            } ${disabled && !selected ? 'cursor-not-allowed opacity-45' : ''}`}
                          >
                            <span className="text-[11px] font-medium">{opt.label}</span>
                            {!opt.supported ? (
                              <span className="text-[9px] text-muted">即将支持</span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* 基础信息 */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-fg">
                      数据源名称 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="例如：园区能耗接口服务"
                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-fg">
                      ID
                    </label>
                    <input
                      value={idInput}
                      onChange={(e) => setIdInput(e.target.value)}
                      placeholder="留空自动生成"
                      disabled={Boolean(editingItem)}
                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                    />
                  </div>

                  {/* HTTP 专属配置 */}
                  {dsType === 'http' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">HTTP 连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          服务器 URL <span className="text-rose-500">*</span>
                        </label>
                        <input
                          value={baseUrl}
                          onChange={(e) => {
                            const next = e.target.value
                            setBaseUrl(next)
                            setTestFeedback(null)
                            if (/^https:\/\//i.test(next.trim())) setSkipTlsVerify(true)
                            else if (/^http:\/\//i.test(next.trim())) setSkipTlsVerify(false)
                          }}
                          placeholder="https://api.example.com/v1"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            连通探测路径 <span className="font-normal text-muted">（选填）</span>
                          </label>
                          <input
                            value={healthPath}
                            onChange={(e) => setHealthPath(e.target.value)}
                            placeholder="/health（留空直接探测服务器 URL）"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">超时时间 (ms)</label>
                          <NumberInput
                            min={1000}
                            max={60000}
                            step={500}
                            value={timeoutMs}
                            onChange={(e) => setTimeoutMs(Number(e.target.value) || 10000)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                        <input
                          type="checkbox"
                          checked={skipTlsVerify}
                          onChange={(e) => setSkipTlsVerify(e.target.checked)}
                          className="accent-primary"
                        />
                        <span>忽略 HTTPS TLS 证书校验（内网自签证书时勾选）</span>
                      </label>

                      {/* 公共请求头 */}
                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-[11px] font-medium text-fg">{isEn ? 'Headers' : '公共请求头'}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addHeaderRow()}
                            className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-primary hover:border-primary"
                          >
                            <Plus className="size-3" /> 添加请求头
                          </button>
                        </div>

                        {headers.length > 0 ? (
                          <div className="space-y-1.5">
                            {headers.map((row) => (
                              <div key={row.id} className="flex items-center gap-2">
                                <input
                                  value={row.key}
                                  onChange={(e) => updateHeaderRow(row.id, { key: e.target.value })}
                                  placeholder="Header 名称，如 Authorization"
                                  className="h-8 w-44 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg outline-none focus:border-primary"
                                />
                                <input
                                  value={row.value}
                                  onChange={(e) => updateHeaderRow(row.id, { value: e.target.value })}
                                  placeholder="Header 值，如 Bearer eyJ..."
                                  className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg outline-none focus:border-primary"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeHeaderRow(row.id)}
                                  className="rounded p-1.5 text-muted hover:bg-surface-hover hover:text-rose-500"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* Harns Gateway 专属配置 */}
                  {dsType === 'harnsGateway' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">Harns Gateway 连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          {isEn ? 'serverUrl' : '服务地址'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          value={serverUrl}
                          onChange={(e) => {
                            setServerUrl(e.target.value)
                            setTestFeedback(null)
                          }}
                          placeholder="http://127.0.0.1:8080"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'healthUrl' : '健康检查地址'}
                          </label>
                          <input
                            value={healthUrl}
                            onChange={(e) => {
                              setHealthUrl(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="/api/v1/health（支持相对路径或完整 URL）"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">超时时间 (ms)</label>
                          <NumberInput
                            min={1000}
                            max={60000}
                            step={500}
                            value={timeoutMs}
                            onChange={(e) => setTimeoutMs(Number(e.target.value) || 10000)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
                        <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-fg">
                          <input
                            type="checkbox"
                            checked={autoSyncDataset}
                            onChange={(e) => setAutoSyncDataset(e.target.checked)}
                            className="accent-primary"
                          />
                          <span>是否自动同步数据集</span>
                        </label>
                      </div>

                    </div>
                  ) : null}

                  {/* Harns IoT 专属配置 */}
                  {dsType === 'harnsIot' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">Harns IoT 物联网平台连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          {isEn ? 'serverUrl' : '平台服务地址'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          value={serverUrl}
                          onChange={(e) => {
                            const next = e.target.value
                            setServerUrl(next)
                            setTestFeedback(null)
                            if (/^https:\/\//i.test(next.trim())) setSkipTlsVerify(true)
                            else if (/^http:\/\//i.test(next.trim())) setSkipTlsVerify(false)
                          }}
                          placeholder="http://127.0.0.1:32300"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium text-fg">认证方式</label>
                        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setIotAuthMode('account')
                              setTestFeedback(null)
                            }}
                            className={`rounded-md px-3 py-1 transition ${
                              iotAuthMode === 'account'
                                ? 'bg-primary font-medium text-primary-fg'
                                : 'text-muted hover:text-fg'
                            }`}
                          >
                            账号密码登录
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIotAuthMode('token')
                              setTestFeedback(null)
                            }}
                            className={`rounded-md px-3 py-1 transition ${
                              iotAuthMode === 'token'
                                ? 'bg-primary font-medium text-primary-fg'
                                : 'text-muted hover:text-fg'
                            }`}
                          >
                            访问 Token
                          </button>
                        </div>
                      </div>

                      {iotAuthMode === 'account' ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-fg">
                              用户名 <span className="text-rose-500">*</span>
                            </label>
                            <input
                              value={iotUsername}
                              onChange={(e) => {
                                setIotUsername(e.target.value)
                                setTestFeedback(null)
                              }}
                              placeholder="例如：admin"
                              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-fg">
                              密码 <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="password"
                              value={iotPassword}
                              onChange={(e) => {
                                setIotPassword(e.target.value)
                                setTestFeedback(null)
                              }}
                              placeholder="请输入物联网平台密码"
                              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            Bearer Token <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="password"
                            value={iotToken}
                            onChange={(e) => {
                              setIotToken(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="eyJhbGciOiJIUzI1NiIs..."
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'healthUrl' : '健康检查地址'}
                          </label>
                          <input
                            value={healthUrl}
                            onChange={(e) => {
                              setHealthUrl(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="/api/v1/health"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">超时时间 (ms)</label>
                          <NumberInput
                            min={1000}
                            max={60000}
                            step={500}
                            value={timeoutMs}
                            onChange={(e) => setTimeoutMs(Number(e.target.value) || 10000)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                        <input
                          type="checkbox"
                          checked={skipTlsVerify}
                          onChange={(e) => setSkipTlsVerify(e.target.checked)}
                          className="accent-primary"
                        />
                        <span>忽略 HTTPS TLS 证书校验（内网自签证书时勾选）</span>
                      </label>

                      <div className="space-y-1 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
                        <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-fg">
                          <input
                            type="checkbox"
                            checked={autoSyncDataset}
                            onChange={(e) => setAutoSyncDataset(e.target.checked)}
                            className="accent-primary"
                          />
                          <span>自动将物模型同步为数据集（1 个物模型 = 1 个数据集）</span>
                        </label>
                        <div className="pl-5 text-[10px] text-muted">
                          物模型下的具体设备在画布绑定或预览时实时拉取，新增设备无需重新同步数据集
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* MQTT 专属配置 */}
                  {dsType === 'mqtt' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">MQTT 连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          Broker 地址 <span className="text-rose-500">*</span>
                        </label>
                        <input
                          value={mqttBrokerUrl}
                          onChange={(e) => {
                            setMqttBrokerUrl(e.target.value)
                            setTestFeedback(null)
                          }}
                          placeholder="tcp://127.0.0.1:1883"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">Client ID</label>
                          <input
                            value={mqttClientId}
                            onChange={(e) => setMqttClientId(e.target.value)}
                            placeholder="留空自动生成"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">Keep Alive (秒)</label>
                          <NumberInput
                            min={1}
                            max={3600}
                            step={1}
                            value={mqttKeepAliveSec}
                            onChange={(e) => setMqttKeepAliveSec(Number(e.target.value) || 60)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">用户名</label>
                          <input
                            value={mqttUsername}
                            onChange={(e) => setMqttUsername(e.target.value)}
                            placeholder="可选"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">密码</label>
                          <input
                            type="password"
                            value={mqttPassword}
                            onChange={(e) => setMqttPassword(e.target.value)}
                            placeholder="可选"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">QoS</label>
                          <select
                            value={mqttQos}
                            onChange={(e) => setMqttQos(Number(e.target.value) || 0)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          >
                            <option value={0}>0</option>
                            <option value={1}>1</option>
                            <option value={2}>2</option>
                          </select>
                        </div>
                        <div className="flex flex-col justify-end gap-1.5 pb-1 text-[11px] text-fg">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={mqttCleanSession}
                              onChange={(e) => setMqttCleanSession(e.target.checked)}
                              className="accent-primary"
                            />
                            <span>Clean Session</span>
                          </label>
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={mqttSkipTlsVerify}
                              onChange={(e) => setMqttSkipTlsVerify(e.target.checked)}
                              className="accent-primary"
                            />
                            <span>忽略 TLS 证书校验</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* 描述 */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-fg">描述</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="可选，记录该数据源的用途或维护人"
                      className="w-full rounded-lg border border-border bg-bg p-2.5 text-xs text-fg outline-none focus:border-primary"
                    />
                  </div>

                  {/* 测试连接反馈 */}
                  {testFeedback ? (
                    <div
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                        testFeedback.connected
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {testFeedback.connected ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      ) : (
                        <XCircle className="mt-0.5 size-4 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">
                          {name.trim() || '数据源'} {testFeedback.connected ? '健康检查通过' : '连接失败'}
                        </div>
                        {!testFeedback.connected ? (
                          <div className="mt-0.5 break-all opacity-90">{testFeedback.message}</div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 底部按钮 */}
                <div className="flex items-center justify-between border-t border-border bg-bg/60 px-5 py-3">
                  <button
                    type="button"
                    disabled={testingForm}
                    onClick={() => void handleTestForm()}
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg transition hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    {testingForm ? <Loader2 className="size-3.5 animate-spin" /> : <PlugZap className="size-3.5" />}
                    测试连接
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-lg border border-border bg-surface px-4 py-1.5 text-xs text-fg hover:bg-surface-hover"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      {editingItem ? '保存修改' : '创建'}
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="确认删除数据源"
        description={
          deleteTarget ? (
            <>
              确定要删除数据源 <span className="font-semibold text-fg">{deleteTarget.name}</span>{' '}
              吗？删除后无法恢复。
            </>
          ) : null
        }
        loading={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(null)
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
