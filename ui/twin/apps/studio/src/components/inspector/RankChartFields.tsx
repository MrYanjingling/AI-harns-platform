import { Plus, X } from 'lucide-react'
import { uploadToBackend } from '@/api/upload'
import { useRef, useState } from 'react'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable } from '@/components/inspector/LoadingTransitionFields'
import { paletteToString } from '@/components/inspector/PaletteField'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveRankChartConfig,
  VECTOR_ICON_CATALOG,
  type RankChartConfig,
  type RankRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): RankRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as RankRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function Lf(locale: string) { const en = locale === 'en-US'; return (zh: string, enText: string) => (en ? enText : zh) }

function patchRank(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: RankChartConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveRankChartConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, rankChartConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}
function styleTable(title: string, fields: FieldDef[], value: RankRecord, locale: string, onChange: (p: RankRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}


function RankIconPreview({ id }: { id: string }) {
  if (/^(https?:|data:|blob:|\/|\.\/)/i.test(id)) return <img src={id} alt="" className="size-5 rounded object-contain" />
  if (id === 'drawing.gold' || id === 'drawing.silver' || id === 'drawing.copper') {
    const color = id === 'drawing.gold' ? '#f6c343' : id === 'drawing.silver' ? '#c0c6d4' : '#c47a45'
    return <svg viewBox="0 0 24 24" className="size-5"><circle cx="12" cy="12" r="9" fill={color} /><path d="M12 6l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6L12 6z" fill="#fff" fillOpacity="0.85" /></svg>
  }
  const item = VECTOR_ICON_CATALOG.find((i) => i.id === id)
  if (item) return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d={item.path} /></svg>
  return <span className="truncate text-[9px]">{id}</span>
}

function RankIconsField({ value, onChange, locale }: { value: string[]; onChange: (next: string[]) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadToBackend(file, 'icon')
      if (url) onChange([...value, url])
    } finally {
      setUploading(false)
    }
  }
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-slate-400">{L('排名图标列表', 'Rank Icons')}</div>
      <div className="flex flex-wrap items-center gap-1">
        {value.map((icon, idx) => (
          <div key={`${icon}-${idx}`} className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-200">
            <RankIconPreview id={icon} />
            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== idx))} className="text-slate-500 hover:text-rose-400"><X className="size-3" /></button>
          </div>
        ))}
        <button type="button" title={L('上传图标', 'Upload Icon')} disabled={uploading} onClick={() => inputRef.current?.click()} className="rounded border border-slate-700 p-1 text-sky-400 hover:border-sky-500 disabled:opacity-50">
          <Plus className="size-3" />
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void uploadFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}

export function RankChartBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRankChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RankRecord) => patchRank(node, onChange, (cfg) => Object.assign(cfg, p))
  return <><SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
    { kind: 'palette', key: 'colors', label: L('系列取色板', 'Series Colors') },
    { kind: 'palette', key: 'rankBackgrounds', label: L('排行背景色板', 'Rank Backgrounds') },
    { kind: 'select', key: 'action', label: L('执行动作', 'Action'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'play', label: L('播放', 'Play') }, { value: 'pause', label: L('暂停', 'Pause') }, { value: 'resume', label: L('继续', 'Resume') }, { value: 'replay', label: L('重播', 'Replay') }] },
    { kind: 'number', key: 'maxNum', label: L('最大数值', 'Max Number'), min: 1, fallback: 600 },
    { kind: 'number', key: 'barHeight', label: L('柱条高度', 'Bar Height'), min: 2, fallback: 20 },
    { kind: 'number', key: 'barLineGap', label: L('柱条间隔', 'Bar Gap'), min: 0, fallback: 15 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [10, 50, 20, 30] },
    { kind: 'bool', key: 'loop', label: L('循环', 'Loop'), fallback: true },
    { kind: 'bool', key: 'ignoreZero', label: L('忽略零值', 'Ignore Zero'), fallback: false },
    { kind: 'bool', key: 'increaseFromZero', label: L('从零增长', 'Increase From Zero'), fallback: true },
    { kind: 'bool', key: 'rankIconFollow', label: L('排行图标跟随', 'Rank Icon Follow'), fallback: true },
  ] as FieldDef[]} />
  <RankIconsField value={Array.isArray(config.rankIcons) ? config.rankIcons.map(String) : []} onChange={(next) => patch({ rankIcons: next })} locale={locale} />
  </>
}

