import type { Canvas2DEventAction } from '@twin-studio/schema'
import { useEffect, useMemo, useState } from 'react'

import { listDatasets, type DatasetFieldSchema, type DatasetItem } from '@/api/dataset-api'
import { NumberInput } from '@/components/NumberInput'
import { useStudioStore } from '@/store/studio-store'

import {
  DbCheckFields,
  getParamBool,
  getParamNum,
  getParamPairs,
  getParamStr,
  InlineCodeEditor,
  INPUT_CLS,
  KeyValueListEditor,
  RadioRow,
} from '../controls'
import type { EventActionDefinition } from '../types'

let cachedGatewayDatasets: DatasetItem[] | null = null

function isFieldWritable(field: DatasetFieldSchema): boolean {
  if (field.writable === true) return true
  if (field.accessMode === 'rw' || field.accessMode === 'w') return true
  if (field.accessMode === 'r' || field.writable === false) return false
  // 兼容尚未重新同步读写属性的旧版网关数据集字段
  return true
}

function formatFieldBadge(field: DatasetFieldSchema): string {
  const dt = field.rawDataType || field.valueType || 'unknown'
  const modeLabel =
    field.accessMode === 'rw'
      ? '读写'
      : field.accessMode === 'w'
        ? '只写'
        : field.accessMode === 'r'
          ? '只读'
          : ''
  return modeLabel ? `${field.fieldName || field.fieldKey} (${dt} · ${modeLabel})` : `${field.fieldName || field.fieldKey} (${dt})`
}

function resolveEffectiveTransport(action: Canvas2DEventAction): string {
  const raw = getParamStr(action, 'transport', '')
  if (raw === 'harnsGateway' || raw === 'http' || raw === 'ws') return raw
  if (getParamStr(action, 'httpQueryId')) return 'http'
  if (getParamStr(action, 'equipUuid') || getParamStr(action, 'controlCode')) return 'ws'
  return 'harnsGateway'
}

