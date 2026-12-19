import { NumberInput } from '@/components/NumberInput'
import { getParamBool, getParamNum, getParamStr, INPUT_CLS, RadioRow, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const showMessageAction: EventActionDefinition = {
  type: 'showMessage',
  label: '显示消息',
  group: '低代码与反馈',
  tooltip: '弹出提示消息',
  hasBottomDbCheck: true,
  renderForm: ({ action, onUpdate, setParam }) => {
    const closeKind = getParamStr(action, 'closeKind', 'auto')
    return (
      <div className="space-y-2.5">
        <ScriptableInput
          label="内容"
          value={action.message ?? ''}
          isScript={getParamBool(action, 'contentOriginScript', false)}
          placeholder="输入弹出提示消息内容…"
          onValueChange={(v) => onUpdate({ message: v })}
          onToggleScript={(v) => setParam('contentOriginScript', v)}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>标题</span>
            <input
              value={getParamStr(action, 'title')}
              onChange={(e) => setParam('title', e.target.value)}
              placeholder="例如：系统提示"
              className={INPUT_CLS}
            />
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>图标</span>
            <select
              value={getParamStr(action, 'icon', '')}
              onChange={(e) => setParam('icon', e.target.value)}
              className={INPUT_CLS}
            >
              <option value="">无</option>
              <option value="success">成功</option>
              <option value="info">信息</option>
              <option value="warn">警告</option>
              <option value="error">错误</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <RadioRow
            label="关闭方式"
            value={closeKind}
            options={[
              { value: 'auto', label: '自动' },
              { value: 'no', label: '不关闭' },
              { value: 'delay', label: '延时' },
            ]}
            onChange={(v) => setParam('closeKind', v)}
          />
          {closeKind === 'delay' ? (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>延时 (ms)</span>
              <NumberInput
                min={100}
                step={100}
                value={getParamNum(action, 'delay', 3000)}
                onChange={(e) => setParam('delay', Math.max(100, Number(e.target.value) || 3000))}
                className={INPUT_CLS}
              />
            </label>
          ) : null}
        </div>
      </div>
    )
  },
}
