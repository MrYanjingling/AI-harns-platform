import { DbCheckFields, getParamStr, InlineCodeEditor, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const notifierFireAction: EventActionDefinition = {
  type: 'notifierFire',
  label: '事件派发',
  group: '低代码与反馈',
  tooltip: '派发自定义订阅事件',
  hasBottomDbCheck: false,
  renderForm: ({ action, onUpdate, setParam }) => {
    const paramsType = getParamStr(action, 'notifierParamsType', 'string')
    return (
      <div className="space-y-2.5">
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>标识</span>
          <input
            value={action.eventName ?? ''}
            onChange={(e) => onUpdate({ eventName: e.target.value })}
            placeholder="例如：alarm.refresh"
            className={INPUT_CLS}
          />
        </label>

        <RadioRow
          label="类型"
          value={paramsType}
          options={[
            { value: 'string', label: '字符串' },
            { value: 'number', label: '数字' },
            { value: 'boolean', label: '布尔' },
            { value: 'object', label: '对象' },
            { value: 'event', label: '事件' },
          ]}
          onChange={(v) => setParam('notifierParamsType', v)}
        />

        {paramsType === 'boolean' ? (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={action.propertyValue === 'true'}
              onChange={(e) => onUpdate({ propertyValue: e.target.checked ? 'true' : 'false' })}
              className="size-3.5 accent-sky-500"
            />
            <span>参数值 (true / false)</span>
          </label>
        ) : paramsType === 'object' ? (
          <InlineCodeEditor
            value={action.propertyValue ?? ''}
            onChange={(v) => onUpdate({ propertyValue: v })}
            headerLabel="参数 (JSON 对象)"
            placeholder={'{\n  "level": "high"\n}'}
            rows={5}
          />
        ) : paramsType === 'event' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>参数（事件属性名）</span>
              <input
                value={action.propertyValue ?? ''}
                onChange={(e) => onUpdate({ propertyValue: e.target.value })}
                placeholder="例如：tag / value"
                className={INPUT_CLS}
              />
            </label>
            <RadioRow
              label="属性分类"
              value={getParamStr(action, 'paramsType', 'property')}
              options={[
                { value: 'property', label: 'property' },
                { value: 'style', label: 'style' },
                { value: 'attr', label: 'attr' },
              ]}
              onChange={(v) => setParam('paramsType', v)}
            />
          </div>
        ) : (
          <label className="block space-y-1 text-[11px] text-slate-400">
            <span>参数</span>
            <input
              type={paramsType === 'number' ? 'number' : 'text'}
              value={action.propertyValue ?? ''}
              onChange={(e) => onUpdate({ propertyValue: e.target.value })}
              placeholder="输入派发参数值"
              className={INPUT_CLS}
            />
          </label>
        )}

        <DbCheckFields action={action} onUpdate={onUpdate} />
      </div>
    )
  },
}
