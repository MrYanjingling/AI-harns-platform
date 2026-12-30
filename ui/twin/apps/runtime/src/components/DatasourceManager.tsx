import { NumberInput } from '@/components/NumberInput'
import {
  CheckCircle2,
  CircleHelp,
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
import { StandardSelect } from '@/components/StandardSelect'
import { Pagination } from '@harns/core/pagination'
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
  type RedisDatasourceConfig,
} from '@/api/datasource-api'
import { useI18n } from '@/providers/I18nProvider'

interface HeaderRow {
  id: string
  key: string
  value: string
}

function AutoSyncHelp({ text }: { text: string }) {
  return (
    <span className="group absolute top-0 right-0 inline-flex shrink-0">
      <CircleHelp
        aria-label={text}
        className="size-3.5 cursor-help text-muted transition-colors group-hover:text-primary"
        strokeWidth={2}
      />
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-50 mt-1.5 hidden w-64 rounded-lg border border-border bg-surface p-2 text-[10px] leading-4 font-normal text-fg shadow-xl group-hover:block"
      >
        {text}
      </span>
    </span>
  )
}


const DATASOURCE_TYPE_OPTIONS: Array<{
  value: DatasourceType
  label: string
  supported: boolean
}> = [
  { value: 'http', label: 'HTTP', supported: true },
  { value: 'harnsGateway', label: 'Harns Gateway', supported: true },
  { value: 'harnsIot', label: 'Harns IoT', supported: true },
  { value: 'database', label: 'Database', supported: true },
  { value: 'websocket', label: 'WebSocket', supported: true },
  { value: 'mqtt', label: 'MQTT', supported: true },
  { value: 'redis', label: 'Redis', supported: true },
  { value: 'kafka', label: 'Kafka', supported: true },
]

const DB_TYPE_OPTIONS: Array<{ value: string; label: string; port: number }> = [
  { value: 'mysql', label: 'MySQL', port: 3306 },
  { value: 'postgresql', label: 'PostgreSQL', port: 5432 },
  { value: 'oracle', label: 'Oracle', port: 1521 },
  { value: 'sqlserver', label: 'SQL Server', port: 1433 },
  { value: 'tdengine', label: 'TDengine', port: 6030 },
  { value: 'influxdb', label: 'InfluxDB', port: 8086 },
  { value: 'clickhouse', label: 'ClickHouse', port: 8123 },
  { value: 'dm', label: '达梦 DM', port: 5236 },
  { value: 'kingbase', label: '人大金仓', port: 54321 },
]

function defaultDBPort(dbType: string): number {
  return DB_TYPE_OPTIONS.find((item) => item.value === dbType)?.port ?? 3306
}

function formatHostPort(host: string, port: number): string {
  if (!host) return ''
  return port > 0 ? `${host}:${port}` : host
}

function parseHostPort(raw: string, fallbackPort: number): { host: string; port: number } {
  const value = raw.trim()
  if (!value) return { host: '', port: fallbackPort }
  if (value.startsWith('[')) {
    const end = value.indexOf(']')
    if (end > 0) {
      const host = value.slice(1, end)
      const portText = value.slice(end + 1).replace(/^:/, '')
      const port = Number(portText)
      return { host, port: Number.isFinite(port) && port > 0 ? port : fallbackPort }
    }
  }
  const firstColon = value.indexOf(':')
  const lastColon = value.lastIndexOf(':')
  if (firstColon > 0 && firstColon === lastColon) {
    const port = Number(value.slice(lastColon + 1))
    if (Number.isFinite(port) && port > 0) {
      return { host: value.slice(0, lastColon), port }
    }
  }
  return { host: value, port: fallbackPort }
}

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
  if (Array.isArray(cfg.brokers)) {
    const brokers = cfg.brokers.map((item) => String(item)).filter(Boolean)
    if (brokers.length > 0) return brokers.join(', ')
  }
  if (Array.isArray(cfg.addresses)) {
    const addresses = cfg.addresses.map((item) => String(item)).filter(Boolean)
    if (addresses.length > 0) return addresses.join(', ')
  }
  if (typeof cfg.url === 'string' && cfg.url) return cfg.url
  if (typeof cfg.brokerUrl === 'string' && cfg.brokerUrl) return cfg.brokerUrl
  if (typeof cfg.address === 'string' && cfg.address) return cfg.address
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
  gatewayId: string
  secret: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
} {
  const serverUrl = typeof raw?.serverUrl === 'string' ? raw.serverUrl : ''
  const gatewayId = typeof raw?.gatewayId === 'string' ? raw.gatewayId : ''
  const secret = typeof raw?.secret === 'string' ? raw.secret : ''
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
  return { serverUrl, gatewayId, secret, healthUrl, autoSyncDataset, timeoutMs, skipTlsVerify, headers }
}

