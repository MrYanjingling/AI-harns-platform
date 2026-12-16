import { getParamBool, getParamStr, RadioRow, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const updateDevicePointAction: EventActionDefinition = {
  type: 'updateDevicePoint',
  label: '设备点位',
  group: '页面与设备',
  tooltip: '更新设备当前点位属性',
  hasBottomDbCheck: true,
  renderForm: ({ action, setParam }) => {
    const dataFrom = getParamStr(action, 'dataFrom', '')
    const isScript = getParamBool(action, 'contentOriginScript', false)
    return (
      <div className="space-y-2.5">
        <RadioRow
          label="来源"
          value={dataFrom}
          options={[
            { value: '', label: '自定义' },
            { value: 'event', label: '来自事件' },
          ]}
          onChange={(v) => setParam('dataFrom', v)}
        />
        {dataFrom !== 'event' ? (
          <ScriptableInput
            label="参数"
            value={getParamStr(action, 'params')}
            isScript={isScript}
            placeholder="输入点位更新参数（JSON 或表达式）"
            onValueChange={(v) => setParam('params', v)}
            onToggleScript={(v) => setParam('contentOriginScript', v)}
          />
        ) : null}
      </div>
    )
  },
}
