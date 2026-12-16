import { getParamBool, getParamStr, INPUT_CLS } from '../controls'
import type { EventActionDefinition } from '../types'

export const switchPageAction: EventActionDefinition = {
  type: 'switchPage',
  label: '切换场景',
  group: '页面与设备',
  tooltip: '跳转到另一个场景',
  hasBottomDbCheck: true,
  renderForm: ({ action, sceneOptions, onUpdate, setParam }) => {
    const biFilterEnabled = getParamBool(action, 'biFilterEnabled')
    const biFilterSource = getParamStr(action, 'biFilterSource', 'fixed')
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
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
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={biFilterEnabled}
            onChange={(e) => setParam('biFilterEnabled', e.target.checked)}
            className="size-3.5 accent-sky-500"
          />
          <span>传递筛选</span>
        </label>
        {biFilterEnabled ? (
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>筛选字段</span>
              <input
                value={getParamStr(action, 'biFilterField')}
                onChange={(e) => setParam('biFilterField', e.target.value)}
                placeholder="例如：deviceId"
                className={INPUT_CLS}
              />
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>取值来源</span>
              <select
                value={biFilterSource}
                onChange={(e) => setParam('biFilterSource', e.target.value)}
                className={INPUT_CLS}
              >
                <option value="fixed">固定值</option>
                <option value="event">点击数据</option>
              </select>
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>{biFilterSource === 'event' ? '点击字段' : '筛选值'}</span>
              <input
                value={getParamStr(action, biFilterSource === 'event' ? 'biSourceField' : 'biFilterValue')}
                onChange={(e) =>
                  setParam(biFilterSource === 'event' ? 'biSourceField' : 'biFilterValue', e.target.value)
                }
                className={INPUT_CLS}
              />
            </label>
          </div>
        ) : null}
      </div>
    )
  },
}