function buildHarnsGatewayConfig(form: {
  serverUrl: string
  gatewayId: string
  secret: string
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
    gatewayId: form.gatewayId.trim(),
    secret: form.secret.trim(),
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
  clientId: string
  clientSecret: string
  healthUrl: string
  autoSyncDataset: boolean
  timeoutMs: number
  skipTlsVerify: boolean
  headers: HeaderRow[]
} {
  const serverUrl = typeof raw?.serverUrl === 'string' ? raw.serverUrl : ''
  const clientId = typeof raw?.clientId === 'string' ? raw.clientId : ''
  const clientSecret = typeof raw?.clientSecret === 'string' ? raw.clientSecret : ''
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
  return { serverUrl, clientId, clientSecret, healthUrl, autoSyncDataset, timeoutMs, skipTlsVerify, headers }
}

function buildHarnsIoTConfig(form: {
  serverUrl: string
  clientId: string
  clientSecret: string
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
    clientId: form.clientId.trim(),
    clientSecret: form.clientSecret.trim(),
    healthUrl: form.healthUrl.trim() || '/api/v1/health',
    autoSyncDataset: form.autoSyncDataset,
    timeoutMs: form.timeoutMs > 0 ? form.timeoutMs : 10000,
    skipTlsVerify: form.skipTlsVerify,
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
  autoSyncDataset: boolean
} {
  const brokerUrl = typeof raw?.brokerUrl === 'string' ? raw.brokerUrl : ''
  const clientId = typeof raw?.clientId === 'string' ? raw.clientId : ''
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const keepAliveSec = typeof raw?.keepAliveSec === 'number' && raw.keepAliveSec > 0 ? raw.keepAliveSec : 60
  const cleanSession = raw?.cleanSession !== false
  const qos = raw?.qos === 1 || raw?.qos === 2 ? raw.qos : 0
  const skipTlsVerify = Boolean(raw?.skipTlsVerify)
  const autoSyncDataset = Boolean(raw?.autoSyncDataset)
  return { brokerUrl, clientId, username, password, keepAliveSec, cleanSession, qos, skipTlsVerify, autoSyncDataset }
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
  autoSyncDataset: boolean
}): Record<string, unknown> {
  const cfg: Record<string, unknown> = {
    brokerUrl: form.brokerUrl.trim(),
    keepAliveSec: form.keepAliveSec > 0 ? form.keepAliveSec : 60,
    cleanSession: form.cleanSession,
    qos: form.qos,
    skipTlsVerify: form.skipTlsVerify,
    autoSyncDataset: form.autoSyncDataset,
  }
  if (form.clientId.trim()) cfg.clientId = form.clientId.trim()
  if (form.username.trim()) cfg.username = form.username.trim()
  if (form.password) cfg.password = form.password
  return cfg
}

function parseRedisConfig(raw: Record<string, unknown> | undefined): {
  mode: 'single' | 'cluster' | 'sentinel'
  addresses: string[]
  masterName: string
  db: number
  username: string
  password: string
  maxActive: number | ''
  timeoutMs: number
} {
  const mode =
    raw?.mode === 'cluster' ? 'cluster' : raw?.mode === 'sentinel' ? 'sentinel' : 'single'
  const rawAddresses = Array.isArray(raw?.addresses) ? raw.addresses : []
  const addresses = rawAddresses.map((item) => String(item)).filter(Boolean)
  const masterName = typeof raw?.masterName === 'string' ? raw.masterName : ''
  const db = typeof raw?.db === 'number' && raw.db >= 0 ? raw.db : 0
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const maxActive = typeof raw?.maxActive === 'number' && raw.maxActive > 0 ? raw.maxActive : ''
  const timeoutMs = typeof raw?.timeoutMs === 'number' && raw.timeoutMs > 0 ? raw.timeoutMs : 3000
  return { mode, addresses, masterName, db, username, password, maxActive, timeoutMs }
}

function parseRedisAddressLines(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildRedisConfig(form: {
  mode: 'single' | 'cluster' | 'sentinel'
  address: string
  addresses: string
  masterName: string
  db: number
  username: string
  password: string
  maxActive: number | ''
  timeoutMs: number
}): RedisDatasourceConfig {
  const addresses =
    form.mode === 'single'
      ? [form.address.trim()].filter(Boolean)
      : parseRedisAddressLines(form.addresses)
  const cfg: RedisDatasourceConfig = {
    mode: form.mode,
    addresses,
    db: form.db >= 0 ? form.db : 0,
    maxActive: form.maxActive === '' || form.maxActive <= 0 ? 8 : form.maxActive,
    timeoutMs: form.timeoutMs > 0 ? form.timeoutMs : 3000,
  }
  if (form.mode === 'sentinel' && form.masterName.trim()) cfg.masterName = form.masterName.trim()
  if (form.username.trim()) cfg.username = form.username.trim()
  if (form.password) cfg.password = form.password
  return cfg
}

function parseDatabaseConfig(raw: Record<string, unknown> | undefined): {
  address: string
  database: string
  schema: string
  username: string
  password: string
  params: string
  maxOpenConns: number | ''
} {
  const dbType = typeof raw?.dbType === 'string' && raw.dbType ? raw.dbType : 'mysql'
  const rawAddress = typeof raw?.address === 'string' ? raw.address : ''
  const address = rawAddress || formatHostPort('', defaultDBPort(dbType))
  const database = typeof raw?.database === 'string' ? raw.database : ''
  const schema = typeof raw?.schema === 'string' ? raw.schema : ''
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const params = typeof raw?.params === 'string' ? raw.params : ''
  const maxOpenConns =
    typeof raw?.maxOpenConns === 'number' && raw.maxOpenConns > 0 ? raw.maxOpenConns : ''
  return { address, database, schema, username, password, params, maxOpenConns }
}

function buildDatabaseConfig(form: {
  address: string
  database: string
  schema: string
  username: string
  password: string
  params: string
  maxOpenConns: number | ''
}): Record<string, unknown> {
  const cfg: Record<string, unknown> = {
    address: form.address.trim(),
    database: form.database.trim(),
    username: form.username.trim(),
    maxOpenConns: form.maxOpenConns === '' || form.maxOpenConns <= 0 ? 10 : form.maxOpenConns,
  }
  if (form.schema.trim()) cfg.schema = form.schema.trim()
  if (form.password) cfg.password = form.password
  if (form.params.trim()) cfg.params = form.params.trim()
  return cfg
}

function parseWebSocketConfig(raw: Record<string, unknown> | undefined): {
  url: string
  token: string
  heartbeatIntervalMs: number
  reconnectIntervalMs: number
  headers: HeaderRow[]
} {
  const url = typeof raw?.url === 'string' ? raw.url : ''
  const token = typeof raw?.token === 'string' ? raw.token : ''
  const heartbeatIntervalMs =
    typeof raw?.heartbeatIntervalMs === 'number' && raw.heartbeatIntervalMs > 0
      ? raw.heartbeatIntervalMs
      : 30000
  const reconnectIntervalMs =
    typeof raw?.reconnectIntervalMs === 'number' && raw.reconnectIntervalMs > 0
      ? raw.reconnectIntervalMs
      : 5000
  const rawHeaders =
    raw?.headers && typeof raw.headers === 'object' ? (raw.headers as Record<string, unknown>) : {}
  const headers: HeaderRow[] = Object.entries(rawHeaders).map(([key, value], idx) => ({
    id: `ws-hdr-${idx}-${key}`,
    key,
    value: typeof value === 'string' ? value : String(value ?? ''),
  }))
  return { url, token, heartbeatIntervalMs, reconnectIntervalMs, headers }
}

function buildWebSocketConfig(form: {
  url: string
  token: string
  heartbeatIntervalMs: number
  reconnectIntervalMs: number
  headers: HeaderRow[]
}): Record<string, unknown> {
  const headers: Record<string, string> = {}
  for (const row of form.headers) {
    const k = row.key.trim()
    if (k) headers[k] = row.value
  }
  const cfg: Record<string, unknown> = {
    url: form.url.trim(),
    heartbeatIntervalMs: form.heartbeatIntervalMs > 0 ? form.heartbeatIntervalMs : 30000,
    reconnectIntervalMs: form.reconnectIntervalMs > 0 ? form.reconnectIntervalMs : 5000,
  }
  if (form.token.trim()) cfg.token = form.token.trim()
  if (Object.keys(headers).length > 0) cfg.headers = headers
  return cfg
}

function parseKafkaConfig(raw: Record<string, unknown> | undefined): {
  brokers: string
  clientId: string
  groupId: string
  saslMechanism: string
  username: string
  password: string
  tls: boolean
  skipTlsVerify: boolean
} {
  const brokers = Array.isArray(raw?.brokers)
    ? raw.brokers.map((item) => String(item)).join(', ')
    : typeof raw?.brokers === 'string'
      ? raw.brokers
      : ''
  const clientId = typeof raw?.clientId === 'string' ? raw.clientId : ''
  const groupId = typeof raw?.groupId === 'string' ? raw.groupId : ''
  const saslMechanism =
    typeof raw?.saslMechanism === 'string' && raw.saslMechanism ? raw.saslMechanism : 'none'
  const username = typeof raw?.username === 'string' ? raw.username : ''
  const password = typeof raw?.password === 'string' ? raw.password : ''
  const tls = Boolean(raw?.tls)
  const skipTlsVerify = Boolean(raw?.skipTlsVerify)
  return { brokers, clientId, groupId, saslMechanism, username, password, tls, skipTlsVerify }
}

function buildKafkaConfig(form: {
  brokers: string
  clientId: string
  groupId: string
  saslMechanism: string
  username: string
  password: string
  tls: boolean
  skipTlsVerify: boolean
}): Record<string, unknown> {
  const brokers = form.brokers
    .split(/[,\n;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
  const cfg: Record<string, unknown> = {
    brokers,
    saslMechanism: form.saslMechanism || 'none',
    tls: form.tls,
    skipTlsVerify: form.skipTlsVerify,
  }
  if (form.clientId.trim()) cfg.clientId = form.clientId.trim()
  if (form.groupId.trim()) cfg.groupId = form.groupId.trim()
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
  const L = (zh: string, en: string) => (isEn ? en : zh)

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
  const [gatewayId, setGatewayId] = useState('')
  const [gatewaySecret, setGatewaySecret] = useState('')
  const [healthUrl, setHealthUrl] = useState('/api/v1/health')
  const [autoSyncDataset, setAutoSyncDataset] = useState(true)
  const [timeoutMs, setTimeoutMs] = useState(10000)
  const [skipTlsVerify, setSkipTlsVerify] = useState(false)
  const [headers, setHeaders] = useState<HeaderRow[]>([])
  const [iotClientId, setIotClientId] = useState('')
  const [iotClientSecret, setIotClientSecret] = useState('')
  const [mqttBrokerUrl, setMqttBrokerUrl] = useState('')
  const [mqttClientId, setMqttClientId] = useState('')
  const [mqttUsername, setMqttUsername] = useState('')
  const [mqttPassword, setMqttPassword] = useState('')
  const [mqttKeepAliveSec, setMqttKeepAliveSec] = useState(60)
  const [mqttCleanSession, setMqttCleanSession] = useState(true)
  const [mqttQos, setMqttQos] = useState(0)
  const [mqttSkipTlsVerify, setMqttSkipTlsVerify] = useState(false)
  const [redisMode, setRedisMode] = useState<'single' | 'cluster' | 'sentinel'>('single')
  const [redisAddress, setRedisAddress] = useState('')
  const [redisAddresses, setRedisAddresses] = useState('')
  const [redisMasterName, setRedisMasterName] = useState('')
  const [redisDb, setRedisDb] = useState(0)
  const [redisUsername, setRedisUsername] = useState('')
  const [redisPassword, setRedisPassword] = useState('')
  const [redisMaxActive, setRedisMaxActive] = useState<number | ''>('')
  const [redisTimeoutMs, setRedisTimeoutMs] = useState(3000)
  const [dbType, setDbType] = useState('mysql')
  const [dbAddress, setDbAddress] = useState('')
  const [dbDatabase, setDbDatabase] = useState('')
  const [dbSchema, setDbSchema] = useState('')
  const [dbUsername, setDbUsername] = useState('')
  const [dbPassword, setDbPassword] = useState('')
  const [dbParams, setDbParams] = useState('')
  const [dbMaxOpenConns, setDbMaxOpenConns] = useState<number | ''>('')
  const [wsUrl, setWsUrl] = useState('')
  const [wsToken, setWsToken] = useState('')
  const [wsHeartbeatMs, setWsHeartbeatMs] = useState(30000)
  const [wsReconnectMs, setWsReconnectMs] = useState(5000)
  const [kafkaBrokers, setKafkaBrokers] = useState('')
  const [kafkaClientId, setKafkaClientId] = useState('')
  const [kafkaGroupId, setKafkaGroupId] = useState('')
  const [kafkaSaslMechanism, setKafkaSaslMechanism] = useState('none')
  const [kafkaUsername, setKafkaUsername] = useState('')
  const [kafkaPassword, setKafkaPassword] = useState('')
  const [kafkaTls, setKafkaTls] = useState(false)
  const [kafkaSkipTlsVerify, setKafkaSkipTlsVerify] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testingForm, setTestingForm] = useState(false)
  const [testFeedback, setTestFeedback] = useState<DatasourceTestResult | null>(null)

  const [pageSize, setPageSize] = useState(20)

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
  }, [page, pageSize, keyword, typeFilter, statusFilter, reloadToken, apiLang])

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
    setGatewayId('')
    setGatewaySecret('')
    setHealthUrl('/api/v1/health')
    setAutoSyncDataset(true)
    setTimeoutMs(10000)
    setSkipTlsVerify(false)
    setHeaders([])
    setIotClientId('')
    setIotClientSecret('')
    setMqttBrokerUrl('')
    setMqttClientId('')
    setMqttUsername('')
    setMqttPassword('')
    setMqttKeepAliveSec(60)
    setMqttCleanSession(true)
    setMqttQos(0)
    setMqttSkipTlsVerify(false)
    setRedisMode('single')
    setRedisAddress('')
    setRedisAddresses('')
    setRedisMasterName('')
    setRedisDb(0)
    setRedisUsername('')
    setRedisPassword('')
    setRedisMaxActive('')
    setRedisTimeoutMs(3000)
    setDbType('mysql')
    setDbAddress('')
    setDbDatabase('')
    setDbSchema('')
    setDbUsername('')
    setDbPassword('')
    setDbParams('')
    setDbMaxOpenConns('')
    setWsUrl('')
    setWsToken('')
    setWsHeartbeatMs(30000)
    setWsReconnectMs(5000)
    setKafkaBrokers('')
    setKafkaClientId('')
    setKafkaGroupId('')
    setKafkaSaslMechanism('none')
    setKafkaUsername('')
    setKafkaPassword('')
    setKafkaTls(false)
    setKafkaSkipTlsVerify(false)
    setTestFeedback(null)
    setModalOpen(true)
  }

  const openEditModal = (item: DatasourceItem) => {
    setEditingItem(item)
    setDsType(item.type)
    setName(item.name)
    setIdInput(item.id)
    setDescription(item.description ?? '')
    if (item.type === 'database') {
      const parsed = parseDatabaseConfig(item.config)
      const nextDbType = item.dbType || 'mysql'
      setDbType(nextDbType)
      setDbAddress(parsed.address)
      setDbDatabase(parsed.database)
      setDbSchema(parsed.schema)
      setDbUsername(parsed.username)
      setDbPassword(parsed.password)
      setDbParams(parsed.params)
      setDbMaxOpenConns(parsed.maxOpenConns)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setHeaders([])
    } else if (item.type === 'websocket') {
      const parsed = parseWebSocketConfig(item.config)
      setWsUrl(parsed.url)
      setWsToken(parsed.token)
      setWsHeartbeatMs(parsed.heartbeatIntervalMs)
      setWsReconnectMs(parsed.reconnectIntervalMs)
      setHeaders(parsed.headers)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
    } else if (item.type === 'kafka') {
      const parsed = parseKafkaConfig(item.config)
      setKafkaBrokers(parsed.brokers)
      setKafkaClientId(parsed.clientId)
      setKafkaGroupId(parsed.groupId)
      setKafkaSaslMechanism(parsed.saslMechanism)
      setKafkaUsername(parsed.username)
      setKafkaPassword(parsed.password)
      setKafkaTls(parsed.tls)
      setKafkaSkipTlsVerify(parsed.skipTlsVerify)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setHeaders([])
    } else if (item.type === 'mqtt') {
      const parsed = parseMQTTConfig(item.config)
      setMqttBrokerUrl(parsed.brokerUrl)
      setMqttClientId(parsed.clientId)
      setMqttUsername(parsed.username)
      setMqttPassword(parsed.password)
      setMqttKeepAliveSec(parsed.keepAliveSec)
      setMqttCleanSession(parsed.cleanSession)
      setMqttQos(parsed.qos)
      setMqttSkipTlsVerify(parsed.skipTlsVerify)
      setAutoSyncDataset(parsed.autoSyncDataset)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setTimeoutMs(10000)
      setSkipTlsVerify(false)
      setHeaders([])
    } else if (item.type === 'harnsGateway') {
      const parsed = parseHarnsGatewayConfig(item.config)
      setServerUrl(parsed.serverUrl)
      setGatewayId(parsed.gatewayId)
      setGatewaySecret(parsed.secret)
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
      setIotClientId(parsed.clientId)
      setIotClientSecret(parsed.clientSecret)
      setHealthUrl(parsed.healthUrl)
      setAutoSyncDataset(parsed.autoSyncDataset)
      setTimeoutMs(parsed.timeoutMs)
      setSkipTlsVerify(parsed.skipTlsVerify)
      setHeaders(parsed.headers)
      setBaseUrl('')
      setHealthPath('')
    } else if (item.type === 'redis') {
      const parsed = parseRedisConfig(item.config)
      setRedisMode(parsed.mode)
      setRedisAddress(parsed.addresses[0] ?? '')
      setRedisAddresses(parsed.addresses.join('\n'))
      setRedisMasterName(parsed.masterName)
      setRedisDb(parsed.db)
      setRedisUsername(parsed.username)
      setRedisPassword(parsed.password)
      setRedisMaxActive(parsed.maxActive)
      setRedisTimeoutMs(parsed.timeoutMs)
      setBaseUrl('')
      setHealthPath('')
      setServerUrl('')
      setHealthUrl('/api/v1/health')
      setHeaders([])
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
    if (dsType === 'database') {
      return buildDatabaseConfig({
        address: dbAddress,
        database: dbDatabase,
        schema: dbSchema,
        username: dbUsername,
        password: dbPassword,
        params: dbParams,
        maxOpenConns: dbMaxOpenConns,
      })
    }
    if (dsType === 'websocket') {
      return buildWebSocketConfig({
        url: wsUrl,
        token: wsToken,
        heartbeatIntervalMs: wsHeartbeatMs,
        reconnectIntervalMs: wsReconnectMs,
        headers,
      })
    }
    if (dsType === 'kafka') {
      return buildKafkaConfig({
        brokers: kafkaBrokers,
        clientId: kafkaClientId,
        groupId: kafkaGroupId,
        saslMechanism: kafkaSaslMechanism,
        username: kafkaUsername,
        password: kafkaPassword,
        tls: kafkaTls,
        skipTlsVerify: kafkaSkipTlsVerify,
      })
    }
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
        autoSyncDataset,
      })
    }
    if (dsType === 'redis') {
      return buildRedisConfig({
        mode: redisMode,
        address: redisAddress,
        addresses: redisAddresses,
        masterName: redisMasterName,
        db: redisDb,
        username: redisUsername,
        password: redisPassword,
        maxActive: redisMaxActive,
        timeoutMs: redisTimeoutMs,
      }) as unknown as Record<string, unknown>
    }
    if (dsType === 'harnsGateway') {
      return buildHarnsGatewayConfig({
        serverUrl,
        gatewayId,
        secret: gatewaySecret,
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
        clientId: iotClientId,
        clientSecret: iotClientSecret,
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
    if (dsType === 'harnsGateway') {
      if (!serverUrl.trim()) {
        toast.error('请先填写 Harns Gateway 服务地址')
        return
      }
      if (!gatewayId.trim()) {
        toast.error('请先填写网关 ID')
        return
      }
      if (!gatewaySecret.trim()) {
        toast.error('请先填写网关密钥')
        return
      }
    }
    if (dsType === 'harnsIot') {
      if (!serverUrl.trim()) {
        toast.error('请先填写 Harns IoT 平台服务地址')
        return
      }
      if (!iotClientId.trim()) {
        toast.error('请先填写 clientId')
        return
      }
      if (!iotClientSecret.trim()) {
        toast.error('请先填写 clientSecret')
        return
      }
    }
    if (dsType === 'mqtt' && !mqttBrokerUrl.trim()) {
      toast.error('请先填写 MQTT Broker 地址')
      return
    }
    if (dsType === 'redis') {
      if (redisMode === 'single' && !redisAddress.trim()) {
        toast.error('请填写 Redis 地址')
        return
      }
      if (redisMode !== 'single' && parseRedisAddressLines(redisAddresses).length === 0) {
        toast.error(redisMode === 'cluster' ? '请填写 Redis 集群节点地址' : '请填写 Redis 哨兵节点地址')
        return
      }
      if (redisMode === 'sentinel' && !redisMasterName.trim()) {
        toast.error('请填写 Redis Master 名称')
        return
      }
    }
    if (dsType === 'database') {
      if (!dbAddress.trim()) {
        toast.error('请填写数据库地址')
        return
      }
      if (!dbDatabase.trim()) {
        toast.error('请填写数据库名称')
        return
      }
      if (dbType === 'mysql' && !dbUsername.trim()) {
        toast.error('请填写数据库用户名')
        return
      }
    }
    if (dsType === 'websocket') {
      if (!/^(ws|wss):\/\//i.test(wsUrl.trim())) {
        toast.error('请填写合法的 WebSocket 地址（ws:// 或 wss://）')
        return
      }
    }
    if (dsType === 'kafka' && !kafkaBrokers.trim()) {
      toast.error('请填写 Kafka Broker 地址')
      return
    }
    setTestingForm(true)
    setTestFeedback(null)
    try {
      const cfg = buildCurrentConfig()
      const res = await testDatasourceConfig(
        { type: dsType, dbType: dsType === 'database' ? dbType : undefined, config: cfg },
        apiLang,
      )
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
    if (dsType === 'harnsGateway') {
      if (!serverUrl.trim()) {
        toast.error('请填写 Harns Gateway 服务地址')
        return
      }
      if (!gatewayId.trim()) {
        toast.error('请填写网关 ID')
        return
      }
      if (!gatewaySecret.trim()) {
        toast.error('请填写网关密钥')
        return
      }
    }
    if (dsType === 'harnsIot') {
      if (!serverUrl.trim()) {
        toast.error('请填写 Harns IoT 平台服务地址')
        return
      }
      if (!iotClientId.trim()) {
        toast.error('请填写 clientId')
        return
      }
      if (!iotClientSecret.trim()) {
        toast.error('请填写 clientSecret')
        return
      }
    }
    if (dsType === 'mqtt' && !mqttBrokerUrl.trim()) {
      toast.error('请填写 MQTT Broker 地址')
      return
    }
    if (dsType === 'redis') {
      if (redisMode === 'single' && !redisAddress.trim()) {
        toast.error('请填写 Redis 地址')
        return
      }
      if (redisMode !== 'single' && parseRedisAddressLines(redisAddresses).length === 0) {
        toast.error(redisMode === 'cluster' ? '请填写 Redis 集群节点地址' : '请填写 Redis 哨兵节点地址')
        return
      }
      if (redisMode === 'sentinel' && !redisMasterName.trim()) {
        toast.error('请填写 Redis Master 名称')
        return
      }
    }
    if (dsType === 'database') {
      if (!dbAddress.trim()) {
        toast.error('请填写数据库地址')
        return
      }
      if (!dbDatabase.trim()) {
        toast.error('请填写数据库名称')
        return
      }
      if (dbType === 'mysql' && !dbUsername.trim()) {
        toast.error('请填写数据库用户名')
        return
      }
    }
    if (dsType === 'websocket') {
      if (!/^(ws|wss):\/\//i.test(wsUrl.trim())) {
        toast.error('请填写合法的 WebSocket 地址（ws:// 或 wss://）')
        return
      }
    }
    if (dsType === 'kafka' && !kafkaBrokers.trim()) {
      toast.error('请填写 Kafka Broker 地址')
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
            dbType: dsType === 'database' ? dbType : undefined,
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
            dbType: dsType === 'database' ? dbType : undefined,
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
              placeholder={L('搜索数据源名称或描述…', 'Search datasource name or description…')}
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
          value={typeFilter}
          options={[
            { value: '', label: L('全部类型', 'All types') },
            ...DATASOURCE_TYPE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
          ]}
          onChange={(value) => {
            setTypeFilter(value)
            setPage(1)
          }}
          ariaLabel={L('数据源类型', 'Datasource type')}
          className="w-[132px]"
        />
        <StandardSelect
          value={statusFilter}
          options={[
            { value: '', label: L('全部状态', 'All statuses') },
            { value: '1', label: L('已启用', 'Enabled') },
            { value: '0', label: L('已禁用', 'Disabled') },
          ]}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(1)
          }}
          ariaLabel={L('数据源状态', 'Datasource status')}
          className="w-[124px]"
        />
        <button
          type="button"
          onClick={() => void fetchList()}
          className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          {L('刷新', 'Refresh')}
        </button>
        <button
          type="button"
          onClick={openCreateModal}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          {L('新建数据源', 'New datasource')}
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
                <th className={`${thClass} w-[200px]`}>{L('数据源名称', 'Datasource name')}</th>
                <th className={`${thClass} w-[130px]`}>{L('类型', 'Type')}</th>
                <th className={`${thClass} w-[260px]`}>{L('连接地址', 'Endpoint')}</th>
                <th className={`${thClass} w-[120px]`}>{L('连接状态', 'Connection')}</th>
                <th className={`${thClass} w-[160px]`}>{L('最近连接时间', 'Last connected')}</th>
                <th className={`${thClass} w-[80px]`}>{L('启停', 'Enabled')}</th>
                <th className={`${thClass} w-[110px]`}>{L('操作', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('正在加载数据源…', 'Loading datasources…')}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    {L('暂无数据', 'No data')}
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
                            <CheckCircle2 className="size-3.5" /> {L('连接正常', 'Connected')}
                          </span>
                        ) : item.lastConnectStatus === 2 ? (
                          <span
                            title={item.lastConnectError || '连接失败'}
                            className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400"
                          >
                            <XCircle className="size-3.5" /> {L('连接异常', 'Connection error')}
                          </span>
                        ) : (
                          <span className="text-muted">{L('未测试', 'Not tested')}</span>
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
                          title={item.status === 1 ? L('点击禁用', 'Click to disable') : L('点击启用', 'Click to enable')}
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
                              label={L('查看数据集', 'View datasets')}
                              icon={<Table2 className="size-3.5" />}
                              onClick={() => onOpenDatasets(item.id)}
                            />
                          ) : null}
                          <IconActionButton
                            label={L('新增数据集', 'Add dataset')}
                            icon={<Plus className="size-3.5" />}
                            onClick={() => onCreateDataset?.(item.id, item.type)}
                          />
                          <div className="relative">
                            <IconActionButton
                              label={L('更多', 'More')}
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
                                  <span>{L('测试连接', 'Test connection')}</span>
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
                                    <span>{L('同步数据集', 'Sync datasets')}</span>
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
                                  <span>{L('编辑', 'Edit')}</span>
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
                                  <span>{L('删除', 'Delete')}</span>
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

        {/* 底部分页栏 */}
        <div className="flex shrink-0 items-center justify-end overflow-x-auto border-t border-border bg-surface px-4 py-2.5">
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

      {/* 新建 / 编辑数据源弹窗（全局主题自适应） */}
      {modalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="modal-form-surface flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-primary" />
                    <span className="text-sm font-semibold text-fg">
                      {editingItem ? L('编辑数据源', 'Edit datasource') : L('新建数据源', 'New datasource')}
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
                      {L('数据源类型', 'Datasource type')} <span className="text-rose-500">*</span>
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
                                if (opt.value === 'mqtt') setAutoSyncDataset(false)
                                setTestFeedback(null)
                              }
                            }}
                            className={`modal-choice-card flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition ${
                              selected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-surface text-fg hover:border-primary/50'
                            } ${disabled && !selected ? 'cursor-not-allowed' : ''}`}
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
                      {L('数据源名称', 'Datasource name')} <span className="text-rose-500">*</span>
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

                  {/* Database 专属配置 */}
                  {dsType === 'database' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">Database 连接配置</div>

                      <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            数据库类型 <span className="text-rose-500">*</span>
                          </label>
                          <StandardSelect
                            value={dbType}
                            options={DB_TYPE_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                            }))}
                            onChange={(value) => {
                              const nextType = value
                              const current = parseHostPort(dbAddress, defaultDBPort(dbType))
                              setDbType(nextType)
                              if (current.host) {
                                setDbAddress(formatHostPort(current.host, defaultDBPort(nextType)))
                              }
                              setTestFeedback(null)
                            }}
                            ariaLabel="数据库类型"
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            Host:Port <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={dbAddress}
                            onChange={(e) => {
                              setDbAddress(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder={`127.0.0.1:${defaultDBPort(dbType)}`}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            数据库名 <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={dbDatabase}
                            onChange={(e) => {
                              setDbDatabase(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="database"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">连接参数（选填）</label>
                          <input
                            value={dbParams}
                            onChange={(e) => setDbParams(e.target.value)}
                            placeholder="例如：sslmode=disable&charset=utf8mb4"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">用户名</label>
                          <input
                            value={dbUsername}
                            onChange={(e) => {
                              setDbUsername(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="username"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">密码</label>
                          <input
                            type="password"
                            value={dbPassword}
                            onChange={(e) => {
                              setDbPassword(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="password"
                            autoComplete="new-password"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">Schema（选填）</label>
                          <input
                            value={dbSchema}
                            onChange={(e) => setDbSchema(e.target.value)}
                            placeholder="public"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">最大连接数（选填）</label>
                          <NumberInput
                            min={1}
                            max={256}
                            value={dbMaxOpenConns}
                            placeholder="默认10"
                            onChange={(e) => {
                              const value = Number(e.target.value)
                              setDbMaxOpenConns(Number.isFinite(value) && value > 0 ? value : '')
                            }}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* WebSocket 专属配置 */}
                  {dsType === 'websocket' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">WebSocket 连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          WebSocket URL <span className="text-rose-500">*</span>
                        </label>
                        <input
                          value={wsUrl}
                          onChange={(e) => {
                            setWsUrl(e.target.value)
                            setTestFeedback(null)
                          }}
                          placeholder="ws://127.0.0.1:8080/ws"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">Token（选填）</label>
                        <input
                          value={wsToken}
                          onChange={(e) => {
                            setWsToken(e.target.value)
                            setTestFeedback(null)
                          }}
                          placeholder="鉴权 Token"
                          autoComplete="new-password"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">心跳间隔 (ms)</label>
                          <NumberInput
                            min={500}
                            step={500}
                            value={wsHeartbeatMs}
                            onChange={(e) => setWsHeartbeatMs(Number(e.target.value) || 30000)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">重连间隔 (ms)</label>
                          <NumberInput
                            min={500}
                            step={500}
                            value={wsReconnectMs}
                            onChange={(e) => setWsReconnectMs(Number(e.target.value) || 5000)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-medium text-fg">请求头</div>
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
                                  placeholder="Header 名称"
                                  className="h-8 w-44 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg outline-none focus:border-primary"
                                />
                                <input
                                  value={row.value}
                                  onChange={(e) => updateHeaderRow(row.id, { value: e.target.value })}
                                  placeholder="Header 值"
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

                  {/* Kafka 专属配置 */}
                  {dsType === 'kafka' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="text-[11px] font-semibold text-primary">Kafka 连接配置</div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          Broker 地址 <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={kafkaBrokers}
                          onChange={(e) => {
                            setKafkaBrokers(e.target.value)
                            setTestFeedback(null)
                          }}
                          placeholder="127.0.0.1:9092, 127.0.0.1:9093"
                          className="w-full rounded-lg border border-border bg-surface p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">Client ID</label>
                          <input
                            value={kafkaClientId}
                            onChange={(e) => setKafkaClientId(e.target.value)}
                            placeholder="留空自动生成"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">Group ID</label>
                          <input
                            value={kafkaGroupId}
                            onChange={(e) => setKafkaGroupId(e.target.value)}
                            placeholder="留空自动生成"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">SASL 认证</label>
                          <select
                            value={kafkaSaslMechanism}
                            onChange={(e) => setKafkaSaslMechanism(e.target.value)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          >
                            <option value="none">无</option>
                            <option value="plain">PLAIN</option>
                            <option value="scram-sha-256">SCRAM-SHA-256</option>
                            <option value="scram-sha-512">SCRAM-SHA-512</option>
                          </select>
                        </div>
                        <div className="flex flex-col justify-end gap-1.5 pb-1 text-[11px] text-fg">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={kafkaTls}
                              onChange={(e) => {
                                setKafkaTls(e.target.checked)
                                if (!e.target.checked) setKafkaSkipTlsVerify(false)
                              }}
                              className="accent-primary"
                            />
                            <span>启用 TLS</span>
                          </label>
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={kafkaSkipTlsVerify}
                              disabled={!kafkaTls}
                              onChange={(e) => setKafkaSkipTlsVerify(e.target.checked)}
                              className="accent-primary disabled:opacity-50"
                            />
                            <span>忽略 TLS 证书校验</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">用户名</label>
                          <input
                            value={kafkaUsername}
                            onChange={(e) => {
                              setKafkaUsername(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="可选"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">密码</label>
                          <input
                            type="password"
                            value={kafkaPassword}
                            onChange={(e) => {
                              setKafkaPassword(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="可选"
                            autoComplete="new-password"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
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
                          placeholder="http://127.0.0.1:32200"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'Gateway ID' : '网关 ID'} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={gatewayId}
                            onChange={(e) => {
                              setGatewayId(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder={isEn ? 'Gateway ID' : '请输入网关 ID'}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'Gateway secret' : '网关密钥'} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="password"
                            value={gatewaySecret}
                            onChange={(e) => {
                              setGatewaySecret(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder={isEn ? 'Gateway secret' : '请输入网关密钥'}
                            autoComplete="new-password"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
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

                      <div className="relative inline-flex w-fit max-w-full items-center pr-5">
                        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                          <input
                            type="checkbox"
                            checked={autoSyncDataset}
                            onChange={(e) => setAutoSyncDataset(e.target.checked)}
                            className="accent-primary"
                          />
                          <span>自动同步数据集</span>
                        </label>
                        <AutoSyncHelp text="创建/保存时同步一次，之后后台每 60 分钟自动同步；关闭后仍可在「更多 → 同步数据集」手动同步" />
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

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'Client ID' : 'Client ID'} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={iotClientId}
                            onChange={(e) => {
                              setIotClientId(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder={isEn ? 'Client ID' : '请输入 Client ID'}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'Client Secret' : 'Client Secret'} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="password"
                            value={iotClientSecret}
                            onChange={(e) => {
                              setIotClientSecret(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder={isEn ? 'Client Secret' : '请输入 Client Secret'}
                            autoComplete="new-password"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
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

                      <div className="relative inline-flex w-fit max-w-full items-center pr-5">
                        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                          <input
                            type="checkbox"
                            checked={autoSyncDataset}
                            onChange={(e) => setAutoSyncDataset(e.target.checked)}
                            className="accent-primary"
                          />
                          <span>自动同步数据集（1 个物模型 = 1 个数据集）</span>
                        </label>
                        <AutoSyncHelp text="创建/保存时同步一次，之后后台每 60 分钟自动同步；物模型下的具体设备在画布绑定或预览时实时拉取，新增设备无需重新同步数据集" />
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
                        </div>
                      </div>

                      <div className="relative inline-flex w-fit max-w-full items-center pr-5">
                        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                          <input
                            type="checkbox"
                            checked={autoSyncDataset}
                            onChange={(e) => setAutoSyncDataset(e.target.checked)}
                            className="accent-primary"
                          />
                          <span>自动同步数据集</span>
                        </label>
                        <AutoSyncHelp text="勾选后后台每 60 分钟自动连接 MQTT，监听采集数据集 Topic 10 秒并合并字段；创建/保存时不立即同步，手动同步仍可在数据集中使用" />
                      </div>
                    </div>
                  ) : null}

                  {/* Redis 专属配置 */}
                  {dsType === 'redis' ? (
                    <div className="space-y-3 rounded-lg border border-border bg-bg/50 p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-[11px] font-semibold text-primary">Redis 连接配置</div>
                        <div className="flex items-center rounded-lg border border-border bg-surface p-0.5 text-[11px]">
                          {(
                            [
                              ['single', '单机'],
                              ['cluster', '集群'],
                              ['sentinel', '哨兵'],
                            ] as const
                          ).map(([mode, label]) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => {
                                setRedisMode(mode)
                                setTestFeedback(null)
                              }}
                              className={`h-6 rounded-md px-2.5 font-medium transition-colors ${
                                redisMode === mode
                                  ? 'bg-primary text-primary-fg'
                                  : 'text-muted hover:text-fg'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {redisMode === 'single' ? (
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            Host:Port <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={redisAddress}
                            onChange={(e) => {
                              setRedisAddress(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="127.0.0.1:6379"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      ) : (
                        <>
                          {redisMode === 'sentinel' ? (
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                Master 名称 <span className="text-rose-500">*</span>
                              </label>
                              <input
                                value={redisMasterName}
                                onChange={(e) => {
                                  setRedisMasterName(e.target.value)
                                  setTestFeedback(null)
                                }}
                                placeholder="mymaster"
                                className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                          ) : null}
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-fg">
                              {redisMode === 'cluster' ? '集群节点地址' : '哨兵节点地址'}{' '}
                              <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                              rows={3}
                              value={redisAddresses}
                              onChange={(e) => {
                                setRedisAddresses(e.target.value)
                                setTestFeedback(null)
                              }}
                              placeholder="10.0.0.1:6379,10.0.0.2:6379"
                              className="w-full rounded-lg border border-border bg-surface p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                            />
                          </div>
                        </>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">DB</label>
                          <NumberInput
                            min={0}
                            value={redisDb}
                            onChange={(e) => setRedisDb(Math.max(0, Number(e.target.value) || 0))}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">最大连接数（选填）</label>
                          <NumberInput
                            min={1}
                            max={256}
                            value={redisMaxActive}
                            placeholder="默认8"
                            onChange={(e) => {
                              const value = Number(e.target.value)
                              setRedisMaxActive(Number.isFinite(value) && value > 0 ? value : '')
                            }}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">用户名</label>
                          <input
                            value={redisUsername}
                            onChange={(e) => {
                              setRedisUsername(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="可选"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">密码</label>
                          <input
                            type="password"
                            value={redisPassword}
                            onChange={(e) => {
                              setRedisPassword(e.target.value)
                              setTestFeedback(null)
                            }}
                            placeholder="可选"
                            autoComplete="new-password"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">超时时间 (ms)</label>
                        <NumberInput
                          min={500}
                          max={60000}
                          step={500}
                          value={redisTimeoutMs}
                          onChange={(e) => setRedisTimeoutMs(Number(e.target.value) || 3000)}
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* 描述 */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-fg">{L('描述', 'Description')}</label>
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
                    {L('测试连接', 'Test connection')}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-lg border border-border bg-surface px-4 py-1.5 text-xs text-fg hover:bg-surface-hover"
                    >
                      {L('取消', 'Cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      {editingItem ? L('保存修改', 'Save changes') : L('创建', 'Create')}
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
        title={L('确认删除数据源', 'Delete datasource')}
        description={
          deleteTarget ? (
            <>
              {isEn ? <>Delete datasource <span className="font-semibold text-fg">{deleteTarget.name}</span>? This cannot be undone.</> : <>确定要删除数据源 <span className="font-semibold text-fg">{deleteTarget.name}</span> 吗？删除后无法恢复。</>}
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
