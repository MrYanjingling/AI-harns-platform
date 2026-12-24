import { useMemo, useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, InspectorSubLayerTrigger } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  applyColorPickerTemplate,
  paintToBackgroundStyle,
  paintToCss,
  parseColorPickerFont,
  resolveColorPickerConfig,
  type ColorPickerConfig,
  type ColorPickerTemplate,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function cloneConfig(config: ColorPickerConfig): ColorPickerConfig {
  return JSON.parse(JSON.stringify(config)) as ColorPickerConfig
}
function useColorPickerPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void) {
  return (mutator: (config: ColorPickerConfig) => void) => {
    const wc = asRecord(node.widgetConfig)
    const next = cloneConfig(resolveColorPickerConfig(wc))
    mutator(next)
    onChange({
      widgetConfig: {
        ...wc,
        dropdownTemplate: next.dropdownTemplate,
        colorPickerConfig: next,
      } as unknown as Node2D['widgetConfig'],
    })
  }
}
const CURSOR_OPTIONS = [
  { value: 'default', zh: '默认', en: 'Default' },
  { value: 'pointer', zh: '手型', en: 'Pointer' },
  { value: 'text', zh: '文本', en: 'Text' },
  { value: 'not-allowed', zh: '禁用', en: 'Not Allowed' },
]

export function ColorPickerBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveColorPickerConfig(wc)
  const patchConfig = useColorPickerPatch(node, onChange)
  const fields: FieldDef[] = [
    {
      kind: 'select',
      key: 'dropdownTemplate',
      label: L('下拉模板', 'Dropdown Template'),
      fallback: config.dropdownTemplate,
      options: [
        { value: 'darkBlue', label: L('深蓝', 'Dark Blue') },
        { value: 'darkGreen', label: L('深绿', 'Dark Green') },
        { value: 'lightBlue', label: L('浅蓝', 'Light Blue') },
        { value: 'lightGreen', label: L('浅绿', 'Light Green') },
      ],
    },
    { kind: 'color', key: 'value', label: L('当前颜色', 'Current Color'), fallback: '#38bdf8' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 8] },
    { kind: 'number', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 64, fallback: 8 },
  ]
  return (
    <SelectFields
      value={{ ...config, value: node.stroke ?? '' } as Record<string, any>}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        if ('dropdownTemplate' in patch) {
          const template = String(patch.dropdownTemplate ?? 'darkBlue') as ColorPickerTemplate
          const next = applyColorPickerTemplate(config, template)
          onChange({
            widgetConfig: {
              ...wc,
              dropdownTemplate: template,
              colorPickerConfig: next,
            } as unknown as Node2D['widgetConfig'],
          })
        }
        if ('value' in patch) onChange({ stroke: String(patch.value ?? '') })
        const rest = { ...patch }
        delete rest.dropdownTemplate
        delete rest.value
        if (Object.keys(rest).length > 0) patchConfig((cfg) => Object.assign(cfg, rest))
      }}
    />
  )
}

