import { NumberInput } from '@/components/NumberInput'
import {
  getParamBool,
  getParamNum,
  getParamStrArray,
  INPUT_CLS,
  RadioRow,
  TargetRelationPicker,
} from '../controls'
import type { EventActionDefinition } from '../types'

export const flowControlAction: EventActionDefinition = {
  type: 'flowControl',
  label: '流动控制',
  group: '视图与控制',
  tooltip: '启停管线等流动特效',
  hasBottomDbCheck: true,
  defaultVisibleAction: 'toggle',
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => {
    const flowState = getParamBool(action, 'flowState', true)
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>选择节点</span>
          <select
            value={action.targetNodeId ?? ''}
            onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="">当前节点 / 请选择</option>
            {nodes2d.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </label>

        <TargetRelationPicker
          value={getParamStrArray(action, 'targetRelation', ['self'])}
          onChange={(v) => setParam('targetRelation', v)}
        />

        <RadioRow
          label="流动状态"
          value={flowState ? 'true' : 'false'}
          options={[
            { value: 'true', label: '开启流动' },
            { value: 'false', label: '关闭流动' },
          ]}
          onChange={(v) => {
            const on = v === 'true'
            setParam('flowState', on)
            onUpdate({ visibleAction: on ? 'show' : 'hide' })
          }}
        />

        {flowState ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>起始比例 ({getParamNum(action, 'percentage', 0)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={getParamNum(action, 'percentage', 0)}
                onChange={(e) => setParam('percentage', Number(e.target.value) || 0)}
                className="w-full accent-sky-500"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'completeStop', false)}
                onChange={(e) => setParam('completeStop', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>完成时停止</span>
            </label>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>延时 (ms)</span>
            <NumberInput
              min={0}
              step={100}
              value={getParamNum(action, 'delay', 0)}
              onChange={(e) => setParam('delay', Math.max(0, Number(e.target.value) || 0))}
              className={INPUT_CLS}
            />
          </label>
          {flowState ? (
            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={getParamBool(action, 'sync', false)}
                onChange={(e) => setParam('sync', e.target.checked)}
                className="size-3.5 accent-sky-500"
              />
              <span>同步</span>
            </label>
          ) : null}
        </div>
      </div>
    )
  },
}
