import { getParamStr, INPUT_CLS } from '../controls'
import type { EventActionDefinition } from '../types'

export const validateFormAction: EventActionDefinition = {
  type: 'validateForm',
  label: '表单验证',
  group: '低代码与反馈',
  tooltip: '触发表单校验',
  hasBottomDbCheck: true,
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => (
    <div className="space-y-2.5">
      <label className="block space-y-1 text-[11px] text-slate-400">
        <span>表单节点</span>
        <select
          value={action.targetNodeId ?? ''}
          onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
          className={INPUT_CLS}
        >
          <option value="">请选择表单容器节点</option>
          {nodes2d.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
      {action.targetNodeId ? (
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>验证成功（触发接口）</span>
          <input
            value={getParamStr(action, 'formValidateSuccess')}
            onChange={(e) => setParam('formValidateSuccess', e.target.value)}
            placeholder="输入验证通过后调用的低代码接口标识"
            className={INPUT_CLS}
          />
        </label>
      ) : null}
    </div>
  ),
}
