import { NumberInput } from '@/components/NumberInput'
import {
  ArrowLeftRight,
  Eye,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  batchDeleteDatasets,
  createDataset,
  deleteDataset,
  getDataset,
  listDatasetDevices,
  listDatasets,
  testDatasetById,
  testDatasetControlConfig,
  type DatasetControlTestResult,
  syncMqttDatasetSchema,
  syncWebSocketDatasetSchema,
  testDatasetConfig,
  updateDataset,
  updateDatasetStatus,
  type DatasetDataShape,
  type DatasetFieldSchema,
  type DatasetItem,
  type DatasetTestResult,
  type HTTPDatasetQueryConfig,
  type IoTDeviceItem,
} from '@/api/dataset-api'
import { listDatasources, type DatasourceItem, type DatasourceType } from '@/api/datasource-api'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StandardSelect } from '@/components/StandardSelect'
import { Pagination } from '@harns/core/pagination'
import { DatasetFieldsSchemaEditor } from '@/components/DatasetFieldsSchemaEditor'
import { TruncatedCell } from '@/components/TruncatedCell'
import { IconActionButton } from '@/components/IconActionButton'
import { toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'

interface KVRow {
  id: string
  enabled: boolean
  key: string
  value: string
}

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const
const HTTP_CONTROL_METHODS = ['POST', 'PUT'] as const
type HTTPMethod = (typeof HTTP_METHODS)[number]

const DATASET_TYPE_OPTIONS: Array<{ value: DatasourceType; label: string }> = [
  { value: 'http', label: 'HTTP' },
  { value: 'harnsGateway', label: 'Harns Gateway' },
  { value: 'harnsIot', label: 'Harns IoT' },
  { value: 'database', label: 'Database' },
  { value: 'websocket', label: 'WebSocket' },
  { value: 'mqtt', label: 'MQTT' },
  { value: 'redis', label: 'Redis' },
  { value: 'kafka', label: 'Kafka' },
]

function formatSample(val: unknown): string {
  if (val === undefined || val === null) return '—'
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val)
    } catch {
      return String(val)
    }
  }
  return String(val)
}

type HTTPBodyType = 'none' | 'json' | 'x-www-form-urlencoded' | 'form-data'

const HTTP_BODY_TYPES: Array<{ value: HTTPBodyType; label: string }> = [
  { value: 'none', label: '无' },
  { value: 'json', label: 'JSON' },
  { value: 'x-www-form-urlencoded', label: 'x-www-form-urlencoded' },
  { value: 'form-data', label: 'form-data' },
]

function jsonInputError(text: string, requireObject: boolean): string | undefined {
  const trimmed = text.trim()
  if (!trimmed) return undefined
  try {
    const parsed = JSON.parse(trimmed)
    if (requireObject && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) {
      return '必须是 JSON 对象'
    }
  } catch {
    return 'JSON 格式错误'
  }
  return undefined
}

const KAFKA_DEFAULT_TRANSFORM_BODY = [
  "const productKey = String(data.productKey ?? '')",
  "const deviceKey = String(data.deviceKey ?? '')",
  "const payload = data.payload && typeof data.payload === 'object' ? data.payload : {}",
  'const result = {}',
  'for (const [property, value] of Object.entries(payload)) {',
  '  result[`${productKey}.${deviceKey}.${property}`] = value',
  '}',
  'return result',
].join('\n')

function defaultTransformBody(datasetType: string): string {
  return datasetType === 'kafka' ? KAFKA_DEFAULT_TRANSFORM_BODY : 'return data;'
}

function unwrapTransformScript(script: string): string {
  const trimmed = script.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/^function\s*\(\s*data\s*\)\s*\{([\s\S]*)\}$/)
  if (!match) return script
  const body = match[1] ?? ''
  return body.replace(/^\r?\n/, '').replace(/\r?\n$/, '')
}

type DatasetPurpose = 1 | 2 | 3

const DATASET_PURPOSE_OPTIONS: Array<{ value: DatasetPurpose; zh: string; en: string }> = [
  { value: 1, zh: '采集', en: 'Collect' },
  { value: 2, zh: '反控', en: 'Control' },
  { value: 3, zh: '采集和反控', en: 'Collect & Control' },
]

function datasetPurposeOptions(type: DatasourceType | '') {
  if (type === 'harnsGateway' || type === 'harnsIot') {
    return DATASET_PURPOSE_OPTIONS.filter((opt) => opt.value === 3)
  }
  if (type === 'websocket') {
    return DATASET_PURPOSE_OPTIONS
  }
  if (type === 'http' || type === 'mqtt' || type === 'kafka' || type === 'redis') {
    return DATASET_PURPOSE_OPTIONS.filter((opt) => opt.value === 1 || opt.value === 2)
  }
  return DATASET_PURPOSE_OPTIONS.filter((opt) => opt.value === 1)
}

function defaultDatasetPurpose(type: DatasourceType | ''): DatasetPurpose {
  return type === 'harnsGateway' || type === 'harnsIot' ? 3 : 1
}

function parseKVRows(raw: unknown, prefix: string): KVRow[] {
  const rows = Array.isArray(raw) ? raw : []
  return rows
    .filter((it): it is { key?: unknown; value?: unknown; disabled?: unknown } => Boolean(it && typeof it === 'object'))
    .map((it, idx) => ({
      id: `${prefix}-${idx}-${String(it.key ?? '')}`,
      enabled: it.disabled !== true,
      key: String(it.key ?? ''),
      value: String(it.value ?? ''),
    }))
}

function parseHTTPQuery(raw: Record<string, unknown> | undefined): {
  method: HTTPMethod
  path: string
  queryParams: KVRow[]
  headers: KVRow[]
  bodyType: HTTPBodyType
  body: string
  formBody: KVRow[]
  dynamicTestData: string
  responsePath: string
  transformScript: string
  samplePayload: string
} {
  const m = typeof raw?.method === 'string' ? raw.method.toUpperCase() : 'GET'
  const method: HTTPMethod = (HTTP_METHODS as readonly string[]).includes(m) ? (m as HTTPMethod) : 'GET'
  const path = typeof raw?.path === 'string' ? raw.path : ''
  const body = typeof raw?.body === 'string' ? raw.body : ''
  const responsePath = typeof raw?.responsePath === 'string' ? raw.responsePath : ''
  const transformScript = typeof raw?.transformScript === 'string' ? raw.transformScript : ''
  const samplePayload =
    raw?.samplePayload === undefined || raw?.samplePayload === null
      ? ''
      : typeof raw.samplePayload === 'string'
        ? raw.samplePayload
        : JSON.stringify(raw.samplePayload, null, 2)

  const queryParams = parseKVRows(raw?.queryParams, 'qp')
  const formBody = parseKVRows(raw?.formBody, 'form')
  const rawHdr = raw?.headers && typeof raw.headers === 'object' ? (raw.headers as Record<string, unknown>) : {}
  const headers: KVRow[] = Object.entries(rawHdr).map(([key, value], idx) => ({
    id: `hdr-${idx}-${key}`,
    enabled: true,
    key,
    value: typeof value === 'string' ? value : String(value ?? ''),
  }))

  const rawBodyType = typeof raw?.bodyType === 'string' ? raw.bodyType.toLowerCase() : ''
  const bodyType: HTTPBodyType = (['none', 'json', 'x-www-form-urlencoded', 'form-data'] as const).includes(
    rawBodyType as HTTPBodyType,
  )
    ? (rawBodyType as HTTPBodyType)
    : body.trim()
      ? 'json'
      : formBody.length > 0
        ? 'x-www-form-urlencoded'
        : 'none'
  const dynamicTestData =
    raw?.dynamicTestData && typeof raw.dynamicTestData === 'object'
      ? JSON.stringify(raw.dynamicTestData)
      : ''

  return {
    method,
    path,
    queryParams,
    headers,
    bodyType,
    body,
    formBody,
    dynamicTestData,
    responsePath,
    transformScript,
    samplePayload,
  }
}

function buildHTTPQuery(form: {
  method: HTTPMethod
  path: string
  queryParams: KVRow[]
  headers: KVRow[]
  bodyType: HTTPBodyType
  body: string
  formBody: KVRow[]
  dynamicTestData?: Record<string, unknown>
  responsePath: string
  transformScript: string
  samplePayload?: string
}): HTTPDatasetQueryConfig {
  const queryParams = form.queryParams
    .filter((r) => r.enabled && r.key.trim())
    .map((r) => ({ key: r.key.trim(), value: r.value }))
  const formBody = form.formBody
    .filter((r) => r.enabled && r.key.trim())
    .map((r) => ({ key: r.key.trim(), value: r.value }))
  const headers: Record<string, string> = {}
  for (const r of form.headers) {
    if (r.enabled && r.key.trim()) headers[r.key.trim()] = r.value
  }
  const cfg: HTTPDatasetQueryConfig = {
    method: form.method,
    path: form.path.trim(),
    bodyType: form.bodyType,
  }
  if (queryParams.length > 0) cfg.queryParams = queryParams
  if (Object.keys(headers).length > 0) cfg.headers = headers
  if (form.bodyType === 'json' && form.body.trim()) cfg.body = form.body
  if ((form.bodyType === 'x-www-form-urlencoded' || form.bodyType === 'form-data') && formBody.length > 0) {
    cfg.formBody = formBody
  }
  if (form.dynamicTestData && Object.keys(form.dynamicTestData).length > 0) {
    cfg.dynamicTestData = form.dynamicTestData
  }
  if (form.responsePath.trim()) cfg.responsePath = form.responsePath.trim()
  if (form.transformScript.trim()) cfg.transformScript = form.transformScript.trim()
  if (form.samplePayload?.trim()) {
    try {
      cfg.samplePayload = JSON.parse(form.samplePayload)
    } catch {
      // validation happens before save; ignore malformed transient payload here
    }
  }
  return cfg
}

