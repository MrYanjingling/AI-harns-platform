import { DbCheckFields, getParamBool, getParamStr, INPUT_CLS, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const variableControlAction: EventActionDefinition = {
  type: 'variableControl',
  label: '变量控制',
  group: '低代码与反馈',
  tooltip: '控制低代码变量',
  hasBottomDbCheck: false,
  renderForm: ({ action, onUpdate, setParam }) => (
    <div className="space-y-2.5">
      <label className="block space-y-1 text-[11px] text-slate-400">
        <span>条件（单行表达式，可选）</span>
        <input
          value={getParamStr(action, 'condition')}
          onChange={(e) => setParam('condition', e.target.value)}
          placeholder="例如：{{ data.a('status') === 1 }}"
          className={`${INPUT_CLS} font-mono text-emerald-200`}
        />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1 text-[11px] text-slate-400">
          <span>变量</span>
          <input
            value={action.propertyKey ?? ''}
            onChange={(e) => onUpdate({ propertyKey: e.target.value })}
            placeholder="输入低代码变量名"
            className={INPUT_CLS}
          />
        </label>
        <ScriptableInput
          label="赋值为"
          value={action.propertyValue ?? ''}
          isScript={getParamBool(action, 'valueScript', false)}
          placeholder="输入变量新值"
          onValueChange={(v) => onUpdate({ propertyValue: v })}
          onToggleScript={(v) => setParam('valueScript', v)}
        />
      </div>
      <DbCheckFields action={action} onUpdate={onUpdate} />
    </div>
  ),
}
