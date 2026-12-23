import { useI18n } from '@/providers/I18nProvider'
import { useStudioStore } from '@/store/studio-store'

import { GradientColorPicker } from '@twin-studio/engine-2d'

import { NumberInput } from '@/components/NumberInput'
import { CollapsibleInspectorGroup, compactSelectClass } from '@/components/inspector/common'

import type { Camera3DSpec, Environment3DSpec, Vec3 } from '@twin-studio/schema'

const INPUT_CLASS =
  'h-7 w-full rounded border border-slate-700 bg-slate-950 px-2 text-[11px] text-slate-100 outline-none focus:border-sky-500'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
      <span className="truncate text-[11px] text-slate-400" title={label}>
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 0.01,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  display?: (value: number) => string
  onChange: (next: number) => void
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate" title={label}>
          {label}
        </span>
        <span className="text-slate-300">{display ? display(value) : value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500"
      />
    </div>
  )
}

function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-sky-500" />
      <span>{label}</span>
    </label>
  )
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  return (
    <Row label={label}>
      <div className="flex items-center gap-2">
        <GradientColorPicker
          value={value}
          onChange={onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
        <span className="truncate text-[10px] text-slate-500">{value}</span>
      </div>
    </Row>
  )
}

function Vec3Row({
  label,
  value,
  step = 0.1,
  onChange,
}: {
  label: string
  value: Vec3
  step?: number
  onChange: (next: Vec3) => void
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-400" title={label}>
        {label}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {(['X', 'Y', 'Z'] as const).map((axis, index) => (
          <label key={axis} className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5">
            <span className="text-[10px] font-semibold text-slate-500">{axis}</span>
            <NumberInput
              step={step}
              value={Number((value[index] ?? 0).toFixed(2))}
              onChange={(e) => {
                const parsed = Number(e.target.value)
                if (Number.isNaN(parsed)) return
                const next: Vec3 = [value[0], value[1], value[2]]
                next[index] = parsed
                onChange(next)
              }}
              className="w-full bg-transparent py-1 text-[11px] text-slate-100 outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

export function Scene3DInspector({
  onGetLiveCamera,
}: {
  onGetLiveCamera?: () => { position: Vec3; target: Vec3 } | null
}) {
  const { locale } = useI18n()
  const en = locale === 'en-US'
  const T = (zh: string, enText: string) => (en ? enText : zh)

  const doc = useStudioStore((s) => s.document)
  const updateEnvironment3D = useStudioStore((s) => s.updateEnvironment3D)
  const updateCamera3D = useStudioStore((s) => s.updateCamera3D)
  const flyToBookmark = useStudioStore((s) => s.flyToBookmark)
  const addBookmark = useStudioStore((s) => s.addBookmark)
  const deleteBookmark = useStudioStore((s) => s.deleteBookmark)
  const addRoamPoint = useStudioStore((s) => s.addRoamPoint)
  const clearRoamPath = useStudioStore((s) => s.clearRoamPath)

  const env: Environment3DSpec = doc.environment3d
  const camera: Camera3DSpec = doc.camera3d

  return (
    <div className="space-y-3">
      <CollapsibleInspectorGroup title={T('相机', 'Camera')}>
        <Row label={T('投影方式', 'Projection')}>
          <select
            value={camera.projection}
            onChange={(e) => updateCamera3D({ projection: e.target.value as Camera3DSpec['projection'] })}
            className={compactSelectClass}
          >
            <option value="perspective">{T('透视相机', 'Perspective')}</option>
            <option value="orthographic">{T('正交相机', 'Orthographic')}</option>
          </select>
        </Row>
        <Vec3Row
          label={T('相机位置', 'Position')}
          value={camera.position}
          onChange={(position) => updateCamera3D({ position })}
        />
        <Vec3Row
          label={T('观察目标', 'Target')}
          value={camera.target}
          onChange={(target) => updateCamera3D({ target })}
        />
        <SliderRow
          label={T('垂直张角 (FOV)', 'Field of View (FOV)')}
          value={camera.fov}
          min={15}
          max={120}
          step={1}
          display={(v) => `${v}°`}
          onChange={(fov) => updateCamera3D({ fov })}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <Row label={T('近裁剪面', 'Near')}>
            <NumberInput
              min={0.01}
              step={0.1}
              value={camera.near}
              onChange={(e) => {
                const near = Number(e.target.value)
                if (near > 0) updateCamera3D({ near })
              }}
              className={INPUT_CLASS}
            />
          </Row>
          <Row label={T('远裁剪面', 'Far')}>
            <NumberInput
              min={1}
              step={10}
              value={camera.far}
              onChange={(e) => {
                const far = Number(e.target.value)
                if (far > 0) updateCamera3D({ far })
              }}
              className={INPUT_CLASS}
            />
          </Row>
        </div>
        {onGetLiveCamera ? (
          <button
            type="button"
            onClick={() => {
              const live = onGetLiveCamera()
              if (live) updateCamera3D({ position: live.position, target: live.target })
            }}
            className="w-full rounded bg-sky-600/20 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-600/35"
          >
            {T('使用当前视角', 'Use Current View')}
          </button>
        ) : null}
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('视角书签', 'Camera Bookmarks')}>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              const live = onGetLiveCamera?.()
              if (live) addBookmark(`${T('视角', 'View')} ${doc.cameraBookmarks.length + 1}`, live.position, live.target)
            }}
            className="rounded bg-sky-600/20 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-sky-600/35"
          >
            {T('+ 保存当前视角', '+ Save Current View')}
          </button>
        </div>
        {doc.cameraBookmarks.length === 0 ? (
          <div className="py-2 text-center text-[11px] text-slate-500">{T('暂无视角书签', 'No bookmarks yet')}</div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {doc.cameraBookmarks.map((bookmark) => (
              <span
                key={bookmark.id}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200"
              >
                <button type="button" onClick={() => flyToBookmark(bookmark)} className="hover:text-sky-300">
                  {bookmark.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteBookmark(bookmark.id)}
                  className="text-slate-500 hover:text-red-400"
                  title={T('删除书签', 'Delete Bookmark')}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('漫游路径', 'Roam Path')} defaultOpen={false}>
        <Row label={T('路径点数', 'Path Points')}>
          <span className="text-[11px] text-slate-300">
            {doc.roamPath.length} {T('个点', 'points')}
          </span>
        </Row>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              const live = onGetLiveCamera?.()
              if (live) addRoamPoint(live.position)
            }}
            className="flex-1 rounded bg-emerald-600/20 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-600/35"
          >
            {T('+ 记录当前位置', '+ Record Current Position')}
          </button>
          {doc.roamPath.length > 0 ? (
            <button
              type="button"
              onClick={clearRoamPath}
              className="rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-400 hover:text-red-400"
            >
              {T('清空', 'Clear')}
            </button>
          ) : null}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('环境与天气', 'Environment & Weather')}>
        <ColorRow
          label={T('背景', 'Background')}
          value={env.backgroundColor}
          onChange={(backgroundColor) => updateEnvironment3D({ backgroundColor })}
        />
        <Row label={T('环境光照', 'Environment')}>
          <select
            value={env.envPreset}
            onChange={(e) => updateEnvironment3D({ envPreset: e.target.value as Environment3DSpec['envPreset'] })}
            className={compactSelectClass}
          >
            <option value="city">{T('城市', 'City')}</option>
            <option value="sunset">{T('黄昏', 'Sunset')}</option>
            <option value="warehouse">{T('工业车间', 'Warehouse')}</option>
            <option value="studio">{T('摄影棚', 'Studio')}</option>
            <option value="night">{T('夜景', 'Night')}</option>
            <option value="none">{T('关闭', 'None')}</option>
          </select>
        </Row>
        <Row label={T('天气系统', 'Weather')}>
          <select
            value={env.weather}
            onChange={(e) => updateEnvironment3D({ weather: e.target.value as Environment3DSpec['weather'] })}
            className={compactSelectClass}
          >
            <option value="sunny">{T('晴天', 'Sunny')}</option>
            <option value="rain">{T('降雨', 'Rain')}</option>
            <option value="snow">{T('降雪', 'Snow')}</option>
          </select>
        </Row>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <CheckRow label={T('显示网格', 'Show Grid')} checked={env.showGrid} onChange={(showGrid) => updateEnvironment3D({ showGrid })} />
          <CheckRow label={T('天空穹顶', 'Sky Dome')} checked={env.skyEnabled} onChange={(skyEnabled) => updateEnvironment3D({ skyEnabled })} />
          <CheckRow label={T('雾效', 'Fog')} checked={env.fogEnabled} onChange={(fogEnabled) => updateEnvironment3D({ fogEnabled })} />
        </div>
        <Row label={T('网格尺寸', 'Grid Size')}>
          <NumberInput
            min={4}
            step={2}
            value={env.gridSize}
            onChange={(e) => {
              const gridSize = Number(e.target.value)
              if (gridSize > 0) updateEnvironment3D({ gridSize })
            }}
            className={INPUT_CLASS}
          />
        </Row>
        {env.fogEnabled ? (
          <>
            <ColorRow
              label={T('雾颜色', 'Fog Color')}
              value={env.fogColor}
              onChange={(fogColor) => updateEnvironment3D({ fogColor })}
            />
            <SliderRow
              label={T('雾起始距离', 'Fog Near')}
              value={env.fogNear}
              min={0}
              max={120}
              step={1}
              display={(v) => `${v}m`}
              onChange={(fogNear) => updateEnvironment3D({ fogNear })}
            />
            <SliderRow
              label={T('雾消失距离', 'Fog Far')}
              value={env.fogFar}
              min={10}
              max={400}
              step={1}
              display={(v) => `${v}m`}
              onChange={(fogFar) => updateEnvironment3D({ fogFar })}
            />
          </>
        ) : null}
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('渲染与后期', 'Rendering & Post FX')}>
        <Row label={T('色调映射', 'Tone Mapping')}>
          <select
            value={env.toneMapping}
            onChange={(e) => updateEnvironment3D({ toneMapping: e.target.value as Environment3DSpec['toneMapping'] })}
            className={compactSelectClass}
          >
            <option value="aces">ACES</option>
            <option value="reinhard">Reinhard</option>
            <option value="neutral">Neutral</option>
          </select>
        </Row>
        <SliderRow
          label={T('曝光度', 'Exposure')}
          value={env.exposure}
          min={0.1}
          max={3}
          step={0.05}
          onChange={(exposure) => updateEnvironment3D({ exposure })}
        />
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <CheckRow label={T('辉光 (Bloom)', 'Bloom')} checked={env.bloomEnabled} onChange={(bloomEnabled) => updateEnvironment3D({ bloomEnabled })} />
          <CheckRow label={T('景深 (DOF)', 'Depth of Field')} checked={Boolean(env.dofEnabled)} onChange={(dofEnabled) => updateEnvironment3D({ dofEnabled })} />
          <CheckRow label={T('暗角', 'Vignette')} checked={Boolean(env.vignetteEnabled)} onChange={(vignetteEnabled) => updateEnvironment3D({ vignetteEnabled })} />
          <CheckRow label={T('镜面地板', 'Reflector Floor')} checked={Boolean(env.reflectorFloor)} onChange={(reflectorFloor) => updateEnvironment3D({ reflectorFloor })} />
        </div>
        {env.bloomEnabled ? (
          <>
            <SliderRow
              label={T('辉光阈值', 'Bloom Threshold')}
              value={env.bloomThreshold}
              min={0}
              max={5}
              step={0.05}
              onChange={(bloomThreshold) => updateEnvironment3D({ bloomThreshold })}
            />
            <SliderRow
              label={T('辉光强度', 'Bloom Intensity')}
              value={env.bloomIntensity}
              min={0}
              max={5}
              step={0.05}
              onChange={(bloomIntensity) => updateEnvironment3D({ bloomIntensity })}
            />
            <SliderRow
              label={T('辉光半径', 'Bloom Radius')}
              value={env.bloomRadius}
              min={0}
              max={1}
              step={0.05}
              onChange={(bloomRadius) => updateEnvironment3D({ bloomRadius })}
            />
          </>
        ) : null}
        <SliderRow
          label={T('楼层展开', 'Floor Expand')}
          value={env.floorExpand}
          min={0}
          max={1}
          step={0.01}
          onChange={(floorExpand) => updateEnvironment3D({ floorExpand })}
        />
        <SliderRow
          label={T('爆炸系数', 'Explode Factor')}
          value={env.explodeFactor ?? 0}
          min={0}
          max={1}
          step={0.01}
          onChange={(explodeFactor) => updateEnvironment3D({ explodeFactor })}
        />
      </CollapsibleInspectorGroup>
    </div>
  )
}
