import { getParamBool, getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const showPanel2dAction: EventActionDefinition = {
  type: 'showPanel2d',
  label: '面板控制',
  group: '低代码与反馈',
  tooltip: '显示或隐藏信息面板',
  hasBottomDbCheck: true,
  renderForm: ({ action, panelAssets, onUpdate, setParam }) => {
    const actionType = getParamStr(action, 'actionType', 'show')
    const dataSource = getParamStr(action, 'dataSource', 'node')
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

        {actionType === 'show' ? (
          <>
            <label className="block space-y-1 text-[11px] text-slate-400">
              <span>面板选择</span>
              <div className="flex gap-1.5">
                <input
                  value={getParamStr(action, 'panel')}
                  onChange={(e) => setParam('panel', e.target.value)}
                  placeholder="输入面板路径或从右侧面板库选择"
                  className={INPUT_CLS}
                />
                {panelAssets.length > 0 ? (
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setParam('panel', e.target.value)
                    }}
                    className="w-28 shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-300 outline-none focus:border-sky-500"
                  >
                    <option value="">面板库</option>
                    {panelAssets.map((p) => (
                      <option key={p.id} value={`panel:${p.id}`}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </label>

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
                  <span>接口</span>
                  <input
                    value={getParamStr(action, 'queryId')}
                    onChange={(e) => setParam('queryId', e.target.value)}
                    placeholder="输入低代码接口标识"
                    className={INPUT_CLS}
                  />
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
  },
}
