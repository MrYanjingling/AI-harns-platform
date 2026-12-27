import type {
  BindingSlot,
  DataPointBindingItem,
  DatasetBindingItem,
  DatasetFilterCondition,
  DeviceBindingItem,
} from '@twin-studio/schema'
import {
  Cpu,
  Database,
  Filter,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { listDatasetDevices, listDatasets, type IoTDeviceItem } from '@/api/dataset-api'
import { listDatasources, type DatasourceType } from '@/api/datasource-api'

type SourceTab = 'dataset' | 'dataPoint' | 'device' | 'code' | 'i18n'

const DATASOURCE_TYPE_FILTERS: Array<{ value: '' | DatasourceType; label: string }> = [
  { value: '', label: '全部数据源类型' },
  { value: 'http', label: 'HTTP' },
  { value: 'harnsGateway', label: 'Harns Gateway' },
  { value: 'harnsIot', label: 'Harns IoT' },
  { value: 'database', label: 'Database' },
  { value: 'websocket', label: 'WebSocket' },
  { value: 'mqtt', label: 'MQTT' },
  { value: 'redis', label: 'Redis' },
  { value: 'kafka', label: 'Kafka' },
]

interface MockDatasetField {
  fieldKey: string
  fieldName: string
  valueType: string
}

interface MockDataset {
  id: string
  name: string
  dataShape: 'array' | 'object'
  datasourceType: string
  datasourceId: string
  datasourceName: string
  fields: MockDatasetField[]
}

interface MockDeviceNode {
  id: string
  catalogId: string
  name: string
  points: Array<{ code: string; name: string; valueType: string; tag: string }>
  properties: Array<{ code: string; name: string; valueType: string }>
}

const DEFAULT_DATASETS: MockDataset[] = [
  {
    id: 'ds-device-realtime',
    name: '设备运行实时数据集',
    dataShape: 'array',
    datasourceType: 'http',
    datasourceId: 'demo-http-1',
    datasourceName: '示范 HTTP 数据源',
    fields: [
      { fieldKey: 'temperature', fieldName: '温度', valueType: 'number' },
      { fieldKey: 'pressure', fieldName: '压力', valueType: 'number' },
      { fieldKey: 'status', fieldName: '运行状态', valueType: 'string' },
      { fieldKey: 'powerKw', fieldName: '实时功率(kW)', valueType: 'number' },
      { fieldKey: 'cop', fieldName: '能效比 COP', valueType: 'number' },
      { fieldKey: 'alarm', fieldName: '告警标志', valueType: 'boolean' },
    ],
  },
  {
    id: 'ds-energy-stats',
    name: '能耗统计数据集',
    dataShape: 'array',
    datasourceType: 'database',
    datasourceId: 'demo-db-1',
    datasourceName: '示范数据库源',
    fields: [
      { fieldKey: 'category', fieldName: '时间类目', valueType: 'string' },
      { fieldKey: 'totalKwh', fieldName: '总用电量(kWh)', valueType: 'number' },
      { fieldKey: 'coolingKwh', fieldName: '制冷能耗(kWh)', valueType: 'number' },
      { fieldKey: 'pue', fieldName: 'PUE 指标', valueType: 'number' },
      { fieldKey: 'cost', fieldName: '电费成本', valueType: 'number' },
    ],
  },
  {
    id: 'ds-alarm-list',
    name: '告警事件数据集',
    dataShape: 'array',
    datasourceType: 'http',
    datasourceId: 'demo-http-1',
    datasourceName: '示范 HTTP 数据源',
    fields: [
      { fieldKey: 'alarmId', fieldName: '告警编号', valueType: 'string' },
      { fieldKey: 'deviceName', fieldName: '设备名称', valueType: 'string' },
      { fieldKey: 'level', fieldName: '告警级别', valueType: 'string' },
      { fieldKey: 'message', fieldName: '告警内容', valueType: 'string' },
      { fieldKey: 'occurTime', fieldName: '发生时间', valueType: 'string' },
    ],
  },
]

const DEVICE_CATALOGS = [
  { id: 'all', name: '全部设备目录' },
  { id: 'hvac', name: '暖通制冷系统' },
  { id: 'power', name: '供配电系统' },
  { id: 'env', name: '环境监测系统' },
]

const DEFAULT_DEVICES: MockDeviceNode[] = [
  {
    id: 'dev-chiller-01',
    catalogId: 'hvac',
    name: '1#离心式冷水机组',
    points: [
      { code: 'CHW_SUPPLY_T', name: '冷冻水供水温度', valueType: 'number', tag: 'CHILLER_01.CHW_SUPPLY_T' },
      { code: 'CHW_RETURN_T', name: '冷冻水回水温度', valueType: 'number', tag: 'CHILLER_01.CHW_RETURN_T' },
      { code: 'LOAD_RATE', name: '负载率(%)', valueType: 'number', tag: 'CHILLER_01.LOAD_RATE' },
      { code: 'RUN_STATE', name: '运行状态', valueType: 'boolean', tag: 'CHILLER_01.RUN_STATE' },
    ],
    properties: [
      { code: 'ratedPower', name: '额定功率', valueType: 'number' },
      { code: 'location', name: '安装位置', valueType: 'string' },
      { code: 'manufacturer', name: '生产厂商', valueType: 'string' },
    ],
  },
  {
    id: 'dev-ups-01',
    catalogId: 'power',
    name: '1#高压配电柜 / UPS',
    points: [
      { code: 'LOAD_KW', name: '有功功率(kW)', valueType: 'number', tag: 'UPS_01.LOAD_KW' },
      { code: 'VOLTAGE_A', name: 'A相电压(V)', valueType: 'number', tag: 'UPS_01.VOLTAGE_A' },
      { code: 'SOC', name: '电池电量(%)', valueType: 'number', tag: 'UPS_01.SOC' },
    ],
    properties: [
      { code: 'capacityKva', name: '额定容量(kVA)', valueType: 'number' },
      { code: 'cabinetNo', name: '柜号', valueType: 'string' },
    ],
  },
  {
    id: 'dev-sensor-01',
    catalogId: 'env',
    name: '机房A区温湿度传感器',
    points: [
      { code: 'TEMP', name: '环境温度(℃)', valueType: 'number', tag: 'ENV_A01.TEMP' },
      { code: 'HUMIDITY', name: '相对湿度(%)', valueType: 'number', tag: 'ENV_A01.HUMIDITY' },
    ],
    properties: [
      { code: 'zone', name: '所属区域', valueType: 'string' },
    ],
  },
]

const DEFAULT_I18N_ENTRIES: Array<{ key: string; value: string }> = [
  { key: 'common.running', value: '运行中' },
  { key: 'common.stopped', value: '已停机' },
  { key: 'common.alarm', value: '告警' },
  { key: 'common.normal', value: '正常' },
  { key: 'metric.temperature', value: '实时温度' },
  { key: 'metric.power', value: '实时功率' },
  { key: 'metric.cop', value: '综合能效 COP' },
]

/** 格式化绑定槽位的可读摘要，供右侧属性/数据面板展示 */
export function formatBindingSlotSummary(slot?: BindingSlot): string {
  if (!slot) return ''
  if (slot.displayLabel) return slot.displayLabel
  const t = slot.sourceType
  if (t === 'dataset' && slot.datasetConfig?.items.length) {
    const first = slot.datasetConfig.items[0]!
    const extra = slot.datasetConfig.items.length > 1 ? ` +${slot.datasetConfig.items.length - 1}` : ''
    const dsPrefix = first.datasourceName ? `${first.datasourceName}.` : ''
    const devPart = first.deviceName
      ? `[${first.deviceName}]`
      : first.deviceKey
        ? `[${first.deviceKey}]`
        : ''
    return `${dsPrefix}${first.datasetName || first.datasetId}${devPart}.${first.fieldKey}${extra}`
  }
  if (t === 'dataPoint' && slot.dataPointConfig) {
    if (slot.dataPointConfig.onlyPointTag && slot.dataPointConfig.pointTagText) {
      return `点位: ${slot.dataPointConfig.pointTagText.split(/[\n,]/)[0]?.trim()}`
    }
    if (slot.dataPointConfig.items.length) {
      const first = slot.dataPointConfig.items[0]!
      const extra = slot.dataPointConfig.items.length > 1 ? ` +${slot.dataPointConfig.items.length - 1}` : ''
      return `点位: ${first.pointTag}${extra}`
    }
  }
  if (t === 'device' && slot.deviceConfig?.items.length) {
    const first = slot.deviceConfig.items[0]!
    const extra = slot.deviceConfig.items.length > 1 ? ` +${slot.deviceConfig.items.length - 1}` : ''
    return `设备: ${first.deviceName || first.deviceId}.${first.propCode}${extra}`
  }
  if (t === 'code' && slot.codeConfig?.script) {
    return '数据脚本'
  }
  if (t === 'i18n' && slot.i18nConfig?.key) {
    return `国际化: ${slot.i18nConfig.key}`
  }
  if (slot.sourceId) {
    return slot.sourceType === 'property' ? `attr@${slot.sourceId}` : slot.sourceId
  }
  return ''
}

export interface DataSourceBindingDialogProps {
  open: boolean
  title: string
  targetProperty: string
  valueType?: string
  initialBinding?: BindingSlot
  onClose: () => void
  /** 传入 null 表示清空当前属性绑定 */
  onConfirm: (binding: BindingSlot | null) => void
}

export function DataSourceBindingDialog({
  open,
  title,
  targetProperty,
  valueType = 'string',
  initialBinding,
  onClose,
  onConfirm,
}: DataSourceBindingDialogProps) {
  const [activeTab, setActiveTab] = useState<SourceTab>('dataset')

  // 数据集页签状态（按数据源类型过滤 -> 该类型下数据集 -> 数据集字段）
  const [datasets, setDatasets] = useState<MockDataset[]>(DEFAULT_DATASETS)
  const [datasourceTypeFilter, setDatasourceTypeFilter] = useState<'' | DatasourceType>(
    () => (initialBinding?.datasetConfig?.items[0]?.datasourceType as DatasourceType | undefined) ?? '',
  )
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(
    () => initialBinding?.datasetConfig?.items[0]?.datasetId ?? DEFAULT_DATASETS[0]!.id,
  )

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void Promise.all([
      listDatasources({ status: '1' }),
      listDatasets({ status: '1' }),
    ])
      .then(([dsRes, dsetRes]) => {
        if (cancelled) return
        const dsMap = new Map<string, { name: string; type: string }>()
        for (const ds of dsRes?.list ?? []) {
          dsMap.set(ds.id, { name: ds.name, type: ds.type })
        }
        const remote = (dsetRes?.list ?? []).map<MockDataset>((item) => {
          const dsMeta = dsMap.get(item.datasourceId)
          return {
            id: item.id,
            name: item.name,
            dataShape: item.dataShape === 'object' ? 'object' : 'array',
            datasourceType: dsMeta?.type ?? item.type,
            datasourceId: item.datasourceId,
            datasourceName: dsMeta?.name ?? item.datasourceId,
            fields: (item.fieldsSchema ?? []).map((f) => ({
              fieldKey: f.fieldKey,
              fieldName: f.fieldName || f.fieldKey,
              valueType: f.valueType || 'string',
            })),
          }
        })
        if (remote.length > 0) {
          setDatasets(remote)
          setSelectedDatasetId((prev) =>
            remote.some((d) => d.id === prev) ? prev : remote[0]!.id,
          )
        }
      })
      .catch(() => {
        // 后端未启动时保持示范数据集可用
      })
    return () => {
      cancelled = true
    }
  }, [open])
  const [datasetSearch, setDatasetSearch] = useState('')
  const [fieldSearch, setFieldSearch] = useState('')
  const [datasetItems, setDatasetItems] = useState<DatasetBindingItem[]>(
    () => initialBinding?.datasetConfig?.items ?? [],
  )
  // Harns IoT 物模型数据集下的实时设备下拉列表
  const [iotDevicesByDataset, setIotDevicesByDataset] = useState<Record<string, IoTDeviceItem[]>>({})
  const [iotDevicesLoading, setIotDevicesLoading] = useState(false)
  const [selectedIoTDeviceKey, setSelectedIoTDeviceKey] = useState<string>(
    () => initialBinding?.datasetConfig?.items[0]?.deviceKey ?? '',
  )
  const [datasetTransformEnabled, setDatasetTransformEnabled] = useState<boolean>(
    () => initialBinding?.datasetConfig?.transformEnabled ?? false,
  )
  const [datasetTransformFunc, setDatasetTransformFunc] = useState<string>(
    () => initialBinding?.datasetConfig?.transformFunc || 'return v1;',
  )
  // 数组型数据集行过滤条件弹窗（1:1 对标 CDP datasetFilterFunc）
  const [filterModalIdx, setFilterModalIdx] = useState<number | null>(null)
  const [filterJudgeType, setFilterJudgeType] = useState<0 | 1>(0)
  const [filterRows, setFilterRows] = useState<DatasetFilterCondition[]>([])

  // 点位页签状态
  const [pointSubTab, setPointSubTab] = useState<'tag' | 'device' | 'category'>(
    () => initialBinding?.dataPointConfig?.mode ?? 'tag',
  )
  const [pointTagText, setPointTagText] = useState<string>(
    () => initialBinding?.dataPointConfig?.pointTagText ?? '',
  )
  const [pointDatasetId, setPointDatasetId] = useState<string>(
    () => initialBinding?.dataPointConfig?.datasetId ?? DEFAULT_DATASETS[0]!.id,
  )
  const [pointSearchDevice, setPointSearchDevice] = useState('')
  const [pointSearchName, setPointSearchName] = useState('')
  const [pointSearchTag, setPointSearchTag] = useState('')
  const [updateNodeInfo, setUpdateNodeInfo] = useState<boolean>(
    () => initialBinding?.dataPointConfig?.updateNodeInfo ?? false,
  )
  const [pointItems, setPointItems] = useState<DataPointBindingItem[]>(
    () => initialBinding?.dataPointConfig?.items ?? [],
  )
  const [pointTransformEnabled, setPointTransformEnabled] = useState<boolean>(
    () => initialBinding?.dataPointConfig?.transformEnabled ?? false,
  )
  const [pointTransformFunc, setPointTransformFunc] = useState<string>(
    () => initialBinding?.dataPointConfig?.transformFunc ?? 'return v1;',
  )

  // 设备页签状态
  const [catalogSearch, setCatalogSearch] = useState('')
  const [selectedCatalogId, setSelectedCatalogId] = useState('all')
  const [deviceSearch, setDeviceSearch] = useState('')
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(
    () => initialBinding?.deviceConfig?.items[0]?.deviceId ?? DEFAULT_DEVICES[0]!.id,
  )
  const [devicePropTab, setDevicePropTab] = useState<'point' | 'property'>('point')
  const [devicePropSearch, setDevicePropSearch] = useState('')
  const [deviceItems, setDeviceItems] = useState<DeviceBindingItem[]>(
    () => initialBinding?.deviceConfig?.items ?? [],
  )
  const [deviceTransformEnabled, setDeviceTransformEnabled] = useState<boolean>(
    () => initialBinding?.deviceConfig?.transformEnabled ?? false,
  )
  const [deviceTransformFunc, setDeviceTransformFunc] = useState<string>(
    () => initialBinding?.deviceConfig?.transformFunc ?? 'return v1;',
  )

  // 数据脚本页签状态
  const [codeScript, setCodeScript] = useState<string>(
    () => initialBinding?.codeConfig?.script ?? 'return null;',
  )

  // 国际化页签状态
  const [i18nKey, setI18nKey] = useState<string>(() => initialBinding?.i18nConfig?.key ?? '')
  const [i18nDefaultValue, setI18nDefaultValue] = useState<string>(
    () => initialBinding?.i18nConfig?.defaultValue ?? '',
  )

  const filteredDatasets = useMemo(() => {
    const q = datasetSearch.trim().toLowerCase()
    return datasets.filter(
      (d) =>
        (!datasourceTypeFilter || d.datasourceType === datasourceTypeFilter) &&
        (!q ||
          d.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          d.datasourceName.toLowerCase().includes(q)),
    )
  }, [datasets, datasourceTypeFilter, datasetSearch])

  const currentDataset = useMemo(
    () => filteredDatasets.find((d) => d.id === selectedDatasetId) ?? filteredDatasets[0],
    [filteredDatasets, selectedDatasetId],
  )

  const isCurrentHarnsIoT = currentDataset?.datasourceType === 'harnsIot'
  const currentIoTDevices = useMemo(
    () => (currentDataset ? (iotDevicesByDataset[currentDataset.id] ?? []) : []),
    [currentDataset, iotDevicesByDataset],
  )

  useEffect(() => {
    if (!open || !currentDataset || currentDataset.datasourceType !== 'harnsIot') return
    const dsId = currentDataset.id
    let cancelled = false
    setIotDevicesLoading(true)
    void listDatasetDevices(dsId)
      .then((res) => {
        if (cancelled) return
        const list = res?.list ?? []
        setIotDevicesByDataset((prev) => ({ ...prev, [dsId]: list }))
        setSelectedIoTDeviceKey((prev) => {
          if (
            prev === '__all__' ||
            prev.startsWith('{{') ||
            list.some((d) => d.deviceKey === prev)
          ) {
            return prev
          }
          const existingOnThisDs = datasetItems.find((it) => it.datasetId === dsId && it.deviceKey)
          if (existingOnThisDs?.deviceKey) return existingOnThisDs.deviceKey
          const firstOnline = list.find((d) => d.enable === 1 && d.onlineStatus === 1)
          const firstEnabled = list.find((d) => d.enable === 1)
          return firstOnline?.deviceKey ?? firstEnabled?.deviceKey ?? list[0]?.deviceKey ?? ''
        })
      })
      .catch(() => {
        if (!cancelled) {
          setIotDevicesByDataset((prev) => ({ ...prev, [dsId]: prev[dsId] ?? [] }))
        }
      })
      .finally(() => {
        if (!cancelled) setIotDevicesLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentDataset?.id, currentDataset?.datasourceType])

  const filteredFields = useMemo(() => {
    if (!currentDataset) return []
    const q = fieldSearch.trim().toLowerCase()
    return currentDataset.fields.filter(
      (f) => !q || f.fieldName.toLowerCase().includes(q) || f.fieldKey.toLowerCase().includes(q),
    )
  }, [currentDataset, fieldSearch])

  const allPoints = useMemo(
    () =>
      DEFAULT_DEVICES.flatMap((d) =>
        d.points.map((p) => ({
          deviceName: d.name,
          catalogId: d.catalogId,
          pointName: p.name,
          pointTag: p.tag,
          valueType: p.valueType,
        })),
      ),
    [],
  )

  const filteredPoints = useMemo(() => {
    const qd = pointSearchDevice.trim().toLowerCase()
    const qn = pointSearchName.trim().toLowerCase()
    const qt = pointSearchTag.trim().toLowerCase()
    return allPoints.filter(
      (p) =>
        (!qd || p.deviceName.toLowerCase().includes(qd)) &&
        (!qn || p.pointName.toLowerCase().includes(qn)) &&
        (!qt || p.pointTag.toLowerCase().includes(qt)),
    )
  }, [allPoints, pointSearchDevice, pointSearchName, pointSearchTag])

  const filteredDevices = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase()
    return DEFAULT_DEVICES.filter(
      (d) =>
        (selectedCatalogId === 'all' || d.catalogId === selectedCatalogId) &&
        (!q || d.name.toLowerCase().includes(q)),
    )
  }, [selectedCatalogId, deviceSearch])

  const currentDevice = useMemo(
    () => DEFAULT_DEVICES.find((d) => d.id === selectedDeviceId) ?? filteredDevices[0],
    [selectedDeviceId, filteredDevices],
  )

  if (!open || typeof document === 'undefined') return null

  const reindex = <T extends { variate: string }>(arr: T[]): T[] =>
    arr.map((item, idx) => ({ ...item, variate: `v${idx + 1}` }))

  const resolveIoTDeviceMeta = (
    dsId: string,
    devKey: string,
  ): { deviceId?: string; deviceKey?: string; deviceName?: string } => {
    const trimmed = devKey.trim()
    if (!trimmed) return {}
    if (trimmed === '__all__') {
      return { deviceKey: '__all__', deviceName: '全部设备列表' }
    }
    if (trimmed.startsWith('{{')) {
      return { deviceKey: trimmed, deviceName: `跟随变量 ${trimmed}` }
    }
    const list = iotDevicesByDataset[dsId] ?? []
    const hit = list.find((d) => d.deviceKey === trimmed)
    return {
      deviceId: hit?.id,
      deviceKey: trimmed,
      deviceName: hit?.deviceName || trimmed,
    }
  }

  const toggleDatasetField = (ds: MockDataset, field: MockDatasetField) => {
    const isIoT = ds.datasourceType === 'harnsIot'
    const activeDevKey = isIoT ? selectedIoTDeviceKey.trim() : ''
    const devMeta = isIoT ? resolveIoTDeviceMeta(ds.id, activeDevKey) : {}
    setDatasetItems((prev) => {
      const exists = prev.some(
        (it) =>
          it.datasetId === ds.id &&
          it.fieldKey === field.fieldKey &&
          (it.deviceKey ?? '') === (devMeta.deviceKey ?? ''),
      )
      if (exists) {
        return reindex(
          prev.filter(
            (it) =>
              !(
                it.datasetId === ds.id &&
                it.fieldKey === field.fieldKey &&
                (it.deviceKey ?? '') === (devMeta.deviceKey ?? '')
              ),
          ),
        )
      }
      return reindex([
        ...prev,
        {
          variate: `v${prev.length + 1}`,
          datasourceType: ds.datasourceType,
          datasourceId: ds.datasourceId,
          datasourceName: ds.datasourceName,
          datasetId: ds.id,
          datasetName: ds.name,
          ...devMeta,
          fieldKey: field.fieldKey,
          fieldName: field.fieldName,
          valueType: field.valueType,
        },
      ])
    })
  }

  const togglePointItem = (pt: { deviceName: string; pointName: string; pointTag: string; valueType: string }) => {
    setPointItems((prev) => {
      const exists = prev.some((it) => it.pointTag === pt.pointTag)
      if (exists) return reindex(prev.filter((it) => it.pointTag !== pt.pointTag))
      return reindex([
        ...prev,
        {
          variate: `v${prev.length + 1}`,
          datasetId: pointDatasetId,
          deviceName: pt.deviceName,
          pointName: pt.pointName,
          pointTag: pt.pointTag,
          valueType: pt.valueType,
        },
      ])
    })
  }

  const toggleDeviceItem = (
    dev: MockDeviceNode,
    kind: 'point' | 'property',
    code: string,
    name: string,
    vType: string,
  ) => {
    setDeviceItems((prev) => {
      const exists = prev.some((it) => it.deviceId === dev.id && it.kind === kind && it.propCode === code)
      if (exists) {
        return reindex(prev.filter((it) => !(it.deviceId === dev.id && it.kind === kind && it.propCode === code)))
      }
      return reindex([
        ...prev,
        {
          variate: `v${prev.length + 1}`,
          deviceId: dev.id,
          deviceName: dev.name,
          kind,
          propCode: code,
          propName: name,
          valueType: vType,
        },
      ])
    })
  }

  const handleConfirm = () => {
    const baseId = initialBinding?.id ?? `bind-${targetProperty}-${Date.now().toString(36)}`
    if (activeTab === 'dataset') {
      if (datasetItems.length === 0) {
        onConfirm(null)
        return
      }
      const first = datasetItems[0]!
      const extra = datasetItems.length > 1 ? ` +${datasetItems.length - 1}` : ''
      const dsPrefix = first.datasourceName ? `${first.datasourceName}.` : ''
      const devPart = first.deviceName
        ? `[${first.deviceName}]`
        : first.deviceKey
          ? `[${first.deviceKey}]`
          : ''
      onConfirm({
        id: baseId,
        property: targetProperty,
        sourceType: 'dataset',
        sourceId: first.deviceKey
          ? `${first.datasetId}:${first.deviceKey}.${first.fieldKey}`
          : `${first.datasetId}.${first.fieldKey}`,
        expression: datasetTransformEnabled ? datasetTransformFunc.trim() || 'return v1;' : undefined,
        displayLabel: `${dsPrefix}${first.datasetName || first.datasetId}${devPart}.${first.fieldKey}${extra}`,
        datasetConfig: {
          items: datasetItems,
          transformEnabled: datasetTransformEnabled,
          transformFunc: datasetTransformFunc.trim() || 'return v1;',
        },
      })
      return
    }
    if (activeTab === 'dataPoint') {
      if (pointSubTab === 'tag') {
        const cleaned = pointTagText.trim()
        if (!cleaned) {
          onConfirm(null)
          return
        }
        onConfirm({
          id: baseId,
          property: targetProperty,
          sourceType: 'dataPoint',
          sourceId: cleaned,
          expression: 'return v1;',
          displayLabel: `点位: ${cleaned.split(/[\n,]/)[0]?.trim()}`,
          dataPointConfig: {
            mode: 'tag',
            onlyPointTag: true,
            pointTagText: cleaned,
            items: [{ variate: 'v1', pointTag: cleaned, pointName: cleaned }],
            transformEnabled: pointTransformEnabled,
            transformFunc: pointTransformFunc,
          },
        })
        return
      }
      if (pointItems.length === 0) {
        onConfirm(null)
        return
      }
      const first = pointItems[0]!
      const extra = pointItems.length > 1 ? ` +${pointItems.length - 1}` : ''
      onConfirm({
        id: baseId,
        property: targetProperty,
        sourceType: 'dataPoint',
        sourceId: first.pointTag,
        expression: pointTransformEnabled ? pointTransformFunc.trim() || 'return v1;' : undefined,
        displayLabel: `点位: ${first.pointTag}${extra}`,
        dataPointConfig: {
          mode: pointSubTab,
          onlyPointTag: false,
          datasetId: pointDatasetId,
          updateNodeInfo,
          items: pointItems,
          transformEnabled: pointTransformEnabled,
          transformFunc: pointTransformFunc,
        },
      })
      return
    }
    if (activeTab === 'device') {
      if (deviceItems.length === 0) {
        onConfirm(null)
        return
      }
      const first = deviceItems[0]!
      const extra = deviceItems.length > 1 ? ` +${deviceItems.length - 1}` : ''
      onConfirm({
        id: baseId,
        property: targetProperty,
        sourceType: 'device',
        sourceId: `${first.deviceId}.${first.propCode}`,
        expression: deviceTransformEnabled ? deviceTransformFunc.trim() || 'return v1;' : undefined,
        displayLabel: `设备: ${first.deviceName}.${first.propCode}${extra}`,
        deviceConfig: {
          items: deviceItems,
          transformEnabled: deviceTransformEnabled,
          transformFunc: deviceTransformFunc,
        },
      })
      return
    }
    if (activeTab === 'code') {
      const trimmed = codeScript.trim()
      if (!trimmed) {
        onConfirm(null)
        return
      }
      onConfirm({
        id: baseId,
        property: targetProperty,
        sourceType: 'code',
        expression: trimmed,
        displayLabel: '数据脚本',
        codeConfig: { script: trimmed },
      })
      return
    }
    if (activeTab === 'i18n') {
      const trimmedKey = i18nKey.trim()
      if (!trimmedKey) {
        onConfirm(null)
        return
      }
      const found = DEFAULT_I18N_ENTRIES.find((item) => item.key === trimmedKey)
      onConfirm({
        id: baseId,
        property: targetProperty,
        sourceType: 'i18n',
        sourceId: trimmedKey,
        displayLabel: `国际化: ${trimmedKey}`,
        i18nConfig: {
          key: trimmedKey,
          defaultValue: i18nDefaultValue,
          value: found?.value ?? '',
        },
      })
    }
  }

  const i18nSelectedEntry = DEFAULT_I18N_ENTRIES.find((e) => e.key === i18nKey)

  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex h-[680px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Link2 className="size-4 text-emerald-400" />
            <span className="text-sm font-medium text-slate-100">数据绑定 - {title}</span>
            <code className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
              {targetProperty}
            </code>
            <span className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
              {valueType}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 主体：左侧 5 页签导航 + 右侧配置区 */}
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-32 shrink-0 flex-col gap-1 border-r border-slate-800 bg-slate-950/50 p-2">
            {DATASOURCE_TYPE_FILTERS.map(({ value, label }) => {
              const active = activeTab === 'dataset' && datasourceTypeFilter === value
              return (
                <button
                  key={value || 'all'}
                  type="button"
                  onClick={() => {
                    setActiveTab('dataset')
                    setDatasourceTypeFilter(value)
                  }}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium transition ${
                    active
                      ? 'bg-sky-600/20 text-sky-400 ring-1 ring-sky-500/40'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  <Database className="size-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5">
            {activeTab === 'dataset' ? (
              <>
                {/* 上半部分：左（数据源类型过滤 + 数据集列表）+ 右（字段表） */}
                <div className="grid h-[250px] shrink-0 grid-cols-[260px_1fr] gap-2.5">
                  <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
                    <div className="space-y-1.5 border-b border-slate-800 p-1.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-slate-500" />
                        <input
                          value={datasetSearch}
                          onChange={(e) => setDatasetSearch(e.target.value)}
                          placeholder="搜索数据集或数据源…"
                          className="w-full rounded border border-slate-700 bg-slate-900 py-1 pr-2 pl-6 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                    <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
                      {filteredDatasets.length === 0 ? (
                        <div className="px-2 py-6 text-center text-[11px] text-slate-500">
                          该数据源类型下暂无数据集
                        </div>
                      ) : (
                        filteredDatasets.map((ds) => (
                          <button
                            key={ds.id}
                            type="button"
                            onClick={() => setSelectedDatasetId(ds.id)}
                            className={`flex w-full flex-col gap-0.5 rounded px-2 py-1.5 text-left text-[11px] ${
                              ds.id === currentDataset?.id
                                ? 'bg-sky-600/20 font-medium text-sky-300'
                                : 'text-slate-300 hover:bg-slate-800/70'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-1">
                              <span className="truncate">{ds.name}</span>
                              <span className="shrink-0 text-[10px] text-slate-500">{ds.fields.length}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[9px] text-slate-500">
                              <span className="rounded border border-slate-700 px-1 uppercase">
                                {ds.datasourceType}
                              </span>
                              <span className="truncate">{ds.datasourceName}</span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
                    {isCurrentHarnsIoT ? (
                      <div className="flex items-center gap-2 border-b border-slate-800 bg-sky-950/30 px-2.5 py-1.5">
                        <Cpu className="size-3.5 shrink-0 text-sky-400" />
                        <span className="shrink-0 text-[11px] font-medium text-sky-300">选择设备</span>
                        <select
                          value={selectedIoTDeviceKey}
                          onChange={(e) => setSelectedIoTDeviceKey(e.target.value)}
                          aria-label="选择物模型关联设备"
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                        >
                          {currentIoTDevices.length === 0 ? (
                            <option value="">
                              {iotDevicesLoading ? '正在加载设备列表…' : '暂无设备（默认首台启用设备）'}
                            </option>
                          ) : null}
                          {currentIoTDevices.map((dev) => (
                            <option key={dev.id} value={dev.deviceKey}>
                              {dev.deviceName} ({dev.deviceKey}){dev.onlineStatus === 1 ? ' · 在线' : ' · 离线'}
                            </option>
                          ))}
                          <option value="{{currentDevice}}">跟随页面变量 ({'{{currentDevice}}'})</option>
                          <option value="__all__">全部设备列表 (__all__)</option>
                        </select>
                        {iotDevicesLoading ? (
                          <Loader2 className="size-3.5 shrink-0 animate-spin text-sky-400" />
                        ) : (
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {currentIoTDevices.length} 台
                          </span>
                        )}
                      </div>
                    ) : null}
                    <div className="flex items-center gap-1.5 border-b border-slate-800 p-1.5">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-slate-500" />
                        <input
                          value={fieldSearch}
                          onChange={(e) => setFieldSearch(e.target.value)}
                          placeholder={
                            isCurrentHarnsIoT
                              ? '搜索物模型属性名称或标识符…'
                              : '搜索数据集字段名称或属性键…'
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 py-1 pr-2 pl-6 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </div>
                      {isCurrentHarnsIoT ? (
                        <button
                          type="button"
                          onClick={() =>
                            currentDataset &&
                            toggleDatasetField(currentDataset, {
                              fieldKey: '*',
                              fieldName: selectedIoTDeviceKey === '__all__' ? '全部设备整表数据' : '整机全部属性',
                              valueType: selectedIoTDeviceKey === '__all__' ? 'array' : 'object',
                            })
                          }
                          className="shrink-0 rounded border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[10px] font-medium text-sky-300 hover:bg-sky-500/20"
                        >
                          {selectedIoTDeviceKey === '__all__' ? '绑定整表 (*)' : '绑定整机 (*)'}
                        </button>
                      ) : null}
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead className="sticky top-0 bg-slate-900 text-slate-400">
                          <tr className="border-b border-slate-800">
                            <th className="w-8 px-2 py-1.5 text-center">选</th>
                            <th className="px-2 py-1.5 text-left">名称</th>
                            <th className="px-2 py-1.5 text-left">值类型</th>
                            <th className="px-2 py-1.5 text-left">属性</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFields.map((f) => {
                            const activeDevKey = isCurrentHarnsIoT ? selectedIoTDeviceKey.trim() : ''
                            const checked = datasetItems.some(
                              (it) =>
                                it.datasetId === currentDataset?.id &&
                                it.fieldKey === f.fieldKey &&
                                (it.deviceKey ?? '') === activeDevKey,
                            )
                            return (
                              <tr
                                key={f.fieldKey}
                                onClick={() => currentDataset && toggleDatasetField(currentDataset, f)}
                                className={`cursor-pointer border-b border-slate-800/60 hover:bg-slate-800/50 ${
                                  checked ? 'bg-emerald-500/10' : ''
                                }`}
                              >
                                <td className="px-2 py-1.5 text-center">
                                  <input type="checkbox" checked={checked} readOnly className="accent-emerald-500" />
                                </td>
                                <td className="px-2 py-1.5 text-slate-200">{f.fieldName}</td>
                                <td className="px-2 py-1.5 text-slate-400">{f.valueType}</td>
                                <td className="px-2 py-1.5 font-mono text-sky-300">{f.fieldKey}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 中间：已关联属性表 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                    <span>已关联属性 ({datasetItems.length})</span>
                  </div>
                  <div className="max-h-[140px] overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/40">
                    <table className="w-full border-collapse text-[11px]">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400">
                        <tr className="border-b border-slate-800">
                          <th className="px-2 py-1 text-center">数据编号</th>
                          <th className="px-2 py-1 text-left">数据源</th>
                          <th className="px-2 py-1 text-left">数据集</th>
                          <th className="px-2 py-1 text-left">字段 (属性)</th>
                          <th className="px-2 py-1 text-left">值类型</th>
                          <th className="px-2 py-1 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {datasetItems.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-3 py-4 text-center text-[11px] text-slate-500">
                              请先选择数据源类型与数据集，勾选字段即可关联（保存完整 数据源.数据集.字段 链路）
                            </td>
                          </tr>
                        ) : (
                          datasetItems.map((it, idx) => (
                            <tr key={`${it.datasetId}-${it.deviceKey ?? ''}-${it.fieldKey}`} className="border-b border-slate-800/60">
                              <td className="px-2 py-1 text-center font-mono text-emerald-400">{it.variate}</td>
                              <td className="px-2 py-1 text-slate-300">
                                {it.datasourceType ? (
                                  <span className="mr-1 rounded border border-slate-700 px-1 text-[9px] uppercase text-slate-400">
                                    {it.datasourceType}
                                  </span>
                                ) : null}
                                {it.datasourceName || it.datasourceId || '—'}
                              </td>
                              <td className="px-2 py-1 text-slate-200">
                                <span>{it.datasetName || it.datasetId}</span>
                                {it.deviceKey ? (
                                  <span className="ml-1.5 inline-flex items-center gap-1 rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">
                                    <Cpu className="size-2.5" />
                                    {it.deviceName || it.deviceKey}
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-2 py-1">
                                <span className="text-slate-200">{it.fieldName}</span>
                                <code className="ml-1 font-mono text-[10px] text-sky-300">{it.fieldKey}</code>
                              </td>
                              <td className="px-2 py-1 text-slate-400">{it.valueType}</td>
                              <td className="px-2 py-1 text-center">
                                <div className="inline-flex items-center gap-1">
                                  {(datasets.find((d) => d.id === it.datasetId)?.dataShape ?? 'array') === 'array' ? (
                                    <button
                                      type="button"
                                      title="配置数组行过滤条件 (filterProperty)"
                                      onClick={() => {
                                        setFilterModalIdx(idx)
                                        setFilterJudgeType(it.judgeType ?? 0)
                                        setFilterRows(
                                          it.filterProperty && it.filterProperty.length > 0
                                            ? it.filterProperty.map((r) => ({ ...r }))
                                            : [
                                                {
                                                  property:
                                                    datasets.find((d) => d.id === it.datasetId)?.fields[0]?.fieldKey ??
                                                    it.fieldKey,
                                                  condition: 'equal',
                                                  valueType: 'string',
                                                  value: '',
                                                },
                                              ],
                                        )
                                      }}
                                      className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] transition ${
                                        it.filterProperty && it.filterProperty.length > 0
                                          ? 'bg-sky-600/20 font-medium text-sky-400'
                                          : 'text-slate-400 hover:bg-slate-800 hover:text-sky-300'
                                      }`}
                                    >
                                      <Filter className="size-2.5" />
                                      <span>
                                        过滤
                                        {it.filterProperty && it.filterProperty.length > 0
                                          ? `(${it.filterProperty.length})`
                                          : ''}
                                      </span>
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => setDatasetItems((prev) => reindex(prev.filter((_, i) => i !== idx)))}
                                    className="rounded p-0.5 text-slate-400 hover:text-rose-400"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 底部：数据转换 */}
                <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
                  <label className="flex items-center gap-2 text-[11px] font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={datasetTransformEnabled}
                      onChange={(e) => setDatasetTransformEnabled(e.target.checked)}
                      className="accent-sky-500"
                    />
                    数据转换
                    <span className="font-normal text-[10px] text-slate-500">
                      （勾选后转换函数生效；未勾选时直接返回 v1）
                    </span>
                  </label>
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] text-slate-400">
                      {`function(rt, dm, data, result, ${datasetItems.map((i) => i.variate).join(', ') || 'v1'}) {`}
                    </div>
                    <textarea
                      rows={3}
                      value={datasetTransformFunc}
                      spellCheck={false}
                      onChange={(e) => setDatasetTransformFunc(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onBlur={() => {
                        if (!datasetTransformFunc.trim()) setDatasetTransformFunc('return v1;')
                      }}
                      className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-[11px] text-black outline-none placeholder:text-slate-400 focus:border-sky-500"
                    />
                    <div className="font-mono text-[10px] text-slate-400">{'}'}</div>
                  </div>
                </div>
              </>
            ) : activeTab === 'dataPoint' ? (
              <>
                <div className="flex items-center gap-1 border-b border-slate-800 pb-2">
                  {(
                    [
                      ['tag', '点位标签'],
                      ['device', '设备'],
                      ['category', '分类'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPointSubTab(k)}
                      className={`rounded px-2.5 py-1 text-[11px] ${
                        pointSubTab === k
                          ? 'bg-sky-600 font-medium text-white'
                          : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {pointSubTab === 'tag' ? (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400">直接输入点位标签（Point Tag），例如：CHILLER_01.TEMP</div>
                    <textarea
                      rows={6}
                      value={pointTagText}
                      onChange={(e) => setPointTagText(e.target.value)}
                      placeholder="请输入点位标签，例如：CHILLER_01.CHW_SUPPLY_T"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={pointDatasetId}
                        onChange={(e) => setPointDatasetId(e.target.value)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                      >
                        {datasets.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <input
                        value={pointSearchDevice}
                        onChange={(e) => setPointSearchDevice(e.target.value)}
                        placeholder="设备名称"
                        className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                      />
                      <input
                        value={pointSearchName}
                        onChange={(e) => setPointSearchName(e.target.value)}
                        placeholder="点位名称"
                        className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                      />
                      <input
                        value={pointSearchTag}
                        onChange={(e) => setPointSearchTag(e.target.value)}
                        placeholder="标签"
                        className="w-32 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
                      />
                      <label className="ml-auto flex items-center gap-1 text-[11px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={updateNodeInfo}
                          onChange={(e) => setUpdateNodeInfo(e.target.checked)}
                          className="accent-sky-500"
                        />
                        更新节点信息
                      </label>
                    </div>

                    <div className="max-h-[190px] overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/40">
                      <table className="w-full border-collapse text-[11px]">
                        <thead className="sticky top-0 bg-slate-900 text-slate-400">
                          <tr className="border-b border-slate-800">
                            <th className="w-8 px-2 py-1 text-center">选</th>
                            <th className="px-2 py-1 text-left">设备名称</th>
                            <th className="px-2 py-1 text-left">点位名称</th>
                            <th className="px-2 py-1 text-left">标签</th>
                            <th className="px-2 py-1 text-left">值类型</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPoints.map((pt) => {
                            const checked = pointItems.some((it) => it.pointTag === pt.pointTag)
                            return (
                              <tr
                                key={pt.pointTag}
                                onClick={() => togglePointItem(pt)}
                                className={`cursor-pointer border-b border-slate-800/60 hover:bg-slate-800/50 ${
                                  checked ? 'bg-emerald-500/10' : ''
                                }`}
                              >
                                <td className="px-2 py-1 text-center">
                                  <input type="checkbox" checked={checked} readOnly className="accent-emerald-500" />
                                </td>
                                <td className="px-2 py-1 text-slate-300">{pt.deviceName}</td>
                                <td className="px-2 py-1 text-slate-200">{pt.pointName}</td>
                                <td className="px-2 py-1 font-mono text-sky-300">{pt.pointTag}</td>
                                <td className="px-2 py-1 text-slate-400">{pt.valueType}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-medium text-slate-300">已关联点位 ({pointItems.length})</div>
                      <div className="max-h-[110px] overflow-y-auto rounded border border-slate-800 bg-slate-950/40">
                        <table className="w-full border-collapse text-[11px]">
                          <tbody>
                            {pointItems.map((it, idx) => (
                              <tr key={it.pointTag} className="border-b border-slate-800/60">
                                <td className="w-10 px-2 py-1 text-center font-mono text-emerald-400">{it.variate}</td>
                                <td className="px-2 py-1 text-slate-200">{it.pointName}</td>
                                <td className="px-2 py-1 font-mono text-sky-300">{it.pointTag}</td>
                                <td className="w-10 px-2 py-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => setPointItems((prev) => reindex(prev.filter((_, i) => i !== idx)))}
                                    className="text-slate-400 hover:text-rose-400"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
                  <label className="flex items-center gap-2 text-[11px] font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={pointTransformEnabled}
                      onChange={(e) => setPointTransformEnabled(e.target.checked)}
                      className="accent-sky-500"
                    />
                    点位处理数据转换
                  </label>
                  {pointTransformEnabled ? (
                    <textarea
                      rows={3}
                      value={pointTransformFunc}
                      onChange={(e) => setPointTransformFunc(e.target.value)}
                      className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-[11px] text-black outline-none placeholder:text-slate-400 focus:border-sky-500"
                    />
                  ) : null}
                </div>
              </>
            ) : activeTab === 'device' ? (
              <>
                <div className="grid h-[230px] shrink-0 grid-cols-[150px_180px_1fr] gap-2">
                  {/* 设备目录 */}
                  <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
                    <div className="border-b border-slate-800 p-1.5">
                      <input
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="目录搜索…"
                        className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
                      />
                    </div>
                    <div className="flex-1 space-y-0.5 overflow-y-auto p-1">
                      {DEVICE_CATALOGS.filter(
                        (c) => !catalogSearch.trim() || c.name.includes(catalogSearch.trim()),
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCatalogId(cat.id)}
                          className={`w-full rounded px-2 py-1.5 text-left text-[11px] ${
                            selectedCatalogId === cat.id
                              ? 'bg-sky-600/20 font-medium text-sky-300'
                              : 'text-slate-300 hover:bg-slate-800/70'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 设备列表 */}
                  <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
                    <div className="border-b border-slate-800 p-1.5">
                      <input
                        value={deviceSearch}
                        onChange={(e) => setDeviceSearch(e.target.value)}
                        placeholder="设备搜索…"
                        className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
                      />
                    </div>
                    <div className="flex-1 space-y-0.5 overflow-y-auto p-1">
                      {filteredDevices.map((dev) => (
                        <button
                          key={dev.id}
                          type="button"
                          onClick={() => setSelectedDeviceId(dev.id)}
                          className={`w-full rounded px-2 py-1.5 text-left text-[11px] ${
                            currentDevice?.id === dev.id
                              ? 'bg-sky-600/20 font-medium text-sky-300'
                              : 'text-slate-300 hover:bg-slate-800/70'
                          }`}
                        >
                          {dev.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 点位 / 属性 */}
                  <div className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
                    <div className="flex items-center gap-1 border-b border-slate-800 p-1.5">
                      <button
                        type="button"
                        onClick={() => setDevicePropTab('point')}
                        className={`rounded px-2 py-0.5 text-[11px] ${
                          devicePropTab === 'point' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        点位
                      </button>
                      <button
                        type="button"
                        onClick={() => setDevicePropTab('property')}
                        className={`rounded px-2 py-0.5 text-[11px] ${
                          devicePropTab === 'property' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        产品属性
                      </button>
                      <input
                        value={devicePropSearch}
                        onChange={(e) => setDevicePropSearch(e.target.value)}
                        placeholder="搜索…"
                        className="ml-auto w-28 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-100"
                      />
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead className="sticky top-0 bg-slate-900 text-slate-400">
                          <tr className="border-b border-slate-800">
                            <th className="w-8 px-2 py-1 text-center">选</th>
                            <th className="px-2 py-1 text-left">名称</th>
                            <th className="px-2 py-1 text-left">标识</th>
                            <th className="px-2 py-1 text-left">值类型</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(devicePropTab === 'point'
                            ? currentDevice?.points ?? []
                            : currentDevice?.properties ?? []
                          )
                            .filter(
                              (p) =>
                                !devicePropSearch.trim() ||
                                p.name.includes(devicePropSearch.trim()) ||
                                p.code.toLowerCase().includes(devicePropSearch.trim().toLowerCase()),
                            )
                            .map((p) => {
                              const checked = deviceItems.some(
                                (it) =>
                                  it.deviceId === currentDevice?.id &&
                                  it.kind === devicePropTab &&
                                  it.propCode === p.code,
                              )
                              return (
                                <tr
                                  key={p.code}
                                  onClick={() =>
                                    currentDevice &&
                                    toggleDeviceItem(currentDevice, devicePropTab, p.code, p.name, p.valueType)
                                  }
                                  className={`cursor-pointer border-b border-slate-800/60 hover:bg-slate-800/50 ${
                                    checked ? 'bg-emerald-500/10' : ''
                                  }`}
                                >
                                  <td className="px-2 py-1 text-center">
                                    <input type="checkbox" checked={checked} readOnly className="accent-emerald-500" />
                                  </td>
                                  <td className="px-2 py-1 text-slate-200">{p.name}</td>
                                  <td className="px-2 py-1 font-mono text-sky-300">{p.code}</td>
                                  <td className="px-2 py-1 text-slate-400">{p.valueType}</td>
                                </tr>
                              )
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 已关联设备属性 */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-300">已关联属性 ({deviceItems.length})</div>
                  <div className="max-h-[130px] overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/40">
                    <table className="w-full border-collapse text-[11px]">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400">
                        <tr className="border-b border-slate-800">
                          <th className="px-2 py-1 text-center">数据编号</th>
                          <th className="px-2 py-1 text-left">所属设备</th>
                          <th className="px-2 py-1 text-left">类型</th>
                          <th className="px-2 py-1 text-left">名称</th>
                          <th className="px-2 py-1 text-left">标识</th>
                          <th className="px-2 py-1 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deviceItems.map((it, idx) => (
                          <tr key={`${it.deviceId}-${it.kind}-${it.propCode}`} className="border-b border-slate-800/60">
                            <td className="px-2 py-1 text-center font-mono text-emerald-400">{it.variate}</td>
                            <td className="px-2 py-1 text-slate-300">{it.deviceName}</td>
                            <td className="px-2 py-1 text-slate-400">{it.kind === 'point' ? '点位' : '属性'}</td>
                            <td className="px-2 py-1 text-slate-200">{it.propName}</td>
                            <td className="px-2 py-1 font-mono text-sky-300">{it.propCode}</td>
                            <td className="px-2 py-1 text-center">
                              <button
                                type="button"
                                onClick={() => setDeviceItems((prev) => reindex(prev.filter((_, i) => i !== idx)))}
                                className="text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
                  <label className="flex items-center gap-2 text-[11px] font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={deviceTransformEnabled}
                      onChange={(e) => setDeviceTransformEnabled(e.target.checked)}
                      className="accent-sky-500"
                    />
                    启用数据转换函数
                  </label>
                  {deviceTransformEnabled ? (
                    <textarea
                      rows={3}
                      value={deviceTransformFunc}
                      onChange={(e) => setDeviceTransformFunc(e.target.value)}
                      className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-[11px] text-black outline-none placeholder:text-slate-400 focus:border-sky-500"
                    />
                  ) : null}
                </div>
              </>
            ) : activeTab === 'code' ? (
              <div className="flex flex-1 flex-col space-y-2">
                <div className="font-mono text-[11px] text-slate-400">function(data, view) {'{'}</div>
                <textarea
                  value={codeScript}
                  onChange={(e) => setCodeScript(e.target.value)}
                  className="min-h-[360px] flex-1 rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-sky-200 outline-none focus:border-sky-500"
                  placeholder="// 编写数据脚本并返回绑定值"
                />
                <div className="font-mono text-[11px] text-slate-400">{'}'}</div>
              </div>
            ) : (
              <div className="max-w-md space-y-3 pt-2">
                <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                  <span className="text-right text-[11px] text-slate-400">国际化文本</span>
                  <select
                    value={i18nKey}
                    onChange={(e) => setI18nKey(e.target.value)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="">请选择国际化词条…</option>
                    {DEFAULT_I18N_ENTRIES.map((e) => (
                      <option key={e.key} value={e.key}>
                        {e.value} ({e.key})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                  <span className="text-right text-[11px] text-slate-400">默认值</span>
                  <input
                    value={i18nDefaultValue}
                    onChange={(e) => setI18nDefaultValue(e.target.value)}
                    placeholder="未命中时使用的默认文本"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                  <span className="text-right text-[11px] text-slate-400">Key</span>
                  <input
                    value={i18nKey}
                    readOnly
                    className="rounded border border-slate-800 bg-slate-950/60 px-2 py-1.5 font-mono text-xs text-slate-400"
                  />
                </div>
                <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                  <span className="text-right text-[11px] text-slate-400">文本值</span>
                  <input
                    value={i18nSelectedEntry?.value ?? ''}
                    readOnly
                    className="rounded border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-400"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-4 py-2.5">
          <button
            type="button"
            onClick={() => onConfirm(null)}
            className="rounded border border-rose-500/40 bg-rose-950/30 px-3 py-1 text-[11px] text-rose-300 hover:bg-rose-900/40"
          >
            清空绑定
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-700 bg-slate-900 px-3.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded bg-sky-600 px-4 py-1 text-xs font-medium text-white hover:bg-sky-500"
            >
              确定
            </button>
          </div>
        </div>
      </div>

      {/* 数组型数据集过滤条件弹窗（1:1 对标 CDP datasetFilterFunc） */}
      {filterModalIdx !== null && datasetItems[filterModalIdx] ? (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-[520px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
              <div className="flex items-center gap-1.5 font-medium text-slate-100">
                <Filter className="size-3.5 text-sky-400" />
                <span>过滤条件 · {datasetItems[filterModalIdx]!.datasetName}</span>
              </div>
              <button
                type="button"
                onClick={() => setFilterModalIdx(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-[11px] text-slate-400">判断方式</span>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-200">
                  <input
                    type="radio"
                    checked={filterJudgeType === 0}
                    onChange={() => setFilterJudgeType(0)}
                    className="accent-sky-500"
                  />
                  满足所有条件 (AND)
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-200">
                  <input
                    type="radio"
                    checked={filterJudgeType === 1}
                    onChange={() => setFilterJudgeType(1)}
                    className="accent-sky-500"
                  />
                  满足任一条件 (OR)
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">条件列表</span>
                  <button
                    type="button"
                    onClick={() => {
                      const targetDs = datasets.find((d) => d.id === datasetItems[filterModalIdx]!.datasetId)
                      setFilterRows((prev) => [
                        ...prev,
                        {
                          property: targetDs?.fields[0]?.fieldKey ?? '',
                          condition: 'equal',
                          valueType: 'string',
                          value: '',
                        },
                      ])
                    }}
                    className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-sky-400 hover:border-sky-500"
                  >
                    <Plus className="size-3" /> 添加条件
                  </button>
                </div>

                {filterRows.length === 0 ? (
                  <div className="rounded border border-dashed border-slate-800 py-4 text-center text-[11px] text-slate-500">
                    暂无过滤条件（将默认取第一行或全量数组）
                  </div>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {filterRows.map((row, rIdx) => {
                      const targetDs = datasets.find((d) => d.id === datasetItems[filterModalIdx]!.datasetId)
                      const fields = targetDs?.fields ?? []
                      const matchedField = fields.find((f) => f.fieldKey === row.property)
                      const isNumeric = matchedField?.valueType === 'number'
                      return (
                        <div key={rIdx} className="grid grid-cols-[1fr_84px_76px_1fr_24px] items-center gap-1.5">
                          <select
                            value={row.property}
                            onChange={(e) =>
                              setFilterRows((prev) =>
                                prev.map((r, i) => (i === rIdx ? { ...r, property: e.target.value } : r)),
                              )
                            }
                            className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
                          >
                            {fields.map((f) => (
                              <option key={f.fieldKey} value={f.fieldKey}>
                                {f.fieldName} ({f.fieldKey})
                              </option>
                            ))}
                          </select>
                          <select
                            value={row.condition}
                            onChange={(e) =>
                              setFilterRows((prev) =>
                                prev.map((r, i) =>
                                  i === rIdx
                                    ? { ...r, condition: e.target.value as DatasetFilterCondition['condition'] }
                                    : r,
                                ),
                              )
                            }
                            className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
                          >
                            <option value="equal">等于</option>
                            <option value="noEqual">不等于</option>
                            {isNumeric ? <option value="lighter">小于</option> : null}
                            {isNumeric ? <option value="greater">大于</option> : null}
                          </select>
                          <select
                            value={row.valueType}
                            onChange={(e) =>
                              setFilterRows((prev) =>
                                prev.map((r, i) =>
                                  i === rIdx
                                    ? { ...r, valueType: e.target.value as DatasetFilterCondition['valueType'] }
                                    : r,
                                ),
                              )
                            }
                            className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
                          >
                            <option value="string">字符串</option>
                            <option value="number">数字</option>
                            <option value="boolean">布尔</option>
                          </select>
                          <input
                            value={row.value}
                            onChange={(e) =>
                              setFilterRows((prev) =>
                                prev.map((r, i) => (i === rIdx ? { ...r, value: e.target.value } : r)),
                              )
                            }
                            placeholder="过滤值"
                            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => setFilterRows((prev) => prev.filter((_, i) => i !== rIdx))}
                            className="rounded p-1 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setFilterModalIdx(null)}
                className="rounded border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const cleaned = filterRows.filter((r) => r.property.trim())
                  setDatasetItems((prev) =>
                    prev.map((it, i) =>
                      i === filterModalIdx
                        ? {
                            ...it,
                            judgeType: cleaned.length > 0 ? filterJudgeType : undefined,
                            filterProperty: cleaned.length > 0 ? cleaned : undefined,
                          }
                        : it,
                    ),
                  )
                  setFilterModalIdx(null)
                }}
                className="rounded bg-sky-600 px-3.5 py-1 text-xs font-medium text-white hover:bg-sky-500"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  )
}