export function ColorPickerControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveColorPickerConfig(wc)
  const patchConfig = useColorPickerPatch(node, onChange)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'readonly', label: L('只读', 'Readonly'), fallback: false },
    { kind: 'bool', key: 'warning', label: L('告警状态', 'Warning'), fallback: false },
    { kind: 'bool', key: 'clearable', label: L('可清空', 'Clearable'), fallback: true },
    { kind: 'bool', key: 'instant', label: L('即时生效', 'Instant'), fallback: true },
    { kind: 'bool', key: 'fullMode', label: L('完整填充模式', 'Full Mode'), fallback: false },
    { kind: 'bool', key: 'showAlpha', label: L('支持透明度', 'Show Alpha'), fallback: true },
  ]
  const transition = asRecord(config.transition)
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(e) => {
              const next = e.target.checked
              patchConfig((cfg) => { cfg.disabled = next })
              onChange({ disabled: next })
            }}
            className="accent-sky-500"
          />
          <span>{L('禁用', 'Disabled')}</span>
        </label>
      </div>
      <SelectFields value={config as unknown as Record<string, any>} fields={fields} locale={locale} onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))} />
      <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
        <SelectFields
          value={transition}
          locale={locale}
          fields={[
            { kind: 'bool', key: 'enabled', label: L('启用过渡动画', 'Enable Transition'), fallback: true },
            { kind: 'number', key: 'duration', label: L('过渡时长(ms)', 'Duration (ms)'), min: 0, max: 60000, step: 10, fallback: 500 },
            { kind: 'number', key: 'frames', label: L('过渡帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
            {
              kind: 'select',
              key: 'easing',
              label: L('缓动', 'Easing'),
              fallback: 'easeOut',
              options: [
                { value: '', label: L('默认', 'Default') },
                { value: 'easeIn', label: L('缓入', 'Ease In') },
                { value: 'easeOut', label: L('缓出', 'Ease Out') },
                { value: 'easeBoth', label: L('缓入缓出', 'Ease In Out') },
                { value: 'easeInStrong', label: L('强缓入', 'Ease In Strong') },
                { value: 'easeOutStrong', label: L('强缓出', 'Ease Out Strong') },
                { value: 'easeBothStrong', label: L('强缓入缓出', 'Ease In Out Strong') },
                { value: 'elasticIn', label: L('弹性缓入', 'Elastic In') },
                { value: 'elasticOut', label: L('弹性缓出', 'Elastic Out') },
                { value: 'elasticBoth', label: L('弹性缓入缓出', 'Elastic In Out') },
                { value: 'backIn', label: L('回弹缓入', 'Back In') },
                { value: 'backOut', label: L('回弹缓出', 'Back Out') },
                { value: 'backBoth', label: L('回弹缓入缓出', 'Back In Out') },
                { value: 'bounceIn', label: L('弹跳缓入', 'Bounce In') },
                { value: 'bounceOut', label: L('弹跳缓出', 'Bounce Out') },
                { value: 'bounceBoth', label: L('弹跳缓入缓出', 'Bounce In Out') },
              ],
            },
          ]}
          onChange={(patch) => patchConfig((cfg) => { cfg.transition = { ...asRecord(cfg.transition), ...patch } })}
        />
      </CollapsibleInspectorGroup>
      <ColorPickerDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
    </div>
  )
}

