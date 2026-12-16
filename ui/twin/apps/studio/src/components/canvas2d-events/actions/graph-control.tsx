import { INPUT_CLS } from '../controls'
import type { EventActionDefinition } from '../types'

export const graphControlAction: EventActionDefinition = {
  type: 'graphControl',
  label: '视图控制',
  group: '视图与控制',
  tooltip: '切换嵌入视图展示的场景',
  hasBottomDbCheck: true,
  renderForm: ({ action, nodes2d, sceneOptions, onUpdate }) => (
    <div className="grid grid-cols-2 gap-2.5">
      <label className="space-y-1 text-[11px] text-slate-400">
        <span>选择节点（嵌入视图）</span>
        <select
          value={action.targetNodeId ?? ''}
          onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
          className={INPUT_CLS}
        >
          <option value="">请选择嵌入视图节点</option>
          {nodes2d.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-[11px] text-slate-400">
        <span>选择场景</span>
        <select
          value={action.targetSceneId ?? ''}
          onChange={(e) => onUpdate({ targetSceneId: e.target.value })}
          className={INPUT_CLS}
        >
          <option value="">请选择目标场景</option>
          {sceneOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  ),
}
