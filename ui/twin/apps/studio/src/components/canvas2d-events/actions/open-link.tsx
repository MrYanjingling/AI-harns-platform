import { NumberInput } from '@/components/NumberInput'
import { DbCheckFields, getParamNum, getParamStr, InlineCodeEditor, INPUT_CLS, RadioRow } from '../controls'
import type { EventActionDefinition } from '../types'

export const openLinkAction: EventActionDefinition = {
  type: 'openLink',
  label: '打开链接',
  group: '页面与设备',
  tooltip: '跳转至外部网页或指定URL',
  hasBottomDbCheck: false,
  renderForm: ({ action, sceneOptions, onUpdate, setParam }) => {
    const linkType = getParamStr(action, 'linkType', 'link')
    const linkOpen = getParamStr(action, 'linkOpen', 'newPage')
    const isDialog = linkOpen === 'dialog'
    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <RadioRow
            label="打开类型"
            value={linkType}
            options={[
              { value: 'link', label: '链接' },
              { value: 'scene', label: '场景' },
            ]}
            onChange={(v) => setParam('linkType', v)}
          />
          <RadioRow
            label="打开方式"
            value={linkOpen}
            options={[
              { value: 'dialog', label: '弹窗打开' },
              { value: 'newPage', label: '新窗口打开' },
            ]}
            onChange={(v) => setParam('linkOpen', v)}
          />
        </div>

        <div className={`grid gap-2.5 ${isDialog ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {linkType === 'scene' ? (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>选择场景</span>
              <select
                value={action.targetSceneId ?? ''}
                onChange={(e) => onUpdate({ targetSceneId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">请选择场景</option>
                {sceneOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>链接地址</span>
              <input
                value={action.url ?? ''}
                onChange={(e) => onUpdate({ url: e.target.value })}
                placeholder="https://example.com"
                className={INPUT_CLS}
              />
            </label>
          )}
          {isDialog ? (
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>弹窗标题</span>
              <input
                value={getParamStr(action, 'dialogTitle')}
                onChange={(e) => setParam('dialogTitle', e.target.value)}
                placeholder="输入弹窗标题"
                className={INPUT_CLS}
              />
            </label>
          ) : null}
        </div>

        {isDialog ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>宽 (px)</span>
              <NumberInput
                min={100}
                value={getParamNum(action, 'dialogWidth', 800)}
                onChange={(e) => setParam('dialogWidth', Math.max(100, Number(e.target.value) || 800))}
                className={INPUT_CLS}
              />
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>高 (px)</span>
              <NumberInput
                min={100}
                value={getParamNum(action, 'dialogHeight', 600)}
                onChange={(e) => setParam('dialogHeight', Math.max(100, Number(e.target.value) || 600))}
                className={INPUT_CLS}
              />
            </label>
          </div>
        ) : null}

        <DbCheckFields action={action} onUpdate={onUpdate} />

        {linkType === 'link' ? (
          <InlineCodeEditor
            value={getParamStr(action, 'linkParams')}
            onChange={(v) => setParam('linkParams', v)}
            headerLabel="参数 (JSON 键值对，附加到链接查询参数)"
            placeholder={'{\n  "token": "demo"\n}'}
            rows={5}
          />
        ) : null}
      </div>
    )
  },
}
