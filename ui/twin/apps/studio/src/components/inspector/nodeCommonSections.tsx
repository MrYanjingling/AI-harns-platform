import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FONT_OPTIONS, NOTE_POSITION_OPTIONS, POSITION_OPTIONS, compactSelectClass, normalizeHexColor } from '@/components/inspector/common'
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
      <input
        type="color"
        value={normalizeHexColor(node[key] as string | undefined, fallback)}
        onChange={(e) => onChange({ [key]: e.target.value } as Partial<Node2D>)}
        className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-slate-950"
      />
    </label>
  )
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
  return { numField, colorField, textField }
}

export function NodeBasicSection({
  node,
  componentTypeLabel,
  onChange,
}: {
  node: Node2D
  componentTypeLabel: string
  onChange: (patch: Partial<Node2D>) => void
}) {
  return (
    <CollapsibleInspectorGroup title="属性" defaultOpen>
      <div className="grid grid-cols-2 gap-1.5">
        <label className="block min-w-0 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">组件类型</span>
          <div className="flex h-7 items-center rounded border border-slate-700 bg-slate-950 px-2 text-[10px] text-slate-300">
            {componentTypeLabel}
          </div>
        </label>
        <label className="block min-w-0 space-y-0.5">
          <span className="block truncate text-[9px] leading-3 text-slate-500">组件名称</span>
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
          锁定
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
  layers,
  sceneNodes,
  onChange,
}: {
  node: Node2D
  layers: SceneLayer[]
  sceneNodes: Node2D[]
  onChange: (patch: Partial<Node2D>) => void
}) {
  const { numField, colorField, textField } = createFieldHelpers(node, onChange)
  const { parentOptions, hostOptions } = getCommonSelectionOptions(sceneNodes, node.id)
  const layoutPreviewStyle = getLayoutPreviewStyle(node)

  return (
    <>
      <CollapsibleInspectorGroup title="变换" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('X', 'x', 0)}
          {numField('Y', 'y', 0)}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('宽度', 'width', 140, { min: 1 })}
          {numField('高度', 'height', 84, { min: 1 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('横锚点', 'anchorX', 0, { min: 0, max: 1, step: 0.01 })}
          {numField('纵锚点', 'anchorY', 0, { min: 0, max: 1, step: 0.01 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('横缩放', 'scaleX', 1, { step: 0.01 })}
          {numField('纵缩放', 'scaleY', 1, { step: 0.01 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('角度', 'rotation', 0)}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">图层</span>
            <select
              value={node.layerId ?? ''}
              onChange={(e) => onChange({ layerId: e.target.value || undefined })}
              className={compactSelectClass}
            >
              <option value="">默认图层</option>
              {layers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">拉伸</span>
            <select
              value={node.stretch ?? 'fill'}
              onChange={(e) => onChange({ stretch: e.target.value as Node2D['stretch'] })}
              className={compactSelectClass}
            >
              <option value="fill">填充</option>
              <option value="uniform">等比</option>
              <option value="centerUniform">中心等比</option>
            </select>
          </label>
          {textField('状态', 'state', '默认')}
        </div>
        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>透明度</span>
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
          {numField('裁切', 'clipPercentage', 1, { min: 0, max: 1, step: 0.01 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">裁切方向</span>
            <select
              value={node.clipDirection ?? 'none'}
              onChange={(e) => onChange({ clipDirection: e.target.value as Node2D['clipDirection'] })}
              className={compactSelectClass}
            >
              <option value="none">无</option>
              <option value="left">从左</option>
              <option value="right">从右</option>
              <option value="top">从上</option>
              <option value="bottom">从下</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">鼠标样式</span>
            <select
              value={node.cursor ?? 'default'}
              onChange={(e) => onChange({ cursor: e.target.value })}
              className={compactSelectClass}
            >
              <option value="default">默认</option>
              <option value="pointer">指针</option>
              <option value="move">移动</option>
              <option value="crosshair">十字</option>
              <option value="not-allowed">禁用</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">父亲节点</span>
            <select
              value={node.parentId ?? ''}
              onChange={(e) => onChange({ parentId: e.target.value || null })}
              className={compactSelectClass}
            >
              <option value="">根节点</option>
              {parentOptions.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">吸附节点</span>
            <select
              value={node.hostNodeId ?? ''}
              onChange={(e) => onChange({ hostNodeId: e.target.value || undefined })}
              className={compactSelectClass}
            >
              <option value="">无</option>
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
              <span className="block truncate text-[9px] leading-3 text-slate-500">横向布局</span>
              <select
                value={node.layoutH ?? ''}
                onChange={(e) => onChange({ layoutH: (e.target.value || undefined) as Node2D['layoutH'] })}
                className={compactSelectClass}
              >
                <option value="">无</option>
                <option value="left">左</option>
                <option value="right">右</option>
                <option value="leftright">左 &amp; 右</option>
                <option value="center">中心</option>
                <option value="scale">缩放</option>
              </select>
            </label>
            <label className="block min-w-0 space-y-0.5">
              <span className="block truncate text-[9px] leading-3 text-slate-500">纵向布局</span>
              <select
                value={node.layoutV ?? ''}
                onChange={(e) => onChange({ layoutV: (e.target.value || undefined) as Node2D['layoutV'] })}
                className={compactSelectClass}
              >
                <option value="">无</option>
                <option value="top">上</option>
                <option value="bottom">下</option>
                <option value="topbottom">上 &amp; 下</option>
                <option value="center">中心</option>
                <option value="scale">缩放</option>
              </select>
            </label>
          </div>
          <div className="relative mt-2.5 h-[62px] w-[82px] shrink-0 rounded border border-dashed border-slate-600 bg-slate-950">
            <span className="absolute inset-x-0 -top-3 text-center text-[8px] text-slate-500">排布预览</span>
            <div
              className="absolute rounded-sm border border-sky-400 bg-sky-500/30 transition-all"
              style={layoutPreviewStyle}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 items-end gap-1.5">
          {colorField('染色', 'blendColor', '#38bdf8')}
          <label className="flex items-center gap-1.5 pb-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.gray)}
              onChange={(e) => onChange({ gray: e.target.checked })}
              className="accent-sky-500"
            />
            灰化
          </label>
          <label className="flex items-center gap-1.5 pb-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={node.visible !== false}
              onChange={(e) => onChange({ visible: e.target.checked })}
              className="accent-sky-500"
            />
            可见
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
            可选中
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.movable !== false}
              onChange={(e) => onChange({ movable: e.target.checked })}
              className="accent-sky-500"
            />
            可移动
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.editable !== false}
              onChange={(e) => onChange({ editable: e.target.checked })}
              className="accent-sky-500"
            />
            可编辑
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.interactive !== false}
              onChange={(e) => onChange({ interactive: e.target.checked })}
              className="accent-sky-500"
            />
            可交互
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={node.pixelPerfect !== false}
              onChange={(e) => onChange({ pixelPerfect: e.target.checked })}
              className="accent-sky-500"
            />
            像素精确
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(node.isClickDisabled)}
              onChange={(e) => onChange({ isClickDisabled: e.target.checked })}
              className="accent-sky-500"
            />
            禁用单击
          </label>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title="阴影" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.shadowEnabled)}
              onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
              className="accent-sky-500"
            />
            <span>启用阴影</span>
          </label>
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(node.shadowInset)}
              onChange={(e) => onChange({ shadowInset: e.target.checked })}
              className="accent-sky-500"
            />
            <span>内阴影</span>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField('阴影颜色', 'shadowColor', '#000000')}
          {numField('模糊', 'shadowBlur', 6, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('偏移 X', 'shadowOffsetX', 3)}
          {numField('偏移 Y', 'shadowOffsetY', 3)}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title="标注" defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">标注内容</span>
          <textarea
            rows={2}
            value={node.noteText ?? ''}
            onChange={(e) => onChange({ noteText: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字体</span>
            <select
              value={node.noteFontFamily ?? ''}
              onChange={(e) => onChange({ noteFontFamily: e.target.value })}
              className={compactSelectClass}
            >
              {FONT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {numField('字号', 'noteFontSize', 12, { min: 6 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字重</span>
            <select
              value={node.noteFontWeight ?? 'normal'}
              onChange={(e) => onChange({ noteFontWeight: e.target.value as 'normal' | 'bold' })}
              className={compactSelectClass}
            >
              <option value="normal">常规</option>
              <option value="bold">加粗</option>
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字形</span>
            <select
              value={node.noteFontStyle ?? 'normal'}
              onChange={(e) => onChange({ noteFontStyle: e.target.value as 'normal' | 'italic' })}
              className={compactSelectClass}
            >
              <option value="normal">常规</option>
              <option value="italic">倾斜</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField('颜色', 'noteColor', '#000000')}
          {colorField('背景色', 'noteBackground', '#1ABC9C')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('缩放', 'noteScale', 1, { step: 0.1 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">位置</span>
            <select
              value={node.notePosition ?? 'topRight'}
              onChange={(e) => onChange({ notePosition: e.target.value as Node2D['notePosition'] })}
              className={compactSelectClass}
            >
              {NOTE_POSITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title="文本" defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">文本内容</span>
          <textarea
            rows={2}
            value={node.labelText ?? ''}
            onChange={(e) => onChange({ labelText: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字体</span>
            <select
              value={node.labelFontFamily ?? ''}
              onChange={(e) => onChange({ labelFontFamily: e.target.value })}
              className={compactSelectClass}
            >
              {FONT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {numField('字号', 'labelFontSize', node.fontSize ?? 14, { min: 6 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字重</span>
            <select
              value={node.labelFontWeight ?? 'normal'}
              onChange={(e) => onChange({ labelFontWeight: e.target.value as 'normal' | 'bold' })}
              className={compactSelectClass}
            >
              <option value="normal">常规</option>
              <option value="bold">加粗</option>
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字形</span>
            <select
              value={node.labelFontStyle ?? 'normal'}
              onChange={(e) => onChange({ labelFontStyle: e.target.value as 'normal' | 'italic' })}
              className={compactSelectClass}
            >
              <option value="normal">常规</option>
              <option value="italic">倾斜</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField('颜色', 'labelColor', '#e2e8f0')}
          {numField('缩放', 'labelScale', 1, { step: 0.1 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {colorField('背景色', 'labelBackground', '#0f172a')}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">位置</span>
            <select
              value={node.labelPosition ?? 'bottom'}
              onChange={(e) => onChange({ labelPosition: e.target.value as Node2D['labelPosition'] })}
              className={compactSelectClass}
            >
              {POSITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {numField('偏移 X', 'labelOffsetX', 0)}
          {numField('偏移 Y', 'labelOffsetY', 2)}
          {numField('旋转', 'labelRotation', 0)}
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title="选中" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('边框宽度', 'selectWidth', 1, { min: 0, step: 0.5 })}
          {colorField('边框颜色', 'selectColor', '#38bdf8')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('内边距', 'selectPadding', 2, { min: 0 })}
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">选中类型</span>
            <select
              value={node.selectType ?? 'rect'}
              onChange={(e) => onChange({ selectType: e.target.value as Node2D['selectType'] })}
              className={compactSelectClass}
            >
              <option value="shadow">阴影</option>
              <option value="rect">矩形</option>
              <option value="circle">圆形</option>
              <option value="oval">椭圆</option>
              <option value="roundRect">圆角矩形</option>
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
            <span>保留阴影</span>
          </label>
          {numField('阴影模糊', 'selectShadowBlur', 6, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {numField('阴影偏移 X', 'selectShadowOffsetX', 0)}
          {numField('阴影偏移 Y', 'selectShadowOffsetY', 0)}
        </div>
      </CollapsibleInspectorGroup>
    </>
  )
}
