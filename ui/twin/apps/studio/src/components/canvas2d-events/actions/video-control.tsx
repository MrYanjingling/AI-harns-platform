import { getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const videoControlAction: EventActionDefinition = {
  type: 'videoControl',
  label: '视频控制',
  group: '视图与控制',
  tooltip: '播放、暂停或停止视频',
  hasBottomDbCheck: true,
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => (
    <div className="grid grid-cols-2 gap-2.5">
      <label className="space-y-1 text-[11px] text-slate-400">
        <span>选择节点（视频 / 视频墙）</span>
        <select
          value={action.targetNodeId ?? ''}
          onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
          className={INPUT_CLS}
        >
          <option value="">请选择视频节点</option>
          {nodes2d.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
      <RadioRow
        label="操作"
        value={getParamStr(action, 'videoStatus', 'play')}
        options={[
          { value: 'play', label: '开始' },
          { value: 'pause', label: '暂停' },
          { value: 'stop', label: '结束' },
        ]}
        onChange={(v) => setParam('videoStatus', v)}
      />
    </div>
  ),
}
