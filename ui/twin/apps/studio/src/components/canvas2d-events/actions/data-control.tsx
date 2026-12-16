import {
  DbCheckFields,
  getParamStr,
  getParamStrArray,
  InlineCodeEditor,
  INPUT_CLS,
  RadioRow,
  TargetRelationPicker,
} from '../controls'
import type { EventActionDefinition } from '../types'

export const dataControlAction: EventActionDefinition = {
  type: 'dataControl',
  label: '节点控制',
  group: '视图与控制',
  tooltip: '控制节点属性',
  hasBottomDbCheck: false,
  defaultVisibleAction: 'toggle',
  renderForm: ({ action, nodes2d, onUpdate, setParam }) => {
    const dataFrom = getParamStr(action, 'dataFrom', '')
    const dataProperty = getParamStr(action, 'dataProperty', 'isVisible')
    const customPropType = getParamStr(action, 'customPropertyType', 'attr')
    const customValType = getParamStr(action, 'customPropertyValueType', 'string')
    const boolMode = dataProperty === 'isVisible' || (dataProperty === 'customProperty' && customValType === 'boolean')

    return (
      <div className="space-y-2.5">
        <TargetRelationPicker
          value={getParamStrArray(action, 'targetRelation', ['self'])}
          onChange={(v) => setParam('targetRelation', v)}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>选择节点</span>
            <select
              disabled={dataFrom === 'event' || dataFrom === 'filterFunc'}
              value={action.targetNodeId ?? ''}
              onChange={(e) => onUpdate({ targetNodeId: e.target.value })}
              className={`${INPUT_CLS} disabled:opacity-45`}
            >
              <option value="">当前节点 / 请选择</option>
              {nodes2d.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <RadioRow
            label="节点来源"
            value={dataFrom}
            options={[
              { value: '', label: '自定义' },
              { value: 'event', label: '来自事件' },
              { value: 'filterFunc', label: '筛选函数' },
            ]}
            onChange={(v) => setParam('dataFrom', v)}
          />
        </div>

        {dataFrom === 'filterFunc' ? (
          <InlineCodeEditor
            value={getParamStr(action, 'filterFunc')}
            onChange={(v) => setParam('filterFunc', v)}
            headerLabel="筛选函数 function(data) { return boolean; }"
            placeholder="// 返回 true 表示控制该节点\nreturn data.getTag() === 'pump';"
            rows={5}
          />
        ) : null}

        <RadioRow
          label="节点属性"
          value={dataProperty}
          options={[
            { value: 'isVisible', label: '可见' },
            { value: 'blendColor', label: '染色' },
            { value: 'changeOpacity', label: '透明度' },
            { value: 'customProperty', label: '自定义属性' },
          ]}
          onChange={(v) => setParam('dataProperty', v)}
        />

        {dataProperty === 'customProperty' ? (
          <div className="grid grid-cols-3 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>属性类型</span>
              <select
                value={customPropType}
                onChange={(e) => setParam('customPropertyType', e.target.value)}
                className={INPUT_CLS}
              >
                <option value="property">常用（property）</option>
                <option value="style">样式（style）</option>
                <option value="attr">自定义（attr）</option>
              </select>
            </label>
            <RadioRow
              label="值类型"
              value={customValType}
              options={[
                { value: 'string', label: '字符串' },
                { value: 'number', label: '数字' },
                { value: 'boolean', label: '布尔' },
              ]}
              onChange={(v) => setParam('customPropertyValueType', v)}
            />
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>属性名</span>
              <input
                value={action.propertyKey ?? ''}
                onChange={(e) => onUpdate({ propertyKey: e.target.value })}
                placeholder="例如：status"
                className={INPUT_CLS}
              />
            </label>
          </div>
        ) : null}

        {boolMode ? (
          <RadioRow
            label="属性值"
            value={action.propertyValue ?? 'invert'}
            options={[
              { value: 'true', label: '是' },
              { value: 'false', label: '否' },
              { value: 'invert', label: '取反' },
            ]}
            onChange={(v) =>
              onUpdate({
                propertyValue: v,
                visibleAction: v === 'true' ? 'show' : v === 'false' ? 'hide' : 'toggle',
              })
            }
          />
        ) : dataProperty === 'blendColor' ? (
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">属性值（染色）</span>
            <input
              type="color"
              value={
                action.propertyValue?.startsWith('#') && action.propertyValue.length === 7
                  ? action.propertyValue
                  : '#38bdf8'
              }
              onChange={(e) => onUpdate({ propertyValue: e.target.value })}
              className="h-7 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
            <input
              value={action.propertyValue ?? ''}
              onChange={(e) => onUpdate({ propertyValue: e.target.value })}
              placeholder="#38bdf8"
              className={INPUT_CLS}
            />
          </div>
        ) : dataProperty === 'changeOpacity' ? (
          <label className="block space-y-1 text-[11px] text-slate-400">
            <span>属性值（透明度：{action.propertyValue || '1'}）</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={Number(action.propertyValue ?? '1') || 0}
              onChange={(e) => onUpdate({ propertyValue: e.target.value })}
              className="w-full accent-sky-500"
            />
          </label>
        ) : (
          <label className="block space-y-1 text-[11px] text-slate-400">
            <span>属性值</span>
            <input
              type={customValType === 'number' ? 'number' : 'text'}
              value={action.propertyValue ?? ''}
              onChange={(e) => onUpdate({ propertyValue: e.target.value })}
              placeholder="输入目标属性值"
              className={INPUT_CLS}
            />
          </label>
        )}

        <DbCheckFields action={action} onUpdate={onUpdate} />
      </div>
    )
  },
}
