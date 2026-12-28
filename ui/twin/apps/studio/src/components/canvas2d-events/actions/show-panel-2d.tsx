import { useEffect, useState } from 'react'

import { listDatasets, type DatasetItem } from '@/api/dataset-api'

import { getParamBool, getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

function ShowPanel2dForm({
  action,
  nodes2d,
  panelAssets,
  onUpdate,
  setParam,
}: Parameters<EventActionDefinition['renderForm']>[0]) {
  const [datasets, setDatasets] = useState<DatasetItem[]>([])
  const [loading, setLoading] = useState(false)
  const actionType = getParamStr(action, 'actionType', 'show')
  const dataSource = getParamStr(action, 'dataSource', 'node')
  const panelVal = getParamStr(action, 'panel')
  const queryId = getParamStr(action, 'queryId')

  useEffect(() => {
    if (actionType !== 'show' || dataSource !== 'query') return
    let cancelled = false
    setDatasets([])
    setLoading(true)
    void listDatasets({ status: '1' })
      .then((res) => {
        if (cancelled) return
        setDatasets(res?.list ?? [])
      })
      .catch(() => {
        if (!cancelled) setDatasets([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [actionType, dataSource])

  const knownPanelOptionValues = new Set<string>([
    ...panelAssets.map((p) => `panel:${p.id}`),
    ...nodes2d.map((n) => n.id),
  ])

  const isDatasetSelected = datasets.some((d) => d.id === queryId)
  const queryListId = `panel-query-list-${action.id}`

  return (
    <div className="space-y-2.5">
      <RadioRow
        label="操作类型"
        value={actionType}
        options={[
          { value: 'show', label: '显示' },
          { value: 'hide', label: '隐藏' },
        ]}
        onChange={(v) => {
          setParam('actionType', v)
          onUpdate({ visibleAction: v === 'show' ? 'show' : 'hide' })
        }}
      />

      <label className="block space-y-1 text-[11px] text-slate-400">
        <span>{actionType === 'hide' ? '目标面板（留空隐藏全部悬浮面板）' : '面板选择'}</span>
        <select
          value={panelVal}
          onChange={(e) => setParam('panel', e.target.value)}
          className={INPUT_CLS}
        >
          <option value="">
            {actionType === 'hide' ? '全部已打开的悬浮面板' : '请选择面板资产或画布节点'}
          </option>
          {panelVal && !knownPanelOptionValues.has(panelVal) ? (
            <option value={panelVal}>{panelVal}</option>
          ) : null}
          {panelAssets.length > 0 ? (
            <optgroup label="面板库资产">
              {panelAssets.map((p) => (
                <option key={p.id} value={`panel:${p.id}`}>
                  📋 {p.name}
                </option>
              ))}
            </optgroup>
          ) : null}
          {nodes2d.length > 0 ? (
            <optgroup label="当前画布节点">
              {nodes2d.map((n) => (
                <option key={n.id} value={n.id}>
                  🧩 {n.name}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </label>

      {actionType === 'show' ? (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <RadioRow
              label="数据来源"
              value={dataSource}
              options={[
                { value: 'node', label: '节点' },
                { value: 'query', label: '数据' },
              ]}
              onChange={(v) => setParam('dataSource', v)}
            />
            {dataSource === 'query' ? (
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>数据集 / 接口</span>
                {loading ? (
                  <select disabled className={INPUT_CLS}>
                    <option value="">加载数据集中…</option>
                  </select>
                ) : datasets.length > 0 ? (
                  <div className="flex gap-1.5">
                    <select
                      value={isDatasetSelected ? queryId : '__custom__'}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '__custom__') {
                          if (isDatasetSelected) setParam('queryId', '')
                        } else {
                          setParam('queryId', val)
                        }
                      }}
                      className={INPUT_CLS}
                    >
                      <option value="__custom__">自定义接口 URL / 标识</option>
                      {datasets.map((ds) => (
                        <option key={ds.id} value={ds.id}>
                          {ds.name || ds.id}
                        </option>
                      ))}
                    </select>
                    {!isDatasetSelected ? (
                      <input
                        list={queryListId}
                        value={queryId}
                        onChange={(e) => setParam('queryId', e.target.value)}
                        placeholder="/api/v1/..."
                        className={INPUT_CLS}
                      />
                    ) : null}
                    <datalist id={queryListId}>
                      {datasets.map((ds) => (
                        <option key={ds.id} value={ds.id}>
                          {ds.name}
                        </option>
                      ))}
                    </datalist>
                  </div>
                ) : (
                  <input
                    value={queryId}
                    onChange={(e) => setParam('queryId', e.target.value)}
                    placeholder="输入数据集 ID 或 /api/v1/..."
                    className={INPUT_CLS}
                  />
                )}
              </label>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>环绕位置</span>
              <select
                value={getParamStr(action, 'location', 'right')}
                onChange={(e) => setParam('location', e.target.value)}
                className={INPUT_CLS}
              >
                <option value="top">上</option>
                <option value="bottom">下</option>
                <option value="left">左</option>
                <option value="right">右</option>
                <option value="follow-cursor">跟随鼠标</option>
              </select>
            </label>
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'autoClose', false)}
                onChange={(e) => setParam('autoClose', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>自动关闭</span>
            </label>
          </div>
        </>
      ) : null}
    </div>
  )
}

export const showPanel2dAction: EventActionDefinition = {
  type: 'showPanel2d',
  label: '面板控制',
  group: '低代码与反馈',
  tooltip: '在组件周围或跟随鼠标显示/隐藏悬浮信息面板',
  hasBottomDbCheck: true,
  renderForm: (props) => <ShowPanel2dForm {...props} />,
}
