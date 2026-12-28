import { NumberInput } from '@/components/NumberInput'
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  Globe,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  batchDeleteDatasets,
  createDataset,
  deleteDataset,
  listDatasetDevices,
  listDatasets,
  testDatasetById,
  syncMqttDatasetSchema,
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
import { GatewaySelect } from '@/components/GatewaySelect'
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

const FIELD_VALUE_TYPES = ['string', 'number', 'boolean', 'object', 'array'] as const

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
} {
  const m = typeof raw?.method === 'string' ? raw.method.toUpperCase() : 'GET'
  const method: HTTPMethod = (HTTP_METHODS as readonly string[]).includes(m) ? (m as HTTPMethod) : 'GET'
  const path = typeof raw?.path === 'string' ? raw.path : ''
  const body = typeof raw?.body === 'string' ? raw.body : ''
  const responsePath = typeof raw?.responsePath === 'string' ? raw.responsePath : ''
  const transformScript = typeof raw?.transformScript === 'string' ? raw.transformScript : ''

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

  return { method, path, queryParams, headers, bodyType, body, formBody, dynamicTestData, responsePath, transformScript }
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
  const [wizardStep, setWizardStep] = useState<1 | 2>(1)
  const [datasetType, setDatasetType] = useState<DatasourceType>('http')
  const [typeConfig, setTypeConfig] = useState<Record<string, string>>({})
  const [editingItem, setEditingItem] = useState<DatasetItem | null>(null)
  const [datasourceId, setDatasourceId] = useState('')
  const [name, setName] = useState('')
  const [datasetIdInput, setDatasetIdInput] = useState('')
  const [refreshIntervalMs, setRefreshIntervalMs] = useState(0)
  const [description, setDescription] = useState('')

  // Step 1: HTTP connection request state
  const [method, setMethod] = useState<HTTPMethod>('GET')
  const [bodyType, setBodyType] = useState<HTTPBodyType>('none')
  const [formBody, setFormBody] = useState<KVRow[]>([])
  const [transformScript, setTransformScript] = useState('')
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
  const [testResult, setTestResult] = useState<DatasetTestResult | null>(null)
  const [previewMode, setPreviewMode] = useState<'table' | 'json'>('table')
  const [testing, setTesting] = useState(false)
  const [syncingSchema, setSyncingSchema] = useState(false)
  const [saving, setSaving] = useState(false)

  // Quick preview modal for existing dataset row
  const [previewItem, setPreviewItem] = useState<DatasetItem | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewResult, setPreviewResult] = useState<DatasetTestResult | null>(null)
  const [previewTransposed, setPreviewTransposed] = useState(false)
  const [previewDevices, setPreviewDevices] = useState<IoTDeviceItem[]>([])
  const [previewDeviceKey, setPreviewDeviceKey] = useState<string>('')
  const [wizardIoTDevices, setWizardIoTDevices] = useState<IoTDeviceItem[]>([])

  const pageSize = 20

  useEffect(() => {
    setDatasourceFilter(initialDatasourceId)
    setPage(1)
  }, [initialDatasourceId])

  const typeDatasources = useMemo(
    () => datasources.filter((d) => d.type === datasetType),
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
  }, [page, keyword, datasourceFilter, statusFilter, reloadToken, apiLang])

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
    setTypeConfig({})
    setDatasourceId(datasources.find((d) => d.type === next)?.id ?? '')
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
        break
      case 'mqtt':
      case 'kafka':
      case 'websocket':
        ;['topic', 'qos', 'groupId', 'responsePath', 'channel', 'subscribeMessage', 'transformScript'].forEach(put)
        putJSON('samplePayload')
        break
      case 'redis':
        ;['dataType', 'paramType', 'key', 'limit', 'transformScript'].forEach(put)
        putList('fields')
        putList('keys')
        putJSON('dynamicTestData')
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
      case 'database':
        return {
          mode: c.mode || 'table',
          table: (c.table ?? '').trim(),
          sql: (c.sql ?? '').trim(),
          dynamicTestData: dynamic,
          limit: num(c.limit),
          transformScript: transform,
        }
      case 'mqtt':
        return {
          topic: (c.topic ?? '').trim(),
          qos: num(c.qos),
          responsePath: (c.responsePath ?? '').trim(),
          samplePayload: sample,
          transformScript: transform,
        }
      case 'kafka':
        return {
          topic: (c.topic ?? '').trim(),
          groupId: (c.groupId ?? '').trim(),
          responsePath: (c.responsePath ?? '').trim(),
          samplePayload: sample,
          transformScript: transform,
        }
      case 'redis':
        return {
          dataType: c.dataType || 'string',
          paramType: c.paramType || 'fixed',
          key: (c.key ?? '').trim(),
          keys: splitList(c.keys),
          fields: splitList(c.fields),
          dynamicTestData: dynamic,
          limit: num(c.limit),
          transformScript: transform,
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
    setWizardStep(1)
    const nextType = preset?.datasetType ?? 'http'
    setDatasetType(nextType)
    setTypeConfig({})
    const defaultDs =
      preset?.datasourceId ||
      (datasourceFilter && datasources.find((d) => d.id === datasourceFilter && d.type === nextType)?.id) ||
      datasources.find((d) => d.type === nextType)?.id ||
      ''
    setDatasourceId(defaultDs)
    setLockedDatasource(Boolean(preset))
    setName('')
    setDatasetIdInput('')
    setRefreshIntervalMs(1000)
    setDescription('')
    setMethod('GET')
    setBodyType('none')
    setFormBody([])
    setTransformScript('')
    setPath('')
    setReqTab('query')
    setQueryParams([])
    setHeaders([])
    setBody('')
    setDynamicParamsJson('')
    setResponsePath('')
    setDataShape('array')
    setFieldsSchema([])
    setTestResult(null)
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

  const openEditWizard = (item: DatasetItem) => {
    setLockedDatasource(false)
    setEditingItem(item)
    setWizardStep(1)
    setDatasetType(item.type)
    setTypeConfig(parseTypeConfig(item.type, item.queryConfig))
    if (item.type === 'harnsIot') {
      void listDatasetDevices(item.id, undefined, apiLang)
        .then((res) => setWizardIoTDevices(res?.list ?? []))
        .catch(() => setWizardIoTDevices([]))
    } else {
      setWizardIoTDevices([])
    }
    setDatasourceId(item.datasourceId)
    setName(item.name)
    setDatasetIdInput(item.id)
    setRefreshIntervalMs(item.refreshIntervalMs > 0 ? item.refreshIntervalMs : 1000)
    setDescription(item.description ?? '')
    const parsed = parseHTTPQuery(item.queryConfig)
    setMethod(parsed.method)
    setBodyType(parsed.bodyType)
    setFormBody(parsed.formBody)
    setTransformScript(parsed.transformScript)
    setDynamicParamsJson(parsed.dynamicTestData)
    setPath(parsed.path)
    setQueryParams(parsed.queryParams)
    setHeaders(parsed.headers)
    setBody(parsed.body)
    setResponsePath(parsed.responsePath)
    setReqTab('query')
    setDataShape(item.dataShape)
    setFieldsSchema(item.fieldsSchema ?? [])
    setTestResult(null)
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
        out[k] = v === null || v === undefined ? '' : String(v)
      }
      return out
    } catch {
      toast.error('测试参数 JSON 格式错误')
      return null
    }
  }

  const runTestAndExtract = async (advanceToStep2: boolean) => {
    if (!datasourceId) {
      toast.error('请先选择一个 HTTP 数据源')
      return
    }
    if (method !== 'GET' && bodyType === 'json' && jsonInputError(body, false)) {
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
      setTestResult(res)
      if (!res.ok) {
        toast.error(res.message)
        return
      }
      setDataShape(res.dataShape)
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
      if (advanceToStep2) setWizardStep(2)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '请求测试失败')
    } finally {
      setTesting(false)
    }
  }

  const handleSyncMqttSchema = async () => {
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

  const handleSave = async () => {
    if (!datasourceId) {
      toast.error('请选择所属数据源')
      return
    }
    if (!name.trim()) {
      toast.error('请填写数据集名称')
      return
    }
    if (datasetType === 'mqtt') {
      const rawPayload = (typeConfig.samplePayload ?? '').trim()
      if (!rawPayload) {
        toast.error('请填写 MQTT 负载')
        return
      }
      try {
        JSON.parse(rawPayload)
      } catch {
        toast.error('MQTT 负载不是合法 JSON')
        return
      }
    }
    setSaving(true)
    try {
      let qCfg: Record<string, unknown> | HTTPDatasetQueryConfig
      if (datasetType === 'http') {
        if (method !== 'GET' && bodyType === 'json' && jsonInputError(body, false)) {
          toast.error('请求体 JSON 格式错误')
          return
        }
        const dynamicTestData = parseDynamicParams()
        if (dynamicTestData === null) return
        qCfg = buildHTTPQuery({
          method,
          path,
          queryParams,
          headers,
          bodyType,
          body,
          formBody,
          dynamicTestData: dynamicTestData ?? undefined,
          responsePath,
          transformScript,
        })
      } else {
        qCfg = buildTypeQueryConfig()
      }
      const cleanedFields = fieldsSchema
        .filter((f) => f.fieldKey.trim())
        .map((f) => ({
          ...f,
          fieldKey: f.fieldKey.trim(),
          fieldName: f.fieldName.trim() || f.fieldKey.trim(),
          unit: f.unit?.trim() || undefined,
        }))
      const refreshMs = Math.max(50, refreshIntervalMs || 50)
      if (editingItem) {
        await updateDataset(
          editingItem.id,
          {
            datasourceId,
            name: name.trim(),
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'
  const isHttpDataset = datasetType === 'http'
  const dynamicParamsError = jsonInputError(dynamicParamsJson, true)
  const bodyJsonError =
    method !== 'GET' && bodyType === 'json' ? jsonInputError(body, false) : undefined
  const datasetTypeLabel =
    DATASET_TYPE_OPTIONS.find((o) => o.value === datasetType)?.label ?? datasetType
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
              placeholder="搜索数据集名称或描述…"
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
          value={datasourceFilter}
          options={[
            { value: '', label: '全部数据源' },
            ...datasources.map((ds) => ({ value: ds.id, label: ds.name })),
          ]}
          onChange={(value) => {
            setDatasourceFilter(value)
            setPage(1)
          }}
          ariaLabel="所属数据源"
          searchable
          className="w-[200px]"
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
          ariaLabel="数据集状态"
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
                批量删除{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectionMode(false)
                  setSelectedIds([])
                }}
                className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
              >
                取消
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
              批量操作
            </button>
          )}
          <button
            type="button"
            onClick={() => openCreateWizard()}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-3.5" />
            新建数据集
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
                      aria-label="全选当前页"
                    />
                  </th>
                ) : null}
                <th className={`${thClass} w-[180px]`}>数据集名称</th>
                <th className={`${thClass} w-[150px]`}>所属数据源</th>
                <th className={`${thClass} w-[260px]`}>接口路径</th>
                <th className={`${thClass} w-[80px]`}>形态</th>
                <th className={`${thClass} w-[70px]`}>字段</th>
                <th className={`${thClass} w-[110px]`}>轮询频率</th>
                <th className={`${thClass} w-[70px]`}>启停</th>
                <th className={`${thClass} w-[110px]`}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 9 : 8} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    正在加载数据集…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 9 : 8} className="px-4 py-12 text-center text-xs text-muted">
                    暂无数据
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
                          ? `物模型: ${qThingModelKey || qThingModelId}`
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
                        {item.dataShape === 'array' ? '数组' : '对象'}
                      </td>
                      <td className={`${tdClass} text-muted`}>{item.fieldsSchema?.length ?? 0}</td>
                      <td className={`${tdClass} text-muted`}>
                        {item.refreshIntervalMs > 0 ? `${item.refreshIntervalMs} ms` : '不轮询'}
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
                            label="执行预览"
                            icon={<Eye className="size-3.5" />}
                            onClick={() => void handleOpenPreview(item)}
                          />
                          <IconActionButton
                            label="编辑"
                            icon={<Pencil className="size-3.5" />}
                            onClick={() => openEditWizard(item)}
                          />
                          <IconActionButton
                            label="删除"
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

      {/* 两步式 HTTP 数据集创建 / 编辑向导弹窗 */}
      {wizardOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
              <div className="flex max-h-[90vh] w-full max-w-[880px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl">
                {/* 头部 + 两步导航 */}
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-fg">
                      {editingItem ? `编辑 ${datasetTypeLabel} 数据集` : `新建 ${datasetTypeLabel} 数据集`}
                    </span>
                    {isHttpDataset ? (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition ${
                          wizardStep === 1
                            ? 'bg-primary text-primary-fg'
                            : 'border border-border bg-surface text-muted hover:text-fg'
                        }`}
                      >
                        <span>1</span> HTTP 连接
                      </button>
                      <ArrowRight className="size-3 text-muted" />
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition ${
                          wizardStep === 2
                            ? 'bg-primary text-primary-fg'
                            : 'border border-border bg-surface text-muted hover:text-fg'
                        }`}
                      >
                        <span>2</span> 提取数据与解析字段
                      </button>
                    </div>
                    ) : null}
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
                            数据源类型 <span className="text-rose-500">*</span>
                          </label>
                          <GatewaySelect
                            value={datasetType}
                            options={DATASET_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            onChange={(value) => handleTypeChange(value as DatasourceType)}
                            ariaLabel="数据源类型"
                            disabled={Boolean(editingItem) || lockedDatasource}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            所属数据源 <span className="text-rose-500">*</span>
                          </label>
                          <GatewaySelect
                            value={datasourceId}
                            options={typeDatasources.map((ds) => ({ value: ds.id, label: ds.name }))}
                            onChange={(value) => setDatasourceId(value)}
                            placeholder="请选择数据源…"
                            ariaLabel="所属数据源"
                            searchable
                            disabled={lockedDatasource}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            数据集名称 <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="例如：冷机实时运行列表"
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">ID</label>
                          <input
                            value={datasetIdInput}
                            onChange={(e) => setDatasetIdInput(e.target.value)}
                            placeholder="留空自动生成"
                            disabled={Boolean(editingItem)}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                          />
                        </div>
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
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">{isEn ? 'dataShape' : '数据形态'}</label>
                          <GatewaySelect
                            value={dataShape}
                            options={[
                              { value: 'array', label: isEn ? 'array' : '数组' },
                              { value: 'object', label: isEn ? 'object' : '对象' },
                            ]}
                            onChange={(value) => setDataShape(value as DatasetDataShape)}
                            ariaLabel={isEn ? 'dataShape' : '数据形态'}
                            className="w-full"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 rounded-lg border border-border bg-bg/50 p-3.5">
                        <div className="text-[11px] font-semibold text-primary">
                          {datasetTypeLabel} 查询配置
                        </div>
                        {datasetType === 'database' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">查询模式</label>
                              <GatewaySelect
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
                                value={typeConfig.limit ?? ''}
                                onChange={(e) => setTypeField('limit', e.target.value)}
                                placeholder="0"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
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
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'transformScript' : '转换脚本'}
                              </label>
                              <textarea
                                rows={2}
                                value={typeConfig.transformScript ?? ''}
                                onChange={(e) => setTypeField('transformScript', e.target.value)}
                                placeholder="可选"
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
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
                            ) : (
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
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'responsePath' : '响应路径'}</label>
                              <input
                                value={typeConfig.responsePath ?? ''}
                                onChange={(e) => setTypeField('responsePath', e.target.value)}
                                placeholder="例如：data.list"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-[11px] font-medium text-fg">
                                  {isEn ? 'payload' : '负载'}
                                  {datasetType === 'mqtt' ? <span className="ml-1 text-rose-500">*</span> : null}
                                </label>
                                {datasetType === 'mqtt' ? (
                                  <button
                                    type="button"
                                    disabled={syncingSchema || !datasourceId || !(typeConfig.topic ?? '').trim()}
                                    onClick={() => void handleSyncMqttSchema()}
                                    className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {syncingSchema ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
                                    {syncingSchema ? '同步中…' : '同步 Schema'}
                                  </button>
                                ) : null}
                              </div>
                              <textarea
                                rows={2}
                                value={typeConfig.samplePayload ?? ''}
                                onChange={(e) => setTypeField('samplePayload', e.target.value)}
                                placeholder='[{"a":"b"}]'
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'transformScript' : '转换脚本'}
                              </label>
                              <textarea
                                rows={2}
                                value={typeConfig.transformScript ?? ''}
                                onChange={(e) => setTypeField('transformScript', e.target.value)}
                                placeholder="可选"
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                          </div>
                        ) : null}

                        {datasetType === 'redis' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">数据类型</label>
                              <GatewaySelect
                                value={typeConfig.dataType ?? 'string'}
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
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">Key</label>
                              <input
                                value={typeConfig.key ?? ''}
                                onChange={(e) => setTypeField('key', e.target.value)}
                                placeholder="key"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">Fields（逗号分隔）</label>
                              <input
                                value={typeConfig.fields ?? ''}
                                onChange={(e) => setTypeField('fields', e.target.value)}
                                placeholder="field1,field2"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">返回条数</label>
                              <NumberInput
                                min={0}
                                value={typeConfig.limit ?? ''}
                                onChange={(e) => setTypeField('limit', e.target.value)}
                                placeholder="0"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">{isEn ? 'paramType' : '参数类型'}</label>
                              <GatewaySelect
                                value={typeConfig.paramType ?? 'fixed'}
                                options={[
                                  { value: 'fixed', label: isEn ? 'fixed' : '固定' },
                                  { value: 'dynamic', label: isEn ? 'dynamic' : '动态' },
                                ]}
                                onChange={(value) => setTypeField('paramType', value)}
                                ariaLabel="Redis 参数类型"
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-fg">批量 Keys（逗号分隔）</label>
                              <input
                                value={typeConfig.keys ?? ''}
                                onChange={(e) => setTypeField('keys', e.target.value)}
                                placeholder="key1,key2"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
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
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'transformScript' : '转换脚本'}
                              </label>
                              <textarea
                                rows={2}
                                value={typeConfig.transformScript ?? ''}
                                onChange={(e) => setTypeField('transformScript', e.target.value)}
                                placeholder="可选"
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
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
                                placeholder="例如：data.list"
                                className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'samplePayload' : '示例负载'}
                              </label>
                              <textarea
                                rows={2}
                                value={typeConfig.samplePayload ?? ''}
                                onChange={(e) => setTypeField('samplePayload', e.target.value)}
                                placeholder='{"data":{}}'
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-fg">
                                {isEn ? 'transformScript' : '转换脚本'}
                              </label>
                              <textarea
                                rows={2}
                                value={typeConfig.transformScript ?? ''}
                                onChange={(e) => setTypeField('transformScript', e.target.value)}
                                placeholder="可选"
                                className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                              />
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

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">描述</label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="可选，描述该数据集的业务含义"
                          className="w-full rounded-lg border border-border bg-bg p-2.5 text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>
                      <DatasetFieldsSchemaEditor fields={fieldsSchema} locale={locale} onChange={setFieldsSchema} />
                    </div>
                  ) : wizardStep === 1 ? (
                    <>
                      {/* 基本信息 */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            数据源类型 <span className="text-rose-500">*</span>
                          </label>
                          <GatewaySelect
                            value={datasetType}
                            options={DATASET_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            onChange={(value) => handleTypeChange(value as DatasourceType)}
                            ariaLabel="数据源类型"
                            disabled={Boolean(editingItem) || lockedDatasource}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            所属数据源 <span className="text-rose-500">*</span>
                          </label>
                          <GatewaySelect
                            value={datasourceId}
                            options={typeDatasources.map((ds) => ({ value: ds.id, label: ds.name }))}
                            onChange={(value) => setDatasourceId(value)}
                            placeholder="请选择数据源…"
                            ariaLabel="所属数据源"
                            searchable
                            disabled={lockedDatasource}
                            className="w-full"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            数据集名称 <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="例如：冷机实时运行列表"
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
                            placeholder="留空自动生成"
                            disabled={Boolean(editingItem)}
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                          />
                        </div>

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
                      </div>

                      {/* 请求行 */}
                      <div className="space-y-2 rounded-lg border border-border bg-bg/50 p-3.5">
                        <div className="text-[11px] font-semibold text-primary">请求配置</div>
                        <div className="flex items-center gap-2">
                          <GatewaySelect
                            value={method}
                            options={HTTP_METHODS.map((m) => ({ value: m, label: m }))}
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
                              ['body', '请求体 (JSON)'],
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
                              <span>自动继承所属数据源的公共请求头，同名键将覆盖</span>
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
                              <GatewaySelect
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
                                  placeholder='{"page": 1, "pageSize": 20}'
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

                      {/* 动态测试参数 & 描述 */}
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            测试参数 <span className="font-normal text-muted">（可选 JSON，用于替换 &#123;&#123;变量&#125;&#125;）</span>
                          </label>
                          <textarea
                            rows={5}
                            value={dynamicParamsJson}
                            onChange={(e) => setDynamicParamsJson(e.target.value)}
                            placeholder='例如：{"zone": "A1"}'
                            aria-invalid={Boolean(dynamicParamsError)}
                            className={`w-full rounded-lg border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary ${
                              dynamicParamsError ? 'border-rose-500' : 'border-border'
                            }`}
                          />
                          {dynamicParamsError ? (
                            <p className="text-[11px] text-rose-500">测试参数 {dynamicParamsError}</p>
                          ) : null}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">描述</label>
                          <input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="可选，描述该数据集的业务含义"
                            className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Step 2: 提取路径 + 数据预览 + 字段解析表 */}
                      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-bg/50 p-3">
                        <div className="min-w-[220px] flex-1 space-y-1">
                          <label className="text-[11px] font-medium text-fg">
                            {isEn ? 'responsePath' : '数据提取路径'}
                            {!isEn ? (
                              <span className="ml-1.5 font-normal text-muted">留空取根 JSON，如 data.list</span>
                            ) : null}
                          </label>
                          <input
                            value={responsePath}
                            onChange={(e) => setResponsePath(e.target.value)}
                            placeholder="例如：data.list 或 data.items"
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-fg">{isEn ? 'dataShape' : '数据形态'}</label>
                          <GatewaySelect
                            value={dataShape}
                            options={[
                              { value: 'array', label: isEn ? 'array' : '数组' },
                              { value: 'object', label: isEn ? 'object' : '对象' },
                            ]}
                            onChange={(value) => setDataShape(value as DatasetDataShape)}
                            ariaLabel={isEn ? 'dataShape' : '数据形态'}
                            className="w-full"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={testing}
                          onClick={() => void runTestAndExtract(false)}
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                        >
                          {testing ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
                          重新请求并解析
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-fg">
                          {isEn ? 'transformScript' : '转换脚本'}
                          {!isEn ? (
                            <span className="ml-1.5 font-normal text-muted">可选，对提取结果做后处理</span>
                          ) : null}
                        </label>
                        <textarea
                          rows={3}
                          value={transformScript}
                          onChange={(e) => setTransformScript(e.target.value)}
                          placeholder="可选"
                          className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                        />
                      </div>

                      {/* 返回数据预览 */}
                      {testResult ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-[11px]">
                              {testResult.ok ? (
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="size-3.5" /> 数据预览（{testResult.rowCount} 条 · {testResult.latencyMs}ms）
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                                  <XCircle className="size-3.5" /> {testResult.message}
                                </span>
                              )}
                            </div>
                            {testResult.ok ? (
                              <div className="flex rounded-md border border-border bg-bg p-0.5 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => setPreviewMode('table')}
                                  className={`flex items-center gap-1 rounded px-2 py-0.5 ${
                                    previewMode === 'table' ? 'bg-primary text-primary-fg' : 'text-muted'
                                  }`}
                                >
                                  <Table2 className="size-3" /> 表格
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewMode('json')}
                                  className={`flex items-center gap-1 rounded px-2 py-0.5 ${
                                    previewMode === 'json' ? 'bg-primary text-primary-fg' : 'text-muted'
                                  }`}
                                >
                                  <Code2 className="size-3" /> JSON
                                </button>
                              </div>
                            ) : null}
                          </div>
                          {testResult.ok ? renderPreviewData(testResult.data) : null}
                        </div>
                      ) : null}

                      {/* 字段定义表 */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-fg">
                            解析字段列表 ({fieldsSchema.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFieldsSchema((prev) => [
                                ...prev,
                                { fieldKey: '', fieldName: '', valueType: 'string', unit: '' },
                              ])
                            }
                            className="flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-1 text-[11px] text-primary hover:border-primary"
                          >
                            <Plus className="size-3" /> 手动新增字段
                          </button>
                        </div>

                        <div className="max-h-60 overflow-auto rounded-lg border border-border bg-bg/40">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead className="sticky top-0 border-b border-border bg-surface text-muted">
                              <tr>
                                <th className="px-2.5 py-2 font-medium">{isEn ? 'key' : '原始字段'}</th>
                                <th className="px-2.5 py-2 font-medium">字段重命名 / 显示名</th>
                                <th className="px-2.5 py-2 font-medium">数据类型</th>
                                <th className="px-2.5 py-2 font-medium">单位</th>
                                <th className="px-2.5 py-2 font-medium">示例值</th>
                                <th className="w-10 px-2 py-2 text-center font-medium">删</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {fieldsSchema.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="px-3 py-6 text-center text-muted">
                                    暂无字段，请点击上方「重新请求并解析」自动推断字段，或点击「手动新增字段」
                                  </td>
                                </tr>
                              ) : (
                                fieldsSchema.map((f, idx) => (
                                  <tr key={`${f.fieldKey}-${idx}`}>
                                    <td className="px-2 py-1.5">
                                      <input
                                        value={f.fieldKey}
                                        onChange={(e) =>
                                          setFieldsSchema((prev) =>
                                            prev.map((it, i) => (i === idx ? { ...it, fieldKey: e.target.value } : it)),
                                          )
                                        }
                                        placeholder="field_key"
                                        className="h-7 w-full rounded border border-border bg-surface px-2 font-mono text-[11px] text-fg"
                                      />
                                    </td>
                                    <td className="px-2 py-1.5">
                                      <input
                                        value={f.fieldName}
                                        onChange={(e) =>
                                          setFieldsSchema((prev) =>
                                            prev.map((it, i) => (i === idx ? { ...it, fieldName: e.target.value } : it)),
                                          )
                                        }
                                        placeholder="中文显示名称"
                                        className="h-7 w-full rounded border border-border bg-surface px-2 text-[11px] text-fg"
                                      />
                                    </td>
                                    <td className="px-2 py-1.5">
                                      <GatewaySelect
                                        value={f.valueType}
                                        options={FIELD_VALUE_TYPES.map((vt) => ({ value: vt, label: vt }))}
                                        onChange={(value, _label) =>
                                          setFieldsSchema((prev) =>
                                            prev.map((it, i) => (i === idx ? { ...it, valueType: value } : it)),
                                          )
                                        }
                                        ariaLabel={isEn ? 'valueType' : '数据类型'}
                                        compact
                                        className="w-28"
                                      />
                                    </td>
                                    <td className="px-2 py-1.5">
                                      <input
                                        value={f.unit ?? ''}
                                        onChange={(e) =>
                                          setFieldsSchema((prev) =>
                                            prev.map((it, i) => (i === idx ? { ...it, unit: e.target.value } : it)),
                                          )
                                        }
                                        placeholder="℃ / kW"
                                        className="h-7 w-20 rounded border border-border bg-surface px-2 text-[11px] text-fg"
                                      />
                                    </td>
                                    <td className="max-w-[140px] truncate px-2 py-1.5 font-mono text-[10px] text-muted">
                                      {formatSample(f.sampleValue)}
                                    </td>
                                    <td className="px-2 py-1.5 text-center">
                                      <button
                                        type="button"
                                        onClick={() => setFieldsSchema((prev) => prev.filter((_, i) => i !== idx))}
                                        className="rounded p-1 text-muted hover:text-rose-500"
                                      >
                                        <Trash2 className="size-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* 底部按钮 */}
                <div className="flex items-center justify-between border-t border-border bg-bg/60 px-5 py-3">
                  <div>
                    {wizardStep === 2 ? (
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs text-fg hover:bg-surface-hover"
                      >
                        <ArrowLeft className="size-3.5" /> 上一步
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setWizardOpen(false)}
                      className="rounded-lg border border-border bg-surface px-4 py-1.5 text-xs text-fg hover:bg-surface-hover"
                    >
                      取消
                    </button>
                    {isHttpDataset && wizardStep === 1 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setWizardStep(2)}
                          className="rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs text-fg hover:bg-surface-hover"
                        >
                          跳过测试进入下一步
                        </button>
                        <button
                          type="button"
                          disabled={testing}
                          onClick={() => void runTestAndExtract(true)}
                          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                        >
                          {testing ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
                          下一步：请求并提取数据
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSave()}
                        className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                      >
                        {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        {editingItem ? '保存修改' : '保存数据集'}
                      </button>
                    )}
                  </div>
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

      <ConfirmDialog
        open={batchDeleteOpen}
        title="确认批量删除数据集"
        description={
          <>
            确定要删除选中的 <span className="font-semibold text-fg">{selectedIds.length}</span>{' '}
            个数据集吗？删除后无法恢复。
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
