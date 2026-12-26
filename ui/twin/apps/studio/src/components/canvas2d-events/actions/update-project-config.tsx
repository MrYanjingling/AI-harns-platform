import { getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const updateProjectConfigAction: EventActionDefinition = {
  type: 'updateProjectConfig',
  label: '项目配置',
  group: '页面与设备',
  tooltip: '修改项目全局参数（当前暂不可选）',
  disabled: true,
  hasBottomDbCheck: true,
  renderForm: ({ action, onUpdate, setParam }) => {
    const cfgType = getParamStr(action, 'actionType', 'theme')
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <RadioRow
          label="动作"
          value={cfgType}
          options={[
            { value: 'theme', label: '主题' },
            { value: 'i18n', label: '国际化' },
          ]}
          onChange={(v) => {
            onUpdate({
              params: { ...(action.params ?? {}), actionType: v, configValue: '' },
            })
          }}
        />
        <label className="space-y-1 text-[11px] text-slate-400">
          <span>配置选择</span>
          <input
            value={getParamStr(action, 'configValue')}
            onChange={(e) => setParam('configValue', e.target.value)}
            placeholder={cfgType === 'theme' ? '例如：深蓝 / 浅蓝' : '例如：zh-CN / en-US'}
            className={INPUT_CLS}
          />
        </label>
      </div>
    )
  },
}
