import { useStudioStore } from '@/store/studio-store'

import { DbCheckFields, getParamStr, InlineCodeEditor, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const multiScreenEventFireAction: EventActionDefinition = {
  type: 'multiScreenEventFire',
  label: '多屏事件',
  group: '低代码与反馈',
  tooltip: '向同浏览器其他屏幕或当前屏幕发送多屏联动事件',
  hasBottomDbCheck: false,
  renderForm: ({ action, sceneOptions, onUpdate, setParam }) => {
    const paramsType = getParamStr(action, 'notifierParamsType', 'string')
    const currentMultiEvents = useStudioStore.getState().document.canvas2d?.multiScreenEvents ?? []
    const channelListId = `ms-channel-list-${action.id}`
    const screenListId = `ms-screen-list-${action.id}`
    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>标识</span>
            <input
              list={currentMultiEvents.length > 0 ? channelListId : undefined}
              value={action.eventName ?? ''}
              onChange={(e) => onUpdate({ eventName: e.target.value })}
              placeholder="例如：sync.filter"
              className={INPUT_CLS}
            />
            {currentMultiEvents.length > 0 ? (
              <datalist id={channelListId}>
                {currentMultiEvents.map((ev) => (
                  <option key={ev.id} value={ev.name} />
                ))}
              </datalist>
            ) : null}
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>目标屏标识（可选）</span>
            <input
              list={sceneOptions.length > 0 ? screenListId : undefined}
              value={getParamStr(action, 'targetScreen')}
              onChange={(e) => setParam('targetScreen', e.target.value)}
              placeholder="留空广播全部屏，或选目标场景名"
              className={INPUT_CLS}
            />
            {sceneOptions.length > 0 ? (
              <datalist id={screenListId}>
                {sceneOptions.map((sc) => (
                  <option key={sc.id} value={sc.name}>
                    {sc.id}
                  </option>
                ))}
              </datalist>
            ) : null}
          </label>
        </div>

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
            placeholder={'{\n  "area": "A"\n}'}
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
