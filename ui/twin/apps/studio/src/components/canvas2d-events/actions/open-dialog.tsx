import { NumberInput } from '@/components/NumberInput'
import { BackgroundStyleBlock, getParamBool, getParamNum, getParamStr, INPUT_CLS } from '../controls'
import type { EventActionDefinition } from '../types'

export const openDialogAction: EventActionDefinition = {
  type: 'openDialog',
  label: '打开弹窗',
  group: '页面与设备',
  tooltip: '弹出展示窗口',
  hasBottomDbCheck: true,
  renderForm: ({ action, sceneOptions, iconAssets, onUpdate, setParam }) => {
    const bgType = getParamStr(action, 'dialogBackgroundType', 'color')
    const titleBgType = getParamStr(action, 'dialogTitleBackgroundType', 'color')
    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>选择场景</span>
            <select
              value={action.targetSceneId ?? ''}
              onChange={(e) => onUpdate({ targetSceneId: e.target.value })}
              className={INPUT_CLS}
            >
              <option value="">请选择弹窗展示的场景</option>
              {sceneOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>弹窗标题</span>
            <input
              value={getParamStr(action, 'dialogTitle')}
              onChange={(e) => setParam('dialogTitle', e.target.value)}
              placeholder="输入弹窗标题"
              className={INPUT_CLS}
            />
          </label>
        </div>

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

        <BackgroundStyleBlock
          title="弹窗背景"
          bgType={bgType}
          color={getParamStr(action, 'background', '#0f172a')}
          image={getParamStr(action, 'image')}
          stretch={getParamStr(action, 'imageStretch', 'fill')}
          iconAssets={iconAssets}
          onChangeType={(v) => setParam('dialogBackgroundType', v)}
          onChangeColor={(v) => setParam('background', v)}
          onChangeImage={(v) => setParam('image', v)}
          onChangeStretch={(v) => setParam('imageStretch', v)}
        />

        <BackgroundStyleBlock
          title="标题背景"
          bgType={titleBgType}
          color={getParamStr(action, 'titleBackground', '#1e293b')}
          image={getParamStr(action, 'titleImage')}
          stretch={getParamStr(action, 'titleImageStretch', 'fill')}
          iconAssets={iconAssets}
          onChangeType={(v) => setParam('dialogTitleBackgroundType', v)}
          onChangeColor={(v) => setParam('titleBackground', v)}
          onChangeImage={(v) => setParam('titleImage', v)}
          onChangeStretch={(v) => setParam('titleImageStretch', v)}
        />

        <div className="flex items-center gap-6 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={getParamBool(action, 'dialogTitleVisible', true)}
              onChange={(e) => setParam('dialogTitleVisible', e.target.checked)}
              className="size-3.5 accent-sky-500"
            />
            <span>标题显示</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={getParamBool(action, 'dialogModal', true)}
              onChange={(e) => setParam('dialogModal', e.target.checked)}
              className="size-3.5 accent-sky-500"
            />
            <span>是否遮罩</span>
          </label>
        </div>
      </div>
    )
  },
}
