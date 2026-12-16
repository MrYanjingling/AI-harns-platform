import { getParamBool, getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const businessControlAction: EventActionDefinition = {
  type: 'businessControl',
  label: '业务图层',
  group: '视图与控制',
  tooltip: '控制业务数据图层',
  hasBottomDbCheck: true,
  defaultVisibleAction: 'toggle',
  renderForm: ({ action, setParam }) => {
    const propName = getParamStr(action, 'propertyName', 'visible')
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>选择业务图层（多个用逗号分隔）</span>
          <input
            value={getParamStr(action, 'businessTargets')}
            onChange={(e) => setParam('businessTargets', e.target.value)}
            placeholder="输入业务图层 ID 或名称"
            className={INPUT_CLS}
          />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <RadioRow
            label="属性选择"
            value={propName}
            options={[
              { value: 'visible', label: '可见' },
              { value: 'uuid', label: 'URL' },
            ]}
            onChange={(v) => setParam('propertyName', v)}
          />
          {propName === 'uuid' ? (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>业务图层 URL / 场景</span>
              <input
                value={getParamStr(action, 'businessUuid')}
                onChange={(e) => setParam('businessUuid', e.target.value)}
                placeholder="输入业务图层地址或标识"
                className={INPUT_CLS}
              />
            </label>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'propertyValue', true)}
                onChange={(e) => setParam('propertyValue', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>属性值（显示）</span>
            </label>
          )}
        </div>
      </div>
    )
  },
}
