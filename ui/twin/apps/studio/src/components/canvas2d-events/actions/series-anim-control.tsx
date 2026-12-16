import { getParamBool, getParamStr, INPUT_CLS, RadioRow, ScriptableInput } from '../controls'
import type { EventActionDefinition } from '../types'

export const seriesAnimControlAction: EventActionDefinition = {
  type: 'seriesAnimControl',
  label: '系列群控',
  group: '视图与控制',
  tooltip: '通过系列标识批量控制动画和视角',
  hasBottomDbCheck: true,
  renderForm: ({ action, setParam }) => {
    const animStatus = getParamStr(action, 'animStatus', 'play')
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>系列标识</span>
          <input
            value={getParamStr(action, 'seriesId')}
            onChange={(e) => setParam('seriesId', e.target.value)}
            placeholder="例如：line-a-anim"
            className={INPUT_CLS}
          />
        </label>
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
      </div>
    )
  },
}