function HarnsGatewayControlForm({
  action,
  setParam,
}: {
  action: Canvas2DEventAction
  setParam: (key: string, val: unknown) => void
}) {
  const [datasets, setDatasets] = useState<DatasetItem[]>(() => cachedGatewayDatasets ?? [])
  const [loading, setLoading] = useState(false)

  const doc = useStudioStore((s) => s.document)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listDatasets({ page: 1, pageSize: 200, type: 'harnsGateway', status: '1' })
      .then((res) => {
        if (cancelled) return
        const list = res?.list ?? []
        cachedGatewayDatasets = list
        setDatasets(list)
        useStudioStore.getState().registerKnownDatasets(list)
      })
      .catch(() => {
        // 离线或单测环境保留已有列表
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const sceneDatasetIds = useMemo(() => {
    const ids = new Set<string>()
    for (const conn of doc.connections ?? []) {
      if (conn.datasetId) ids.add(conn.datasetId)
    }
    for (const node of doc.nodes2d ?? []) {
      for (const b of node.bindings ?? []) {
        for (const it of b.datasetConfig?.items ?? []) {
          if (it.datasetId) ids.add(it.datasetId)
        }
      }
    }
    return ids
  }, [doc.connections, doc.nodes2d])

  const sortedDatasets = useMemo(() => {
    return [...datasets].sort((a, b) => {
      const aInScene = sceneDatasetIds.has(a.id) ? 0 : 1
      const bInScene = sceneDatasetIds.has(b.id) ? 0 : 1
      if (aInScene !== bInScene) return aInScene - bInScene
      return (a.name || a.id).localeCompare(b.name || b.id)
    })
  }, [datasets, sceneDatasetIds])

  const datasetId = getParamStr(action, 'datasetId') || getParamStr(action, 'dataset')
  const variableName = getParamStr(action, 'variableName') || getParamStr(action, 'controlParam')
  const controlType = getParamStr(action, 'controlType', '')
  const valueMode = getParamStr(action, 'valueMode', 'widget')

  const selectedDataset = useMemo(
    () => sortedDatasets.find((d) => d.id === datasetId || d.name === datasetId),
    [sortedDatasets, datasetId],
  )

  const allFields = selectedDataset?.fieldsSchema ?? []
  const writableFields = useMemo(() => allFields.filter(isFieldWritable), [allFields])
  const selectedField = useMemo(
    () => allFields.find((f) => f.fieldKey === variableName),
    [allFields, variableName],
  )

  const isBooleanField =
    selectedField?.valueType === 'boolean' ||
    selectedField?.rawDataType?.toLowerCase().includes('bool') ||
    selectedField?.rawDataType?.toLowerCase() === 'bit'

  const effectiveValueType = getParamStr(
    action,
    'valueType',
    isBooleanField ? 'boolean' : selectedField?.valueType === 'number' ? 'number' : 'boolean',
  )

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px] text-slate-400">
          <span>采集通道（数据集）</span>
          {sortedDatasets.length > 0 ? (
            <select
              value={selectedDataset?.id ?? datasetId}
              onChange={(e) => {
                const nextId = e.target.value
                setParam('datasetId', nextId)
                const nextDs = sortedDatasets.find((d) => d.id === nextId)
                const nextWritable = (nextDs?.fieldsSchema ?? []).filter(isFieldWritable)
                if (nextWritable.length > 0 && !nextWritable.some((f) => f.fieldKey === variableName)) {
                  const first = nextWritable[0]!
                  setParam('variableName', first.fieldKey)
                  const nextBool =
                    first.valueType === 'boolean' ||
                    first.rawDataType?.toLowerCase().includes('bool') ||
                    first.rawDataType?.toLowerCase() === 'bit'
                  setParam('valueType', nextBool ? 'boolean' : first.valueType === 'number' ? 'number' : 'string')
                }
              }}
              className={INPUT_CLS}
            >
              <option value="">{loading ? '加载通道中…' : '请选择网关采集通道'}</option>
              {sortedDatasets.map((ds) => {
                const inScene = sceneDatasetIds.has(ds.id)
                const driver = ds.description ? ` (${ds.description})` : ''
                return (
                  <option key={ds.id} value={ds.id}>
                    {inScene ? '★ ' : ''}
                    {ds.name || ds.id}
                    {driver}
                  </option>
                )
              })}
            </select>
          ) : (
            <input
              value={datasetId}
              onChange={(e) => setParam('datasetId', e.target.value)}
              placeholder={loading ? '加载通道中…' : '输入网关通道数据集 ID 或连接名'}
              className={INPUT_CLS}
            />
          )}
        </label>

        <label className="space-y-1 text-[11px] text-slate-400">
          <span>控制点位</span>
          {selectedDataset && writableFields.length > 0 ? (
            <select
              value={variableName}
              onChange={(e) => {
                const nextKey = e.target.value
                setParam('variableName', nextKey)
                const f = writableFields.find((it) => it.fieldKey === nextKey)
                if (f) {
                  const nextBool =
                    f.valueType === 'boolean' ||
                    f.rawDataType?.toLowerCase().includes('bool') ||
                    f.rawDataType?.toLowerCase() === 'bit'
                  setParam('valueType', nextBool ? 'boolean' : f.valueType === 'number' ? 'number' : 'string')
                }
              }}
              className={INPUT_CLS}
            >
              <option value="">请选择可写点位</option>
              {writableFields.map((f) => (
                <option key={f.fieldKey} value={f.fieldKey}>
                  {formatFieldBadge(f)}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={variableName}
              onChange={(e) => setParam('variableName', e.target.value)}
              placeholder="输入网关可写变量名 (如 a)"
              className={INPUT_CLS}
            />
          )}
        </label>
      </div>

      {selectedDataset && allFields.length > 0 && writableFields.length === 0 ? (
        <div className="rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
          当前采集通道共有 {allFields.length} 个变量，但均为只读变量。请先在网关将目标点位设为「读写」或「只写」后同步数据源。
        </div>
      ) : null}

      <RadioRow
        label="下发类型"
        value={controlType}
        options={[
          { value: '', label: '单次下发' },
          { value: '10', label: '1→0 脉冲复归' },
          { value: '01', label: '0→1 脉冲复归' },
          { value: 'custom', label: '自定义序列' },
        ]}
        onChange={(v) => setParam('controlType', v)}
      />

      {!controlType ? (
        <>
          <RadioRow
            label="下发值来源"
            value={valueMode}
            options={[
              { value: 'widget', label: '跟随当前组件值' },
              { value: 'fixed', label: '固定值' },
              { value: 'script', label: '参数处理函数' },
            ]}
            onChange={(v) => setParam('valueMode', v)}
          />

          {valueMode === 'fixed' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>固定下发值</span>
                {effectiveValueType === 'boolean' ? (
                  <select
                    value={getParamStr(action, 'controlValue', 'true')}
                    onChange={(e) => setParam('controlValue', e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="true">true (开启 / 1)</option>
                    <option value="false">false (关闭 / 0)</option>
                  </select>
                ) : (
                  <input
                    value={getParamStr(action, 'controlValue')}
                    onChange={(e) => setParam('controlValue', e.target.value)}
                    placeholder="输入固定下发值"
                    className={INPUT_CLS}
                  />
                )}
              </label>
              <RadioRow
                label="值类型"
                value={effectiveValueType}
                options={[
                  { value: 'boolean', label: '布尔' },
                  { value: 'number', label: '数字' },
                  { value: 'string', label: '字符串' },
                ]}
                onChange={(v) => setParam('valueType', v)}
              />
            </div>
          ) : null}

          {valueMode === 'script' ? (
            <InlineCodeEditor
              value={getParamStr(
                action,
                'paramsFilterAction',
                '// 入参: rt, view, data, event, value\n// 返回单值写入当前点位，或返回 { 点位A: 值A, 点位B: 值B } 同通道批量写入\nreturn value;',
              )}
              onChange={(v) => setParam('paramsFilterAction', v)}
              headerLabel="参数处理函数 (paramsFilterAction)"
              placeholder="return value;"
              rows={5}
            />
          ) : null}
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>触发间隔 (ms)</span>
            <NumberInput
              min={50}
              step={100}
              value={getParamNum(action, 'interval', 1000)}
              onChange={(e) => setParam('interval', Math.max(50, Number(e.target.value) || 1000))}
              className={INPUT_CLS}
            />
          </label>
          <RadioRow
            label="值类型"
            value={effectiveValueType}
            options={[
              { value: 'boolean', label: '布尔' },
              { value: 'number', label: '数字' },
              { value: 'string', label: '字符串' },
            ]}
            onChange={(v) => setParam('valueType', v)}
          />
        </div>
      )}

      {controlType === 'custom' ? (
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>自定义下发值序列（逗号分隔）</span>
          <input
            value={getParamStr(action, 'values')}
            onChange={(e) => setParam('values', e.target.value)}
            placeholder="例如：1, 0"
            className={INPUT_CLS}
          />
        </label>
      ) : null}
    </div>
  )
}

export const issuingControlAction: EventActionDefinition = {
  type: 'issuingControl',
  label: '下发控制',
  group: '视图与控制',
  tooltip: '向物理设备或采集网关发送控制指令',
  hasBottomDbCheck: false,
  renderForm: ({ action, onUpdate, setParam }) => {
    const transport = resolveEffectiveTransport(action)
    const controlType = getParamStr(action, 'controlType', '')
    const controlParam = getParamStr(action, 'controlParam')
    const valueType = getParamStr(action, 'valueType', 'boolean')
    return (
      <div className="space-y-2.5">
        <RadioRow
          label="发送方式"
          value={transport}
          options={[
            { value: 'harnsGateway', label: 'Harns Gateway' },
            { value: 'http', label: 'HTTP' },
            { value: 'ws', label: '其他连接 (WS)' },
          ]}
          onChange={(v) => setParam('transport', v)}
        />

        {transport === 'harnsGateway' ? (
          <HarnsGatewayControlForm action={action} setParam={setParam} />
        ) : transport === 'http' ? (
          <div className="space-y-2.5">
            <label className="block space-y-1 text-[11px] text-slate-400">
              <span>接口</span>
              <input
                value={getParamStr(action, 'httpQueryId')}
                onChange={(e) => setParam('httpQueryId', e.target.value)}
                placeholder="输入低代码接口标识或路径"
                className={INPUT_CLS}
              />
            </label>
            <KeyValueListEditor
              label="接口下发参数"
              pairs={getParamPairs(action, 'httpParams')}
              allowScript
              onChange={(pairs) => setParam('httpParams', pairs)}
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>连接 / 数据集</span>
                <input
                  value={getParamStr(action, 'dataset')}
                  onChange={(e) => setParam('dataset', e.target.value)}
                  placeholder="默认 WebSocket 连接"
                  className={INPUT_CLS}
                />
              </label>
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>设备选择</span>
                <input
                  value={getParamStr(action, 'equipUuid')}
                  onChange={(e) => setParam('equipUuid', e.target.value)}
                  placeholder="设备标识"
                  className={INPUT_CLS}
                />
              </label>
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>控制码</span>
                <input
                  value={getParamStr(action, 'controlCode')}
                  onChange={(e) => setParam('controlCode', e.target.value)}
                  placeholder="controlCode / point@id"
                  className={INPUT_CLS}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <RadioRow
                label="下发类型"
                value={controlType}
                options={[
                  { value: '', label: '单次下发' },
                  { value: '01', label: '01复归' },
                  { value: '10', label: '10复归' },
                  { value: 'custom', label: '自定义' },
                ]}
                onChange={(v) => setParam('controlType', v)}
              />
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>参数</span>
                <input
                  value={controlParam}
                  onChange={(e) => setParam('controlParam', e.target.value)}
                  placeholder="可选控制参数名"
                  className={INPUT_CLS}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {controlType ? (
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>触发间隔 (ms)</span>
                  <NumberInput
                    min={0}
                    step={100}
                    value={getParamNum(action, 'interval', 1000)}
                    onChange={(e) => setParam('interval', Math.max(0, Number(e.target.value) || 0))}
                    className={INPUT_CLS}
                  />
                </label>
              ) : (
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>下发值</span>
                  <input
                    value={getParamStr(action, 'controlValue')}
                    onChange={(e) => setParam('controlValue', e.target.value)}
                    placeholder="输入单次下发值"
                    className={INPUT_CLS}
                  />
                </label>
              )}

              <RadioRow
                label="值类型"
                value={valueType}
                options={[
                  { value: 'boolean', label: '布尔' },
                  { value: 'number', label: '数字' },
                  { value: 'string', label: '字符串' },
                  { value: 'custom', label: '自定义' },
                ]}
                onChange={(v) => setParam('valueType', v)}
              />
            </div>

            {controlType === 'custom' ? (
              <label className="block space-y-1 text-[11px] text-slate-400">
                <span>自定义下发值序列（逗号分隔）</span>
                <input
                  value={getParamStr(action, 'values')}
                  onChange={(e) => setParam('values', e.target.value)}
                  placeholder="例如：1, 0"
                  className={INPUT_CLS}
                />
              </label>
            ) : null}

            {!controlType && (!controlParam || valueType === 'custom') ? (
              <InlineCodeEditor
                value={getParamStr(action, 'paramsFilterAction', 'return controlParams;')}
                onChange={(v) => setParam('paramsFilterAction', v)}
                headerLabel="参数处理函数 (paramsFilterAction)"
                placeholder="return controlParams;"
                rows={5}
              />
            ) : null}
          </div>
        )}

        <DbCheckFields
          action={action}
          onUpdate={onUpdate}
          extraRight={
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'sync', false)}
                onChange={(e) => setParam('sync', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>同步</span>
            </label>
          }
        />
      </div>
    )
  },
}
