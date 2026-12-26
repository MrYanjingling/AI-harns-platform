import { getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const audioControlAction: EventActionDefinition = {
  type: 'audioControl',
  label: '音频控制',
  group: '视图与控制',
  tooltip: '播放、暂停或停止音频',
  hasBottomDbCheck: true,
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => {
    const sortedNodes = [...nodes2d].sort((a, b) => {
      const aAudio = a.type === 'audio2d' ? 0 : 1
      const bAudio = b.type === 'audio2d' ? 0 : 1
      return aAudio - bAudio
    })
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1 text-[11px] text-slate-400">
          <span>选择节点（音频）</span>
          <select
            value={action.targetNodeId ?? ''}
            onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="">请选择音频节点</option>
            {sortedNodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.type === 'audio2d' ? `🔊 ${n.name}` : n.name}
              </option>
            ))}
          </select>
        </label>
        <RadioRow
          label="操作"
          value={getParamStr(action, 'audioStatus', 'play')}
          options={[
            { value: 'play', label: '开始' },
            { value: 'pause', label: '暂停' },
            { value: 'stop', label: '结束' },
          ]}
          onChange={(v) => setParam('audioStatus', v)}
        />
      </div>
    )
  },
}