export function RankChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRankChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RankRecord) => patchRank(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle', p: RankRecord) => patchRank(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
    </div>
  )
}

export function RankChartStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRankChartConfig(asRecord(node.widgetConfig), node)
  const axis = asRecord(config.xAxisStyle)
  const barStyle = asRecord(config.barStyle)
  const barStyleDisplay = {
    ...barStyle,
    ...(Array.isArray(barStyle.background) ? { background: paletteToString(barStyle.background) } : {}),
    ...(Array.isArray(barStyle.bottomBackground) ? { bottomBackground: paletteToString(barStyle.bottomBackground) } : {}),
  }
  const labelStyle = asRecord(config.labelStyle)
  const labelFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'inBar', options: [{ value: 'barLeft', label: L('柱左', 'Bar Left') }, { value: 'inBar', label: L('柱内', 'In Bar') }, { value: 'barRight', label: L('柱右', 'Bar Right') }] },
    ...(labelStyle.position === 'barLeft' ? [{ kind: 'select', key: 'align', label: L('对齐', 'Align'), fallback: 'right', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] } as FieldDef] : []),
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px arial, sans-serif' },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: -10 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
  ]
  const patchStyle = (key: 'barStyle' | 'iconStyle' | 'labelStyle' | 'numLabelStyle' | 'xAxisStyle', p: RankRecord) => patchRank(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  const patchAxisNested = (key: 'axisLabel' | 'axisTick' | 'axisLine' | 'splitLine', p: RankRecord) => patchStyle('xAxisStyle', { [key]: { ...asRecord(axis[key]), ...p } })
  return (
    <div className="space-y-2">
      {styleTable(L('柱样式', 'Bar Style'), [
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgb(98,245,242)' },
        { kind: 'color', key: 'bottomBackground', label: L('轨道背景', 'Track Background'), fallback: '' },
        { kind: 'image', key: 'bottomBackgroundImage', label: L('轨道背景图', 'Track Background Image') },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 2 },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
      ], barStyleDisplay, locale, (p) => patchStyle('barStyle', p))}
      {styleTable(L('图标样式', 'Icon Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'barLeft', options: [{ value: 'barLeft', label: L('柱左', 'Bar Left') }, { value: 'inBar', label: L('柱内', 'In Bar') }, { value: 'barRight', label: L('柱右', 'Bar Right') }] },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 16 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: -7 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
        { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
        { kind: 'number', key: 'backgroundImageWidth', label: L('背景图宽度', 'Background Image Width'), min: 0, fallback: 16 },
        { kind: 'number', key: 'backgroundImageHeight', label: L('背景图高度', 'Background Image Height'), min: 0, fallback: 16 },
      ], config.iconStyle, locale, (p) => patchStyle('iconStyle', p))}
      {styleTable(L('标签样式', 'Label Style'), labelFields, config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('数值标签样式', 'Number Label Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'barRight', options: [{ value: 'barLeft', label: L('柱左', 'Bar Left') }, { value: 'inBar', label: L('柱内', 'In Bar') }, { value: 'barRight', label: L('柱右', 'Bar Right') }] },
        { kind: 'number', key: 'decimal', label: L('小数位', 'Decimal'), min: 0, max: 10, fallback: 2 },
        { kind: 'bool', key: 'separatorVisible', label: L('显示分隔符', 'Separator Visible'), fallback: false },
        { kind: 'text', key: 'separator', label: L('分隔符', 'Separator') },
        { kind: 'number', key: 'separatorGap', label: L('分隔符间距', 'Separator Gap'), min: 0, fallback: 2 },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px sans-serif, Arial' },
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(121,165,209)' },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 10 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
      ], config.numLabelStyle, locale, (p) => patchStyle('numLabelStyle', p))}
      <CollapsibleInspectorGroup title={L('横轴样式', 'X Axis Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={axis} locale={locale} onChange={(p) => patchStyle('xAxisStyle', p)} fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 0, fallback: 0 },
            { kind: 'number', key: 'extendSize', label: L('延伸尺寸', 'Extend Size'), min: 0, fallback: 0 },
            { kind: 'number', key: 'bodyGap', label: L('与主体间距', 'Body Gap'), fallback: 2 },
            { kind: 'number', key: 'splitNumber', label: L('分割数', 'Split Number'), min: 0, fallback: 0 },
            { kind: 'number', key: 'minInterval', label: L('最小间隔', 'Min Interval'), min: 0, fallback: 0 },
            { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'bottom', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
          ] as FieldDef[]} />
          {styleTable(L('坐标轴文本样式', 'Axis Label Style'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0, fallback: 0 },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(121,165,209)' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px arial, sans-serif' },
            { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, fallback: 0 },
            { kind: 'number', key: 'axisGap', label: L('轴间距', 'Axis Gap'), fallback: 2 },
            { kind: 'number', key: 'angle', label: L('角度', 'Angle'), fallback: 0 },
            { kind: 'number', key: 'precision', label: L('精度', 'Precision'), min: 0, fallback: 0 },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
            { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
            { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 0 },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
            { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0 },
            { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
            { kind: 'number', key: 'borderDashOffset', label: L('边框虚线偏移', 'Border Dash Offset'), fallback: 0 },
            { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], { ...asRecord(axis.axisLabel), ...{ padding: asRecord(axis.axisLabel).padding ?? [0, 0, 0, 0], borderColor: asRecord(axis.axisLabel).borderColor ?? 'rgba(0,0,0,0)', background: asRecord(axis.axisLabel).background ?? 'rgba(0,0,0,0)', shadowColor: asRecord(axis.axisLabel).shadowColor ?? 'rgba(0,0,0,0)' } }, locale, (p) => patchAxisNested('axisLabel', p))}
          {styleTable(L('坐标轴刻度样式', 'Axis Tick Style'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'bool', key: 'inside', label: L('朝内', 'Inside'), fallback: false },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,128,255,0.50)' },
            { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0, fallback: 0 },
            { kind: 'number', key: 'length', label: L('长度', 'Length'), min: 0, fallback: 3 },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          ], asRecord(axis.axisTick), locale, (p) => patchAxisNested('axisTick', p))}
          {styleTable(L('坐标轴线样式', 'Axis Line Style'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,128,255,0.50)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'bool', key: 'onZero', label: L('零值显示', 'On Zero'), fallback: true },
          ], asRecord(axis.axisLine), locale, (p) => patchAxisNested('axisLine', p))}
          <CollapsibleInspectorGroup title={L('分割线样式', 'Split Line Style')} defaultOpen={false}>
            <div className="space-y-2">
              <SelectFields value={asRecord(axis.splitLine)} locale={locale} onChange={(p) => patchAxisNested('splitLine', p)} fields={[
                { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
                { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
                { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), min: 0, fallback: 0 },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
                { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
                { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
                { kind: 'number', key: 'areaWidth', label: L('区域宽度', 'Area Width'), min: 0, fallback: 0 },
                { kind: 'color', key: 'areaColor', label: L('区域颜色', 'Area Color'), fallback: 'rgba(0,0,0,0)' },
                { kind: 'image', key: 'areaImage', label: L('区域图片', 'Area Image') },
                { kind: 'number', key: 'minorLineCount', label: L('次分割线数', 'Minor Line Count'), min: 0, fallback: 0 },
              ] as FieldDef[]} />
              {styleTable(L('次分割线样式', 'Minor Line Style'), [
                { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
                { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
                { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
              ], asRecord(asRecord(axis.splitLine).minorLineStyle), locale, (p) => patchAxisNested('splitLine', { minorLineStyle: { ...asRecord(asRecord(axis.splitLine).minorLineStyle), ...p } }))}
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function RankChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = { ...resolveRankChartConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: RankRecord) => {
    if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return }
    patchRank(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