export function ColorPickerStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveColorPickerConfig(wc)
  const patchConfig = useColorPickerPatch(node, onChange)
  const patchNested = (key: string, patch: Record<string, unknown>) => patchConfig((cfg) => {
    ;(cfg as unknown as Record<string, any>)[key] = { ...asRecord((cfg as unknown as Record<string, any>)[key]), ...patch }
  })
  const labelFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Alignment'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
  ]
  const colorIconFields: FieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 4, max: 64, fallback: 18 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 4, max: 64, fallback: 18 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 64, fallback: 4 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), min: -64, max: 64, fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), min: -64, max: 64, fallback: 0 },
  ]
  const borderFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方型', 'Square') }] },
    { kind: 'select', key: 'join', label: L('拐角', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, fallback: 3 },
    { kind: 'bool', key: 'simpleMode', label: L('简单模式', 'Simple Mode'), fallback: false },
  ]
  const dropdownIconFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#5bb5f9' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 12 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, max: 100, fallback: 8 },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const clearFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#94a3b8' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 4, max: 100, fallback: 16 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 4, max: 100, fallback: 16 },
    { kind: 'number', key: 'rightGap', label: L('右间隔', 'Right Gap'), min: 0, max: 100, fallback: 12 },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
    { kind: 'bool', key: 'showWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true },
  ]
  const hoverFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'text', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const selectFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'text', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  const warnFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(255,120,80)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(255,190,184,0.08)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
  ]
  const disabledFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(120,128,136,0.2)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' },
    { kind: 'color', key: 'dropdownIconColor', label: L('下拉图标颜色', 'Dropdown Icon Color'), fallback: 'rgba(145,175,255,0.30)' },
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'not-allowed', options: CURSOR_OPTIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) })) },
  ]
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.labelStyle)} fields={labelFields} locale={locale} onChange={(patch) => patchNested('labelStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('颜色图标样式', 'Color Icon Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.colorIconStyle)} fields={colorIconFields} locale={locale} onChange={(patch) => patchNested('colorIconStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.borderStyle)} fields={borderFields} locale={locale} onChange={(patch) => patchNested('borderStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.dropdownIconStyle)} fields={dropdownIconFields} locale={locale} onChange={(patch) => patchNested('dropdownIconStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('清空按钮', 'Clear Button')} defaultOpen={false}>
        <SelectFields value={asRecord(config.clearButtonStyle)} fields={clearFields} locale={locale} onChange={(patch) => patchNested('clearButtonStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.hoverStyle)} fields={hoverFields} locale={locale} onChange={(patch) => patchNested('hoverStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.selectStyle)} fields={selectFields} locale={locale} onChange={(patch) => patchNested('selectStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('告警样式', 'Warning Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.warnStyle)} fields={warnFields} locale={locale} onChange={(patch) => patchNested('warnStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <SelectFields value={asRecord(config.disabledStyle)} fields={disabledFields} locale={locale} onChange={(patch) => patchNested('disabledStyle', patch)} />
      </CollapsibleInspectorGroup>
    </div>
  )
}

function ColorPickerLivePreview({ node, locale }: { node: Node2D; locale: string }) {
  const en = locale === 'en-US'
  const config = useMemo(() => resolveColorPickerConfig(asRecord(node.widgetConfig)), [node.widgetConfig])
  const dd = config.dropdownProperties
  const labelFont = parseColorPickerFont(dd.labelFont, 12)
  const inputFont = parseColorPickerFont(dd.inputFont, 12)
  const panelW = Math.max(160, Math.min(240, num(dd.panelWidth, 223)))
  const svW = Math.max(60, Math.min(140, num(dd.satValWidth, 128)))
  const svH = Math.max(60, Math.min(140, num(dd.satValHeight, 128)))
  const paletteVisible = dd.paletteVisible !== false
  const palette = Array.isArray(dd.paletteColors?.[0]?.colors) ? dd.paletteColors[0].colors : []
  const colorSize = Math.max(10, Math.min(22, num(dd.paletteColorSize, 20)))
  const paletteGap = Math.max(2, Math.min(8, num(dd.paletteGap, 5)))
  return (
    <div className="space-y-1">
      <div className="text-[9px] leading-tight text-slate-500">{en ? 'Live Preview' : '实时预览'}</div>
      <div
        style={{
          width: panelW,
          maxWidth: '100%',
          padding: 8,
          boxSizing: 'border-box',
          borderRadius: num(dd['box.cornerRadius'], 0),
          border: `${Math.max(0, num(dd['box.borderWidth'], 1))}px solid ${paintToCss(str(dd['box.borderColor'], 'rgba(91,181,249,0.2)'), 'rgba(91,181,249,0.2)')}`,
          ...paintToBackgroundStyle(str(dd['box.background'], '#0b1b33'), '#0b1b33'),
          boxShadow: dd['box.shadow'] ? `${num(dd['box.shadowOffsetX'], 0)}px ${num(dd['box.shadowOffsetY'], 4)}px ${num(dd['box.shadowBlur'], 12)}px ${paintToCss(str(dd['box.shadowColor'], 'rgba(9,18,41,0.8)'), 'rgba(9,18,41,0.8)')}` : undefined,
          color: paintToCss(str(dd.labelColor, '#ffffff'), '#ffffff'),
          fontFamily: labelFont.fontFamily,
          fontSize: labelFont.fontSize,
        }}
      >
        <div style={{ display: 'flex', gap: Math.max(2, num(dd.sliderGap, 6)) }}>
          <div style={{ position: 'relative', width: svW, height: svH, borderRadius: 2, backgroundColor: '#5bb5f9', backgroundImage: 'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)', border: '1px solid rgba(0,0,0,0.65)', flexShrink: 0 }}>
            <span style={{ position: 'absolute', left: '58%', top: '28%', width: 8, height: 8, borderRadius: '50%', border: '1px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.6)', transform: 'translate(-50%, -50%)' }} />
          </div>
          <div style={{ display: 'flex', gap: Math.max(2, num(dd.sliderGap, 6)) }}>
            <div style={{ width: num(dd.sliderWidth, 14), height: svH, borderRadius: 8, background: 'linear-gradient(to bottom, #ff0000, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000)', border: `1px solid ${paintToCss(str(dd.sliderColor, '#5bb5f9'), '#5bb5f9')}` }} />
            {config.showAlpha ? <div style={{ width: num(dd.sliderWidth, 14), height: svH, borderRadius: 8, background: 'linear-gradient(to bottom, #5bb5f9, rgba(91,181,249,0.05))', border: `1px solid ${paintToCss(str(dd.sliderColor, '#5bb5f9'), '#5bb5f9')}` }} /> : null}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
          <div style={{ width: num(dd.previewWidth, 40), height: num(dd.previewHeight, 20), background: 'rgba(91,181,249,0.8)', border: `1px solid ${paintToCss(str(dd.previewBorderColor, '#000000'), '#000000')}`, boxSizing: 'border-box' }} />
          <div style={{ flex: 1, height: num(dd.inputHeight, 20), border: `1px solid ${paintToCss(str(dd.inputBorderColor, 'rgba(145,175,255,0.3)'), 'rgba(145,175,255,0.3)')}`, background: str(dd.inputBackground, 'rgba(255,255,255,0.08)'), color: paintToCss(str(dd.inputColor, '#fff'), '#fff'), fontFamily: inputFont.fontFamily, fontSize: inputFont.fontSize, display: 'flex', alignItems: 'center', padding: '0 4px', boxSizing: 'border-box' }}>
            #5BB5F9
          </div>
        </div>
        {paletteVisible ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: paletteGap, marginTop: 6 }}>
            {palette.slice(0, 16).map((c: string | null, i: number) => (
              <span key={`${c}-${i}`} style={{ width: colorSize, height: colorSize, background: c || 'transparent', border: `1px solid ${paintToCss(str(dd.paletteBorderColor, 'rgba(145,175,255,0.3)'), 'rgba(145,175,255,0.3)')}`, boxSizing: 'border-box' }} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ColorPickerDropdownOptionsFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolveColorPickerConfig(wc)
  const patchConfig = useColorPickerPatch(node, onChange)
  const dd = asRecord(config.dropdownProperties)
  const patchDropdown = (patch: Record<string, unknown>) => patchConfig((cfg) => { cfg.dropdownProperties = { ...asRecord(cfg.dropdownProperties), ...patch } })
  const containerFields: FieldDef[] = [
    { kind: 'number', key: 'box.width', label: L('容器宽度', 'Box Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.minHeight', label: L('最小高度', 'Min Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.maxHeight', label: L('最大高度', 'Max Height'), min: 0, fallback: 0 },
    { kind: 'number', key: 'box.popupGap', label: L('弹出间距', 'Popup Gap'), min: 0, fallback: 4 },
    { kind: 'select', key: 'box.popupDirection', label: L('弹出方向', 'Popup Direction'), fallback: 'bottom', options: [{ value: 'bottom', label: L('下方', 'Bottom') }, { value: 'top', label: L('上方', 'Top') }] },
    { kind: 'select', key: 'box.align', label: L('对齐方式', 'Alignment'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'number', key: 'box.borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
    { kind: 'color', key: 'box.borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.2)' },
    { kind: 'number', key: 'box.cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, fallback: 0 },
    { kind: 'color', key: 'box.background', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)' },
    { kind: 'bool', key: 'box.shadow', label: L('阴影', 'Shadow'), fallback: true },
    { kind: 'color', key: 'box.shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(9,18,41,0.80)' },
    { kind: 'number', key: 'box.shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 12 },
    { kind: 'number', key: 'box.shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'box.shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 4 },
  ]
  const panelFields: FieldDef[] = [
    { kind: 'number', key: 'panelWidth', label: L('面板宽度', 'Panel Width'), min: 160, max: 500, fallback: 223 },
    { kind: 'number', key: 'panelHeight', label: L('面板高度', 'Panel Height'), min: 160, max: 700, fallback: 262 },
    { kind: 'spacing', key: 'panelPadding', label: L('面板内边距', 'Panel Padding'), fallback: [8, 8, 8, 8] },
    { kind: 'number', key: 'satValWidth', label: L('饱和度区宽度', 'Saturation Width'), min: 60, max: 240, fallback: 128 },
    { kind: 'number', key: 'satValHeight', label: L('饱和度区高度', 'Saturation Height'), min: 60, max: 240, fallback: 128 },
    { kind: 'number', key: 'sliderWidth', label: L('滑条宽度', 'Slider Width'), min: 6, max: 32, fallback: 14 },
    { kind: 'number', key: 'sliderHeight', label: L('滑条高度', 'Slider Height'), min: 60, max: 240, fallback: 128 },
    { kind: 'number', key: 'sliderGap', label: L('滑条间距', 'Slider Gap'), min: 0, max: 32, fallback: 6 },
    { kind: 'number', key: 'previewWidth', label: L('预览宽度', 'Preview Width'), min: 20, max: 120, fallback: 40 },
    { kind: 'number', key: 'previewHeight', label: L('预览高度', 'Preview Height'), min: 12, max: 80, fallback: 20 },
    { kind: 'color', key: 'previewBorderColor', label: L('预览边框色', 'Preview Border Color'), fallback: '#000000' },
    { kind: 'color', key: 'sliderColor', label: L('滑条边框色', 'Slider Color'), fallback: '#5bb5f9' },
    { kind: 'color', key: 'labelColor', label: L('面板标签色', 'Panel Label Color'), fallback: '#ffffff' },
    { kind: 'font', key: 'labelFont', label: L('面板标签字体', 'Panel Label Font'), fallback: '12px arial, sans-serif' },
    { kind: 'number', key: 'labelGap', label: L('面板标签间距', 'Panel Label Gap'), min: 0, max: 24, fallback: 4 },
  ]
  const inputFields: FieldDef[] = [
    { kind: 'number', key: 'inputHeight', label: L('输入框高度', 'Input Height'), min: 14, max: 60, fallback: 20 },
    { kind: 'number', key: 'inputWidth', label: L('输入框宽度', 'Input Width'), min: 20, max: 120, fallback: 28 },
    { kind: 'color', key: 'inputBackground', label: L('输入框背景', 'Input Background'), fallback: 'rgba(255,255,255,0.08)' },
    { kind: 'color', key: 'inputBorderColor', label: L('输入框边框色', 'Input Border Color'), fallback: 'rgba(145,175,255,0.30)' },
    { kind: 'color', key: 'inputColor', label: L('输入框文本色', 'Input Text Color'), fallback: '#ffffff' },
    { kind: 'font', key: 'inputFont', label: L('输入框字体', 'Input Font'), fallback: '12px arial, sans-serif' },
  ]
  const paletteFields: FieldDef[] = [
    { kind: 'bool', key: 'paletteVisible', label: L('显示色板', 'Show Palette'), fallback: true },
    { kind: 'number', key: 'paletteColorSize', label: L('色块尺寸', 'Color Size'), min: 10, max: 40, fallback: 20 },
    { kind: 'number', key: 'paletteGap', label: L('色块间距', 'Color Gap'), min: 2, max: 20, fallback: 5 },
    { kind: 'color', key: 'paletteBorderColor', label: L('色块边框色', 'Palette Border Color'), fallback: 'rgba(145,175,255,0.30)' },
  ]
  const buttonFields: FieldDef[] = [
    { kind: 'bool', key: 'clearButtonVisible', label: L('显示清空按钮', 'Show Clear'), fallback: true },
    { kind: 'bool', key: 'okButtonVisible', label: L('显示确定按钮', 'Show OK'), fallback: true },
    { kind: 'number', key: 'buttonWidth', label: L('按钮宽度', 'Button Width'), min: 20, max: 160, fallback: 52 },
    { kind: 'number', key: 'buttonHeight', label: L('按钮高度', 'Button Height'), min: 16, max: 80, fallback: 24 },
    { kind: 'number', key: 'buttonGap', label: L('按钮间距', 'Button Gap'), min: 0, max: 40, fallback: 6 },
    { kind: 'color', key: 'buttonBackground', label: L('次要按钮背景', 'Secondary Button Background'), fallback: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)' },
    { kind: 'color', key: 'buttonColor', label: L('次要按钮文本色', 'Secondary Button Text Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'color', key: 'okButtonBackground', label: L('确定按钮背景', 'OK Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)' },
    { kind: 'color', key: 'okButtonColor', label: L('确定按钮文本色', 'OK Text Color'), fallback: 'rgb(255,255,255)' },
  ]
  const sections = [
    { id: 'container', label: L('容器', 'Container'), content: <SelectFields value={dd} fields={containerFields} locale={locale} onChange={patchDropdown} /> },
    { id: 'panel', label: L('取色面板', 'Color Panel'), content: <SelectFields value={dd} fields={panelFields} locale={locale} onChange={patchDropdown} /> },
    { id: 'input', label: L('输入框样式', 'Input Style'), content: <SelectFields value={dd} fields={inputFields} locale={locale} onChange={patchDropdown} /> },
    { id: 'palette', label: L('色板样式', 'Palette Style'), content: <SelectFields value={dd} fields={paletteFields} locale={locale} onChange={patchDropdown} /> },
    { id: 'button', label: L('按钮样式', 'Button Style'), content: <SelectFields value={dd} fields={buttonFields} locale={locale} onChange={patchDropdown} /> },
  ]
  return (
    <>
      <InspectorSubLayerTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <InspectorSubLayer
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        sections={sections.map((section) => ({ id: section.id, label: section.label, content: section.content }))}
        preview={<ColorPickerLivePreview node={node} locale={locale} />}
      />
    </>
  )
}

