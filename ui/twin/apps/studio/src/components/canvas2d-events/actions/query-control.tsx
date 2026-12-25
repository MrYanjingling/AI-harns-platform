import { useStudioStore } from '@/store/studio-store'

import { getParamBool, getParamPairs, getParamStr, INPUT_CLS, KeyValueListEditor, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const queryControlAction: EventActionDefinition = {
  type: 'queryControl',
  label: '接口控制',
  group: '低代码与反馈',
  tooltip: '控制低代码接口请求或打开/关闭场景连接',
  hasBottomDbCheck: true,
  renderForm: ({ action, onUpdate, setParam }) => {
    const qType = getParamStr(action, 'type', 'query')
    const connections = useStudioStore.getState().document.connections ?? []
    const currentConnId = getParamStr(action, 'connectionId')
    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <RadioRow
            label="类型"
            value={qType}
            options={[
              { value: 'query', label: '接口' },
              { value: 'connection', label: '连接' },
            ]}
            onChange={(v) => setParam('type', v)}
          />
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>{qType === 'connection' ? '连接' : '接口'}</span>
            {qType === 'connection' && connections.length > 0 ? (
              <select
                value={currentConnId}
                onChange={(e) => setParam('connectionId', e.target.value)}
                className={INPUT_CLS}
              >
                <option value="">请选择场景连接</option>
                {connections.map((conn) => (
                  <option key={conn.id} value={conn.name || conn.id}>
                    {conn.name || conn.id}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={qType === 'connection' ? currentConnId : (action.url ?? '')}
                onChange={(e) =>
                  qType === 'connection'
                    ? setParam('connectionId', e.target.value)
                    : onUpdate({ url: e.target.value })
                }
                placeholder={qType === 'connection' ? '输入场景连接名称或标识' : '输入接口标识或 /api/v1/...'}
                className={INPUT_CLS}
              />
            )}
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <RadioRow
            label="动作"
            value={getParamStr(action, 'action', 'trigger')}
            options={
              qType === 'connection'
                ? [
                    { value: 'trigger', label: '打开连接' },
                    { value: 'stop', label: '关闭连接' },
                  ]
                : [
                    { value: 'trigger', label: '触发' },
                    { value: 'stop', label: '停止' },
                  ]
            }
            onChange={(v) => setParam('action', v)}
          />
          {qType !== 'connection' ? (
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'sync', false)}
                onChange={(e) => setParam('sync', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>同步</span>
            </label>
          ) : null}
        </div>

        {qType !== 'connection' ? (
          <KeyValueListEditor
            label="接口参数"
            pairs={getParamPairs(action, 'extraParams')}
            allowScript
            onChange={(pairs) => setParam('extraParams', pairs)}
          />
        ) : null}
      </div>
    )
  },
}
