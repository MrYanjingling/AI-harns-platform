import { NumberInput } from '@/components/NumberInput'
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

export const issuingControlAction: EventActionDefinition = {
  type: 'issuingControl',
  label: '下发控制',
  group: '视图与控制',
  tooltip: '向物理设备发送控制指令',
  hasBottomDbCheck: false,
  renderForm: ({ action, onUpdate, setParam }) => {
    const transport = getParamStr(action, 'transport', 'ws')
    const controlType = getParamStr(action, 'controlType', '')
    const controlParam = getParamStr(action, 'controlParam')
    const valueType = getParamStr(action, 'valueType', 'boolean')
    return (
      <div className="space-y-2.5">
        <RadioRow
          label="发送方式"
          value={transport}
          options={[
            { value: 'ws', label: 'WebSocket' },
            { value: 'http', label: 'HTTP' },
          ]}
          onChange={(v) => setParam('transport', v)}
        />

        {transport === 'http' ? (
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
