import { getParamBool, getParamStr, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const layerControlAction: EventActionDefinition = {
  type: 'layerControl',
  label: '图层控制',
  group: '视图与控制',
  tooltip: '切换图层的显示与隐藏',
  hasBottomDbCheck: true,
  defaultVisibleAction: 'toggle',
  renderForm: ({ action, layerNames, onUpdate, setParam }) => (
    <div className="grid grid-cols-3 gap-2.5">
      <label className="space-y-1 text-[11px] text-slate-400">
        <span>选择图层</span>
        {layerNames.length > 0 ? (
          <select
            value={getParamStr(action, 'layerName')}
            onChange={(e) => setParam('layerName', e.target.value)}
            className={INPUT_CLS}
          >
            <option value="">请选择图层</option>
            {layerNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <input
            value={getParamStr(action, 'layerName')}
            onChange={(e) => setParam('layerName', e.target.value)}
            placeholder="输入图层名称"
            className={INPUT_CLS}
          />
        )}
      </label>
      <RadioRow
        label="属性名"
        value="visible"
        options={[{ value: 'visible', label: '可见' }]}
        onChange={() => setParam('propertyName', 'visible')}
      />
      <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-xs text-slate-200">
        <input
          type="checkbox"
          checked={getParamBool(action, 'propertyValue', true)}
          onChange={(e) => {
            setParam('propertyValue', e.target.checked)
            onUpdate({ visibleAction: e.target.checked ? 'show' : 'hide' })
          }}
          className="size-3.5 accent-sky-500"
        />
        <span>显示图层</span>
      </label>
    </div>
  ),
}