function composePreviewUrl(baseUrl: string, path: string): string {
  const p = path.trim()
  if (/^https?:\/\//i.test(p)) return p
  if (!baseUrl) return p
  if (!p) return baseUrl
  return `${baseUrl.replace(/\/+$/, '')}/${p.replace(/^\/+/, '')}`
}

export function DatasetManager({
  initialDatasourceId = '',
  initialCreateDatasource = null,
  onInitialCreateConsumed,
}: {
  initialDatasourceId?: string
  initialCreateDatasource?: { id: string; type: DatasourceType } | null
  onInitialCreateConsumed?: () => void
}) {
  const { locale } = useI18n()
  const apiLang = locale === 'en-US' ? 'en-US' : 'zh-CN'
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)

  const [datasources, setDatasources] = useState<DatasourceItem[]>([])
  const [items, setItems] = useState<DatasetItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [datasourceFilter, setDatasourceFilter] = useState(initialDatasourceId)
  const [statusFilter, setStatusFilter] = useState('')
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [batchDeleting, setBatchDeleting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DatasetItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false)

  // 2-step HTTP Dataset Wizard modal
  const [wizardOpen, setWizardOpen] = useState(false)
  const [lockedDatasource, setLockedDatasource] = useState(false)
  const [datasetType, setDatasetType] = useState<DatasourceType | ''>('')
  const [typeConfig, setTypeConfig] = useState<Record<string, string>>({})
  const [editingItem, setEditingItem] = useState<DatasetItem | null>(null)
  const [datasourceId, setDatasourceId] = useState('')
  const [name, setName] = useState('')
  const [datasetIdInput, setDatasetIdInput] = useState('')
  const [refreshIntervalMs, setRefreshIntervalMs] = useState(0)
  const [description, setDescription] = useState('')
  const [purpose, setPurpose] = useState<DatasetPurpose>(1)

  // Step 1: HTTP connection request state
  const [method, setMethod] = useState<HTTPMethod>('GET')
  const [bodyType, setBodyType] = useState<HTTPBodyType>('none')
  const [formBody, setFormBody] = useState<KVRow[]>([])
  const [transformScript, setTransformScript] = useState('')
  const [httpTransformEnabled, setHttpTransformEnabled] = useState(false)
  const [httpSamplePayload, setHttpSamplePayload] = useState('')
  const [mqttTransformEnabled, setMqttTransformEnabled] = useState(false)
  const [redisKeyMode, setRedisKeyMode] = useState<'single' | 'multi'>('single')
  const [path, setPath] = useState('')
  const [reqTab, setReqTab] = useState<'query' | 'headers' | 'body'>('query')
  const [queryParams, setQueryParams] = useState<KVRow[]>([])
  const [headers, setHeaders] = useState<KVRow[]>([])
  const [body, setBody] = useState('')
  const [dynamicParamsJson, setDynamicParamsJson] = useState('')

  // Step 2: Extract data & parse fields
  const [responsePath, setResponsePath] = useState('')
  const [dataShape, setDataShape] = useState<DatasetDataShape>('array')
  const [fieldsSchema, setFieldsSchema] = useState<DatasetFieldSchema[]>([])
  const [previewMode, setPreviewMode] = useState<'table' | 'json'>('table')
  const [testing, setTesting] = useState(false)
  const [syncingSchema, setSyncingSchema] = useState(false)
  const [saving, setSaving] = useState(false)
  const [controlTestOpen, setControlTestOpen] = useState(false)
  const [controlTestParams, setControlTestParams] = useState('{}')
  const [controlTestLoading, setControlTestLoading] = useState(false)
  const [controlTestResult, setControlTestResult] = useState<DatasetControlTestResult | null>(null)
  const [controlTestError, setControlTestError] = useState('')

  // Quick preview modal for existing dataset row
  const [previewItem, setPreviewItem] = useState<DatasetItem | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewResult, setPreviewResult] = useState<DatasetTestResult | null>(null)
  const [previewTransposed, setPreviewTransposed] = useState(false)
  const [previewDevices, setPreviewDevices] = useState<IoTDeviceItem[]>([])
  const [previewDeviceKey, setPreviewDeviceKey] = useState<string>('')
  const [wizardIoTDevices, setWizardIoTDevices] = useState<IoTDeviceItem[]>([])

  const [pageSize, setPageSize] = useState(20)

  useEffect(() => {
    setDatasourceFilter(initialDatasourceId)
    setPage(1)
  }, [initialDatasourceId])

  const typeDatasources = useMemo(
    () => (datasetType ? datasources.filter((d) => d.type === datasetType) : []),
    [datasources, datasetType],
  )

  const dsNameMap = useMemo(() => {
    const m = new Map<string, DatasourceItem>()
    for (const d of datasources) m.set(d.id, d)
    return m
  }, [datasources])

  const selectedDs = useMemo(
    () => datasources.find((d) => d.id === datasourceId),
    [datasources, datasourceId],
  )

  const selectedDsBaseUrl =
    typeof selectedDs?.config?.baseUrl === 'string' ? selectedDs.config.baseUrl : ''

  const fetchDatasources = useCallback(async () => {
    try {
      const res = await listDatasources({}, apiLang)
      setDatasources(res?.list ?? [])
    } catch {
      // Ignore if backend offline; listDatasets will show toast
    }
  }, [apiLang])

  const fetchList = useCallback(async () => {
    setItems([])
    setTotal(0)
    setLoading(true)
    try {
      const res = await listDatasets(
        { page, pageSize, keyword, datasourceId: datasourceFilter, status: statusFilter },
        apiLang,
      )
      setItems(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '加载数据集列表失败')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, datasourceFilter, statusFilter, reloadToken, apiLang])

  useEffect(() => {
    void fetchDatasources()
  }, [fetchDatasources])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const applySearch = () => {
    setKeyword(keywordInput.trim())
    setPage(1)
    setSelectedIds([])
    setSelectionMode(false)
    setReloadToken((t) => t + 1)
  }

  const setTypeField = (key: string, value: string) => {
    setTypeConfig((prev) => ({ ...prev, [key]: value }))
  }

  const handleTypeChange = (next: DatasourceType) => {
    setDatasetType(next)
    setPurpose(defaultDatasetPurpose(next))
    setRefreshIntervalMs(next === 'mqtt' ? 0 : 1000)
    setTypeConfig({})
    setMqttTransformEnabled(false)
    setRedisKeyMode('single')
    setDatasourceId('')
  }

  const parseTypeConfig = (
    type: DatasourceType,
    cfg?: Record<string, unknown>,
  ): Record<string, string> => {
    const out: Record<string, string> = {}
    if (!cfg) return out
    const put = (key: string) => {
      const value = cfg[key]
      if (value !== undefined && value !== null && value !== '') out[key] = String(value)
    }
    const putJSON = (key: string) => {
      const value = cfg[key]
      if (value === undefined || value === null) return
      out[key] = typeof value === 'string' ? value : JSON.stringify(value)
    }
    const putList = (key: string) => {
      const value = cfg[key]
      if (Array.isArray(value)) out[key] = value.map(String).join(',')
      else if (typeof value === 'string') out[key] = value
    }
    switch (type) {
      case 'database':
        ;['mode', 'table', 'sql', 'limit', 'transformScript'].forEach(put)
        putJSON('dynamicTestData')
        putJSON('samplePayload')
        break
      case 'mqtt':
      case 'kafka':
      case 'websocket':
        ;['topic', 'qos', 'groupId', 'responsePath', 'channel', 'subscribeMessage', 'transformScript', 'payloadTemplate'].forEach(put)
        if (type === 'kafka') put('autoSyncSchema')
        putJSON('samplePayload')
        break
      case 'redis':
        ;['dataType', 'key', 'limit', 'transformScript', 'command', 'field', 'valueTemplate', 'member', 'score', 'expireSeconds'].forEach(put)
        putList('fields')
        putList('keys')
        putJSON('dynamicTestData')
        putJSON('samplePayload')
        break
      case 'harnsGateway':
        ;['collectionId', 'collectionName', 'driverType', 'driverModel'].forEach(put)
        break
      case 'harnsIot':
        ;[
          'thingModelId',
          'thingModelKey',
          'thingModelName',
          'testDeviceKey',
          'responsePath',
          'transformScript',
        ].forEach(put)
        putJSON('samplePayload')
        putJSON('extra')
        break
    }
    return out
  }

  const buildTypeQueryConfig = (): Record<string, unknown> => {
    const c = typeConfig
    const num = (v?: string) => {
      const n = Number(v)
      return Number.isFinite(n) ? n : 0
    }
    const parseJSON = (v?: string): unknown => {
      if (!v || !v.trim()) return undefined
      try {
        return JSON.parse(v)
      } catch {
        return undefined
      }
    }
    const splitList = (v?: string) =>
      (v ?? '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
    const dynamic = parseJSON(c.dynamicTestData)
    const sample = parseJSON(c.samplePayload)
    const transform = (c.transformScript ?? '').trim() || undefined
    switch (datasetType) {
      case 'database': {
        const mode = c.mode || 'table'
        if (mode === 'sql') {
          return {
            mode: 'sql',
            sql: (c.sql ?? '').trim(),
            dynamicTestData: dynamic,
            limit: num(c.limit) > 0 ? num(c.limit) : 10,
            transformScript: transform,
            samplePayload: sample,
          }
        }
        return {
          mode: 'table',
          table: (c.table ?? '').trim(),
          limit: num(c.limit) > 0 ? num(c.limit) : 10,
          transformScript: transform,
          samplePayload: sample,
        }
      }
      case 'mqtt':
        if (purpose === 2) {
          return {
            topic: (c.topic ?? '').trim(),
            qos: num(c.qos),
            payloadTemplate: (c.payloadTemplate ?? '').trim(),
          }
        }
        return {
          topic: (c.topic ?? '').trim(),
          qos: num(c.qos),
          responsePath: (c.responsePath ?? '').trim(),
          samplePayload: sample,
          transformScript: transform,
        }
      case 'kafka':
        if (purpose === 2) {
          return {
            topic: (c.topic ?? '').trim(),
            payloadTemplate: (c.payloadTemplate ?? '').trim(),
          }
        }
        return {
          topic: (c.topic ?? '').trim(),
          groupId: (c.groupId ?? '').trim(),
          responsePath: (c.responsePath ?? '').trim(),
          samplePayload: sample,
          transformScript: transform,
          ...(c.autoSyncSchema === 'true' ? { autoSyncSchema: true } : {}),
        }
      case 'redis': {
        const redisType = c.dataType || 'string'
        if (purpose === 2) {
          return {
            dataType: redisType,
            key: (c.key ?? '').trim(),
            command: (c.command ?? '').trim() || (redisType === 'list' ? 'lpush' : undefined),
            field: redisType === 'hash' ? (c.field ?? '').trim() : undefined,
            valueTemplate: (c.valueTemplate ?? '').trim(),
            member: redisType === 'zset' ? (c.member ?? '').trim() : undefined,
            score: redisType === 'zset' ? (c.score ?? '').trim() : undefined,
            expireSeconds: redisType === 'string' ? num(c.expireSeconds) : 0,
          }
        }
        return {
          dataType: redisType,
          key: (c.key ?? '').trim(),
          keys: splitList(c.keys),
          fields: splitList(c.fields),
          dynamicTestData: dynamic,
          limit: redisType === 'list' || redisType === 'zset' ? num(c.limit) : 0,
          transformScript: transform,
          samplePayload: sample,
        }
      }
      case 'websocket':
        return {
          channel: (c.channel ?? '').trim(),
          subscribeMessage: (c.subscribeMessage ?? '').trim(),
          responsePath: (c.responsePath ?? '').trim(),
          samplePayload: sample,
          transformScript: transform,
        }
      case 'harnsGateway':
        return {
          collectionId: (c.collectionId ?? '').trim(),
          collectionName: (c.collectionName ?? '').trim(),
          driverType: (c.driverType ?? '').trim(),
          driverModel: (c.driverModel ?? '').trim(),
        }
      case 'harnsIot':
        return {
          thingModelId: (c.thingModelId ?? '').trim() || undefined,
          thingModelKey: (c.thingModelKey ?? '').trim() || undefined,
          thingModelName: (c.thingModelName ?? '').trim() || undefined,
          testDeviceKey: (c.testDeviceKey ?? '').trim() || undefined,
          responsePath: (c.responsePath ?? '').trim() || undefined,
          samplePayload: sample,
          transformScript: transform,
          extra: parseJSON(c.extra),
        }
      default:
        return {}
    }
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setDatasourceFilter('')
    setStatusFilter('')
    setPage(1)
    setSelectedIds([])
    setSelectionMode(false)
    setReloadToken((t) => t + 1)
  }

  const openCreateWizard = (preset?: { datasourceId: string; datasetType: DatasourceType }) => {
    setEditingItem(null)
    const selectedFilterDs = datasourceFilter
      ? datasources.find((d) => d.id === datasourceFilter)
      : undefined
    const nextType: DatasourceType | '' = preset?.datasetType ?? selectedFilterDs?.type ?? ''
    setDatasetType(nextType)
    setPurpose(defaultDatasetPurpose(nextType))
    setTypeConfig({})
    const defaultDs = preset?.datasourceId ?? selectedFilterDs?.id ?? ''
    setDatasourceId(defaultDs)
    setLockedDatasource(Boolean(preset))
    setName('')
    setDatasetIdInput('')
    setRefreshIntervalMs(nextType === 'mqtt' ? 0 : 1000)
    setDescription('')
    setMethod('GET')
    setBodyType('none')
    setFormBody([])
    setTransformScript('')
    setHttpTransformEnabled(false)
    setHttpSamplePayload('')
    setMqttTransformEnabled(false)
    setRedisKeyMode('single')
    setPath('')
    setReqTab('query')
    setQueryParams([])
    setHeaders([])
    setBody('')
    setDynamicParamsJson('')
    setResponsePath('')
    setDataShape('array')
    setFieldsSchema([])
    setPreviewMode('table')
    setSyncingSchema(false)
    setWizardOpen(true)
  }

  useEffect(() => {
    if (!initialCreateDatasource) return
    setDatasourceFilter(initialCreateDatasource.id)
    setPage(1)
    openCreateWizard({ datasourceId: initialCreateDatasource.id, datasetType: initialCreateDatasource.type })
    onInitialCreateConsumed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateDatasource])

  const openEditWizard = async (item: DatasetItem) => {
    let detail = item
    try {
      detail = await getDataset(item.id, apiLang)
    } catch {
      detail = item
    }
    setLockedDatasource(false)
    setEditingItem(detail)
    const detailPurpose = (Number(detail.purpose) as DatasetPurpose) || defaultDatasetPurpose(detail.type)
    const isHttpControlDetail = detail.type === 'http' && detailPurpose === 2
    const isRedisControlDetail = detail.type === 'redis' && detailPurpose === 2
    const isKafkaControlDetail = detail.type === 'kafka' && detailPurpose === 2
    const parsedTypeConfig = parseTypeConfig(detail.type, detail.queryConfig)
    if (isRedisControlDetail || isKafkaControlDetail) parsedTypeConfig.transformScript = ''
    if (isKafkaControlDetail) {
      parsedTypeConfig.responsePath = ''
      parsedTypeConfig.samplePayload = ''
    }
    if (detail.type === 'redis') {
      const multiKey = Boolean((parsedTypeConfig.keys ?? '').trim())
      setRedisKeyMode(multiKey ? 'multi' : 'single')
      if (multiKey) parsedTypeConfig.key = ''
    }
    setDatasetType(detail.type)
    setPurpose(detailPurpose)
    setTypeConfig(parsedTypeConfig)
    if (detail.type === 'harnsIot') {
      void listDatasetDevices(detail.id, undefined, apiLang)
        .then((res) => setWizardIoTDevices(res?.list ?? []))
        .catch(() => setWizardIoTDevices([]))
    } else {
      setWizardIoTDevices([])
    }
    setDatasourceId(detail.datasourceId)
    setName(detail.name)
    setDatasetIdInput(detail.id)
    setRefreshIntervalMs(
      detail.type === 'mqtt' || isHttpControlDetail || isRedisControlDetail || isKafkaControlDetail
        ? 0
        : detail.refreshIntervalMs > 0
          ? detail.refreshIntervalMs
          : 1000,
    )
    setDescription(detail.description ?? '')
    const parsed = parseHTTPQuery(detail.queryConfig)
    setMethod(isHttpControlDetail && parsed.method !== 'POST' && parsed.method !== 'PUT' ? 'POST' : parsed.method)
    setBodyType(isHttpControlDetail && parsed.bodyType === 'none' ? 'json' : parsed.bodyType)
    setFormBody(parsed.formBody)
    setTransformScript(isHttpControlDetail ? '' : parsed.transformScript)
    setHttpTransformEnabled(!isHttpControlDetail && Boolean(parsed.transformScript.trim()))
    setHttpSamplePayload(isHttpControlDetail ? '' : parsed.samplePayload)
    setMqttTransformEnabled(!isRedisControlDetail && !isKafkaControlDetail && Boolean(parsed.transformScript.trim()))
    setDynamicParamsJson(parsed.dynamicTestData)
    setPath(parsed.path)
    setQueryParams(parsed.queryParams)
    setHeaders(parsed.headers)
    setBody(parsed.body)
    setResponsePath(isHttpControlDetail ? '' : parsed.responsePath)
    setReqTab(isHttpControlDetail ? 'body' : 'query')
    setDataShape(isHttpControlDetail || isRedisControlDetail || isKafkaControlDetail ? 'object' : detail.dataShape)
    setFieldsSchema(isHttpControlDetail || isRedisControlDetail || isKafkaControlDetail ? [] : (detail.fieldsSchema ?? []))
    setPreviewMode('table')
    setSyncingSchema(false)
    setWizardOpen(true)
  }

  const parseDynamicParams = (): Record<string, string> | undefined | null => {
    const trimmed = dynamicParamsJson.trim()
    if (!trimmed) return undefined
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        toast.error('测试参数必须是 JSON 对象，例如 {"zone": "A1"}')
        return null
      }
      const out: Record<string, string> = {}
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        out[k] = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
      }
      return out
    } catch {
      toast.error('测试参数 JSON 格式错误')
      return null
    }
  }

  const runTestAndExtract = async () => {
    if (!datasourceId) {
      toast.error('请先选择数据源')
      return
    }
    if (datasetType === 'http' && !path.trim()) {
      toast.error('请先填写请求地址')
      return
    }
    if (
      !(datasetType === 'http' && purpose === 2) &&
      method !== 'GET' &&
      bodyType === 'json' &&
      jsonInputError(body, false)
    ) {
      toast.error('请求体 JSON 格式错误')
      return
    }
    const params = parseDynamicParams()
    if (params === null) return

    setTesting(true)
    try {
      const qCfg =
        datasetType === 'http'
          ? buildHTTPQuery({
              method,
              path,
              queryParams,
              headers,
              bodyType,
              body,
              formBody,
              dynamicTestData: params ?? undefined,
              responsePath,
              transformScript,
              samplePayload: httpSamplePayload,
            })
          : buildTypeQueryConfig()
      const res = await testDatasetConfig(
        {
          datasourceId,
          queryConfig: qCfg as unknown as Record<string, unknown>,
          params,
        },
        apiLang,
      )
      if (!res.ok) {
        toast.error(res.message)
        return
      }
      setDataShape(res.dataShape)
      if (datasetType === 'http') {
        setHttpSamplePayload(res.data === undefined ? '' : JSON.stringify(res.data, null, 2))
      } else if (
        datasetType === 'redis' ||
        datasetType === 'kafka' ||
        datasetType === 'database'
      ) {
        setTypeField('samplePayload', res.data === undefined ? '' : JSON.stringify(res.data, null, 2))
      }
      // 保留用户已修改过的中文显示名与单位
      setFieldsSchema((prev) => {
        const prevMap = new Map(prev.map((f) => [f.fieldKey, f]))
        return res.fields.map((f) => {
          const old = prevMap.get(f.fieldKey)
          return old
            ? {
                ...f,
                fieldName: old.fieldName || f.fieldName,
                unit: old.unit,
              }
            : f
        })
      })
      toast.success(`解析成功：识别为${res.dataShape === 'array' ? '数组' : '对象'}，共 ${res.fields.length} 个字段 (${res.latencyMs}ms)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '请求测试失败')
    } finally {
      setTesting(false)
    }
  }

  const handleSyncMqttSchema = async () => {
    if (purpose !== 1) return
    if (!datasourceId) {
      toast.error('请选择 MQTT 数据源')
      return
    }
    const topic = (typeConfig.topic ?? '').trim()
    if (!topic) {
      toast.error('请填写 MQTT Topic')
      return
    }
    setSyncingSchema(true)
    try {
      const res = await syncMqttDatasetSchema(
        {
          datasourceId,
          topic,
          qos: Number(typeConfig.qos) || 0,
          responsePath: (typeConfig.responsePath ?? '').trim(),
          transformScript: (typeConfig.transformScript ?? '').trim(),
        },
        apiLang,
      )
      setTypeField('samplePayload', res.payload ?? '')
      setDataShape(res.dataShape || 'array')
      setFieldsSchema((prev) => {
        const prevMap = new Map(prev.map((f) => [f.fieldKey, f]))
        return (res.fields ?? []).map((f) => {
          const old = prevMap.get(f.fieldKey)
          return old ? { ...f, fieldName: old.fieldName || f.fieldName, unit: old.unit } : f
        })
      })
      toast.success(`同步 Schema 成功：收到负载并解析出 ${res.fields?.length ?? 0} 个字段`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '同步 Schema 失败')
    } finally {
      setSyncingSchema(false)
    }
  }

  const detectJSONValueType = (value: unknown): string => {
    if (Array.isArray(value)) return 'array'
    if (value && typeof value === 'object') return 'object'
    if (typeof value === 'boolean') return 'boolean'
    if (typeof value === 'number') return 'number'
    return 'string'
  }

  const handleParsePayload = () => {
    const raw = (datasetType === 'http' ? httpSamplePayload : (typeConfig.samplePayload ?? '')).trim()
    if (!raw) {
      toast.error('负载不能为空')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      toast.error('负载不是合法 JSON')
      return
    }
    let objects: Record<string, unknown>[] = []
    let fallbackValue: unknown
    let hasFallback = false
    if (dataShape === 'array') {
      if (!Array.isArray(parsed)) {
        toast.error('当前数据形态为数组，负载必须是 JSON 数组')
        return
      }
      if (parsed.length === 0) {
        toast.error('负载数组不能为空')
        return
      }
      objects = parsed.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object' && !Array.isArray(item),
      )
      if (objects.length === 0) {
        fallbackValue = parsed[0]
        hasFallback = true
      }
    } else {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        toast.error('当前数据形态为对象，负载必须是 JSON 对象')
        return
      }
      objects = [parsed as Record<string, unknown>]
    }
    let inferred: DatasetFieldSchema[]
    if (hasFallback) {
      inferred = [
        {
          fieldKey: 'value',
          fieldName: 'value',
          valueType: detectJSONValueType(fallbackValue),
          sampleValue: fallbackValue,
        },
      ]
    } else {
      const keySet = new Set<string>()
      for (const obj of objects) {
        Object.keys(obj).forEach((key) => keySet.add(key))
      }
      const keys = Array.from(keySet).sort()
      inferred = keys.map((key) => {
        let sample: unknown
        let found = false
        for (const obj of objects) {
          const value = obj[key]
          if (value === undefined || value === null) continue
          sample = value
          found = true
          break
        }
        if (!found) {
          for (const obj of objects) {
            if (key in obj) {
              sample = obj[key]
              break
            }
          }
        }
        return {
          fieldKey: key,
          fieldName: key,
          valueType: detectJSONValueType(sample),
          sampleValue: sample,
        }
      })
    }
    setFieldsSchema((prev) => {
      const prevMap = new Map(prev.map((f) => [f.fieldKey, f]))
      return inferred.map((f) => {
        const old = prevMap.get(f.fieldKey)
        return old ? { ...f, fieldName: old.fieldName || f.fieldName, unit: old.unit } : f
      })
    })
    toast.success(`解析成功：共 ${inferred.length} 个字段`)
  }

  const handleSyncWebSocketSchema = async () => {
    if (!datasourceId) {
      toast.error('请选择 WebSocket 数据源')
      return
    }
    setSyncingSchema(true)
    try {
      const res = await syncWebSocketDatasetSchema(
        {
          datasourceId,
          subscribeMessage: (typeConfig.subscribeMessage ?? '').trim(),
          responsePath: (typeConfig.responsePath ?? '').trim(),
          transformScript: (typeConfig.transformScript ?? '').trim(),
        },
        apiLang,
      )
      setTypeField('samplePayload', res.payload ?? '')
      setDataShape(res.dataShape || 'array')
      setFieldsSchema((prev) => {
        const prevMap = new Map(prev.map((f) => [f.fieldKey, f]))
        return (res.fields ?? []).map((f) => {
          const old = prevMap.get(f.fieldKey)
          return old
            ? { ...f, fieldName: old.fieldName || f.fieldName, unit: old.unit }
            : f
        })
      })
      toast.success(`同步 Schema 成功：收到负载并解析出 ${res.fields?.length ?? 0} 个字段`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '同步 Schema 失败')
    } finally {
      setSyncingSchema(false)
    }
  }

  const handleSave = async () => {
    if (!datasetType) {
      toast.error('请选择数据源类型')
      return
    }
    if (!datasourceId) {
      toast.error('请选择所属数据源')
      return
    }
    if (!name.trim()) {
      toast.error('请填写数据集名称')
      return
    }
    if (purpose !== 2 && typeConfig.samplePayload?.trim()) {
      try {
        JSON.parse(typeConfig.samplePayload.trim())
      } catch {
        toast.error('负载不是合法 JSON')
        return
      }
    }
    if ((datasetType === 'mqtt' || datasetType === 'kafka') && purpose === 2 && !(typeConfig.payloadTemplate ?? '').trim()) {
      toast.error('请填写数据模板')
      return
    }
    const isHttpControl = datasetType === 'http' && purpose === 2
    const isRedisControl = datasetType === 'redis' && purpose === 2
    if (isHttpControl && method !== 'POST' && method !== 'PUT') {
      toast.error('HTTP 反控请求仅支持 POST / PUT')
      return
    }
    if (isRedisControl) {
      const redisType = typeConfig.dataType || 'string'
      if (!(typeConfig.key ?? '').trim()) {
        toast.error('请填写 Redis Key')
        return
      }
      if (!(typeConfig.valueTemplate ?? '').trim()) {
        toast.error('请填写 Redis 数据模板')
        return
      }
      if (redisType === 'hash' && !(typeConfig.field ?? '').trim()) {
        toast.error('请填写 Redis 字段名模板')
        return
      }
      if (redisType === 'zset' && !(typeConfig.member ?? '').trim()) {
        toast.error('请填写 Redis 成员模板')
        return
      }
      if (redisType === 'zset' && !(typeConfig.score ?? '').trim()) {
        toast.error('请填写 Redis 分值模板')
        return
      }
    }
    if (!isHttpControl && datasetType === 'http' && httpSamplePayload.trim()) {
      try {
        JSON.parse(httpSamplePayload)
      } catch {
        toast.error('HTTP 负载不是合法 JSON')
        return
      }
    }
    setSaving(true)
    try {
      let qCfg: Record<string, unknown> | HTTPDatasetQueryConfig
      if (datasetType === 'http') {
        if (!isHttpControl && method !== 'GET' && bodyType === 'json' && jsonInputError(body, false)) {
          toast.error('请求体 JSON 格式错误')
          return
        }
        const dynamicTestData = isHttpControl ? undefined : parseDynamicParams()
        if (dynamicTestData === null) return
        qCfg = buildHTTPQuery({
          method,
          path,
          queryParams,
          headers,
          bodyType,
          body,
          formBody,
          dynamicTestData: isHttpControl ? undefined : (dynamicTestData ?? undefined),
          responsePath: isHttpControl ? '' : responsePath,
          transformScript: isHttpControl ? '' : transformScript,
          samplePayload: isHttpControl ? '' : httpSamplePayload,
        })
      } else {
        qCfg = buildTypeQueryConfig()
      }
      const cleanedFields =
        ((datasetType === 'mqtt' || datasetType === 'http' || datasetType === 'redis' || datasetType === 'kafka') && purpose === 2)
          ? []
          : fieldsSchema
              .filter((f) => f.fieldKey.trim())
              .map((f) => ({
                ...f,
                fieldKey: f.fieldKey.trim(),
                fieldName: f.fieldName.trim() || f.fieldKey.trim(),
                unit: f.unit?.trim() || undefined,
              }))
      const refreshMs =
        datasetType === 'mqtt' || isHttpControl || isRedisControl
          ? 0
          : Math.max(50, refreshIntervalMs || 50)
      if (editingItem) {
        await updateDataset(
          editingItem.id,
          {
            datasourceId,
            name: name.trim(),
            purpose,
            dataShape,
            refreshIntervalMs: refreshMs,
            description: description.trim(),
            queryConfig: qCfg as unknown as Record<string, unknown>,
            fieldsSchema: cleanedFields,
          },
          apiLang,
        )
        toast.success('数据集更新成功')
      } else {
        await createDataset(
          {
            id: datasetIdInput.trim() || undefined,
            datasourceId,
            name: name.trim(),
            purpose,
            dataShape,
            refreshIntervalMs: refreshMs,
            description: description.trim(),
            queryConfig: qCfg as unknown as Record<string, unknown>,
            fieldsSchema: cleanedFields,
          },
          apiLang,
        )
        toast.success('数据集创建成功')
      }
      setWizardOpen(false)
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '保存数据集失败')
    } finally {
      setSaving(false)
    }
  }

  const openControlTest = () => {
    setControlTestParams('{}')
    setControlTestResult(null)
    setControlTestError('')
    setControlTestOpen(true)
  }

  const handleControlTest = async () => {
    if (!datasourceId) {
      setControlTestError('请选择所属数据源')
      return
    }
    let parsedParams: unknown
    try {
      parsedParams = JSON.parse(controlTestParams)
    } catch {
      setControlTestError('请输入合法的 JSON 对象')
      return
    }
    if (!parsedParams || typeof parsedParams !== 'object' || Array.isArray(parsedParams)) {
      setControlTestError('测试参数必须是 JSON 对象，例如 {"deviceKey":"dev001","value":"1"}')
      return
    }
    setControlTestLoading(true)
    setControlTestError('')
    setControlTestResult(null)
    try {
      const qCfg =
        datasetType === 'http'
          ? buildHTTPQuery({
              method,
              path,
              queryParams,
              headers,
              bodyType,
              body,
              formBody,
              dynamicTestData: undefined,
              responsePath: '',
              transformScript: '',
              samplePayload: '',
            })
          : buildTypeQueryConfig()
      const res = await testDatasetControlConfig(
        {
          datasourceId,
          queryConfig: qCfg as unknown as Record<string, unknown>,
          params: parsedParams as Record<string, unknown>,
        },
        apiLang,
      )
      setControlTestResult(res)
      if (res.ok) {
        toast.success(res.message || '测试下发成功')
      } else {
        toast.warning(res.message || '测试下发失败')
      }
    } catch (err) {
      setControlTestError(err instanceof Error ? err.message : '测试下发失败')
    } finally {
      setControlTestLoading(false)
    }
  }

  const handleOpenPreview = async (
    item: DatasetItem,
    syncSchema = false,
    overrideDeviceKey?: string,
  ) => {
    const isNewOpen = !previewItem || previewItem.id !== item.id
    const defaultDeviceKey =
      typeof item.queryConfig?.testDeviceKey === 'string' ? item.queryConfig.testDeviceKey : ''
    const effectiveDeviceKey =
      overrideDeviceKey !== undefined
        ? overrideDeviceKey
        : isNewOpen
          ? defaultDeviceKey
          : previewDeviceKey
    setPreviewItem(item)
    setPreviewDeviceKey(effectiveDeviceKey)
    setPreviewLoading(true)
    setPreviewResult(null)
    if (item.type === 'harnsIot' && isNewOpen) {
      void listDatasetDevices(item.id, undefined, apiLang)
        .then((res) => setPreviewDevices(res?.list ?? []))
        .catch(() => setPreviewDevices([]))
    } else if (item.type !== 'harnsIot') {
      setPreviewDevices([])
    }
    try {
      const params =
        item.type === 'harnsIot' && effectiveDeviceKey
          ? { deviceKey: effectiveDeviceKey }
          : undefined
      const res = await testDatasetById(item.id, { params, syncSchema }, apiLang)
      setPreviewResult(res)
      if (syncSchema && res.ok) {
        toast.success('已同步最新字段定义')
        await fetchList()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '执行预览失败')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleToggleStatus = async (item: DatasetItem) => {
    const nextStatus = item.status === 1 ? 0 : 1
    try {
      await updateDatasetStatus(item.id, nextStatus, apiLang)
      toast.success(nextStatus === 1 ? '已启用数据集' : '已禁用数据集')
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '切换状态失败')
    }
  }

  const handleDelete = (item: DatasetItem) => {
    setDeleteTarget(item)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteDataset(deleteTarget.id, apiLang)
      toast.success('数据集已删除')
      setDeleteTarget(null)
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return
    setBatchDeleteOpen(true)
  }

  const handleConfirmBatchDelete = async () => {
    if (selectedIds.length === 0 || batchDeleting) return
    setBatchDeleting(true)
    try {
      const res = await batchDeleteDatasets(selectedIds, apiLang)
      toast.success(`已删除 ${res.deleted} 个数据集`)
      setSelectedIds([])
      setSelectionMode(false)
      setBatchDeleteOpen(false)
      await fetchList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '批量删除失败')
    } finally {
      setBatchDeleting(false)
    }
  }

  const copyInterfacePath = async (text: string) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已复制接口路径')
    } catch {
      toast.error('复制失败，请手动复制')
    }
  }

  const addKV = (setter: React.Dispatch<React.SetStateAction<KVRow[]>>) => {
    setter((prev) => [
      ...prev,
      { id: `kv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, enabled: true, key: '', value: '' },
    ])
  }

  const renderPreviewData = (data: unknown, transposed = false) => {
    const rows: Array<Record<string, unknown>> = Array.isArray(data)
      ? data.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      : data && typeof data === 'object'
        ? [data as Record<string, unknown>]
        : []

    if (previewMode === 'json' || rows.length === 0) {
      return (
        <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-bg p-3 font-mono text-[11px] text-fg">
          {JSON.stringify(data, null, 2)}
        </pre>
      )
    }

    const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
    const visibleRows = rows.slice(0, 20)
    if (transposed) {
      return (
        <div className="max-h-48 overflow-auto rounded-lg border border-border bg-bg">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="sticky top-0 border-b border-border bg-surface text-muted">
              <tr>
                <th className="whitespace-nowrap px-2.5 py-1.5 font-mono font-medium">{isEn ? 'field' : '字段'}</th>
                {visibleRows.map((_, idx) => (
                  <th key={idx} className="whitespace-nowrap px-2.5 py-1.5 font-mono font-medium">
                    #{idx + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cols.map((c) => (
                <tr key={c} className="hover:bg-surface-hover/50">
                  <th scope="row" className="whitespace-nowrap px-2.5 py-1.5 text-left font-mono font-medium text-muted">
                    {c}
                  </th>
                  {visibleRows.map((r, idx) => (
                    <td key={idx} className="max-w-[200px] truncate px-2.5 py-1.5 font-mono text-fg">
                      {formatSample(r[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    return (
      <div className="max-h-48 overflow-auto rounded-lg border border-border bg-bg">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead className="sticky top-0 border-b border-border bg-surface text-muted">
            <tr>
              {cols.map((c) => (
                <th key={c} className="whitespace-nowrap px-2.5 py-1.5 font-mono font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleRows.map((r, idx) => (
              <tr key={idx} className="hover:bg-surface-hover/50">
                {cols.map((c) => (
                  <td key={c} className="max-w-[200px] truncate px-2.5 py-1.5 font-mono text-fg">
                    {formatSample(r[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'
  const isHttpDataset = datasetType === 'http'
  const isHttpControl = datasetType === 'http' && purpose === 2
  const isMqttControl = datasetType === 'mqtt' && purpose === 2
  const isKafkaControl = datasetType === 'kafka' && purpose === 2
  const isRedisControl = datasetType === 'redis' && purpose === 2
  const canTestControl = purpose === 2 && ['http', 'mqtt', 'redis', 'kafka'].includes(datasetType)
  const redisDataType = typeConfig.dataType || 'string'
  const purposeOptions = datasetPurposeOptions(datasetType)
  const purposeLocked =
    !datasetType || datasetType === 'harnsGateway' || datasetType === 'harnsIot' || purposeOptions.length <= 1
  const purposeField = (
    <div className="space-y-1">
      <label className="text-[11px] font-medium text-fg">{isEn ? 'Purpose' : '用途'}</label>
      <StandardSelect
        value={String(purpose)}
        options={purposeOptions.map((opt) => ({
          value: String(opt.value),
          label: isEn ? opt.en : opt.zh,
        }))}
        onChange={(value) => {
          const nextPurpose = Number(value) as DatasetPurpose
          setPurpose(nextPurpose)
          if (datasetType === 'http') {
            if (nextPurpose === 2) {
              if (method !== 'POST' && method !== 'PUT') setMethod('POST')
              if (bodyType === 'none') setBodyType('json')
              setRefreshIntervalMs(0)
              setDataShape('object')
              setHttpTransformEnabled(false)
              setTransformScript('')
              setHttpSamplePayload('')
              setFieldsSchema([])
              setReqTab('body')
            } else if (refreshIntervalMs <= 0) {
              setRefreshIntervalMs(1000)
            }
          }
          if (datasetType === 'redis') {
            if (nextPurpose === 2) {
              setRefreshIntervalMs(0)
              setDataShape('object')
              setMqttTransformEnabled(false)
              setRedisKeyMode('single')
              setTypeConfig((prev) => ({ ...prev, transformScript: '' }))
              setFieldsSchema([])
            } else {
              if (refreshIntervalMs <= 0) setRefreshIntervalMs(1000)
              setDataShape('array')
            }
          }
          if (datasetType === 'kafka') {
            if (nextPurpose === 2) {
              setRefreshIntervalMs(0)
              setDataShape('object')
              setMqttTransformEnabled(false)
              setTypeConfig((prev) => ({ ...prev, transformScript: '', responsePath: '', samplePayload: '', autoSyncSchema: '' }))
              setFieldsSchema([])
            } else {
              if (refreshIntervalMs <= 0) setRefreshIntervalMs(1000)
              setDataShape('array')
            }
          }
        }}
        ariaLabel={isEn ? 'Purpose' : '用途'}
        disabled={purposeLocked}
        className="w-full"
      />
    </div>
  )
  const dynamicParamsError = jsonInputError(dynamicParamsJson, true)
  const bodyJsonError =
    !isHttpControl && method !== 'GET' && bodyType === 'json' ? jsonInputError(body, false) : undefined
  const datasetTypeLabel =
    DATASET_TYPE_OPTIONS.find((o) => o.value === datasetType)?.label ?? datasetType
  const supportsCollectionPayload =
    datasetType === 'http' ||
    datasetType === 'database' ||
    datasetType === 'mqtt' ||
    datasetType === 'redis' ||
    datasetType === 'kafka' ||
    datasetType === 'websocket'
  const showCollectionPayload = supportsCollectionPayload && purpose !== 2
  const payloadValue = datasetType === 'http' ? httpSamplePayload : (typeConfig.samplePayload ?? '')
  const setPayloadValue = (value: string) => {
    if (datasetType === 'http') setHttpSamplePayload(value)
    else setTypeField('samplePayload', value)
  }
  const payloadSyncing =
    datasetType === 'mqtt' || datasetType === 'websocket' ? syncingSchema : testing
  const handleSyncPayload = async () => {
    if (datasetType === 'mqtt') {
      await handleSyncMqttSchema()
      return
    }
    if (datasetType === 'websocket') {
      await handleSyncWebSocketSchema()
      return
    }
    await runTestAndExtract()
  }
  const pageIds = items.map((item) => item.id)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))
  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])))
    }
  }
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg px-5 pt-5 pb-0">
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
              placeholder={L('搜索数据集名称或描述…', 'Search dataset name or description…')}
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
          value={datasourceFilter}
          options={[
            { value: '', label: L('全部数据源', 'All datasources') },
            ...datasources.map((ds) => ({ value: ds.id, label: ds.name })),
          ]}
          onChange={(value) => {
            setDatasourceFilter(value)
            setPage(1)
          }}
          ariaLabel={L('所属数据源', 'Datasource')}
          searchable
          className="w-[200px]"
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
          ariaLabel={L('数据集状态', 'Dataset status')}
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
        <div className="ml-auto flex items-center gap-2">
          {selectionMode ? (
            <>
              <button
                type="button"
                disabled={selectedIds.length === 0 || batchDeleting}
                onClick={() => void handleBatchDelete()}
                className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {batchDeleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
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
            onClick={() => openCreateWizard()}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-3.5" />
            {L('新建数据集', 'New dataset')}
          </button>
        </div>
      </div>

      {/* 数据集列表 */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[820px] table-fixed border-collapse text-left text-sm">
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
                <th className={`${thClass} w-[180px]`}>{L('数据集名称', 'Dataset name')}</th>
                <th className={`${thClass} w-[150px]`}>{L('所属数据源', 'Datasource')}</th>
                <th className={`${thClass} w-[260px]`}>{L('接口路径', 'Endpoint')}</th>
                <th className={`${thClass} w-[80px]`}>{L('形态', 'Shape')}</th>
                <th className={`${thClass} w-[70px]`}>{L('字段', 'Fields')}</th>
                <th className={`${thClass} w-[110px]`}>{L('轮询频率', 'Poll interval')}</th>
                <th className={`${thClass} w-[70px]`}>{L('启停', 'Enabled')}</th>
                <th className={`${thClass} w-[110px]`}>{L('操作', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 9 : 8} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('正在加载数据集…', 'Loading datasets…')}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 9 : 8} className="px-4 py-12 text-center text-xs text-muted">
                    {L('暂无数据', 'No data')}
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const ds = dsNameMap.get(item.datasourceId)
                  const qMethod = typeof item.queryConfig?.method === 'string' ? item.queryConfig.method : 'GET'
                  const qPath = typeof item.queryConfig?.path === 'string' ? item.queryConfig.path : '—'
                  const qCollectionId =
                    typeof item.queryConfig?.collectionId === 'string' ? item.queryConfig.collectionId : ''
                  const qThingModelId =
                    typeof item.queryConfig?.thingModelId === 'string' ? item.queryConfig.thingModelId : ''
                  const qThingModelKey =
                    typeof item.queryConfig?.thingModelKey === 'string' ? item.queryConfig.thingModelKey : ''
                  const interfacePath =
                    item.type === 'harnsGateway'
                      ? qCollectionId
                        ? `/api/v1/collections/${qCollectionId}/variables`
                        : ''
                      : item.type === 'harnsIot'
                        ? qThingModelKey || qThingModelId
                          ? `${L('物模型', 'Thing model')}: ${qThingModelKey || qThingModelId}`
                          : ''
                        : qPath === '—'
                          ? ''
                          : qPath
                  const interfaceMethod =
                    item.type === 'harnsGateway'
                      ? 'GET'
                      : item.type === 'harnsIot'
                        ? 'TSL'
                        : qMethod
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-surface-2">
                      {selectionMode ? (
                        <td className={`${tdClass} w-10`}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(item.id)}
                            onChange={() => toggleSelect(item.id)}
                            className="accent-primary"
                            aria-label={`选择 ${item.name}`}
                          />
                        </td>
                      ) : null}
                      <td className={tdClass}>
                        <TruncatedCell text={item.name} className="font-medium" />
                      </td>
                      <td className={tdClass}>
                        <span className="flex min-w-0 items-center gap-1">
                          <Globe className="size-3.5 shrink-0 text-primary" />
                          <TruncatedCell
                            text={ds?.name ?? item.datasourceId}
                            className="flex-1"
                          />
                        </span>
                      </td>
                      <td className={`${tdClass} w-[260px] max-w-[260px]`}>
                        {interfacePath ? (
                          <button
                            type="button"
                            onClick={() => void copyInterfacePath(interfacePath)}
                            className="flex w-full min-w-0 cursor-pointer items-center gap-1.5 text-left font-mono"
                          >
                            <span className="shrink-0 font-semibold text-primary">{interfaceMethod}</span>
                            <TruncatedCell text={interfacePath} className="flex-1 text-muted" />
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className={`${tdClass} text-muted`}>
                        {item.dataShape === 'array' ? L('数组', 'Array') : L('对象', 'Object')}
                      </td>
                      <td className={`${tdClass} text-muted`}>{item.fieldCount ?? item.fieldsSchema?.length ?? 0}</td>
                      <td className={`${tdClass} text-muted`}>
                        {item.refreshIntervalMs > 0 ? `${item.refreshIntervalMs} ms` : L('不轮询', 'Manual')}
                      </td>
                      <td className={tdClass}>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(item)}
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            item.status === 1 ? 'bg-emerald-500' : 'bg-border'
                          }`}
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
                          <IconActionButton
                            label={L('执行预览', 'Preview')}
                            icon={<Eye className="size-3.5" />}
                            onClick={() => void handleOpenPreview(item)}
                          />
                          <IconActionButton
                            label={L('编辑', 'Edit')}
                            icon={<Pencil className="size-3.5" />}
                            onClick={() => void openEditWizard(item)}
                          />
                          <IconActionButton
                            label={L('删除', 'Delete')}
                            danger
                            icon={<Trash2 className="size-3.5" />}
                            onClick={() => void handleDelete(item)}
                          />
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

      {/* 数据集创建 / 编辑弹框 */}
      {wizardOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="modal-form-surface flex max-h-[90vh] w-full max-w-[880px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                {/* 头部 */}
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-fg">
                      {editingItem
                      ? `${L('编辑', 'Edit')} ${datasetTypeLabel} ${L('数据集', 'dataset')}`
                      : datasetTypeLabel
                        ? `${L('新建', 'New')} ${datasetTypeLabel} ${L('数据集', 'dataset')}`
                        : L('新建数据集', 'New dataset')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWizardOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-hover hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* 内容主体 */}
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {!isHttpDataset ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('数据源类型', 'Datasource type')} <span className="text-rose-500">*</span>
                          </label>
                          <StandardSelect
                            value={datasetType}
                            options={DATASET_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            onChange={(value) => handleTypeChange(value as DatasourceType)}
                            placeholder={L('请选择数据源类型', 'Select datasource type')}
                            ariaLabel={L('数据源类型', 'Datasource type')}
                            disabled={Boolean(editingItem) || lockedDatasource}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('所属数据源', 'Datasource')} <span className="text-rose-500">*</span>
                          </label>
                          <StandardSelect
                            value={datasourceId}
                            options={typeDatasources.map((ds) => ({ value: ds.id, label: ds.name }))}
                            onChange={(value) => setDatasourceId(value)}
                            placeholder={datasetType ? L('请选择数据源…', 'Select datasource…') : L('请先选择数据源类型', 'Select datasource type first')}
                            ariaLabel={L('所属数据源', 'Datasource')}
                            searchable
                            disabled={lockedDatasource || !datasetType}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('数据集名称', 'Dataset name')} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={L('冷机实时运行列表', 'Chiller realtime list')}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">ID</label>
                          <input
                            value={datasetIdInput}
                            onChange={(e) => setDatasetIdInput(e.target.value)}
                            placeholder={L('留空自动生成', 'Auto generated')}
                            disabled={Boolean(editingItem)}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">请求时间间隔 (ms)</label>
                          <NumberInput
                            min={50}
                            step={50}
                            value={datasetType === 'mqtt' || isKafkaControl ? 0 : isRedisControl ? 0 : refreshIntervalMs}
                            disabled={datasetType === 'mqtt' || isRedisControl || isKafkaControl}
                            onChange={(e) => {
                              if (!isRedisControl && !isKafkaControl) setRefreshIntervalMs(Number(e.target.value) || 0)
                            }}
                            onBlur={() =>
                              setRefreshIntervalMs((v) =>
                                datasetType === 'mqtt' || isRedisControl || isKafkaControl
                                  ? 0
                                  : Math.max(50, v || 50),
                              )
                            }
                            className="h-9 w-full rounded-lg border border-border bg-bg px-2.5 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">{isEn ? 'dataShape' : '数据形态'}</label>
                          <StandardSelect
                            value={dataShape}
                            options={[
                              { value: 'array', label: isEn ? 'array' : '数组' },
                              { value: 'object', label: isEn ? 'object' : '对象' },
                            ]}
                            onChange={(value) => setDataShape(value as DatasetDataShape)}
                            ariaLabel={isEn ? 'dataShape' : '数据形态'}
                            disabled={isRedisControl || isKafkaControl}
                            className="w-full"
                          />
                        </div>
                        {purposeField}
                      </div>

                      <div className="space-y-2 rounded-lg border border-border bg-bg/50 p-3.5">
                        <div className="text-[11px] font-semibold text-primary">
                          {datasetTypeLabel ? `${datasetTypeLabel} ${L('查询配置', 'Query Config')}` : L('查询配置', 'Query Config')}
                        </div>
                        {datasetType === 'database' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">查询模式</label>
                              <StandardSelect
                                value={typeConfig.mode ?? 'table'}
                                options={[
                                  { value: 'table', label: isEn ? 'table' : '表' },
                                  { value: 'sql', label: 'SQL' },
                                ]}
                                onChange={(value) => setTypeField('mode', value)}
                                ariaLabel="数据库查询模式"
                                className="w-full"
                              />
                            </div>
                            {(typeConfig.mode ?? 'table') === 'sql' ? (
                              <div className="col-span-2 space-y-1">
                                <label className="text-[11px] font-medium text-fg">SQL</label>
                                <textarea
                                  rows={3}
                                  value={typeConfig.sql ?? ''}
                                  onChange={(e) => setTypeField('sql', e.target.value)}
                                  placeholder="SELECT * FROM ..."
                                  className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-fg">表名</label>
                                <input
                                  value={typeConfig.table ?? ''}
                                  onChange={(e) => setTypeField('table', e.target.value)}
                                  placeholder="表名"
                                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            )}
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">返回行数</label>
                              <NumberInput
                                min={0}
                                value={typeConfig.limit ?? '10'}
                                onChange={(e) => setTypeField('limit', e.target.value)}
                                placeholder="10"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            {(typeConfig.mode ?? 'table') === 'sql' ? (
                              <div className="col-span-2 space-y-1">
                                <label className="text-[11px] font-medium text-fg">
                                  {isEn ? 'dynamicTestData' : '动态参数测试值'}
                                </label>
                                <textarea
                                  rows={2}
                                  value={typeConfig.dynamicTestData ?? ''}
                                  onChange={(e) => setTypeField('dynamicTestData', e.target.value)}
                                  placeholder='{"param":"value"}'
                                  className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            ) : null}
                            <div className="col-span-2 space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                              <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                                <input
                                  type="checkbox"
                                  checked={mqttTransformEnabled}
                                  onChange={(e) => {
                                    const checked = e.target.checked
                                    setMqttTransformEnabled(checked)
                                    if (checked) {
                                      const body = unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                      if (!body) setTypeField('transformScript', 'return data;')
                                    } else {
                                      setTypeField('transformScript', '')
                                    }
                                  }}
                                  className="accent-primary"
                                />
                                {isEn ? 'Data Transform' : '数据转换'}
                                <span className="font-normal text-[10px] text-muted">
                                  （{isEn ? 'apply the transform function when checked; otherwise return data directly' : '勾选后转换函数生效；未勾选时直接返回 data'}）
                                </span>
                              </label>
                              <div className="space-y-1">
                                <div className="font-mono text-[10px] text-muted">function(data) {'{'}</div>
                                <textarea
                                  rows={3}
                                  value={unwrapTransformScript(typeConfig.transformScript ?? '')}
                                  disabled={!mqttTransformEnabled}
                                  spellCheck={false}
                                  onChange={(e) => setTypeField('transformScript', e.target.value)}
                                  onKeyDown={(e) => e.stopPropagation()}
                                  onBlur={() => {
                                    if (
                                      mqttTransformEnabled &&
                                      !unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                    ) {
                                      setTypeField('transformScript', 'return data;')
                                    }
                                  }}
                                  placeholder="return data;"
                                  className="w-full resize-y rounded border border-border bg-surface px-2.5 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                                />
                                <div className="font-mono text-[10px] text-muted">{'}'}</div>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {datasetType === 'mqtt' || datasetType === 'kafka' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">Topic</label>
                              <input
                                value={typeConfig.topic ?? ''}
                                onChange={(e) => setTypeField('topic', e.target.value)}
                                placeholder="topic"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            {datasetType === 'mqtt' ? (
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-fg">QoS</label>
                                <NumberInput
                                  min={0}
                                  max={2}
                                  value={typeConfig.qos ?? ''}
                                  onChange={(e) => setTypeField('qos', e.target.value)}
                                  placeholder="0"
                                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            ) : isKafkaControl ? null : (
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-fg">Group ID</label>
                                <input
                                  value={typeConfig.groupId ?? ''}
                                  onChange={(e) => setTypeField('groupId', e.target.value)}
                                  placeholder="group id"
                                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            )}
                            {isMqttControl || isKafkaControl ? (
                              <div className="col-span-2 space-y-1">
                                <label className="text-[11px] font-medium text-fg">
                                  {isEn ? 'Payload Template' : '数据模板'}
                                </label>
                                <textarea
                                  rows={4}
                                  value={typeConfig.payloadTemplate ?? ''}
                                  onChange={(e) => setTypeField('payloadTemplate', e.target.value)}
                                  placeholder='{"msg":"${{msg}}"}'
                                  className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                                />
                              </div>
                            ) : (
                              <>
                            {datasetType === 'kafka' ? (
                              <div className="col-span-2 space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                                <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                                  <input
                                    type="checkbox"
                                    checked={typeConfig.autoSyncSchema === 'true'}
                                    onChange={(e) => setTypeField('autoSyncSchema', e.target.checked ? 'true' : '')}
                                    className="accent-primary"
                                  />
                                  {L('自动同步 Schema', 'Auto Sync Schema')}
                                </label>
                              </div>
                            ) : null}
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'Extraction Path' : '提取路径'}
                              </label>
                              <input
                                value={typeConfig.responsePath ?? ''}
                                onChange={(e) => setTypeField('responsePath', e.target.value)}
                                placeholder="payload 或 data.list"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                              <div className="col-span-2 space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                                <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                                  <input
                                    type="checkbox"
                                    checked={mqttTransformEnabled}
                                    onChange={(e) => {
                                      const checked = e.target.checked
                                      setMqttTransformEnabled(checked)
                                      if (checked) {
                                        const body = unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                        if (!body) setTypeField('transformScript', defaultTransformBody(datasetType))
                                      } else {
                                        setTypeField('transformScript', '')
                                      }
                                    }}
                                    className="accent-primary"
                                  />
                                  {isEn ? 'Data Transform' : '数据转换'}
                                  <span className="font-normal text-[10px] text-muted">
                                    （{isEn ? 'apply the transform function when checked; otherwise return data directly' : '勾选后转换函数生效；未勾选时直接返回 data'}）
                                  </span>
                                </label>
                                <div className="space-y-1">
                                  <div className="font-mono text-[10px] text-muted">function(data) {'{'}</div>
                                  <textarea
                                    rows={3}
                                    value={unwrapTransformScript(typeConfig.transformScript ?? '')}
                                    disabled={!mqttTransformEnabled}
                                    spellCheck={false}
                                    onChange={(e) => setTypeField('transformScript', e.target.value)}
                                    onKeyDown={(e) => e.stopPropagation()}
                                    onBlur={() => {
                                      if (
                                        mqttTransformEnabled &&
                                        !unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                      ) {
                                        setTypeField('transformScript', defaultTransformBody(datasetType))
                                      }
                                    }}
                                    placeholder="return data;"
                                    className="w-full resize-y rounded border border-border bg-surface px-2.5 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                                  />
                                  <div className="font-mono text-[10px] text-muted">{'}'}</div>
                                </div>
                              </div>

                            
                              </>
                            )}
                          </div>
                        ) : null}

                        {datasetType === 'redis' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">数据类型</label>
                              <StandardSelect
                                value={redisDataType}
                                options={[
                                  { value: 'string', label: 'string' },
                                  { value: 'hash', label: 'hash' },
                                  { value: 'list', label: 'list' },
                                  { value: 'zset', label: 'zset' },
                                ]}
                                onChange={(value) => setTypeField('dataType', value)}
                                ariaLabel="Redis 数据类型"
                                className="w-full"
                              />
                            </div>
                            {isRedisControl ? (
                              <>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-fg">
                                    Key <span className="text-rose-500">*</span>
                                  </label>
                                  <input
                                    value={typeConfig.key ?? ''}
                                    onChange={(e) => setTypeField('key', e.target.value)}
                                    placeholder="device:${{key}}"
                                    className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                  />
                                </div>
                                {redisDataType === 'string' ? (
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-fg">过期时间 (秒)</label>
                                    <NumberInput
                                      min={0}
                                      value={typeConfig.expireSeconds ?? ''}
                                      onChange={(e) => setTypeField('expireSeconds', e.target.value)}
                                      placeholder="0（不过期）"
                                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                                    />
                                  </div>
                                ) : null}
                                {redisDataType === 'hash' ? (
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-fg">
                                      字段名模板 <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                      value={typeConfig.field ?? ''}
                                      onChange={(e) => setTypeField('field', e.target.value)}
                                      placeholder="${{field}}"
                                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                    />
                                  </div>
                                ) : null}
                                {redisDataType === 'list' ? (
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-fg">写入方式</label>
                                    <StandardSelect
                                      value={typeConfig.command ?? 'lpush'}
                                      options={[
                                        { value: 'lpush', label: 'LPUSH（左侧入队）' },
                                        { value: 'rpush', label: 'RPUSH（右侧入队）' },
                                      ]}
                                      onChange={(value) => setTypeField('command', value)}
                                      ariaLabel="Redis 写入方式"
                                      className="w-full"
                                    />
                                  </div>
                                ) : null}
                                {redisDataType === 'zset' ? (
                                  <>
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-medium text-fg">
                                        成员模板 <span className="text-rose-500">*</span>
                                      </label>
                                      <input
                                        value={typeConfig.member ?? ''}
                                        onChange={(e) => setTypeField('member', e.target.value)}
                                        placeholder="${{member}}"
                                        className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-medium text-fg">
                                        分值模板 <span className="text-rose-500">*</span>
                                      </label>
                                      <input
                                        value={typeConfig.score ?? ''}
                                        onChange={(e) => setTypeField('score', e.target.value)}
                                        placeholder="${{score}}"
                                        className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                      />
                                    </div>
                                  </>
                                ) : null}
                                <div className="col-span-2 space-y-1">
                                  <label className="text-[11px] font-medium text-fg">
                                    数据模板 <span className="text-rose-500">*</span>
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={typeConfig.valueTemplate ?? ''}
                                    onChange={(e) => setTypeField('valueTemplate', e.target.value)}
                                    placeholder="${{value}}"
                                    className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                                  />
                                </div>
                                <div className="col-span-2 text-[10px] text-muted">
                                  {'支持 ${{变量}} 模板；下发控制时首个动作自动提供 value / msg 变量，其他动作按名称作为变量。'}
                                </div>
                              </>
                            ) : (
                              <>
                                {redisDataType === 'hash' ? (
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-fg">Fields（逗号分隔）</label>
                                    <input
                                      value={typeConfig.fields ?? ''}
                                      onChange={(e) => setTypeField('fields', e.target.value)}
                                      placeholder="field1,field2"
                                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                    />
                                  </div>
                                ) : null}
                                <div className="col-span-2 grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <div className="flex h-6 items-center gap-1.5">
                                      <label className="text-[11px] font-medium text-fg">Key</label>
                                      <div className="inline-flex rounded-md border border-border bg-bg p-0.5 text-[10px]">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRedisKeyMode('single')
                                            setTypeField('keys', '')
                                          }}
                                          className={`rounded px-2 py-0.5 font-medium transition ${
                                            redisKeyMode === 'single'
                                              ? 'bg-primary text-primary-fg'
                                              : 'text-muted hover:text-fg'
                                          }`}
                                        >
                                          单Key
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRedisKeyMode('multi')
                                            setTypeField('key', '')
                                          }}
                                          className={`rounded px-2 py-0.5 font-medium transition ${
                                            redisKeyMode === 'multi'
                                              ? 'bg-primary text-primary-fg'
                                              : 'text-muted hover:text-fg'
                                          }`}
                                        >
                                          多Key
                                        </button>
                                      </div>
                                    </div>
                                    {redisKeyMode === 'multi' ? (
                                      <input
                                        value={typeConfig.keys ?? ''}
                                        onChange={(e) => setTypeField('keys', e.target.value)}
                                        placeholder="key1,key2（逗号分隔）"
                                        className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                      />
                                    ) : (
                                      <input
                                        value={typeConfig.key ?? ''}
                                        onChange={(e) => setTypeField('key', e.target.value)}
                                        placeholder="key 或 device:{{deviceKey}}"
                                        className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                                      />
                                    )}
                                  </div>
                                  <div className="space-y-1">
                                    <label className="flex h-6 items-center text-[11px] font-medium text-fg">返回条数</label>
                                    <NumberInput
                                      min={0}
                                      value={redisDataType === 'list' || redisDataType === 'zset' ? (typeConfig.limit ?? '') : 0}
                                      disabled={redisDataType !== 'list' && redisDataType !== 'zset'}
                                      onChange={(e) => {
                                        if (redisDataType === 'list' || redisDataType === 'zset') {
                                          setTypeField('limit', e.target.value)
                                        }
                                      }}
                                      placeholder="0"
                                      className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                                    />
                                  </div>
                                </div>
                                <div className="col-span-2 space-y-1">
                                  <label className="text-[11px] font-medium text-fg">
                                    {isEn ? 'dynamicTestData' : '动态参数测试值'}
                                    <span className="ml-1.5 font-normal text-muted">
                                      （替换 Key / Keys / Fields 中的 &#123;&#123;变量&#125;&#125; 或 $&#123;&#123;变量&#125;&#125;）
                                    </span>
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={typeConfig.dynamicTestData ?? ''}
                                    onChange={(e) => setTypeField('dynamicTestData', e.target.value)}
                                    placeholder='{"deviceKey":"dev001"}'
                                    className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                                  />
                                </div>
                                <div className="col-span-2 space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                                  <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                                    <input
                                      type="checkbox"
                                      checked={mqttTransformEnabled}
                                      onChange={(e) => {
                                        const checked = e.target.checked
                                        setMqttTransformEnabled(checked)
                                        if (checked) {
                                          const body = unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                          if (!body) setTypeField('transformScript', 'return data;')
                                        } else {
                                          setTypeField('transformScript', '')
                                        }
                                      }}
                                      className="accent-primary"
                                    />
                                    {isEn ? 'Data Transform' : '数据转换'}
                                    <span className="font-normal text-[10px] text-muted">
                                      （{isEn ? 'apply the transform function when checked; otherwise return data directly' : '勾选后转换函数生效；未勾选时直接返回 data'}）
                                    </span>
                                  </label>
                                  <div className="space-y-1">
                                    <div className="font-mono text-[10px] text-muted">function(data) {'{'}</div>
                                    <textarea
                                      rows={3}
                                      value={unwrapTransformScript(typeConfig.transformScript ?? '')}
                                      disabled={!mqttTransformEnabled}
                                      spellCheck={false}
                                      onChange={(e) => setTypeField('transformScript', e.target.value)}
                                      onKeyDown={(e) => e.stopPropagation()}
                                      onBlur={() => {
                                        if (
                                          mqttTransformEnabled &&
                                          !unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                        ) {
                                          setTypeField('transformScript', 'return data;')
                                        }
                                      }}
                                      placeholder="return data;"
                                      className="w-full resize-y rounded border border-border bg-surface px-2.5 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                                    />
                                    <div className="font-mono text-[10px] text-muted">{'}'}</div>
                                  </div>
                                </div>
                                
                              </>
                            )}
                          </div>
                        ) : null}

                        {datasetType === 'websocket' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">Channel</label>
                              <input
                                value={typeConfig.channel ?? ''}
                                onChange={(e) => setTypeField('channel', e.target.value)}
                                placeholder="channel"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">订阅消息</label>
                              <input
                                value={typeConfig.subscribeMessage ?? ''}
                                onChange={(e) => setTypeField('subscribeMessage', e.target.value)}
                                placeholder="subscribe message"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'responsePath' : '响应路径'}</label>
                              <input
                                value={typeConfig.responsePath ?? ''}
                                onChange={(e) => setTypeField('responsePath', e.target.value)}
                                placeholder="data.list"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                              <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                                <input
                                  type="checkbox"
                                  checked={mqttTransformEnabled}
                                  onChange={(e) => {
                                    const checked = e.target.checked
                                    setMqttTransformEnabled(checked)
                                    if (checked) {
                                      const body = unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                      if (!body) setTypeField('transformScript', 'return data;')
                                    } else {
                                      setTypeField('transformScript', '')
                                    }
                                  }}
                                  className="accent-primary"
                                />
                                {isEn ? 'Data Transform' : '数据转换'}
                                <span className="font-normal text-[10px] text-muted">
                                  （{isEn ? 'apply the transform function when checked; otherwise return data directly' : '勾选后转换函数生效；未勾选时直接返回 data'}）
                                </span>
                              </label>
                              <div className="space-y-1">
                                <div className="font-mono text-[10px] text-muted">function(data) {'{'}</div>
                                <textarea
                                  rows={3}
                                  value={unwrapTransformScript(typeConfig.transformScript ?? '')}
                                  disabled={!mqttTransformEnabled}
                                  spellCheck={false}
                                  onChange={(e) => setTypeField('transformScript', e.target.value)}
                                  onKeyDown={(e) => e.stopPropagation()}
                                  onBlur={() => {
                                    if (
                                      mqttTransformEnabled &&
                                      !unwrapTransformScript(typeConfig.transformScript ?? '').trim()
                                    ) {
                                      setTypeField('transformScript', 'return data;')
                                    }
                                  }}
                                  placeholder="return data;"
                                  className="w-full resize-y rounded border border-border bg-surface px-2.5 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                                />
                                <div className="font-mono text-[10px] text-muted">{'}'}</div>
                              </div>
                            </div>
                            
                          </div>
                        ) : null}

                        {datasetType === 'harnsGateway' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">采集通道 ID</label>
                              <input
                                value={typeConfig.collectionId ?? ''}
                                onChange={(e) => setTypeField('collectionId', e.target.value)}
                                placeholder="collectionId"
                                disabled={Boolean(editingItem)}
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">采集通道名称</label>
                              <input
                                value={typeConfig.collectionName ?? ''}
                                onChange={(e) => setTypeField('collectionName', e.target.value)}
                                placeholder="collectionName"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'driverType' : '驱动类型'}</label>
                              <input
                                value={typeConfig.driverType ?? ''}
                                onChange={(e) => setTypeField('driverType', e.target.value)}
                                placeholder="driverType"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'driverModel' : '驱动型号'}</label>
                              <input
                                value={typeConfig.driverModel ?? ''}
                                onChange={(e) => setTypeField('driverModel', e.target.value)}
                                placeholder="driverModel"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                          </div>
                        ) : null}

                        {datasetType === 'harnsIot' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">物模型 ID</label>
                              <input
                                value={typeConfig.thingModelId ?? ''}
                                onChange={(e) => setTypeField('thingModelId', e.target.value)}
                                placeholder="同步自动填充"
                                disabled={Boolean(editingItem)}
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">物模型标识 (thingModelKey)</label>
                              <input
                                value={typeConfig.thingModelKey ?? ''}
                                onChange={(e) => setTypeField('thingModelKey', e.target.value)}
                                placeholder="thingModelKey"
                                disabled={Boolean(editingItem)}
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">默认预览设备</label>
                              <select
                                value={typeConfig.testDeviceKey ?? ''}
                                onChange={(e) => setTypeField('testDeviceKey', e.target.value)}
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                              >
                                <option value="">自动选择首台启用设备</option>
                                <option value="__all__">全部设备列表 (__all__)</option>
                                {wizardIoTDevices.map((dev) => (
                                  <option key={dev.id} value={dev.deviceKey}>
                                    {dev.deviceName} ({dev.deviceKey}){dev.onlineStatus === 1 ? ' · 在线' : ' · 离线'}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'responsePath' : '响应路径（选填）'}</label>
                              <input
                                value={typeConfig.responsePath ?? ''}
                                onChange={(e) => setTypeField('responsePath', e.target.value)}
                                placeholder="留空返回完整属性键值对"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {showCollectionPayload ? (
                        <div className="space-y-1 rounded-lg border border-border bg-bg/50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-medium text-fg">
                              {isEn ? 'payload' : '负载'}
                            </label>
                            <button
                              type="button"
                              disabled={payloadSyncing || !datasourceId}
                              onClick={() => void handleSyncPayload()}
                              className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {payloadSyncing ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <RefreshCw className="size-3" />
                              )}
                              {payloadSyncing ? '同步中…' : '同步 Schema'}
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            value={payloadValue}
                            onChange={(e) => setPayloadValue(e.target.value)}
                            placeholder='[{"a":"b"}]'
                            className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      ) : null}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">{L('描述', 'Description')}</label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder=""
                          className="w-full rounded-lg border border-border bg-bg p-2.5 text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>
                      {isMqttControl || isKafkaControl || isRedisControl ? null : (
                        <DatasetFieldsSchemaEditor
                          fields={fieldsSchema}
                          locale={locale}
                          onChange={setFieldsSchema}
                          onParseFields={
                            supportsCollectionPayload ? handleParsePayload : undefined
                          }
                        />
                      )}
                    </div>
                  ) : (
                    <>
                      {/* 基本信息 */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('数据源类型', 'Datasource type')} <span className="text-rose-500">*</span>
                          </label>
                          <StandardSelect
                            value={datasetType}
                            options={DATASET_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            onChange={(value) => handleTypeChange(value as DatasourceType)}
                            placeholder={L('请选择数据源类型', 'Select datasource type')}
                            ariaLabel={L('数据源类型', 'Datasource type')}
                            disabled={Boolean(editingItem) || lockedDatasource}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('所属数据源', 'Datasource')} <span className="text-rose-500">*</span>
                          </label>
                          <StandardSelect
                            value={datasourceId}
                            options={typeDatasources.map((ds) => ({ value: ds.id, label: ds.name }))}
                            onChange={(value) => setDatasourceId(value)}
                            placeholder={datasetType ? L('请选择数据源…', 'Select datasource…') : L('请先选择数据源类型', 'Select datasource type first')}
                            ariaLabel={L('所属数据源', 'Datasource')}
                            searchable
                            disabled={lockedDatasource || !datasetType}
                            className="w-full"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {L('数据集名称', 'Dataset name')} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={L('冷机实时运行列表', 'Chiller realtime list')}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            ID
                          </label>
                          <input
                            value={datasetIdInput}
                            onChange={(e) => setDatasetIdInput(e.target.value)}
                            placeholder={L('留空自动生成', 'Auto generated')}
                            disabled={Boolean(editingItem)}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                          />
                        </div>

                        {!isHttpControl ? (
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-fg">请求时间间隔 (ms)</label>
                            <NumberInput
                              min={50}
                              step={50}
                              value={refreshIntervalMs}
                              onChange={(e) => setRefreshIntervalMs(Number(e.target.value) || 0)}
                              onBlur={() => setRefreshIntervalMs((v) => Math.max(50, v || 50))}
                              className="h-9 w-full rounded-lg border border-border bg-bg px-2.5 text-xs text-fg outline-none focus:border-primary"
                            />
                          </div>
                        ) : null}
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">{isEn ? 'dataShape' : '数据形态'}</label>
                          <StandardSelect
                            value={dataShape}
                            options={[
                              { value: 'array', label: isEn ? 'array' : '数组' },
                              { value: 'object', label: isEn ? 'object' : '对象' },
                            ]}
                            onChange={(value) => setDataShape(value as DatasetDataShape)}
                            ariaLabel={isEn ? 'dataShape' : '数据形态'}
                            disabled={isHttpControl}
                            className="w-full"
                          />
                        </div>
                        {purposeField}
                      </div>

                      {/* 请求行 */}
                      <div className="space-y-2 rounded-lg border border-border bg-bg/50 p-3.5">
                        <div className="text-[11px] font-semibold text-primary">请求配置</div>
                        <div className="flex items-center gap-2">
                          <StandardSelect
                            value={method}
                            options={(isHttpControl ? HTTP_CONTROL_METHODS : HTTP_METHODS).map((m) => ({ value: m, label: m }))}
                            onChange={(value) => setMethod(value as HTTPMethod)}
                            ariaLabel="请求方法"
                            className="w-28"
                          />
                          <input
                            value={path}
                            onChange={(e) => setPath(e.target.value)}
                            placeholder="/devices/realtime（可填相对路径或完整 URL，支持 {{变量}}）"
                            className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        {selectedDsBaseUrl || path ? (
                          <div className="truncate font-mono text-[10px] text-muted">
                            完整请求地址：{composePreviewUrl(selectedDsBaseUrl, path)}
                          </div>
                        ) : null}

                        {/* 请求参数 / 请求头 / 请求体 3 页签 */}
                        <div className="flex items-center gap-1 border-b border-border pt-2">
                          {(
                            [
                              ['query', `请求参数 (${queryParams.filter((r) => r.enabled && r.key.trim()).length})`],
                              ['headers', `请求头 (${headers.filter((r) => r.enabled && r.key.trim()).length})`],
                              ['body', isHttpControl ? '数据模板 (JSON)' : '请求体 (JSON)'],
                            ] as const
                          ).map(([k, label]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setReqTab(k)}
                              className={`border-b-2 px-3 py-1.5 text-[11px] font-medium transition ${
                                reqTab === k
                                  ? 'border-primary text-primary'
                                  : 'border-transparent text-muted hover:text-fg'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        {reqTab === 'query' ? (
                          <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-end text-[10px] text-muted">
                              <button
                                type="button"
                                onClick={() => addKV(setQueryParams)}
                                className="flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[11px] text-primary hover:border-primary"
                              >
                                <Plus className="size-3" /> 添加参数
                              </button>
                            </div>
                            {queryParams.map((row) => (
                              <div key={row.id} className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={row.enabled}
                                  onChange={(e) =>
                                    setQueryParams((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, enabled: e.target.checked } : r)),
                                    )
                                  }
                                  className="accent-primary"
                                />
                                <input
                                  value={row.key}
                                  onChange={(e) =>
                                    setQueryParams((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, key: e.target.value } : r)),
                                    )
                                  }
                                  placeholder="参数名"
                                  className="h-8 w-44 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                />
                                <input
                                  value={row.value}
                                  onChange={(e) =>
                                    setQueryParams((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, value: e.target.value } : r)),
                                    )
                                  }
                                  placeholder="参数值或 {{param}}"
                                  className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                />
                                <button
                                  type="button"
                                  onClick={() => setQueryParams((prev) => prev.filter((r) => r.id !== row.id))}
                                  className="rounded p-1 text-muted hover:text-rose-500"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : reqTab === 'headers' ? (
                          <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between text-[10px] text-muted">
                              <span>{L('自动继承所属数据源的公共请求头，同名键将覆盖', 'Inherits datasource request headers; same keys override')}</span>
                              <button
                                type="button"
                                onClick={() => addKV(setHeaders)}
                                className="flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[11px] text-primary hover:border-primary"
                              >
                                <Plus className="size-3" /> 添加请求头
                              </button>
                            </div>
                            {headers.map((row) => (
                              <div key={row.id} className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={row.enabled}
                                  onChange={(e) =>
                                    setHeaders((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, enabled: e.target.checked } : r)),
                                    )
                                  }
                                  className="accent-primary"
                                />
                                <input
                                  value={row.key}
                                  onChange={(e) =>
                                    setHeaders((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, key: e.target.value } : r)),
                                    )
                                  }
                                  placeholder="Header 名称"
                                  className="h-8 w-44 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                />
                                <input
                                  value={row.value}
                                  onChange={(e) =>
                                    setHeaders((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, value: e.target.value } : r)),
                                    )
                                  }
                                  placeholder="Header 值"
                                  className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                />
                                <button
                                  type="button"
                                  onClick={() => setHeaders((prev) => prev.filter((r) => r.id !== row.id))}
                                  className="rounded p-1 text-muted hover:text-rose-500"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-2 pt-1">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'bodyType' : '请求体类型'}</label>
                              <StandardSelect
                                value={bodyType}
                                options={HTTP_BODY_TYPES}
                                onChange={(value) => setBodyType(value as HTTPBodyType)}
                                ariaLabel="请求体类型"
                                className="w-64"
                              />
                            </div>
                            {method === 'GET' ? (
                              <div className="rounded border border-dashed border-border px-3 py-3 text-center text-[11px] text-muted">
                                GET 请求不发送请求体，如需发送请求体请切换为 POST / PUT / PATCH
                              </div>
                            ) : bodyType === 'json' ? (
                              <div className="space-y-1">
                                <textarea
                                  rows={5}
                                  value={body}
                                  onChange={(e) => setBody(e.target.value)}
                                  placeholder={isHttpControl ? '{"value": "${{value}}"}' : '{"page": 1, "pageSize": 20}'}
                                  aria-invalid={Boolean(bodyJsonError)}
                                  className={`w-full rounded-lg border bg-surface p-2.5 font-mono text-xs text-fg outline-none focus:border-primary ${
                                    bodyJsonError ? 'border-rose-500' : 'border-border'
                                  }`}
                                />
                                {bodyJsonError ? (
                                  <p className="text-[11px] text-rose-500">请求体 {bodyJsonError}</p>
                                ) : null}
                              </div>
                            ) : bodyType === 'x-www-form-urlencoded' || bodyType === 'form-data' ? (
                              <div className="space-y-2">
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => addKV(setFormBody)}
                                    className="flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[11px] text-primary hover:border-primary"
                                  >
                                    <Plus className="size-3" /> 添加字段
                                  </button>
                                </div>
                                {formBody.map((row) => (
                                  <div key={row.id} className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={row.enabled}
                                      onChange={(e) =>
                                        setFormBody((prev) =>
                                          prev.map((r) => (r.id === row.id ? { ...r, enabled: e.target.checked } : r)),
                                        )
                                      }
                                      className="accent-primary"
                                    />
                                    <input
                                      value={row.key}
                                      onChange={(e) =>
                                        setFormBody((prev) =>
                                          prev.map((r) => (r.id === row.id ? { ...r, key: e.target.value } : r)),
                                        )
                                      }
                                      placeholder="字段名"
                                      className="h-8 w-44 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                    />
                                    <input
                                      value={row.value}
                                      onChange={(e) =>
                                        setFormBody((prev) =>
                                          prev.map((r) => (r.id === row.id ? { ...r, value: e.target.value } : r)),
                                        )
                                      }
                                      placeholder="字段值或 {{param}}"
                                      className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2.5 font-mono text-[11px] text-fg"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setFormBody((prev) => prev.filter((r) => r.id !== row.id))}
                                      className="rounded p-1 text-muted hover:text-rose-500"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="rounded border border-dashed border-border px-3 py-3 text-center text-[11px] text-muted">
                                该请求不发送请求体
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 动态测试参数 */}
                      {!isHttpControl ? (
                        <div className="space-y-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-fg">
                              {L('测试参数', 'Test Params')} <span className="font-normal text-muted">{L('（可选 JSON，用于替换 {{变量}}）', '(optional JSON for {{variable}} replacement)')}</span>
                            </label>
                            <textarea
                              rows={5}
                              value={dynamicParamsJson}
                              onChange={(e) => setDynamicParamsJson(e.target.value)}
                              placeholder='{"zone": "A1"}'
                              aria-invalid={Boolean(dynamicParamsError)}
                              className={`w-full rounded-lg border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary ${
                                dynamicParamsError ? 'border-rose-500' : 'border-border'
                              }`}
                            />
                            {dynamicParamsError ? (
                              <p className="text-[11px] text-rose-500">{L('测试参数', 'Test params')} {dynamicParamsError}</p>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                      {/* 提取路径、转换脚本与负载 */}
                      {!isHttpControl ? (
                      <>
                      <div className="space-y-1 rounded-lg border border-border bg-bg/50 p-3">
                        <label className="text-[11px] font-medium text-fg">
                          {isEn ? 'responsePath' : '数据提取路径'}
                          {!isEn ? (
                            <span className="ml-1.5 font-normal text-muted">留空取根 JSON，如 data.list</span>
                          ) : null}
                        </label>
                        <input
                          value={responsePath}
                          onChange={(e) => setResponsePath(e.target.value)}
                          placeholder="data.list 或 data.items"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      <div className="space-y-1.5 rounded-lg border border-border bg-bg/50 p-2.5">
                        <label className="flex items-center gap-2 text-[11px] font-medium text-fg">
                          <input
                            type="checkbox"
                            checked={httpTransformEnabled}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setHttpTransformEnabled(checked)
                              if (checked) {
                                if (!unwrapTransformScript(transformScript).trim()) setTransformScript('return data;')
                              } else {
                                setTransformScript('')
                              }
                            }}
                            className="accent-primary"
                          />
                          {isEn ? 'Data Transform' : '数据转换'}
                          <span className="font-normal text-[10px] text-muted">
                            （{isEn ? 'apply the transform function when checked; otherwise return data directly' : '勾选后转换函数生效；未勾选时直接返回 data'}）
                          </span>
                        </label>
                        <div className="space-y-1">
                          <div className="font-mono text-[10px] text-muted">function(data) {'{'}</div>
                          <textarea
                            rows={3}
                            value={unwrapTransformScript(transformScript)}
                            disabled={!httpTransformEnabled}
                            spellCheck={false}
                            onChange={(e) => setTransformScript(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                            onBlur={() => {
                              if (httpTransformEnabled && !unwrapTransformScript(transformScript).trim()) {
                                setTransformScript('return data;')
                              }
                            }}
                            placeholder="return data;"
                            className="w-full resize-y rounded border border-border bg-surface px-2.5 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                          />
                          <div className="font-mono text-[10px] text-muted">{'}'}</div>
                        </div>
                      </div>

                      
                      </>
                      ) : null}

                      {showCollectionPayload ? (
                        <div className="space-y-1 rounded-lg border border-border bg-bg/50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-medium text-fg">
                              {isEn ? 'payload' : '负载'}
                            </label>
                            <button
                              type="button"
                              disabled={payloadSyncing || !datasourceId}
                              onClick={() => void handleSyncPayload()}
                              className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {payloadSyncing ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <RefreshCw className="size-3" />
                              )}
                              {payloadSyncing ? '同步中…' : '同步 Schema'}
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            value={payloadValue}
                            onChange={(e) => setPayloadValue(e.target.value)}
                            placeholder='[{"a":"b"}]'
                            className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      ) : null}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">{L('描述', 'Description')}</label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder=""
                          className="w-full rounded-lg border border-border bg-bg p-2.5 text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      {!isHttpControl ? (
                        <DatasetFieldsSchemaEditor
                          fields={fieldsSchema}
                          locale={locale}
                          onChange={setFieldsSchema}
                          onParseFields={handleParsePayload}
                        />
                      ) : null}
                    </>
                  )}
                </div>

                {/* 底部按钮 */}
                <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-5 py-3">
                  {canTestControl ? (
                    <button
                      type="button"
                      disabled={!datasourceId}
                      onClick={openControlTest}
                      className="rounded-lg border border-primary/40 bg-primary-soft px-4 py-1.5 text-xs font-medium text-primary transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {L('测试', 'Test')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setWizardOpen(false)}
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
                    {editingItem ? L('保存修改', 'Save changes') : L('保存数据集', 'Save dataset')}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* 反控测试弹框 */}
      {controlTestOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="modal-form-surface flex max-h-[86vh] w-full max-w-[620px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3">
                  <span className="text-sm font-semibold text-fg">{L('测试反控', 'Test Control')} · {datasetTypeLabel}</span>
                  <button
                    type="button"
                    onClick={() => setControlTestOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-hover hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  <div className="text-[11px] leading-relaxed text-muted">
                    {L('请输入 JSON 对象，里面的字段会用来替换反控模板中的 {{变量}} 或 ${{变量}}，然后向当前数据源发起测试下发。', 'Enter a JSON object. Its fields replace {{variable}} or ${{variable}} in control templates and are sent to the datasource.')}
                  </div>
                  <textarea
                    rows={7}
                    value={controlTestParams}
                    onChange={(e) => setControlTestParams(e.target.value)}
                    spellCheck={false}
                    placeholder='{"deviceKey":"dev001","value":"1"}'
                    className="w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs text-fg outline-none focus:border-primary"
                  />
                  {controlTestError ? (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-300">
                      {controlTestError}
                    </div>
                  ) : null}
                  {controlTestResult ? (
                    <div
                      className={`space-y-2 rounded-lg border px-3 py-2.5 text-[11px] ${
                        controlTestResult.ok
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <div className="font-medium">{controlTestResult.message}</div>
                      {controlTestResult.data !== undefined ? (
                        <pre className="max-h-56 overflow-auto rounded border border-border/60 bg-bg/70 p-2 font-mono text-[10px] leading-4 text-fg">
                          {JSON.stringify(controlTestResult.data, null, 2)}
                        </pre>
                      ) : null}
                      <div className="text-[10px] opacity-75">耗时 {controlTestResult.latencyMs}ms</div>
                    </div>
                  ) : null}
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-5 py-3">
                  <button
                    type="button"
                    disabled={controlTestLoading}
                    onClick={() => setControlTestOpen(false)}
                    className="rounded-lg border border-border bg-surface px-4 py-1.5 text-xs text-fg hover:bg-surface-hover disabled:opacity-50"
                  >
                    {L('取消', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={controlTestLoading}
                    onClick={() => void handleControlTest()}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                  >
                    {controlTestLoading ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    {controlTestLoading ? L('测试中…', 'Testing…') : L('测试下发', 'Send test')}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* 行内快速执行预览弹窗 */}
      {previewItem && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="flex max-h-[82vh] w-full max-w-[760px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                <div className="flex flex-wrap items-center gap-2 border-b border-border bg-bg/60 px-5 py-3">
                  <span className="min-w-0 truncate text-sm font-semibold text-fg">数据预览 · {previewItem.name}</span>
                  {previewItem.type === 'harnsIot' ? (
                    <select
                      value={previewDeviceKey}
                      disabled={previewLoading}
                      onChange={(e) => void handleOpenPreview(previewItem, false, e.target.value)}
                      aria-label="预览设备选择"
                      className="h-7 max-w-[230px] rounded border border-border bg-bg px-2 text-[11px] text-fg outline-none focus:border-primary"
                    >
                      <option value="">自动选择首台启用设备</option>
                      <option value="__all__">全部设备列表 ({previewDevices.length} 台)</option>
                      {previewDevices.map((dev) => (
                        <option key={dev.id} value={dev.deviceKey}>
                          {dev.deviceName} ({dev.deviceKey}){dev.onlineStatus === 1 ? ' · 在线' : ' · 离线'}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <button
                    type="button"
                    disabled={previewLoading}
                    onClick={() => void handleOpenPreview(previewItem, false, previewDeviceKey)}
                    className="flex shrink-0 items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-[11px] text-fg hover:border-primary disabled:opacity-50"
                  >
                    <RefreshCw className={`size-3 ${previewLoading ? 'animate-spin' : ''}`} />
                    刷新
                  </button>
                  <button
                    type="button"
                    disabled={previewLoading}
                    onClick={() => void handleOpenPreview(previewItem, true)}
                    className="shrink-0 rounded border border-border bg-bg px-2.5 py-1 text-[11px] text-primary hover:border-primary disabled:opacity-50"
                  >
                    同步最新字段定义到数据集
                  </button>
                  <button
                    type="button"
                    disabled={previewLoading}
                    onClick={() => setPreviewTransposed((v) => !v)}
                    className={`flex shrink-0 items-center gap-1 rounded border px-2.5 py-1 text-[11px] hover:border-primary disabled:opacity-50 ${
                      previewTransposed ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-bg text-fg'
                    }`}
                  >
                    <ArrowLeftRight className="size-3" />
                    行列切换
                  </button>
                  {previewResult?.ok ? (
                    <span className="min-w-0 flex-1 truncate text-[11px] text-emerald-600 dark:text-emerald-400">
                      执行成功 · {previewResult.dataShape === 'array' ? '数组' : '对象'} · {previewResult.rowCount} 条 ·{' '}
                      {previewResult.latencyMs}ms
                    </span>
                  ) : (
                    <span className="flex-1" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewItem(null)
                      setPreviewTransposed(false)
                    }}
                    className="shrink-0 rounded p-1 text-muted hover:bg-surface-hover hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {previewLoading ? (
                    <div className="py-12 text-center text-muted">
                      <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                      正在执行请求…
                    </div>
                  ) : previewResult ? (
                    previewResult.ok ? (
                      renderPreviewData(previewResult.data, previewTransposed)
                    ) : (
                      <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-rose-700 dark:text-rose-300">
                        执行失败：{previewResult.message}
                      </div>
                    )
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="确认删除数据集"
        description={
          deleteTarget ? (
            <>
              确定要删除数据集 <span className="font-semibold text-fg">{deleteTarget.name}</span>{' '}
              吗？
            </>
          ) : null
        }
        loading={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(null)
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ConfirmDialog
        open={batchDeleteOpen}
        title="确认批量删除数据集"
        description={
          <>
            确定要删除选中的 <span className="font-semibold text-fg">{selectedIds.length}</span>{' '}
            个数据集吗？
          </>
        }
        loading={batchDeleting}
        onClose={() => {
          if (!batchDeleting) setBatchDeleteOpen(false)
        }}
        onConfirm={() => void handleConfirmBatchDelete()}
      />
    </div>
  )
}
