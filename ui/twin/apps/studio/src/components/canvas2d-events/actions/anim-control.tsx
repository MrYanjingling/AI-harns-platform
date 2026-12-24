import { collectNode2DAnimations } from '@twin-studio/engine-2d'
import { useResourceStore } from '@/store/resource-store'
import { getParamBool, getParamStr, INPUT_CLS, RadioRow, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const animControlAction: EventActionDefinition = {
  type: 'animControl',
  label: '动画控制',
  group: '视图与控制',
  tooltip: '播放、暂停或重置动画',
  hasBottomDbCheck: true,
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => {
    const animType = getParamStr(action, 'animType', 'global2d')
    const animStatus = getParamStr(action, 'animStatus', 'play')
    const targetNode = animType === 'data2d' ? nodes2d.find((n) => n.id === action.targetNodeId) : undefined
    const candidateAnims = targetNode
      ? collectNode2DAnimations(targetNode, useResourceStore.getState().assets, true)
      : []
    const currentAnimName = getParamStr(action, 'animName')
    return (
      <div className="space-y-2.5">
        <RadioRow
          label="动画类型"
          value={animType}
          options={[
            { value: 'global2d', label: '2D图纸动画' },
            { value: 'data2d', label: '2D节点动画' },
            { value: 'clipAnim2d', label: '2D剪辑动画' },
          ]}
          onChange={(v) => setParam('animType', v)}
        />

        <div className="grid grid-cols-2 gap-2.5">
          {animType === 'data2d' ? (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>选择节点</span>
              <select
                value={action.targetNodeId ?? ''}
                onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">请选择节点</option>
                {nodes2d.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className={`${animType === 'data2d' ? '' : 'col-span-2'} space-y-1 text-[11px] text-slate-400`}>
            <span>动画选择</span>
            {animType === 'data2d' && candidateAnims.length > 0 ? (
              <select
                value={currentAnimName}
                onChange={(e) => setParam('animName', e.target.value)}
                className={INPUT_CLS}
              >
                <option value="">全部动画 / 请选择</option>
                {candidateAnims.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name || a.id}
                  </option>
                ))}
                {currentAnimName && !candidateAnims.some((a) => a.name === currentAnimName) ? (
                  <option value={currentAnimName}>{currentAnimName}</option>
                ) : null}
              </select>
            ) : (
              <input
                value={currentAnimName}
                onChange={(e) => setParam('animName', e.target.value)}
                placeholder="输入动画名称"
                className={INPUT_CLS}
              />
            )}
          </label>
        </div>

        <RadioRow
          label="操作"
          value={animStatus}
          options={[
            { value: 'play', label: '开始' },
            { value: 'pause', label: '暂停' },
            { value: 'stop', label: '结束' },
            { value: 'backward', label: '倒放' },
            { value: 'speed', label: '速度' },
          ]}
          onChange={(v) => setParam('animStatus', v)}
        />

        {animStatus === 'stop' ? (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={getParamBool(action, 'seekToEnd', false)}
              onChange={(e) => setParam('seekToEnd', e.target.checked)}
              className="size-3.5 accent-sky-500"
            />
            <span>跳转至最后</span>
          </label>
        ) : null}

        {animStatus === 'speed' ? (
          <ScriptableInput
            label="速度"
            type="number"
            value={getParamStr(action, 'speed', '1')}
            isScript={getParamBool(action, 'speedScript', false)}
            placeholder="1"
            onValueChange={(v) => setParam('speed', v)}
            onToggleScript={(v) => setParam('speedScript', v)}
          />
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          {!['stop', 'pause', 'speed'].includes(animStatus) ? (
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'sync', false)}
                onChange={(e) => setParam('sync', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>同步执行</span>
            </label>
          ) : null}
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>系列标识</span>
            <input
              value={getParamStr(action, 'seriesId')}
              onChange={(e) => setParam('seriesId', e.target.value)}
              placeholder="可选，用于系列群控分组"
              className={INPUT_CLS}
            />
          </label>
        </div>
      </div>
    )
  },
}
