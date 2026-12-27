import { getParamBool, getParamStr, INPUT_CLS, RadioRow, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const switchPageDeviceAction: EventActionDefinition = {
  type: 'switchPageDevice',
  label: '切换设备',
  group: '页面与设备',
  tooltip: '切换当前页面展示设备数据（当前暂不可选）',
  disabled: true,
  hasBottomDbCheck: true,
  renderForm: ({ action, setParam }) => {
    const dataFrom = getParamStr(action, 'dataFrom', '')
    const isScript = getParamBool(action, 'contentOriginScript', false)
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>当前设备</span>
          <input
            value={getParamStr(action, 'originDevice')}
            onChange={(e) => setParam('originDevice', e.target.value)}
            placeholder="选择或输入当前页面设备标识"
            className={INPUT_CLS}
          />
        </label>
        <RadioRow
          label="来源"
          value={dataFrom}
          options={[
            { value: '', label: '自定义' },
            { value: 'event', label: '来自事件' },
          ]}
          onChange={(v) => setParam('dataFrom', v)}
        />
        {dataFrom === 'event' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>属性</span>
              <input
                value={getParamStr(action, 'paramsProperty')}
                onChange={(e) => setParam('paramsProperty', e.target.value)}
                placeholder="例如：deviceId"
                className={INPUT_CLS}
              />
            </label>
            <RadioRow
              label="属性分类"
              value={getParamStr(action, 'paramsType', 'property')}
              options={[
                { value: 'property', label: 'property' },
                { value: 'style', label: 'style' },
                { value: 'attr', label: 'attr' },
              ]}
              onChange={(v) => setParam('paramsType', v)}
            />
          </div>
        ) : (
          <ScriptableInput
            label="目标设备"
            value={getParamStr(action, 'device')}
            isScript={isScript}
            placeholder="输入目标设备编码"
            onValueChange={(v) => setParam('device', v)}
            onToggleScript={(v) => setParam('contentOriginScript', v)}
          />
        )}
      </div>
    )
  },
}
