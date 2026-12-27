import { getParamPairs, getParamStr, INPUT_CLS, KeyValueListEditor, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const actionControlAction: EventActionDefinition = {
  type: 'actionControl',
  label: '动作控制',
  group: '视图与控制',
  tooltip: '触发设备的预设动作（当前暂不可选）',
  disabled: true,
  hasBottomDbCheck: true,
  renderForm: ({ action, setParam }) => {
    const actionControlType = getParamStr(action, 'actionControlType', 'device')
    return (
      <div className="space-y-2.5">
        <RadioRow
          label="动作类型"
          value={actionControlType}
          options={[
            { value: 'device', label: '设备动作' },
            { value: 'rule', label: '通用规则' },
          ]}
          onChange={(v) => setParam('actionControlType', v)}
        />
        {actionControlType === 'rule' ? (
          <div className="space-y-2.5">
            <label className="block space-y-1 text-[11px] text-slate-400">
              <span>规则选择</span>
              <input
                value={getParamStr(action, 'flowChainUuid')}
                onChange={(e) => setParam('flowChainUuid', e.target.value)}
                placeholder="选择或输入规则链标识"
                className={INPUT_CLS}
              />
            </label>
            <KeyValueListEditor
              label="参数映射"
              pairs={getParamPairs(action, 'paramMap')}
              keyPlaceholder="规则参数"
              valuePlaceholder="设备点位 / 绑定值"
              onChange={(pairs) => setParam('paramMap', pairs)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>设备选择</span>
              <input
                value={getParamStr(action, 'deviceUuid')}
                onChange={(e) => setParam('deviceUuid', e.target.value)}
                placeholder="输入设备标识"
                className={INPUT_CLS}
              />
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>动作选择</span>
              <input
                value={getParamStr(action, 'actionCode')}
                onChange={(e) => setParam('actionCode', e.target.value)}
                placeholder="输入动作编码"
                className={INPUT_CLS}
              />
            </label>
          </div>
        )}
      </div>
    )
  },
}
