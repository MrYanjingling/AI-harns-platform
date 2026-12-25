import { Bold, Italic } from 'lucide-react'
import type { ReactNode } from 'react'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { CollapsibleInspectorGroup, FontFamilySelect, NOTE_POSITION_OPTIONS, POSITION_OPTIONS, compactSelectClass } from '@/components/inspector/common'
import type { Node2D, SceneLayer } from '@twin-studio/schema'

function createFieldHelpers(node: Node2D, onChange: (patch: Partial<Node2D>) => void) {
  const numField = (
    label: string,
    key: keyof Node2D,
    fallback: number,
    opts?: { min?: number; max?: number; step?: number },
  ) => (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <DraftNumberInput
        min={opts?.min}
        max={opts?.max}
        step={opts?.step ?? 1}
        value={Number((node[key] as number | undefined) ?? fallback)}
        onValueChange={(next) => onChange({ [key]: next } as Partial<Node2D>)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )
  const colorField = (label: string, key: keyof Node2D, fallback: string) => (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <GradientColorPicker
        value={node[key] as string | undefined}
        fallback={fallback}
        onChange={(next) => onChange({ [key]: next } as Partial<Node2D>)}
        className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-slate-950"
      />
    </label>
  )
  const rangeField = (
    label: string,
    key: keyof Node2D,
    fallback: number,
    opts: { min: number; max: number; step?: number; suffix?: string },
  ) => {
    const value = Number((node[key] as number | undefined) ?? fallback)
    return (
      <label className="block space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{label}</span>
          <span className="tabular-nums text-sky-300">
            {Number.isInteger(value) ? value : value.toFixed(1)}
            {opts.suffix ?? ''}
          </span>
        </div>
        <input
          type="range"
          min={opts.min}
          max={opts.max}
          step={opts.step ?? 1}
          value={Math.max(opts.min, Math.min(opts.max, value))}
          onChange={(e) => onChange({ [key]: Number(e.target.value) } as Partial<Node2D>)}
          className="w-full accent-sky-500"
        />
      </label>
    )
  }
  const textField = (label: string, key: keyof Node2D, placeholder?: string) => (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <input
        value={String((node[key] as string | null | undefined) ?? '')}
        placeholder={placeholder}
        onChange={(e) => onChange({ [key]: e.target.value } as Partial<Node2D>)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )
  return { numField, rangeField, colorField, textField }
}

export function NodeBasicSection({
  node,
  componentTypeLabel,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  componentTypeLabel: string
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const T = (zh: string, en: string) => (locale === 'en-US' ? en : zh)
  return (
    <CollapsibleInspectorGroup title={T('属性', 'Properties')} defaultOpen>
      <div className="grid grid-cols-2 gap-1.5">
        <label className="block min-w-0 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{T('组件类型', 'Component Type')}</span>
          <div className="flex h-7 items-center rounded border border-slate-700 bg-slate-950 px-2 text-[10px] text-slate-300">
            {componentTypeLabel}
          </div>
        </label>
        <label className="block min-w-0 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{T('组件名称', 'Component Name')}</span>
          <input
            value={node.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-2 text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={node.locked}
            onChange={(e) => onChange({ locked: e.target.checked })}
            className="accent-sky-500"
          />
          {T('锁定', 'Locked')}
        </label>
      </div>
    </CollapsibleInspectorGroup>
  )
}

function getCommonSelectionOptions(sceneNodes: Node2D[], nodeId: string) {
  const descendantIds = new Set<string>()
  let changed = true
  while (changed) {
    changed = false
    for (const n of sceneNodes) {
      if (n.parentId && (n.parentId === nodeId || descendantIds.has(n.parentId)) && !descendantIds.has(n.id)) {
        descendantIds.add(n.id)
        changed = true
      }
    }
  }
  return {
    parentOptions: sceneNodes.filter((n) => n.id !== nodeId && !descendantIds.has(n.id)),
    hostOptions: sceneNodes.filter((n) => n.id !== nodeId),
  }
}

function getLayoutPreviewStyle(node: Node2D): React.CSSProperties {
  const h = node.layoutH
  const v = node.layoutV
  const fullH = h === 'leftright' || h === 'scale'
  const fullV = v === 'topbottom' || v === 'scale'
  let left = '4px'
  let top = '4px'
  if (!fullH) {
    if (h === 'right') left = 'calc(100% - 20px)'
    else if (h === 'center') left = 'calc(50% - 8px)'
  }
  if (!fullV) {
    if (v === 'bottom') top = 'calc(100% - 16px)'
    else if (v === 'center') top = 'calc(50% - 6px)'
  }
  return {
    left,
    top,
    width: fullH ? 'calc(100% - 8px)' : '16px',
    height: fullV ? 'calc(100% - 8px)' : '12px',
  }
}

export function NodeCommonSections({
  node,
  layers = [],
  sceneNodes,
  onChange,
  locale = 'zh-CN',
  hideKeys,
  stateField,
}: {
  node: Node2D
  layers: SceneLayer[]
  sceneNodes: Node2D[]
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  hideKeys?: Set<keyof Node2D>
  stateField?: ReactNode
}) {
  const T = (zh: string, en: string) => (locale === 'en-US' ? en : zh)
  const { numField, rangeField, colorField, textField } = createFieldHelpers(node, onChange)
  const { parentOptions, hostOptions } = getCommonSelectionOptions(sceneNodes, node.id)
  const layoutPreviewStyle = getLayoutPreviewStyle(node)
  const effectiveLayers: SceneLayer[] =
    layers.length > 0
      ? layers
      : [
          {
            id: 'layer-default',
            name: T('默认业务层', 'Default Business Layer'),
            visible: true,
            locked: false,
            selectable: true,
            movable: true,
            editable: true,
            color: '#38bdf8',
          },
        ]
  const layerValue =
    node.layerId && effectiveLayers.some((l) => l.id === node.layerId)
      ? node.layerId
      : effectiveLayers[0]!.id

  return (
    <>
      <CollapsibleInspectorGroup title={T('变换', 'Transform')} defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('X', 'x', 0)}
          {numField('Y', 'y', 0)}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('宽度', 'Width'), 'width', 140, { min: 1 })}
          {numField(T('高度', 'Height'), 'height', 84, { min: 1 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('横锚点', 'Anchor X'), 'anchorX', 0, { min: 0, max: 1, step: 0.01 })}
          {numField(T('纵锚点', 'Anchor Y'), 'anchorY', 0, { min: 0, max: 1, step: 0.01 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('横缩放', 'Scale X'), 'scaleX', 1, { step: 0.01 })}
          {numField(T('纵缩放', 'Scale Y'), 'scaleY', 1, { step: 0.01 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('角度', 'Angle'), 'rotation', 0)}
        </div>
        <label className="block min-w-0 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{T('图层', 'Layer')}</span>
          <select
            value={layerValue}
            onChange={(e) => onChange({ layerId: e.target.value || undefined })}
            className={compactSelectClass}
          >
            {effectiveLayers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <div className={hideKeys?.has('stretch') ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 gap-1.5'}>
          {hideKeys?.has('stretch') ? null : (
            <label className="block min-w-0 space-y-0.5">
              <span className="block truncate text-[9px] leading-3 text-slate-500">{T('拉伸', 'Stretch')}</span>
              <select
                value={node.stretch ?? 'fill'}
                onChange={(e) => onChange({ stretch: e.target.value as Node2D['stretch'] })}
                className={compactSelectClass}
              >
                <option value="fill">{T('填充', 'Fill')}</option>
                <option value="uniform">{T('等比', 'Uniform')}</option>
                <option value="centerUniform">{T('中心等比', 'Center Uniform')}</option>
              </select>
            </label>
          )}
          {stateField ?? textField(T('状态', 'State'), 'state', T('默认', 'Default'))}
        </div>
        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{T('透明度', 'Opacity')}</span>
            <span className="tabular-nums text-slate-300">{Number(node.opacity ?? 1).toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={node.opacity ?? 1}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-sky-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('裁切', 'Clip'), 'clipPercentage', 1, { min: 0, max: 1, step: 0.01 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('裁切方向', 'Clip Direction')}</span>
            <select
              value={node.clipDirection ?? 'none'}
              onChange={(e) => onChange({ clipDirection: e.target.value as Node2D['clipDirection'] })}
              className={compactSelectClass}
            >
              <option value="none">{T('无', 'None')}</option>
              <option value="left">{T('从左', 'Left')}</option>
              <option value="right">{T('从右', 'Right')}</option>
              <option value="top">{T('从上', 'Top')}</option>
              <option value="bottom">{T('从下', 'Bottom')}</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('鼠标样式', 'Cursor')}</span>
            <select
              value={node.cursor ?? 'default'}
              onChange={(e) => onChange({ cursor: e.target.value })}
              className={compactSelectClass}
            >
              <option value="default">{T('默认', 'Default')}</option>
              <option value="pointer">{T('指针', 'Pointer')}</option>
              <option value="move">{T('移动', 'Move')}</option>
              <option value="crosshair">{T('十字', 'Crosshair')}</option>
              <option value="not-allowed">{T('禁用', 'Disabled')}</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('父亲节点', 'Parent Node')}</span>
            <select
              value={node.parentId ?? ''}
              onChange={(e) => onChange({ parentId: e.target.value || null })}
              className={compactSelectClass}
            >
              <option value="">{T('根节点', 'Root Node')}</option>
              {parentOptions.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('吸附节点', 'Host Node')}</span>
            <select
              value={node.hostNodeId ?? ''}
              onChange={(e) => onChange({ hostNodeId: e.target.value || undefined })}
              className={compactSelectClass}
            >
              <option value="">{T('无', 'None')}</option>
              {hostOptions.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-stretch gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label className="block min-w-0 space-y-0.5">
              <span className="block truncate text-[9px] leading-3 text-slate-500">{T('横向布局', 'Horizontal Layout')}</span>
              <select
                value={node.layoutH ?? ''}
                onChange={(e) => onChange({ layoutH: (e.target.value || undefined) as Node2D['layoutH'] })}
                className={compactSelectClass}
              >
                <option value="">{T('无', 'None')}</option>
                <option value="left">{T('左', 'Left')}</option>
                <option value="right">{T('右', 'Right')}</option>
                <option value="leftright">{T('左 & 右', 'Left & Right')}</option>
                <option value="center">{T('中心', 'Center')}</option>
                <option value="scale">{T('缩放', 'Scale')}</option>
              </select>
            </label>
            <label className="block min-w-0 space-y-0.5">
              <span className="block truncate text-[9px] leading-3 text-slate-500">{T('纵向布局', 'Vertical Layout')}</span>
              <select
                value={node.layoutV ?? ''}
                onChange={(e) => onChange({ layoutV: (e.target.value || undefined) as Node2D['layoutV'] })}
                className={compactSelectClass}
              >
                <option value="">{T('无', 'None')}</option>
                <option value="top">{T('上', 'Top')}</option>
                <option value="bottom">{T('下', 'Bottom')}</option>
                <option value="topbottom">{T('上 & 下', 'Top & Bottom')}</option>
                <option value="center">{T('中心', 'Center')}</option>
                <option value="scale">{T('缩放', 'Scale')}</option>
              </select>
            </label>
          </div>
          <div className="relative mt-2.5 h-[62px] w-[82px] shrink-0 rounded border border-dashed border-slate-600 bg-slate-950">
            <span className="absolute inset-x-0 -top-3 text-center text-[8px] text-slate-500">{T('排布预览', 'Layout Preview')}</span>
            <div
              className="absolute rounded-sm border border-sky-400 bg-sky-500/30 transition-all"
              style={layoutPreviewStyle}
            />
          </div>
        </div>
        <div className={`grid ${hideKeys?.has('blendColor') ? 'grid-cols-2' : 'grid-cols-3'} items-end gap-1.5`}>
          {hideKeys?.has('blendColor') ? null : colorField(T('染色', 'Tint'), 'blendColor', '#38bdf8')}
          <label className="flex items-center gap-1.5 pb-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.gray)}
              onChange={(e) => onChange({ gray: e.target.checked })}
              className="accent-sky-500"
            />
            {T('灰化', 'Grayscale')}
          </label>
          <label className="flex items-center gap-1.5 pb-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={node.visible !== false}
              onChange={(e) => onChange({ visible: e.target.checked })}
              className="accent-sky-500"
            />
            {T('可见', 'Visible')}
          </label>
        </div>
        <div className="grid grid-cols-3 gap-x-2 gap-y-1 text-[10px] text-slate-300">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.selectable !== false}
              onChange={(e) => onChange({ selectable: e.target.checked })}
              className="accent-sky-500"
            />
            {T('可选中', 'Selectable')}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.movable !== false}
              onChange={(e) => onChange({ movable: e.target.checked })}
              className="accent-sky-500"
            />
            {T('可移动', 'Movable')}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.editable !== false}
              onChange={(e) => onChange({ editable: e.target.checked })}
              className="accent-sky-500"
            />
            {T('可编辑', 'Editable')}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.interactive !== false}
              onChange={(e) => onChange({ interactive: e.target.checked })}
              className="accent-sky-500"
            />
            {T('可交互', 'Interactive')}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.pixelPerfect !== false}
              onChange={(e) => onChange({ pixelPerfect: e.target.checked })}
              className="accent-sky-500"
            />
            {T('像素精确', 'Pixel Perfect')}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(node.isClickDisabled)}
              onChange={(e) => onChange({ isClickDisabled: e.target.checked })}
              className="accent-sky-500"
            />
            {T('禁用单击', 'Disable Click')}
          </label>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.shadowEnabled)}
              onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
              className="accent-sky-500"
            />
            <span>{T('启用阴影', 'Enable Shadow')}</span>
          </label>
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.shadowInset)}
              onChange={(e) => onChange({ shadowInset: e.target.checked })}
              className="accent-sky-500"
            />
            <span>{T('内阴影', 'Inset Shadow')}</span>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField(T('阴影颜色', 'Shadow Color'), 'shadowColor', '#000000')}
          {numField(T('模糊', 'Blur'), 'shadowBlur', 6, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('偏移 X', 'Offset X'), 'shadowOffsetX', 3)}
          {numField(T('偏移 Y', 'Offset Y'), 'shadowOffsetY', 3)}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('标注', 'Note')} defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">{T('标注内容', 'Note Content')}</span>
          <textarea
            rows={2}
            value={node.noteText ?? ''}
            onChange={(e) => onChange({ noteText: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <div className="flex items-end gap-1.5">
          <label className="block min-w-0 flex-1 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('字体', 'Font')}</span>
            <FontFamilySelect
              value={node.noteFontFamily}
              onChange={(value) => onChange({ noteFontFamily: value })}
              locale={locale}
            />
          </label>
          <button
            type="button"
            title={T('加粗', 'Bold')}
            aria-label={T('加粗', 'Bold')}
            aria-pressed={node.noteFontWeight === 'bold'}
            onClick={() => onChange({ noteFontWeight: node.noteFontWeight === 'bold' ? 'normal' : 'bold' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              node.noteFontWeight === 'bold'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            title={T('倾斜', 'Italic')}
            aria-label={T('倾斜', 'Italic')}
            aria-pressed={node.noteFontStyle === 'italic'}
            onClick={() => onChange({ noteFontStyle: node.noteFontStyle === 'italic' ? 'normal' : 'italic' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              node.noteFontStyle === 'italic'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Italic className="size-3.5" />
          </button>
        </div>
        {rangeField(T('字号', 'Font Size'), 'noteFontSize', 12, { min: 6, max: 72, step: 1, suffix: 'px' })}
        <div className="grid grid-cols-2 gap-1.5">
          {colorField(T('颜色', 'Color'), 'noteColor', '#000000')}
          {colorField(T('背景色', 'Background'), 'noteBackground', '#1ABC9C')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('缩放', 'Scale'), 'noteScale', 1, { step: 0.1 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('位置', 'Position')}</span>
            <select
              value={node.notePosition ?? 'topRight'}
              onChange={(e) => onChange({ notePosition: e.target.value as Node2D['notePosition'] })}
              className={compactSelectClass}
            >
              {NOTE_POSITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {locale === 'en-US'
                    ? { topRight: 'Top Right', top: 'Top', topLeft: 'Top Left', right: 'Right', center: 'Center', left: 'Left', bottomRight: 'Bottom Right', bottom: 'Bottom', bottomLeft: 'Bottom Left' }[o.value] ?? o.label
                    : o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('文本', 'Label')} defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">{T('文本内容', 'Text Content')}</span>
          <textarea
            rows={2}
            value={node.labelText ?? ''}
            onChange={(e) => onChange({ labelText: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <div className="flex items-end gap-1.5">
          <label className="block min-w-0 flex-1 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('字体', 'Font')}</span>
            <FontFamilySelect
              value={node.labelFontFamily}
              onChange={(value) => onChange({ labelFontFamily: value })}
              locale={locale}
            />
          </label>
          <button
            type="button"
            title={T('加粗', 'Bold')}
            aria-label={T('加粗', 'Bold')}
            aria-pressed={node.labelFontWeight === 'bold'}
            onClick={() => onChange({ labelFontWeight: node.labelFontWeight === 'bold' ? 'normal' : 'bold' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              node.labelFontWeight === 'bold'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            title={T('倾斜', 'Italic')}
            aria-label={T('倾斜', 'Italic')}
            aria-pressed={node.labelFontStyle === 'italic'}
            onClick={() => onChange({ labelFontStyle: node.labelFontStyle === 'italic' ? 'normal' : 'italic' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              node.labelFontStyle === 'italic'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Italic className="size-3.5" />
          </button>
        </div>
        {rangeField(T('字号', 'Font Size'), 'labelFontSize', node.fontSize ?? 14, { min: 6, max: 72, step: 1, suffix: 'px' })}
        <div className="grid grid-cols-2 gap-1.5">
          {colorField(T('颜色', 'Color'), 'labelColor', '#e2e8f0')}
          {numField(T('缩放', 'Scale'), 'labelScale', 1, { step: 0.1 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField(T('背景色', 'Background'), 'labelBackground', '#0f172a')}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('位置', 'Position')}</span>
            <select
              value={node.labelPosition ?? 'bottom'}
              onChange={(e) => onChange({ labelPosition: e.target.value as Node2D['labelPosition'] })}
              className={compactSelectClass}
            >
              {POSITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {locale === 'en-US'
                    ? { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left', center: 'Center' }[o.value] ?? o.label
                    : o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {numField(T('偏移 X', 'Offset X'), 'labelOffsetX', 0)}
          {numField(T('偏移 Y', 'Offset Y'), 'labelOffsetY', 2)}
          {numField(T('旋转', 'Rotation'), 'labelRotation', 0)}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('选中', 'Selected')} defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('边框宽度', 'Border Width'), 'selectWidth', 1, { min: 0, step: 0.5 })}
          {colorField(T('边框颜色', 'Border Color'), 'selectColor', '#38bdf8')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('内边距', 'Padding'), 'selectPadding', 2, { min: 0 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('选中类型', 'Selection Type')}</span>
            <select
              value={node.selectType ?? 'rect'}
              onChange={(e) => onChange({ selectType: e.target.value as Node2D['selectType'] })}
              className={compactSelectClass}
            >
              <option value="shadow">{T('阴影', 'Shadow')}</option>
              <option value="rect">{T('矩形', 'Rect')}</option>
              <option value="circle">{T('圆形', 'Circle')}</option>
              <option value="oval">{T('椭圆', 'Oval')}</option>
              <option value="roundRect">{T('圆角矩形', 'Round Rect')}</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.selectKeepShadow)}
              onChange={(e) => onChange({ selectKeepShadow: e.target.checked })}
              className="accent-sky-500"
            />
            <span>{T('保留阴影', 'Keep Shadow')}</span>
          </label>
          {numField(T('阴影模糊', 'Shadow Blur'), 'selectShadowBlur', 6, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField(T('阴影偏移 X', 'Shadow Offset X'), 'selectShadowOffsetX', 0)}
          {numField(T('阴影偏移 Y', 'Shadow Offset Y'), 'selectShadowOffsetY', 0)}
        </div>
      </CollapsibleInspectorGroup>
    </>
  )
}
