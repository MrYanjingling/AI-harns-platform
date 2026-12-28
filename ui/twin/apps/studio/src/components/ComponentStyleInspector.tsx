import { NumberInput } from '@/components/NumberInput'
import { Bold, Code2, Italic, Link2, Sparkles } from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { buildPipePresetPatch, PIPE_PRESET_IDS, resolvePipePresetStyle } from '@/components/pipe-presets'
import {
  CollapsibleInspectorGroup,
  FONT_OPTIONS,
  FontFamilySelect,
  compactSelectClass,
} from '@/components/inspector/common'
import {
  CommonFunctionField,
  ComponentEventFunctionField,
  isComponentEventFunctionKey,
} from '@/components/inspector/ComponentFunctionFields'
import { DIALOG_STYLE_PAGES, getDialogBoxSections, type DialogStylePageId } from '@/components/inspector/dialogBoxSections'
import { getLegendSections, LEGEND_STYLE_PAGES, type LegendStylePageId } from '@/components/inspector/legendSections'
import { getToggleButtonSections, getToggleStylePages, type ToggleStylePageId } from '@/components/inspector/toggleButtonSections'
import { getSwitchButtonSections, getSwitchStylePages, type SwitchStylePageId } from '@/components/inspector/switchSections'
import { getSearchBoxSections, getSearchStylePages, type SearchStylePageId } from '@/components/inspector/searchSections'
import { getInputLabelShadowFields, getInputNumberSections, getInputNumberStyleTables, getInputPasswordSections, getInputPasswordStyleTables, getInputSections, getInputStyleTables, getInputTransitionFields } from '@/components/inspector/inputSections'
import { getTextareaSections, getTextareaStyleTables } from '@/components/inspector/textareaSections'
import { getTemplateSelectSections, getTemplateSelectStyleTables } from '@/components/inspector/templateSelectSections'
import { getTemplateMultiSelectSections } from '@/components/inspector/templateMultiSelectSections'
import { TemplateSelectDropdownIconEditor, TemplateSelectDropdownPropertiesEditor } from '@/components/inspector/TemplateSelectStyleTables'
import { TemplateSelectTransitionFields } from '@/components/inspector/TemplateSelectTransitionFields'
import { getMultiSelectSections } from '@/components/inspector/multiSelectSections'
import {
  CheckboxButtonComponentFields,
  CheckboxButtonControlFields,
  CheckboxButtonFunctionFields,
  CheckboxButtonStyleTables,
  CheckboxButtonTooltipFields,
} from '@/components/inspector/CheckboxButtonStyleTables'
import { getCheckboxButtonSections } from '@/components/inspector/checkboxButtonSections'
import { MultiSelectDropdownOptionsFields, MultiSelectStyleTables } from '@/components/inspector/MultiSelectStyleTables'
import { MultiSelectTransitionFields } from '@/components/inspector/MultiSelectTransitionFields'
import { MultiSelectValueField } from '@/components/inspector/MultiSelectValueField'
import { ImagePickerField, ImageUploadControl } from '@/components/inspector/ImagePickerModal'
import { AudioPickerField } from '@/components/inspector/AudioPickerModal'
import { getAreaSelectSections, getAreaSelectStylePages, type AreaSelectStylePageId } from '@/components/inspector/areaSelectSections'
import { AreaSelectDropdownOptionsFields } from '@/components/inspector/AreaSelectDropdownOptionsFields'
import { getCountCardSections, getCountCardStyleTables, getCountCardTransitionFields } from '@/components/inspector/countCardSections'
import { getVideoSections } from '@/components/inspector/videoSections'
import { getButtonSections, getButtonStylePages, type ButtonStylePageId } from '@/components/inspector/buttonSections'
import { getHeatmapSections } from '@/components/inspector/heatmapSections'
import { HeatmapGradientEditor } from '@/components/inspector/HeatmapGradientEditor'
import { WeatherItemsEditor } from '@/components/inspector/WeatherItemsEditor'
import { getWeatherSections } from '@/components/inspector/weatherSections'
import { getVBoxSections } from '@/components/inspector/vBoxSections'
import { getCollapsePanelSections } from '@/components/inspector/collapsePanelSections'
import { getTabBoxSections } from '@/components/inspector/tabBoxSections'
import { getSplitBoxSections } from '@/components/inspector/splitBoxSections'
import { getTextBoxSections } from '@/components/inspector/textBoxSections'
import { TextBoxStyleTables } from '@/components/inspector/TextBoxStyleTables'
import { getTransferBoxSections } from '@/components/inspector/transferBoxSections'
import { getRotatePanelSections } from '@/components/inspector/rotatePanelSections'
import { getTopMenuSections } from '@/components/inspector/topMenuSections'
import { getCalendarBoxSections } from '@/components/inspector/calendarSections'
import { getTimelineBoxSections } from '@/components/inspector/timelineSections'
import { TimelineBaseTables } from '@/components/inspector/TimelineBaseTables'
import { TimelineStyleTables } from '@/components/inspector/TimelineStyleTables'
import { getFlopSections } from '@/components/inspector/flopSections'
import { FlopBaseTables } from '@/components/inspector/FlopBaseTables'
import { FlopStyleTables } from '@/components/inspector/FlopStyleTables'
import { FlopControlTables } from '@/components/inspector/FlopControlTables'
import { getPerspectiveBoxSections } from '@/components/inspector/perspectiveSections'
import { PerspectiveBaseTables } from '@/components/inspector/PerspectiveBaseTables'
import { CalendarBaseTables, CalendarStyleTables } from '@/components/inspector/CalendarTables'
import { CalendarImageUpload } from '@/components/inspector/CalendarImageUpload'
import { TopMenuStyleTables } from '@/components/inspector/TopMenuStyleTables'
import { TopMenuDropdownOptionsFields } from '@/components/inspector/TopMenuDropdownOptionsFields'
import { TopMenuImageUpload } from '@/components/inspector/TopMenuImageUpload'
import { RotatePanelStyleTables } from '@/components/inspector/RotatePanelStyleTables'
import { RotatePanelImageUpload } from '@/components/inspector/RotatePanelImageUpload'
import { TransferStyleTables } from '@/components/inspector/TransferStyleTables'
import { TransferIconUpload } from '@/components/inspector/TransferIconUpload'
import { SplitBoxIconUpload } from '@/components/inspector/SplitBoxIconUpload'
import { TabBoxStyleTables } from '@/components/inspector/TabBoxStyleTables'
import { CollapseLoadingStyleEditor, CollapseSpacingField, CollapseStyleTables } from '@/components/inspector/CollapseStyleTables'
import { getHBoxSections } from '@/components/inspector/hBoxSections'
import { getFlowBoxSections } from '@/components/inspector/flowBoxSections'
import { getCarouselEffectFields, getCarouselSections, getCarouselStyleTables } from '@/components/inspector/carouselSections'
import { getSideMenuSections } from '@/components/inspector/sideMenuSections'
import { getCategoryNavSections } from '@/components/inspector/categoryNavSections'
import { CategoryNavComponentFields, CategoryNavFunctionFields, CategoryNavStyleTables, CategoryNavTooltipFields } from '@/components/inspector/CategoryNavStyleTables'
import { getButtonGroupSections } from '@/components/inspector/buttonGroupSections'
import { ButtonGroupComponentFields, ButtonGroupControlFields, ButtonGroupFunctionFields, ButtonGroupStyleTables, ButtonGroupTooltipFields } from '@/components/inspector/ButtonGroupStyleTables'
import { getSelectSections } from '@/components/inspector/selectSections'
import { getDatePickerSections } from '@/components/inspector/datePickerSections'
import { DatePickerBaseFields, DatePickerControlFields, DatePickerStyleTables } from '@/components/inspector/DatePickerStyleTables'
import { getColorPickerSections } from '@/components/inspector/colorPickerSections'
import { getSliderSections } from '@/components/inspector/sliderSections'
import { SliderBaseFields, SliderControlFields, SliderFunctionFields, SliderStyleFields, SliderTooltipFields } from '@/components/inspector/SliderStyleTables'
import { getRangeSliderSections } from '@/components/inspector/rangeSliderSections'
import { getMultiSliderSections } from '@/components/inspector/multiSliderSections'
import { getArcSliderSections } from '@/components/inspector/arcSliderSections'
import { getArcRangeSliderSections } from '@/components/inspector/arcRangeSliderSections'
import { ArcRangeSliderBaseFields, ArcRangeSliderControlFields, ArcSliderBaseFields, ArcSliderControlFields, MultiSliderBaseFields, MultiSliderControlFields, RangeSliderBaseFields, RangeSliderControlFields } from '@/components/inspector/SliderFamilyTables'
import { getListSections } from '@/components/inspector/listSections'
import { getTreeSections } from '@/components/inspector/treeSections'
import { getTableSections } from '@/components/inspector/tableSections'
import { getTreeTableSections } from '@/components/inspector/treeTableSections'
import { getIconGroupSections } from '@/components/inspector/iconGroupSections'
import { getFormBoxSections } from '@/components/inspector/formBoxSections'
import { getFormInputSections } from '@/components/inspector/formInputSections'
import { getProgressSections } from '@/components/inspector/progressSections'
import { getGaugeSections } from '@/components/inspector/gaugeSections'
import { getPieSections } from '@/components/inspector/pieSections'
import { getRoseSections } from '@/components/inspector/roseSections'
import { getTreeMapSections } from '@/components/inspector/treeMapSections'
import { getSunburstSections } from '@/components/inspector/sunburstSections'
import { getCirclePackSections } from '@/components/inspector/circlePackSections'
import { getButterflyChartSections } from '@/components/inspector/butterflyChartSections'
import { getRankChartSections } from '@/components/inspector/rankChartSections'
import { getSankeyChartSections } from '@/components/inspector/sankeyChartSections'
import { getWordCloudSections } from '@/components/inspector/wordCloudSections'
import { getFunnelSections } from '@/components/inspector/funnelSections'
import { getChordSections } from '@/components/inspector/chordSections'
import { ChordBaseFields, ChordControlFields, ChordFunctionFields, ChordLayoutFields, ChordStyleFields, ChordTooltipFields } from '@/components/inspector/ChordFields'
import { FunnelBaseFields, FunnelControlFields, FunnelFunctionFields, FunnelStyleFields, FunnelTooltipFields } from '@/components/inspector/FunnelFields'
import { WordCloudBaseFields, WordCloudControlFields, WordCloudFunctionFields, WordCloudStyleFields, WordCloudTooltipFields } from '@/components/inspector/WordCloudFields'
import { getAxisChartSections } from '@/components/inspector/axisChartSections'
import { AxisComponentFields, AxisConfigFields, AxisFunctionFields, AxisTooltipFields } from '@/components/inspector/AxisChartFields'
import { RoseAngleFields, RoseBaseFields, RoseControlFields, RoseFunctionFields, RoseRingFields, RoseShapeFields, RoseStyleFields, RoseTooltipFields } from '@/components/inspector/RoseFields'
import { TreeMapBaseFields, TreeMapControlFields, TreeMapFunctionFields, TreeMapStyleFields, TreeMapTooltipFields } from '@/components/inspector/TreeMapFields'
import { SunburstAngleFields, SunburstBaseFields, SunburstControlFields, SunburstFunctionFields, SunburstRingFields, SunburstShapeFields, SunburstStyleFields, SunburstTooltipFields } from '@/components/inspector/SunburstFields'
import { CirclePackBaseFields, CirclePackControlFields, CirclePackFunctionFields, CirclePackStyleFields, CirclePackTooltipFields } from '@/components/inspector/CirclePackFields'
import { ButterflyChartBaseFields, ButterflyChartControlFields, ButterflyChartFocusFields, ButterflyChartFunctionFields, ButterflyChartStyleFields, ButterflyChartTooltipFields, ButterflyChartVisualMapFields } from '@/components/inspector/ButterflyChartFields'
import { RankChartBaseFields, RankChartControlFields, RankChartFunctionFields, RankChartStyleFields } from '@/components/inspector/RankChartFields'
import { SankeyBaseFields, SankeyControlFields, SankeyFunctionFields, SankeyLayoutFields, SankeyStyleFields, SankeyTooltipFields } from '@/components/inspector/SankeyChartFields'
import { getPie3DSections } from '@/components/inspector/pie3dSections'
import { getRingSections } from '@/components/inspector/ringSections'
import { getRadarSections } from '@/components/inspector/radarSections'
import { getTidyTreeSections } from '@/components/inspector/tidyTreeSections'
import { getLineChartSections } from '@/components/inspector/lineChartSections'
import { getAreaChartSections } from '@/components/inspector/areaChartSections'
import { getDotChartSections } from '@/components/inspector/dotChartSections'
import { getBubbleChartSections } from '@/components/inspector/bubbleChartSections'
import { getBarChartSections } from '@/components/inspector/barChartSections'
import { getCandlestickChartSections } from '@/components/inspector/candlestickChartSections'
import { getBoxplotChartSections } from '@/components/inspector/boxplotChartSections'
import { getHBarChartSections } from '@/components/inspector/hbarChartSections'
import { LineChartBaseFields, LineChartFocusFields, LineChartFunctionFields, LineChartTooltipFields, LineChartVisualMapFields } from '@/components/inspector/LineChartFields'
import { LineChartStyleFields } from '@/components/inspector/LineChartStyleFields'
import { AreaChartBaseFields, AreaChartFocusFields, AreaChartFunctionFields, AreaChartStyleFields, AreaChartTooltipFields, AreaChartVisualMapFields } from '@/components/inspector/AreaChartFields'
import { DotChartBaseFields, DotChartControlFields, DotChartFunctionFields, DotChartStyleFields, DotChartTooltipFields } from '@/components/inspector/DotChartFields'
import { BubbleChartBaseFields, BubbleChartControlFields, BubbleChartFunctionFields, BubbleChartStyleFields, BubbleChartTooltipFields } from '@/components/inspector/BubbleChartFields'
import { BarChartBaseFields, BarChartFocusFields, BarChartFunctionFields, BarChartStyleFields, BarChartTooltipFields, BarChartVisualMapFields } from '@/components/inspector/BarChartFields'
import { HBarChartBaseFields, HBarChartFocusFields, HBarChartFunctionFields, HBarChartStyleFields, HBarChartTooltipFields, HBarChartVisualMapFields } from '@/components/inspector/HBarChartFields'
import { CandlestickChartBaseFields, CandlestickChartFocusFields, CandlestickChartFunctionFields, CandlestickChartStyleFields, CandlestickChartTooltipFields, CandlestickChartVisualMapFields } from '@/components/inspector/CandlestickChartFields'
import { BoxplotChartBaseFields, BoxplotChartFocusFields, BoxplotChartFunctionFields, BoxplotChartStyleFields, BoxplotChartTooltipFields, BoxplotChartVisualMapFields } from '@/components/inspector/BoxplotChartFields'
import { TidyTreeControlFields, TidyTreeFunctionFields, TidyTreeLayoutFields, TidyTreeSelectionFields, TidyTreeStyleFields, TidyTreeTooltipFields } from '@/components/inspector/TidyTreeFields'
import { RadarBaseFields, RadarControlFields, RadarCoordinateFields, RadarFunctionFields, RadarStyleFields, RadarTooltipFields } from '@/components/inspector/RadarFields'
import { RingAngleFields, RingBackgroundFields, RingBaseFields, RingControlFields, RingFunctionFields, RingShapeFields, RingStyleFields, RingTooltipFields } from '@/components/inspector/RingFields'
import { getLiquidSections } from '@/components/inspector/liquidSections'
import { LiquidComponentFields, LiquidControlFields, LiquidStyleTables } from '@/components/inspector/LiquidFields'
import { getPaginationSections } from '@/components/inspector/paginationSections'
import { FormBoxAttachFields, FormBoxConfigFields, FormBoxFunctionFields, FormBoxGridFields, FormBoxScrollFields, FormInputBaseFields, FormInputControlFields, FormInputErrorFields, FormInputFormFields, FormInputFunctionFields, FormInputStyleFields, GaugeBaseFields, GaugeControlFields, GaugePointerFields, GaugeValueLineFields, Pie3DAngleFields, Pie3DBaseFields, Pie3DControlFields, Pie3DFunctionFields, Pie3DShapeFields, Pie3DStyleFields, Pie3DTooltipFields, PieAngleFields, PieBaseFields, PieControlFields, PieFunctionFields, PieRingFields, PieShapeFields, PieStyleFields, PieTooltipFields, ProgressBaseFields, ProgressFunctionFields, ProgressStyleFields, IconGroupBaseFields, IconGroupControlFields, IconGroupFunctionFields, IconGroupStyleFields, IconGroupTooltipFields, ListBaseFields, ListControlFields, ListEditFields, ListFunctionFields, ListSelectionFields, ListStyleFields, ListTooltipFields, PaginationBaseFields, PaginationBorderFields, PaginationButtonFields, PaginationControlFields, PaginationFunctionFields, PaginationIconFields, PaginationStyleFields, TableBodyFields, TableFunctionFields, TableHeadFields, TableSelectionFields, TableStyleFields, TableTooltipFields, TreeBaseFields, TreeControlFields, TreeEditFields, TreeFunctionFields, TreeSelectionFields, TreeStyleFields, TreeTableBaseFields, TreeTableControlFields, TreeTableFunctionFields, TreeTableHeadFields, TreeTableSelectionFields, TreeTableStyleFields, TreeTableTooltipFields, TreeTooltipFields } from '@/components/inspector/CollectionStyleTables'
import { ColorPickerBaseFields, ColorPickerControlFields, ColorPickerStyleTables } from '@/components/inspector/ColorPickerStyleTables'
import { SelectBaseFields, SelectControlFields, SelectFunctionFields, SelectStyleTables } from '@/components/inspector/SelectStyleTables'
import { SideMenuComponentFields, SideMenuControlFields, SideMenuFunctionFields, SideMenuStyleTables, SideMenuTooltipFields } from '@/components/inspector/SideMenuStyleTables'
import { FlowTrackStyleEditor } from '@/components/inspector/FlowTrackStyleEditor'
import { VBoxAutoScrollEditor } from '@/components/inspector/VBoxAutoScrollEditor'
import { HBoxScrollStateEditor } from '@/components/inspector/HBoxScrollStateEditor'
import { VBoxSpacingField } from '@/components/inspector/VBoxSpacingField'
import { NodeBasicSection, NodeCommonSections } from '@/components/inspector/nodeCommonSections'
import {
  getWidgetInspectorSections,
  type ComponentStyleSection,
  type FieldSpec,
} from '@/components/widget-inspector-specs'
import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'
import { PropertyBindingDialog } from '@/components/PropertyBindingDialog'
import { useI18n } from '@/providers/I18nProvider'
import { useResourceStore } from '@/store/resource-store'
import { uploadToBackend } from '@/api/upload'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'
import {
  buildNodeComponentEventPatch,
  formatPaintDisplay,
  getWidgetCustomInspectorSections,
  getWidgetDef,
  GradientColorPicker,
  resolveNodeComponentEventCode,
} from '@twin-studio/engine-2d'

import { getResourceStateValue, isDataBindingDisabledType, resolveResourceStateValue, type BindingSlot, type CustomProperty, type Node2D, type Node2DType, type SceneLayer } from '@twin-studio/schema'

export type { ComponentStyleSection }


const SYMBOL_OPTIONS = [
  { value: 'pump', label: '循环液泵' },
  { value: 'valve', label: '电控阀门' },
  { value: 'fan', label: '轴流风机' },
  { value: 'motor', label: '变频电机' },
  { value: 'tank', label: '压力储罐' },
  { value: 'transformer', label: '干式变电' },
  { value: 'sensor', label: '环境探头' },
  { value: 'cooler', label: '循环冷塔' },
  { value: 'hvac', label: '精密空调' },
  { value: 'cabinet', label: '高压配电柜' },
  { value: 'ups', label: '不间断电源' },
  { value: 'pv', label: '光伏发电板' },
  { value: 'charger', label: '直流充电桩' },
  { value: 'camera', label: '安防云台机' },
  { value: 'gate', label: '通道闸机' },
  { value: 'hydrant', label: '消防水栓' },
]

const PIPE_LINE_TYPES = new Set<Node2DType>(['pipe2d', 'line', 'dash-line', 'edge2d', 'arrow', 'double-arrow'])
const BASIC_SHAPE_TYPES = new Set<Node2DType>([
  'rect',
  'round-rect',
  'circle',
  'ellipse',
  'triangle',
  'right-triangle',
  'diamond',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'polygon',
  'star',
  'pentagram',
  'n-star',
  'arc',
])
const SPECIAL_LINE_TYPES = new Set<Node2DType>(['line', 'dash-line', 'edge2d'])
const FLOW_FIELDS: FieldSpec[] = [
  { kind: 'boolean', key: 'flowEnabled', label: '流动' },
  { kind: 'boolean', key: 'flowGradient', label: '渐进色流动' },
  { kind: 'number', key: 'flowStep', label: '步进', min: 1, max: 50, step: 1 },
  { kind: 'number', key: 'flowSpeed', label: '流速', min: 0, max: 20, step: 0.1 },
  { kind: 'number', key: 'flowBeginPercent', label: '起步', min: 0, max: 1, step: 0.05 },
  { kind: 'color', key: 'flowGradientColor', label: '中间色', fallback: '#38bdf8' },
  { kind: 'color', key: 'flowGradientEdgeColor', label: '两端色', fallback: '#0ea5e9' },
  { kind: 'number', key: 'flowGap', label: '间隔', min: 0, max: 100, step: 1 },
  { kind: 'number', key: 'flowLength', label: '长度', min: 2, max: 200, step: 1 },
  { kind: 'number', key: 'flowPrecision', label: '精度', min: 0.1, max: 10, step: 0.1 },
]

const EDGE_ARROW_STYLE_OPTIONS = [
  { value: 'solid', label: '实心三角形' },
  { value: 'concave', label: '凹三角形' },
  { value: 'empty', label: '空心三角形' },
  { value: 'line', label: '线型' },
  { value: 'circle', label: '圆点' },
  { value: 'diamond', label: '菱形' },
  { value: 'double', label: '双三角形一' },
  { value: 'double2', label: '双三角形二' },
  { value: 'doubleLine', label: '双线型一' },
  { value: 'doubleLine2', label: '双线型二' },
]
const POLYGON_TYPES = new Set<Node2DType>(['polygon', 'star', 'pentagram'])
const SLIDER_TYPES = new Set<Node2DType>([
  'slider',
  'range-slider',
  'multi-slider',
  'arc-slider',
  'arc-range-slider',
  'rate',
])
const TEXT_TYPES = new Set<Node2DType>(['text', 'text-box', 'count-card', 'flop'])
const BUTTON_TYPES = new Set<Node2DType>(['button', 'toggle-button', 'button-group', 'switch', 'switch-group', 'hotspot'])
const INPUT_TYPES = new Set<Node2DType>([
  'input',
  'input-number',
  'input-password',
  'input-email',
  'input-url',
  'input-percent',
  'textarea',
  'search-box',
  'date-picker',
  'date-range',
  'datetime-picker',
  'datetime-range',
  'year-picker',
  'month-picker',
  'time-picker',
  'time-range',
  'color-picker',
  'file-upload',
  'drop-upload',
])
const OPTION_INPUT_TYPES = new Set<Node2DType>([
  'select',
  'multi-select',
  'tpl-select',
  'tpl-multi-select',
  'checkbox-button',
  'cascader',
  'list-select',
  'button-group',
  'switch-group',
  'tab-box',
  'top-menu',
  'side-menu',
  'category-nav',
  'carousel',
])
const MEDIA_TYPES = new Set<Node2DType>(['iframe2d', 'video2d', 'audio2d', 'video-wall2d', 'embed-view', 'html-box'])

/**
 * 基础图形 CDP 属性面板：图形（shapeProperty）与虚线（dashLine）两组。
 */
function getCdpShapeSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const t = node.type
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: FieldSpec[] = [
    { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#1e293b' },
    { kind: 'imageUpload', key: 'shapeRepeatImage', label: L('图案叠加', 'Pattern Overlay') },
    {
      kind: 'select',
      key: 'shapeRepeatStretch',
      label: L('拉伸', 'Stretch'),
      visibleWhen: (n) => Boolean(n.shapeRepeatImage),
      options: [
        { value: 'none', label: L('无', 'None') },
        { value: 'fill', label: L('填充', 'Fill') },
        { value: 'uniform', label: L('等比', 'Uniform') },
        { value: 'centerUniform', label: L('中心等比', 'Center Uniform') },
      ],
    },
    {
      kind: 'number',
      key: 'shapeRepeatRotation',
      label: L('角度', 'Angle'),
      min: -360,
      max: 360,
      step: 1,
      visibleWhen: (n) => Boolean(n.shapeRepeatImage),
    },
    ...(t === 'arc'
      ? [{ kind: 'boolean' as const, key: 'closePath' as const, label: L('闭合', 'Close Path') }]
      : []),
    { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 20, step: 1, suffix: 'px' },
    { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
    { kind: 'dashPattern', key: 'borderDashPattern', label: L('边框样式', 'Border Style') },
    {
      kind: 'select',
      key: 'capStyle',
      label: L('线帽样式', 'Cap Style'),
      options: [
        { value: 'butt', label: L('平直', 'Butt') },
        { value: 'round', label: L('圆形', 'Round') },
        { value: 'square', label: L('方型', 'Square') },
      ],
    },
    {
      kind: 'select',
      key: 'joinStyle',
      label: L('交汇样式', 'Join Style'),
      options: [
        { value: 'miter', label: L('尖角', 'Miter') },
        { value: 'round', label: L('圆角', 'Round') },
        { value: 'bevel', label: L('斜角', 'Bevel') },
      ],
    },
    ...(t === 'round-rect'
      ? [{ kind: 'number' as const, key: 'cornerRadius' as const, label: L('圆角半径', 'Corner Radius'), min: 0, max: 100, step: 1 }]
      : []),
    ...(t === 'arc'
      ? [
          { kind: 'number' as const, key: 'startAngle' as const, label: L('起始角度', 'Start Angle'), min: -360, max: 360, step: 1 },
          { kind: 'number' as const, key: 'endAngle' as const, label: L('结束角度', 'End Angle'), min: -360, max: 720, step: 1 },
        ]
      : []),
    ...(t === 'polygon' || t === 'n-star'
      ? [{ kind: 'number' as const, key: 'sides' as const, label: L('边数', 'Sides'), min: 3, max: 24, step: 1 }]
      : []),
    ...(t === 'n-star'
      ? [{ kind: 'number' as const, key: 'starRatio' as const, label: L('内径比例', 'Inner Ratio'), min: 0.05, max: 0.95, step: 0.01 }]
      : []),
  ]
  const dashFields: FieldSpec[] = [
    { kind: 'boolean', key: 'dashEnabled', label: L('虚线', 'Dash') },
    { kind: 'dashPattern', key: 'dashCustomPattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashWidth', label: L('宽度', 'Width'), min: 0, max: 20, step: 1, fallback: 1 },
    { kind: 'color', key: 'dashColor', label: L('颜色', 'Color'), fallback: '#38bdf8' },
    { kind: 'boolean', key: 'dash3d', label: L('立体', '3D') },
    { kind: 'color', key: 'dash3dColor', label: L('立体颜色', '3D Color'), fallback: '#ffffff' },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), min: -100, max: 100, step: 1 },
  ]
  return [
    { id: 'shape-style', title: L('图形', 'Shape'), fields },
    { id: 'shape-dash', title: L('虚线', 'Dash'), fields: dashFields },
  ]
}

/**
 * 声明式组件外观注册表：根据 2D 节点类型返回专属外观配置分区。
 */
export function getComponentStyleSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const t = node.type
  const sections: ComponentStyleSection[] = []
  if (t === 'text') return sections

  if (t === 'chart-pie') return getPieSections(node, locale)
  if (t === 'chart-pie3d') return getPie3DSections(node, locale)
  if (t === 'chart-ring') return getRingSections(node, locale)
  if (t === 'chart-rose') return getRoseSections(node, locale)
  if (t === 'chart-treemap') return getTreeMapSections(node, locale)
  if (t === 'chart-radar') return getRadarSections(node, locale)
  if (t === 'chart-tree') return getTidyTreeSections(node, locale)
  if (t === 'chart-line') return getLineChartSections(node, locale)
  if (t === 'chart-area' || t === 'chart-stacked-area') return getAreaChartSections(node, locale)
  if (t === 'chart-bar' || t === 'chart-stacked-column' || t === 'chart-histogram') return getBarChartSections(node, locale)
  if (t === 'chart-candlestick') return getCandlestickChartSections(node, locale)
  if (t === 'chart-boxplot') return getBoxplotChartSections(node, locale)
  if (t === 'chart-hbar' || t === 'chart-stacked-hbar' || t === 'chart-percent-hbar') return getHBarChartSections(node, locale)
  if (t === 'chart-dot') return getDotChartSections(node, locale)
  if (t === 'chart-bubble') return getBubbleChartSections(node, locale)
  if (t === 'chart-sunburst') return getSunburstSections(node, locale)
  if (t === 'chart-circle-pack') return getCirclePackSections(node, locale)
  if (t === 'chart-butterfly') return getButterflyChartSections(node, locale)
  if (t === 'chart-rank') return getRankChartSections(node, locale)
  if (t === 'chart-sankey') return getSankeyChartSections(node, locale)
  if (t === 'chart-axis') return getAxisChartSections(node, locale)
  if (t === 'chart-wordcloud') return getWordCloudSections(node, locale)
  if (t === 'chart-funnel') return getFunnelSections(node, locale)
  if (t === 'chart-chord') return getChordSections(node, locale)

  // 1. ECharts 图表组件 (32 类：按图表类型细分专属配置，1:1 对标 CDP)
  if (t.startsWith('chart-')) {
    const isLineLike = false
    const isBarLike = false
    const isPieLike = false
    const isScatterLike = t === 'chart-scatter'
    const isCandle = false
    const isTreeOrSankey = false

    sections.push({
      id: 'chart-title-bg',
      title: '标题与底板',
      badge: t.replace('chart-', '').toUpperCase(),
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '留空则隐藏标题' },
        {
          kind: 'cfgSelect',
          key: 'titleAlign',
          label: '标题对齐',
          options: [
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        { kind: 'cfgRange', key: 'titleFontSize', label: '标题字号', min: 10, max: 24, step: 1, fallback: 12, suffix: 'px' },
        { kind: 'color', key: 'textColor', label: '标题文字色', fallback: '#e2e8f0' },
        { kind: 'color', key: 'stroke', label: '主系列色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'range', key: 'cornerRadius', label: '底板圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })

    sections.push({
      id: 'chart-legend',
      title: '图例与提示框',
      fields: [
        { kind: 'boolean', key: 'chartShowLegend', label: '显示图例' },
        ...(node.chartShowLegend
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'legendPosition' as const,
                label: '图例位置',
                options: [
                  { value: 'top', label: '顶部' },
                  { value: 'bottom', label: '底部' },
                  { value: 'left', label: '左侧' },
                  { value: 'right', label: '右侧' },
                ],
              },
              { kind: 'cfgColor' as const, key: 'legendColor' as const, label: '图例文字色', fallback: '#94a3b8' },
            ]
          : []),
        { kind: 'cfgBoolean', key: 'tooltipEnabled', label: '开启悬浮提示', fallback: true },
        ...(node.chartConfig?.tooltipEnabled !== false && (isLineLike || isBarLike || isScatterLike || isCandle)
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'tooltipTrigger' as const,
                label: '提示触发方式',
                options: [
                  { value: 'axis', label: '坐标轴触发' },
                  { value: 'item', label: '数据项触发' },
                ],
              },
              {
                kind: 'cfgSelect' as const,
                key: 'axisPointerType' as const,
                label: '坐标轴指示器',
                options: [
                  { value: 'line', label: '直线指示器' },
                  { value: 'shadow', label: '阴影指示器' },
                  { value: 'cross', label: '十字准星' },
                  { value: 'none', label: '无指示器' },
                ],
              },
            ]
          : []),
      ],
    })

    if (isLineLike) {
      const showSym = node.chartConfig?.showSymbol !== false
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-line-cfg',
        title: '面积折线配置',
        fields: [
          { kind: 'boolean', key: 'chartSmooth', label: '平滑曲线' },
          {
            kind: 'cfgSelect',
            key: 'lineStep',
            label: '阶梯折线',
            options: [
              { value: 'none', label: '普通折线' },
              { value: 'start', label: '前阶梯' },
              { value: 'middle', label: '中阶梯' },
              { value: 'end', label: '后阶梯' },
            ],
          },
          { kind: 'cfgRange', key: 'lineWidth', label: '线条宽度', min: 1, max: 8, step: 1, fallback: 2, suffix: 'px' },
          {
            kind: 'cfgSelect',
            key: 'lineType',
            label: '线条样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'cfgBoolean', key: 'showSymbol', label: '显示数据拐点', fallback: true },
          ...(showSym
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'symbolType' as const,
                  label: '拐点形状',
                  options: [
                    { value: 'circle', label: '圆形' },
                    { value: 'rect', label: '方形' },
                    { value: 'triangle', label: '三角形' },
                    { value: 'diamond', label: '菱形' },
                  ],
                },
                { kind: 'cfgRange' as const, key: 'symbolSize' as const, label: '拐点大小', min: 2, max: 16, step: 1, fallback: 6, suffix: 'px' },
              ]
            : []),
          { kind: 'cfgRange' as const, key: 'areaOpacity' as const, label: '面积透明度', min: 0.05, max: 0.9, step: 0.05, fallback: 0.4 },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'labelPosition' as const,
                  label: '标签位置',
                  options: [
                    { value: 'top', label: '顶部' },
                    { value: 'inside', label: '内部' },
                    { value: 'right', label: '右侧' },
                    { value: 'center', label: '居中' },
                  ],
                },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isBarLike) {
      const showBg = Boolean(node.chartConfig?.showBarBackground)
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-bar-cfg',
        title:
          (t as string) === 'chart-percent-hbar'
            ? '百分比条形配置'
            : (t as string) === 'chart-histogram'
              ? '直方图配置'
              : (t as string) === 'chart-stacked-hbar'
                ? '条形图配置'
                : '柱状图配置',
        fields: [
          { kind: 'cfgRange', key: 'barWidth', label: (t as string) === 'chart-percent-hbar' ? '条形粗细' : '柱条宽度', min: 6, max: 48, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'barRadius', label: '柱条圆角', min: 0, max: 16, step: 1, fallback: 4, suffix: 'px' },
          ...((t as string) === 'chart-percent-hbar'
            ? [
                { kind: 'cfgRange' as const, key: 'percentBarGap' as const, label: '分段间隙', min: 0, max: 12, step: 1, fallback: 0, suffix: 'px' },
                { kind: 'cfgBoolean' as const, key: 'showPercentSign' as const, label: '显示百分号 (%)', fallback: true },
              ]
            : [{ kind: 'cfgRange' as const, key: 'barGap' as const, label: '柱条间距', min: 0, max: 60, step: 4, fallback: (t as string) === 'chart-histogram' ? 4 : 24, suffix: '%' }]),
          { kind: 'cfgColor', key: 'barBorderColor', label: '边框颜色', fallback: '#ffffff' },
          { kind: 'cfgRange', key: 'barBorderWidth', label: '边框宽度', min: 0, max: 6, step: 1, fallback: 0, suffix: 'px' },
          ...((t as string) !== 'chart-percent-hbar'
            ? [
                { kind: 'cfgBoolean' as const, key: 'showBarBackground' as const, label: '显示背景槽', fallback: false },
                ...(showBg ? [{ kind: 'cfgColor' as const, key: 'barBackgroundColor' as const, label: '背景槽颜色', fallback: '#1e293b' }] : []),
              ]
            : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'labelPosition' as const,
                  label: '标签位置',
                  options: [
                    { value: 'top', label: '顶部' },
                    { value: 'inside', label: '内部' },
                    { value: 'right', label: '右侧' },
                    { value: 'center', label: '居中' },
                  ],
                },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isPieLike) {
      const showOuterLbl = node.chartConfig?.showLabel !== false
      const showInnerLbl = Boolean(node.chartConfig?.pieInnerLabelVisible)
      const showBgRing = Boolean(node.chartConfig?.pieShowRing)
      sections.push({
        id: 'chart-pie-layout',
        title: '饼图布局',
        fields: [
          { kind: 'cfgRange', key: 'centerX', label: '圆心 X', min: 15, max: 85, step: 2, fallback: 50, suffix: '%' },
          { kind: 'cfgRange', key: 'centerY', label: '圆心 Y', min: 15, max: 85, step: 2, fallback: 52, suffix: '%' },
          { kind: 'cfgRange', key: 'innerRadius', label: '内半径', min: 0, max: 80, step: 2, fallback: 0, suffix: '%' },
          { kind: 'cfgRange', key: 'outerRadius', label: '外半径', min: 25, max: 92, step: 2, fallback: 70, suffix: '%' },
          { kind: 'cfgBoolean', key: 'pieClockwise', label: '顺时针绘制', fallback: true },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: 0, max: 360, step: 5, fallback: 90, suffix: '°' },
          { kind: 'cfgRange', key: 'pieTotalAngle', label: '总跨度角', min: 60, max: 360, step: 10, fallback: 360, suffix: '°' },
          { kind: 'cfgRange', key: 'pieMinAngle', label: '最小扇区角', min: 0, max: 24, step: 1, fallback: 0, suffix: '°' },
          { kind: 'cfgRange', key: 'padAngle', label: '扇区间隙角', min: 0, max: 15, step: 1, fallback: 0, suffix: '°' },
          { kind: 'cfgBoolean', key: 'pieShowZero', label: '显示零值项', fallback: true },
        ],
      })
      sections.push({
        id: 'chart-pie-style',
        title: '扇区样式与底环',
        fields: [
          { kind: 'cfgColor', key: 'pieBorderColor', label: '扇区边框色', fallback: '#ffffff' },
          { kind: 'cfgRange', key: 'pieBorderWidth', label: '扇区边框宽', min: 0, max: 8, step: 0.5, fallback: 0, suffix: 'px' },
          { kind: 'cfgRange', key: 'pieBorderRadius', label: '扇区圆角', min: 0, max: 16, step: 1, fallback: 2, suffix: 'px' },
          { kind: 'cfgBoolean' as const, key: 'pieShowRing' as const, label: '显示背景底环', fallback: false },
          ...(showBgRing ? [{ kind: 'cfgColor' as const, key: 'pieRingBgColor' as const, label: '底环背景色', fallback: '#1e293b' }] : []),
        ],
      })
      sections.push({
        id: 'chart-pie-labels',
        title: '内外标签与引导线',
        fields: [
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示外部引导标签', fallback: true },
          ...(showOuterLbl
            ? [
                { kind: 'cfgText' as const, key: 'pieOuterLabelFormatter' as const, label: '外标签格式', placeholder: '{b} {d}%' },
                { kind: 'cfgBoolean' as const, key: 'pieAvoidLabelOverlap' as const, label: '防标签重叠', fallback: true },
                { kind: 'cfgRange' as const, key: 'labelLineLength' as const, label: '引导线长度', min: 4, max: 28, step: 2, fallback: 10, suffix: 'px' },
                { kind: 'cfgColor' as const, key: 'pieLabelLineColor' as const, label: '引导线颜色', fallback: '#94a3b8' },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签文字色', fallback: '#cbd5e1' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
          { kind: 'cfgBoolean', key: 'pieInnerLabelVisible', label: '显示扇区内部标签', fallback: false },
          ...(showInnerLbl
            ? [
                { kind: 'cfgText' as const, key: 'pieInnerLabelFormatter' as const, label: '内标签格式', placeholder: '{d}%' },
                { kind: 'cfgColor' as const, key: 'pieInnerLabelColor' as const, label: '内标签颜色', fallback: '#f8fafc' },
              ]
            : []),
        ],
      })
    } else if (isScatterLike) {
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-scatter-cfg',
        title: '散点 / 点图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'symbolType',
            label: '标记形状',
            options: [
              { value: 'circle', label: '圆形' },
              { value: 'rect', label: '方形' },
              { value: 'triangle', label: '三角形' },
              { value: 'diamond', label: '菱形' },
            ],
          },
          { kind: 'cfgRange' as const, key: 'symbolSize' as const, label: '标记大小', min: 4, max: 24, step: 1, fallback: 11, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isCandle) {
      sections.push({
        id: 'chart-candle-cfg',
        title: 'K 线图配置',
        fields: [
          { kind: 'cfgColor', key: 'upColor', label: '阳线颜色 (涨)', fallback: '#22c55e' },
          { kind: 'cfgColor', key: 'downColor', label: '阴线颜色 (跌)', fallback: '#ef4444' },
          { kind: 'cfgBoolean', key: 'candleShowMA', label: '显示均线 (MA5)', fallback: false },
        ],
      })
    } else if (isTreeOrSankey) {
      sections.push({
        id: 'chart-flow-cfg',
        title: '桑基图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'orient',
            label: '布局方向',
            options: [
              { value: 'LR', label: '从左到右' },
              { value: 'TB', label: '从上到下' },
              { value: 'RL', label: '从右到左' },
              { value: 'BT', label: '从下到上' },
            ],
          },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示节点标签', fallback: true },
        ],
      })
    } else {
      sections.push({
        id: 'chart-extra-cfg',
        title: '高级样式配置',
        fields: [
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数据标签', fallback: true },
          { kind: 'boolean', key: 'chartShowGrid', label: '显示网格/辅助线' },
        ],
      })
    }

    // 对所有直角坐标系图表补充「绘图区内边距」(多横轴 xAxisList / 多纵轴 yAxisList 在下方独立动态面板中配置)
    const isCartesian =
      isLineLike ||
      isBarLike ||
      isScatterLike ||
      isCandle
    if (isCartesian) {
      sections.push({
        id: 'chart-padding',
        title: '绘图区内边距',
        fields: [
          { kind: 'cfgRange', key: 'gridPaddingTop', label: '上边距', min: 4, max: 64, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingRight', label: '右边距', min: 4, max: 64, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingBottom', label: '下边距', min: 4, max: 64, step: 2, fallback: 24, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingLeft', label: '左边距', min: 8, max: 88, step: 2, fallback: 36, suffix: 'px' },
        ],
      })
    }

    return sections
  }

  // 1.5 优先命中专属组件属性配置(12 功能 + 14 动画 + 21 数据)
  if (t === 'dialog-box') return getDialogBoxSections()
  if (t === 'legend') return getLegendSections(locale)
  if (t === 'toggle-button') return getToggleButtonSections(locale)
  if (t === 'switch') return getSwitchButtonSections(locale)
  if (t === 'search-box') return getSearchBoxSections(locale)
  if (t === 'input') return getInputSections(locale)
  if (t === 'input-number') return getInputNumberSections(locale)
  if (t === 'input-password') return getInputPasswordSections(locale)
  if (t === 'textarea') return getTextareaSections(locale)
  if (t === 'checkbox-button') return getCheckboxButtonSections(locale)
  if (t === 'multi-select') return getMultiSelectSections(locale)
  if (t === 'tpl-select') return getTemplateSelectSections(node, locale)
  if (t === 'tpl-multi-select') return getTemplateMultiSelectSections(node, locale)
  if (t === 'area-select') return getAreaSelectSections(node, locale)
  if (t === 'count-card') return getCountCardSections(node, locale)
  if (t === 'video2d') return getVideoSections(node, locale)
  if (t === 'button') return getButtonSections(locale)
  if (t === 'heatmap2d') return getHeatmapSections(node, locale)
  if (t === 'weather-ctrl') return getWeatherSections(node, locale)
  if (t === 'v-box') return getVBoxSections(node, locale)
  if (t === 'collapse-panel') return getCollapsePanelSections(node, locale)
  if (t === 'tab-box') return getTabBoxSections(node, locale)
  if (t === 'split-box') return getSplitBoxSections(node, locale)
  if (t === 'carousel') return getCarouselSections(node, locale)
  if (t === 'text-box') return getTextBoxSections(node, locale)
  if (t === 'transfer-box') return getTransferBoxSections(node, locale)
  if (t === 'rotate-panel') return getRotatePanelSections(node, locale)
  if (t === 'top-menu') return getTopMenuSections(node, locale)
  if (t === 'calendar-box') return getCalendarBoxSections(node, locale)
  if (t === 'timeline-box') return getTimelineBoxSections(node, locale)
  if (t === 'flop') return getFlopSections(node, locale)
  if (t === 'perspective-box') return getPerspectiveBoxSections(node, locale)
  if (t === 'side-menu') return getSideMenuSections(node, locale)
  if (t === 'category-nav') return getCategoryNavSections(node, locale)
  if (t === 'button-group') return getButtonGroupSections(node, locale)
  if (t === 'select') return getSelectSections(node, locale)
  if (t === 'date-picker') return getDatePickerSections(node, locale)
  if (t === 'color-picker') return getColorPickerSections(node, locale)
  if (t === 'slider') return getSliderSections(node, locale)
  if (t === 'range-slider') return getRangeSliderSections(node, locale)
  if (t === 'multi-slider') return getMultiSliderSections(node, locale)
  if (t === 'arc-slider') return getArcSliderSections(node, locale)
  if (t === 'arc-range-slider') return getArcRangeSliderSections(node, locale)
  if (t === 'data-list') return getListSections(node, locale)
  if (t === 'data-tree') return getTreeSections(node, locale)
  if (t === 'table') return getTableSections(node, locale)
  if (t === 'tree-table') return getTreeTableSections(node, locale)
  if (t === 'icon-group') return getIconGroupSections(node, locale)
  if (t === 'pagination') return getPaginationSections(node, locale)
  if (t === 'form-box') return getFormBoxSections(node, locale)
  if (t === 'form-input') return getFormInputSections(node, locale)
  if (t === 'h-box') return getHBoxSections(node, locale)
  if (t === 'flow-box') return getFlowBoxSections(node, locale)

  const widgetSpecific = getWidgetCustomInspectorSections(node, locale) ?? getWidgetInspectorSections(node, locale)
  if (widgetSpecific) {
    return widgetSpecific
  }

  // 2. 连线与跨越线(CDP comp.base.edge / comp.base.edgeCross)
  if (t === 'edge' || t === 'cross-line') {
    sections.push({
      id: 'edge-line',
      title: '连线',
      fields: [
        { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 40, step: 1, suffix: 'px' },
        { kind: 'color', key: 'stroke', label: '颜色', fallback: '#38bdf8' },
        {
          kind: 'select',
          key: 'borderPattern',
          label: '样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'edgeGap', label: '间距', min: 0, max: 100, step: 1 },
        { kind: 'boolean', key: 'dashEnabled', label: '启用虚线' },
        {
          kind: 'select',
          key: 'dashPattern',
          label: '虚线样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'dashWidth', label: '虚线宽度', min: 1, max: 20, step: 1 },
        { kind: 'color', key: 'dashColor', label: '虚线颜色', fallback: '#ffffff' },
        { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
        { kind: 'boolean', key: 'border3d', label: '立体' },
        { kind: 'color', key: 'border3dColor', label: '立体颜色', fallback: '#ffffff' },
        { kind: 'boolean', key: 'dash3d', label: '虚线立体' },
        { kind: 'color', key: 'dash3dColor', label: '虚线立体颜色', fallback: '#070A1C' },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'bevel', label: '斜角' },
            { value: 'round', label: '圆角' },
            { value: 'miter', label: '尖角' },
          ],
        },
        { kind: 'range', key: 'edgeWidth', label: '边缘宽度', min: 0, max: 30, step: 1, suffix: 'px' },
        { kind: 'color', key: 'edgeColor', label: '边缘颜色', fallback: '#0b1220' },
        {
          kind: 'select',
          key: 'edgeStyle',
          label: '连线类型',
          options: [
            { value: 'default', label: '默认' },
            { value: 'points', label: '多点' },
            { value: 'boundary', label: '边缘' },
            { value: 'cross', label: '跨越线' },
            { value: 'flex2', label: '弯曲' },
            { value: 'ortho2', label: '正交' },
            { value: 'h.v2', label: '先水平后垂直' },
            { value: 'v.h2', label: '先垂直后水平' },
            { value: 'extend.north2', label: '上延伸' },
            { value: 'extend.south2', label: '下延伸' },
            { value: 'extend.west2', label: '左延伸' },
            { value: 'extend.east2', label: '右延伸' },
          ],
        },
        { kind: 'number', key: 'cornerRadius', label: '圆角半径', min: 0, max: 60, step: 1 },
        ...(node.edgeStyle === 'ortho2' || node.edgeStyle === 'ortho'
          ? [{ kind: 'number' as const, key: 'edgeOrtho' as const, label: '正交比例', min: 0, max: 1, step: 0.01 }]
          : []),
      ],
    })
    const endpointSection = (side: 'source' | 'target', title: string) => {
      const prefix = side === 'source' ? 'edgeSource' : 'edgeTarget'
      return {
        id: `edge-${side}`,
        title,
        fields: [
          { kind: 'number' as const, key: `${prefix}AnchorX` as keyof Node2D, label: '锚点 X', min: 0, max: 1, step: 0.01 },
          { kind: 'number' as const, key: `${prefix}AnchorY` as keyof Node2D, label: '锚点 Y', min: 0, max: 1, step: 0.01 },
          { kind: 'number' as const, key: `${prefix}OffsetX` as keyof Node2D, label: '偏移 X', step: 1 },
          { kind: 'number' as const, key: `${prefix}OffsetY` as keyof Node2D, label: '偏移 Y', step: 1 },
          { kind: 'boolean' as const, key: `${prefix}ArrowShow` as keyof Node2D, label: '箭头显示' },
          {
            kind: 'select' as const,
            key: `${prefix}ArrowStyle` as keyof Node2D,
            label: '箭头样式',
            options: EDGE_ARROW_STYLE_OPTIONS,
          },
          {
            kind: 'number' as const,
            key: `${prefix}ArrowScale` as keyof Node2D,
            label: '箭头缩放',
            min: 0.1,
            max: 10,
            step: 0.1,
          },
        ],
      }
    }
    sections.push(endpointSection('source', '端点(起始)'))
    sections.push(endpointSection('target', '端点(终止)'))
    sections.push({
      id: 'edge-flow',
      title: '流动',
      fields: FLOW_FIELDS,
    })
    return sections
  }

  // 2.05 不规则图形(CDP comp.base.irregular / irregularInspector)
  if (t === 'irregular') {
    sections.push({
      id: 'irregular-style',
      title: '样式',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#9c9c9c' },
      ],
    })
    sections.push({
      id: 'irregular-border',
      title: '边框',
      fields: [
        { kind: 'boolean', key: 'closePath', label: '闭合' },
        { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
        { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 20, step: 1, suffix: 'px' },
        { kind: 'dashPattern', key: 'borderDashPattern', label: '边框样式' },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'miter', label: '尖角' },
            { value: 'round', label: '圆角' },
            { value: 'bevel', label: '斜角' },
          ],
        },
      ],
    })
    sections.push({
      id: 'irregular-flow',
      title: '流动',
      fields: FLOW_FIELDS,
    })
    return sections
  }

  // 2. 基础图形(CDP shapeProperty 图形 + dashLine 虚线)
  if (BASIC_SHAPE_TYPES.has(t)) {
    sections.push(...getCdpShapeSections(node, locale))
    return sections
  }

  // 2.1 母线(CDP comp.base.edgeBus：仅颜色设置)
  if (t === 'bus-line') {
    sections.push({
      id: 'bus-line-color',
      title: '母线',
      fields: [{ kind: 'color', key: 'stroke', label: '颜色', fallback: '#000000' }],
    })
    return sections
  }

  // 2.2 折线类基础组件(虚线连接 / 连线折线)
  if (SPECIAL_LINE_TYPES.has(t)) {
    sections.push({
      id: 'line-style',
      title: '线条',
      fields: [
        { kind: 'color', key: 'stroke', label: '颜色', fallback: '#38bdf8' },
        { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 24, step: 1, suffix: 'px' },
        {
          kind: 'select',
          key: 'borderPattern',
          label: '样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'miter', label: '尖角' },
            { value: 'round', label: '圆角' },
            { value: 'bevel', label: '斜角' },
          ],
        },
        ...(t === 'line' || t === 'dash-line' || t === 'edge2d'
          ? [{ kind: 'boolean' as const, key: 'dashFlow' as const, label: '启用虚线流动' }]
          : []),
      ],
    })
    sections.push({
      id: 'line-dash',
      title: '虚线',
      fields: [
        { kind: 'boolean', key: 'dashEnabled', label: '虚线' },
        {
          kind: 'select',
          key: 'dashPattern',
          label: '虚线样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'dashWidth', label: '宽度', min: 0, max: 20, step: 1 },
        { kind: 'color', key: 'dashColor', label: '颜色', fallback: '#ffffff' },
        { kind: 'boolean', key: 'dash3d', label: '立体' },
        { kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' },
        { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
      ],
    })
    return sections
  }

  // 2. 管线与拓扑连线
  if (PIPE_LINE_TYPES.has(t)) {
    if (t === 'pipe2d') {
      sections.push({
        id: 'pipe2d-line',
        title: '管线',
        fields: [
          { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 40, step: 1, suffix: 'px' },
          { kind: 'boolean', key: 'borderWidthAbsolute', label: '绝对宽度' },
          { kind: 'color', key: 'stroke', label: '颜色', fallback: '#979797' },
          {
            kind: 'select',
            key: 'borderPattern',
            label: '边框样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'boolean', key: 'border3d', label: '立体' },
          { kind: 'color', key: 'border3dColor', label: '立体颜色', fallback: '#ffffff' },
          {
            kind: 'select',
            key: 'capStyle',
            label: '线帽样式',
            options: [
              { value: 'butt', label: '平直' },
              { value: 'round', label: '圆形' },
              { value: 'square', label: '方型' },
            ],
          },
          {
            kind: 'select',
            key: 'joinStyle',
            label: '交汇样式',
            options: [
              { value: 'bevel', label: '斜角' },
              { value: 'round', label: '圆角' },
              { value: 'miter', label: '尖角' },
            ],
          },
          { kind: 'boolean', key: 'dashEnabled', label: '启用虚线' },
          {
            kind: 'select',
            key: 'dashPattern',
            label: '虚线样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'number', key: 'dashWidth', label: '宽度', min: 1, max: 20, step: 1 },
          { kind: 'color', key: 'dashColor', label: '颜色', fallback: '#ffffff' },
          { kind: 'boolean', key: 'dash3d', label: '立体' },
          { kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' },
          { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
          { kind: 'boolean', key: 'dashFlow', label: '启用虚线流动' },
          { kind: 'range', key: 'edgeWidth', label: '边缘宽度', min: 0, max: 30, step: 1, suffix: 'px' },
          { kind: 'color', key: 'edgeColor', label: '边缘颜色', fallback: '#0b1220' },
        ],
      })
      sections.push({
        id: 'pipe2d-flow',
        title: '流动',
        fields: FLOW_FIELDS,
      })
      return sections
    }
    sections.push({
      id: 'line-style',
      title: '管线与连线外观',
      fields: [
        { kind: 'color', key: 'stroke', label: '线条颜色', fallback: '#38bdf8' },
        { kind: 'range', key: 'strokeWidth', label: '线条粗细', min: 1, max: 16, step: 1, suffix: 'px' },
        ...(t === 'dash-line' || t === 'edge2d'
          ? [{ kind: 'boolean' as const, key: 'dashFlow' as const, label: '启用虚线流动' }]
          : []),
        ...(t === 'edge2d'
          ? [
              {
                kind: 'select' as const,
                key: 'edgeStyle' as const,
                label: '连线走向',
                options: [
                  { value: 'straight', label: '直线连接' },
                  { value: 'ortho', label: '正交折线' },
                ],
              },
            ]
          : []),
      ],
    })
    return sections
  }

  if (t === 'progress') return getProgressSections(node, locale)
  if (t === 'liquid') return getLiquidSections(node, locale)

  // 3. 进度条(统一支持线型 / 环形 / 仪表盘缺口，1:1 对标 CDP progress 完整属性)
  if (t === 'ring-progress') {
    const effectiveType = node.chartConfig?.progressType ?? (t === 'ring-progress' ? 'dashboard' : 'line')
    const isLine = effectiveType === 'line'
    const isRing = effectiveType === 'circle'
    const isValueMode = (node.chartConfig?.progressValueMode ?? 'percent') === 'value'
    sections.push({
      id: 'progress-base',
      title: '基础与数值',
      badge: isLine ? '线型进度' : isRing ? '环形进度' : '仪表盘进度',
      fields: [
        {
          kind: 'cfgSelect',
          key: 'progressType',
          label: '进度条类型',
          options: [
            { value: 'line', label: '线型' },
            { value: 'circle', label: '环形' },
            { value: 'dashboard', label: '仪表盘缺口' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'progressValueMode',
          label: '数值模式',
          options: [
            { value: 'percent', label: '百分比模式' },
            { value: 'value', label: '值模式' },
          ],
        },
        ...(isValueMode
          ? [
              { kind: 'number' as const, key: 'value' as const, label: '值', step: 1 },
              { kind: 'cfgRange' as const, key: 'successValue' as const, label: '成功值', min: 0, max: Math.max(1, node.maxValue ?? 100), step: 1, fallback: 0 },
              { kind: 'number' as const, key: 'maxValue' as const, label: '最大值', min: 1, step: 1 },
            ]
          : [
              { kind: 'range' as const, key: 'value' as const, label: '百分比', min: 0, max: 100, step: 1, suffix: '%' },
              { kind: 'cfgRange' as const, key: 'successValue' as const, label: '成功百分比', min: 0, max: 100, step: 1, fallback: 0, suffix: '%' },
            ]),
        { kind: 'cfgBoolean', key: 'roundLinecap', label: '两端圆角', fallback: true },
        { kind: 'text', key: 'text', label: '指标名称', placeholder: '可选标题' },
      ],
    })

    if (isLine) {
      sections.push({
        id: 'progress-line-type',
        title: '线型样式',
        fields: [
          { kind: 'cfgBoolean', key: 'progressVertical', label: '垂直方向', fallback: false },
          {
            kind: 'cfgSelect',
            key: 'progressEndShape',
            label: '末端形状',
            options: [
              { value: 'default', label: '默认(圆角/平口)' },
              { value: 'shear', label: '斜切' },
              { value: 'diamond', label: '菱形箭头' },
            ],
          },
          { kind: 'cfgRange', key: 'progressEndShapeWidth', label: '末端形状宽度', min: 2, max: 32, step: 1, fallback: 10, suffix: 'px' },
          { kind: 'cfgRange', key: 'progressGapToBack', label: '距背景轨内边距', min: 0, max: 10, step: 1, fallback: 0, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启条纹分段', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 24, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'cfgRange', key: 'progressStripeGap', label: '条纹间距', min: 1, max: 20, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    } else if (isRing) {
      sections.push({
        id: 'progress-ring-type',
        title: '环形样式',
        fields: [
          { kind: 'cfgRange', key: 'ringRadius', label: '圆环半径', min: 40, max: 96, step: 2, fallback: 84, suffix: '%' },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: -180, max: 180, step: 5, fallback: -90, suffix: '°' },
          { kind: 'cfgBoolean', key: 'ringClockwise', label: '顺时针方向', fallback: true },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启放射条纹', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'cfgRange', key: 'stripeGapAngle', label: '条纹间隔角', min: 2, max: 24, step: 1, fallback: 6, suffix: '°' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    } else {
      sections.push({
        id: 'progress-dashboard-type',
        title: '仪表盘样式',
        fields: [
          { kind: 'cfgRange', key: 'ringRadius', label: '圆环半径', min: 40, max: 96, step: 2, fallback: 84, suffix: '%' },
          { kind: 'cfgRange', key: 'dashboardOpenAngle', label: '缺口角度', min: 20, max: 240, step: 5, fallback: 90, suffix: '°' },
          {
            kind: 'cfgSelect',
            key: 'dashboardOpenDirection',
            label: '缺口方向',
            options: [
              { value: 'bottom', label: '下方' },
              { value: 'top', label: '上方' },
              { value: 'left', label: '左侧' },
              { value: 'right', label: '右侧' },
            ],
          },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启放射条纹', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'cfgRange', key: 'stripeGapAngle', label: '条纹间隔角', min: 2, max: 24, step: 1, fallback: 6, suffix: '°' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    }

    sections.push({
      id: 'progress-tracks',
      title: '背景线与进度线',
      fields: [
        { kind: 'cfgRange', key: 'backLineWidth', label: '背景轨粗细', min: 4, max: 36, step: 1, fallback: isLine ? 12 : 10, suffix: 'px' },
        { kind: 'cfgColor', key: 'gaugeTrackColor', label: '背景轨颜色', fallback: '#334155' },
        ...(isLine
          ? [{ kind: 'cfgRange' as const, key: 'backLineCornerRadius' as const, label: '背景轨圆角', min: 0, max: 20, step: 1, fallback: 6, suffix: 'px' }]
          : []),
        { kind: 'cfgRange', key: isLine ? 'barWidth' : 'lineWidth', label: '进度线粗细', min: 4, max: 36, step: 1, fallback: isLine ? 12 : 10, suffix: 'px' },
        { kind: 'color', key: 'stroke', label: '进度主色', fallback: '#38bdf8' },
        ...(isLine
          ? [{ kind: 'cfgRange' as const, key: 'barRadius' as const, label: '进度线圆角', min: 0, max: 20, step: 1, fallback: 6, suffix: 'px' }]
          : []),
        { kind: 'cfgColor', key: 'successColor', label: '已完成分段色', fallback: '#22c55e' },
        { kind: 'color', key: 'fill', label: '外框底板色', fallback: '#0f172a' },
      ],
    })

    sections.push({
      id: 'progress-label',
      title: '标签样式',
      fields: [
        { kind: 'cfgBoolean', key: isLine ? 'showLabel' : 'showValueLabel', label: '显示标签', fallback: true },
        ...(isLine
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'progressLabelPos' as const,
                label: '标签位置',
                options: [
                  { value: 'right', label: '右侧' },
                  { value: 'left', label: '左侧' },
                  { value: 'top', label: '顶部' },
                  { value: 'bottom', label: '底部' },
                  { value: 'inside', label: '进度条内部' },
                ],
              },
            ]
          : []),
        { kind: 'cfgText', key: 'valueFormatter', label: '格式化模板', placeholder: '{a}%' },
        { kind: 'cfgColor', key: 'labelColor', label: '标签文字色', fallback: '#e2e8f0' },
        { kind: 'cfgRange', key: 'labelFontSize', label: '标签字号', min: 8, max: 24, step: 1, fallback: isLine ? 12 : 16, suffix: 'px' },
      ],
    })

    return sections
  }

  if (t === 'gauge') return getGaugeSections(node, locale)

  // 4. 文本 / 数字牌 / 翻牌器 / 时钟
  if (TEXT_TYPES.has(t)) {
    sections.push({
      id: 'typography-style',
      title: '字体与排版外观',
      badge: '文本组件',
      fields: [
        { kind: 'text', key: 'text', label: '显示内容', placeholder: '输入文案或数值' },
        { kind: 'range', key: 'fontSize', label: '字号大小', min: 10, max: 64, step: 1, suffix: 'px' },
        {
          kind: 'fontFamilyToggle',
          key: 'fontFamily',
          label: '字体',
          options: [
            { value: '', label: '默认字体' },
            { value: 'Microsoft YaHei', label: '微软雅黑' },
            { value: 'SimHei', label: '黑体' },
            { value: 'SimSun', label: '宋体' },
            { value: 'KaiTi', label: '楷体' },
            { value: 'PingFang SC', label: '苹方' },
            { value: 'Noto Sans SC', label: '思源黑体' },
            { value: 'Arial', label: 'Arial' },
            { value: 'Times New Roman', label: 'Times New Roman' },
            { value: 'Courier New', label: 'Courier New' },
          ],
        },
        {
          kind: 'select',
          key: 'textAlign',
          label: '水平对齐',
          options: [
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '水平居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        {
          kind: 'select',
          key: 'verticalAlign',
          label: '垂直对齐',
          options: [
            { value: 'top', label: '顶部对齐' },
            { value: 'middle', label: '垂直居中' },
            { value: 'bottom', label: '底部对齐' },
          ],
        },
        { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#e2e8f0' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框色', fallback: '#ffffff' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 6. 按钮 / 开关 / 热区
  if (BUTTON_TYPES.has(t)) {
    sections.push({
      id: 'button-style',
      title: '交互控件外观',
      badge: '控制组件',
      fields: [
        { kind: 'text', key: 'text', label: '按钮文案', placeholder: '点击执行' },
        { kind: 'color', key: 'fill', label: '常态背景色', fallback: '#0284c7' },
        { kind: 'color', key: 'stroke', label: '边框 / 图标色', fallback: '#ffffff' },
        { kind: 'color', key: 'hoverColor', label: '悬浮态高亮色', fallback: '#38bdf8' },
        { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 28, step: 1, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 28, step: 1, suffix: 'px' },
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
        ...(OPTION_INPUT_TYPES.has(t)
          ? [{ kind: 'tags' as const, key: 'options' as const, label: '按钮项(逗号分隔)', placeholder: '自动,手动,停止' }]
          : []),
      ],
    })
    return sections
  }

  // 7. 滑块与评分
  if (SLIDER_TYPES.has(t)) {
    sections.push({
      id: 'slider-style',
      title: '滑块 / 评分外观',
      badge: '数值调节',
      fields: [
        { kind: 'text', key: 'text', label: '标签文案', placeholder: '目标设定' },
        { kind: 'range', key: 'value', label: '当前值', min: node.minValue ?? 0, max: node.maxValue ?? (t === 'rate' ? 5 : 100), step: 1 },
        { kind: 'number', key: 'minValue', label: '最小值', step: 1 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 1 },
        { kind: 'color', key: 'stroke', label: '激活滑轨色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
      ],
    })
    return sections
  }

  // 8. 表单输入与选择类组件
  if (INPUT_TYPES.has(t) || OPTION_INPUT_TYPES.has(t)) {
    sections.push({
      id: 'form-style',
      title: '表单与输入外观',
      badge: '表单组件',
      fields: [
        { kind: 'text', key: 'text', label: '标签 / 默认值', placeholder: '字段标题或默认内容' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请输入…' },
        ...(OPTION_INPUT_TYPES.has(t)
          ? [{ kind: 'tags' as const, key: 'options' as const, label: '可选项(逗号分隔)', placeholder: '选项A,选项B,选项C' }]
          : []),
        { kind: 'color', key: 'fill', label: '输入框背景', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框 / 聚焦色', fallback: '#ffffff' },
        { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 24, step: 1, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 20, step: 1, suffix: 'px' },
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
      ],
    })
    return sections
  }

  // 9. 媒体与嵌入视图
  if (MEDIA_TYPES.has(t)) {
    sections.push({
      id: 'media-style',
      title: '媒体与嵌入配置',
      badge: '功能媒体',
      fields: [
        { kind: 'text', key: 'text', label: '标题说明', placeholder: '监控画面 / 网页名称' },
        {
          kind: 'text',
          key: 'mediaUrl',
          label: t === 'iframe2d' || t === 'embed-view' ? '内嵌网页 URL' : '音视频流地址',
          placeholder: 'https://...',
        },
        { kind: 'color', key: 'fill', label: '底板色', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框色', fallback: '#ffffff' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 20, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 10. 图片与图标组件(对标 CDP：图片与图标不含圆角设置)
  if (t === 'image' || t === 'image-card' || t === 'symbol' || t === 'icon-svg') {
    sections.push({
      id: 'media-icon-style',
      title: t === 'symbol' ? '工业矢量图标' : t === 'icon-svg' ? 'SVG 矢量图元' : '图片外观',
      badge: '图标 / 图片',
      fields: [
        ...(t === 'symbol' ? [{ kind: 'select' as const, key: 'symbolId' as const, label: '图标类型', options: SYMBOL_OPTIONS }] : []),
        ...(t === 'image' || t === 'image-card' ? [{ kind: 'imageUpload' as const, key: 'imageUrl' as const, label: '图片地址 / 上传' }] : []),
        { kind: 'text', key: 'text', label: '底部标注', placeholder: '可选文字标签' },
        { kind: 'color', key: 'stroke', label: '主色 / 描边色', fallback: '#ffffff' },
        { kind: 'color', key: 'fill', label: '填充 / 底板色', fallback: '#0f172a' },
      ],
    })
    return sections
  }

  // 11. 动画特效组件
  if (t === 'border-flow' || t.startsWith('anim-')) {
    sections.push({
      id: 'anim-widget-style',
      title: '动画特效外观',
      badge: '动画组件',
      fields: [
        { kind: 'text', key: 'text', label: t === 'anim-marquee' ? '跑马灯滚动文案' : '特效标签', placeholder: '输入显示文案' },
        { kind: 'range', key: 'animSpeed', label: '动画速率倍率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
        { kind: 'color', key: 'stroke', label: '特效主色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 12. 通用几何与预制监控面板/容器兜底
  sections.push({
    id: 'general-style',
    title: t.startsWith('panel') ? '监控面板外观' : '图形与外观样式',
    ...(t.startsWith('panel') ? { badge: '预制面板' } : {}),
    fields: [
      { kind: 'text', key: 'text', label: '显示文本 / 标题', placeholder: '输入显示文本' },
      { kind: 'color', key: 'fill', label: '填充色', fallback: '#1e293b' },
      { kind: 'color', key: 'stroke', label: '描边 / 主色', fallback: '#ffffff' },
      { kind: 'range', key: 'strokeWidth', label: '描边宽度', min: 0, max: 12, step: 1, suffix: 'px' },
      { kind: 'range', key: 'cornerRadius', label: '圆角半径', min: 0, max: 32, step: 1, suffix: 'px' },
      ...(POLYGON_TYPES.has(t) ? [{ kind: 'range' as const, key: 'sides' as const, label: '边数 / 角数', min: 3, max: 12, step: 1 }] : []),
    ],
  })

  return sections
}

function parseWidgetFont(raw: string | undefined, fallback = '20px sans-serif, Arial') {
  const value = (raw ?? '').trim() || fallback
  const tokens = value.split(/\s+/)
  let fontSize = 20
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Number(sizeMatch[1]) || 20
      familyStart = i + 1
      break
    }
    if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
    else if (/^(bold|normal|[1-9]00)$/i.test(token)) {
      const w = token.toLowerCase()
      if (w === 'bold' || Number(w) >= 600) fontWeight = 'bold'
    }
  }
  const fontFamily = familyStart >= 0 && familyStart < tokens.length ? tokens.slice(familyStart).join(' ') : 'sans-serif, Arial'
  return { fontSize, fontWeight, fontStyle, fontFamily }
}

function serializeWidgetFont(parts: ReturnType<typeof parseWidgetFont>) {
  const prefix = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ')
  return `${prefix ? `${prefix} ` : ''}${Math.round(parts.fontSize)}px ${parts.fontFamily.trim() || 'sans-serif, Arial'}`
}

function DashPatternControl({
  label,
  value,
  onChange,
  borderType,
  locale = 'zh-CN',
}: {
  label: string
  value?: number[]
  onChange: (next?: number[]) => void
  borderType?: string
  locale?: string
}) {
  const en = locale === 'en-US'
  const solidAllowed = borderType === undefined || borderType === 'solid'
  const emptyLabel = solidAllowed
    ? en
      ? 'Solid'
      : '实线'
    : borderType === 'dotted'
      ? en
        ? 'Default Dot'
        : '默认点线'
      : en
        ? 'Default Dash'
        : '默认虚线'
  const presets = ['', '16,16', '32,32', '3,3']
  const [draft, setDraft] = useState<string | null>(null)
  const joined = (value ?? []).join(',')
  const selected = draft !== null ? 'custom' : presets.includes(joined) ? joined : 'custom'
  const text = draft ?? joined
  const parseAndApply = (raw: string) => {
    setDraft(raw)
    const parts = raw
      .split(/[,，\s]+/)
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v) && v >= 0)
    onChange(parts.length > 0 ? parts : undefined)
  }
  return (
    <label className="block space-y-1">
      <span className="text-[10px] text-slate-400">{label}</span>
      <div className="flex items-center gap-1.5">
        <select
          value={selected}
          onChange={(e) => {
            const next = e.target.value
            setDraft(null)
            if (next === '') onChange(undefined)
            else if (next === 'custom') onChange([8, 4])
            else onChange(next.split(',').map((v) => Number(v)))
          }}
          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
        >
          <option value="">{emptyLabel}</option>
          <option value="16,16">16,16</option>
          <option value="32,32">32,32</option>
          <option value="3,3">3,3</option>
          <option value="custom">{en ? 'Custom' : '自定义'}</option>
        </select>
        {selected === 'custom' ? (
          <input
            type="text"
            value={text}
            placeholder="如 8,4"
            onChange={(e) => parseAndApply(e.target.value)}
            onBlur={() => setDraft(null)}
            className="w-20 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
          />
        ) : null}
      </div>
    </label>
  )
}

function ColorSchemeField({
  node,
  onChange,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
}) {
  const DEFAULT_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee']
  const PRESETS: Array<{ label: string; colors: string[] }> = [
    { label: '科技蓝绿', colors: ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee'] },
    { label: '暖阳活力', colors: ['#f97316', '#facc15', '#fb7185', '#38bdf8', '#34d399', '#c084fc'] },
    { label: '霓虹青紫', colors: ['#22d3ee', '#818cf8', '#e879f9', '#34d399', '#f472b6', '#60a5fa'] },
    { label: '工业告警', colors: ['#22c55e', '#38bdf8', '#f59e0b', '#ef4444', '#a855f7', '#64748b'] },
  ]
  const colors = node.chartConfig?.colors && node.chartConfig.colors.length > 0 ? node.chartConfig.colors : DEFAULT_COLORS
  const setColors = (next: string[]) =>
    onChange({ chartConfig: { ...(node.chartConfig ?? {}), colors: next } })
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setColors(p.colors)}
            className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-sky-500 hover:text-sky-300"
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {colors.map((c, idx) => (
          <div key={idx} className="flex items-center gap-0.5 rounded border border-slate-800 bg-slate-950 p-0.5">
            <GradientColorPicker
              title={`第 ${idx + 1} 项颜色`}
              value={c}
              fallback="#38bdf8"
              onChange={(next) => setColors(colors.map((item, i) => (i === idx ? next : item)))}
              className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
            />
            {colors.length > 1 ? (
              <button
                type="button"
                title="删除颜色"
                onClick={() => setColors(colors.filter((_, i) => i !== idx))}
                className="px-0.5 text-[10px] text-slate-500 hover:text-rose-400"
              >
                ×
              </button>
            ) : null}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setColors([...colors, DEFAULT_COLORS[colors.length % DEFAULT_COLORS.length]!])}
          className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
        >
          + 加色
        </button>
      </div>
      <p className="text-[10px] text-slate-500">按数据项/系列顺序自动循环取色，外部绑定数据无需返回颜色字段。</p>
    </div>
  )
}

function WidgetImageDropField({
  label,
  value,
  onChange,
  locale = 'zh-CN',
  category = 'image',
}: {
  label: string
  value: string
  onChange: (next: string) => void
  locale?: string
  category?: 'icon' | 'image'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [dragOver, setDragOver] = useState(false)
  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    const url = await uploadToBackend(file, category)
    if (!url) return
    onChange(url)
  }
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          void uploadFile(e.dataTransfer.files?.[0])
        }}
        className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed px-2 py-2 text-center transition-colors ${
          dragOver
            ? 'border-sky-400 bg-sky-500/10 text-sky-300'
            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500 hover:text-sky-300'
        }`}
      >
        {value ? (
          <img src={value} alt={label} className="h-14 max-w-full rounded object-contain" />
        ) : (
          <span className="text-[10px]">{L('拖拽图片到此处或点击上传', 'Drop image here or click to upload')}</span>
        )}
        <span className="text-[9px] text-slate-500">
          {value
            ? L('点击或拖拽替换图片', 'Click or drag to replace image')
            : L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void uploadFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
        >
          {L('清除图片', 'Clear Image')}
        </button>
      ) : null}
    </div>
  )
}

function JsonMultilineField({
  value,
  onChange,
  placeholder,
}: {
  value: unknown
  onChange: (value: unknown) => void
  placeholder?: string
}) {
  const serialized = JSON.stringify(value, null, 2) ?? ''
  const [text, setText] = useState(serialized)
  useEffect(() => {
    setText(serialized)
  }, [serialized])
  return (
    <textarea
      rows={4}
      value={text}
      onChange={(e) => {
        const raw = e.target.value
        setText(raw)
        const trimmed = raw.trim()
        if (!trimmed) return
        try {
          onChange(JSON.parse(trimmed))
        } catch {
        }
      }}
      placeholder={placeholder}
      className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
    />
  )
}

function isFontFamilyKey(key: string): boolean {
  if (/fontWeight|fontStyle|fontSize|lineHeight|alignment/i.test(key)) return false
  return (
    key === 'font' ||
    key === 'fontFamily' ||
    key === 'textFont' ||
    key === 'unitFontFamily' ||
    key === 'prefixFontFamily' ||
    /(?:fontFamily|FontFamily|Font)$/.test(key)
  )
}

export function ComponentStyleInspector({
  node,
  layers,
  sceneNodes = [],
  hasDataBinding,
  iconMode = false,
  stateOptions = [],
  iconActiveState = null,
  onIconActiveStateChange,
  availableIconProps = [],
  onCreateIconProp,
  onChange,
  onEnableDataBinding,
}: {
  node: Node2D
  layers: SceneLayer[]
  sceneNodes?: Node2D[]
  hasDataBinding: boolean
  iconMode?: boolean
  stateOptions?: Array<{ label: string; value: string }>
  iconActiveState?: string | null
  onIconActiveStateChange?: (state: string) => void
  availableIconProps?: CustomProperty[]
  onCreateIconProp?: (prop: CustomProperty) => void
  onChange: (patch: Partial<Node2D>) => void
  onEnableDataBinding: () => void
}) {
  const [bindModal, setBindModal] = useState<{
    property: string
    label: string
    valueType: CustomProperty['type']
  } | null>(null)
  const [codeModal, setCodeModal] = useState<{
    key: string
    title: string
    mode: 'function' | 'html'
    functionArgs?: string
    sampleCode?: string
    value: string
    storage?: 'widgetConfig' | 'eventHandlers'
  } | null>(null)
  const { locale } = useI18n()
  const T = (zh: string, en: string) => (locale === 'en-US' ? en : zh)
  const toggleStylePages = getToggleStylePages(locale)
  const buttonStylePages = getButtonStylePages(locale)
  const fontToggleOptions = FONT_OPTIONS.map((o) => ({
    value: o.value,
    label: locale === 'en-US' ? (o.value === '' ? 'Default Font' : o.label) : o.label,
  }))
  const switchStylePages = getSwitchStylePages(locale)
  const searchStylePages = getSearchStylePages(locale)
  const areaSelectStylePages = getAreaSelectStylePages(locale)

  const editingAssetId = useResourceStore((s) => s.editingAssetId)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)
  useEffect(() => {
    if (node.type !== 'embed-view' && node.widgetConfig?.embedSceneId === undefined) return
    void ensureSceneSummaries()
  }, [node.type, node.widgetConfig?.embedSceneId, ensureSceneSummaries])
  const linkedResourceAsset = useResourceStore((s) =>
    node.type === 'resource-instance' && node.resourceAssetId
      ? s.assets.find((a) => a.id === node.resourceAssetId)
      : undefined,
  )
  const isAssetDesignMode = Boolean(iconMode || editingAssetId)
  const bindings: BindingSlot[] = node.bindings ?? []
  const getBindingFor = (propKey: string) => bindings.find((b) => b.property === propKey)
  const openBindModal = (property: string, label: string, valueType: CustomProperty['type']) => {
    setBindModal({ property, label, valueType })
  }
  const parseBoundAttrs = (binding: BindingSlot | undefined): string[] => {
    if (!binding?.sourceId) return []
    return binding.sourceId
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith('attr@') ? s.slice(5) : s))
  }
  const saveDataSourceBinding = (nextSlot: BindingSlot | null) => {
    if (!bindModal) return
    const filtered = bindings.filter((b) => b.property !== bindModal.property)
    onChange({
      bindings: nextSlot ? [...filtered, { ...nextSlot, property: bindModal.property }] : filtered,
    })
    setBindModal(null)
  }
  const savePropertyBinding = (boundAttrs: string[], expression: string) => {
    if (!bindModal) return
    if (boundAttrs.length === 0 && !expression.trim()) {
      onChange({ bindings: bindings.filter((b) => b.property !== bindModal.property) })
      setBindModal(null)
      return
    }
    const sourceId = boundAttrs.map((k) => `attr@${k}`).join(',')
    const existing = getBindingFor(bindModal.property)
    const nextBindings = existing
      ? bindings.map((b) =>
          b.property === bindModal.property
            ? { ...b, sourceType: 'attr', sourceId, expression: expression.trim() || undefined }
            : b,
        )
      : [
          ...bindings,
          {
            id: `pbind-${Date.now().toString(36)}`,
            property: bindModal.property,
            sourceType: 'attr',
            sourceId,
            expression: expression.trim() || undefined,
          },
        ]
    onChange({ bindings: nextBindings })
    setBindModal(null)
  }

  const renderCommonStateField = () => {
    const stateOptions =
      node.type === 'resource-instance' && linkedResourceAsset
        ? linkedResourceAsset.states.map((state) => ({
            label: state.name,
            value: getResourceStateValue(state),
          }))
        : []
    const currentState =
      node.type === 'resource-instance' && linkedResourceAsset
        ? (resolveResourceStateValue(linkedResourceAsset, node.state) ?? '')
        : ''
    const binding = getBindingFor('state')
    const boundSummary = formatBindingSlotSummary(binding)
    return (
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="block truncate text-[9px] leading-3 text-slate-500">{T('状态', 'State')}</span>
          <button
            type="button"
            title={
              binding
                ? T(`已绑定 ${boundSummary || binding.sourceId}（点击编辑或解绑）`, `Bound to ${boundSummary || binding.sourceId} (click to edit or unbind)`)
                : T('将状态绑定到数据源', 'Bind State to data source')
            }
            onClick={() => openBindModal('state', T('状态', 'State'), 'string')}
            className={`rounded border p-0.5 transition ${
              binding
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-slate-800 bg-slate-950/70 text-slate-500 hover:border-sky-500/60 hover:text-sky-300'
            }`}
          >
            <Link2 className="size-2.5" />
          </button>
        </div>
        <select
          value={currentState}
          disabled={stateOptions.length === 0}
          onChange={(e) => onChange({ state: e.target.value || undefined })}
          className={compactSelectClass}
        >
          {stateOptions.length > 0 ? (
            stateOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          ) : (
            <option value="">&nbsp;</option>
          )}
        </select>
        {binding ? (
          <div className="truncate text-[9px] leading-3 text-emerald-400/90" title={boundSummary || binding.sourceId}>
            {boundSummary || binding.sourceId}
          </div>
        ) : null}
      </div>
    )
  }

  const sections = getComponentStyleSections(node, locale)
  const isImageLike = node.type === 'image' || node.type === 'image-card'
  const isShapeLike =
    iconMode && sections.some((section) => section.id === 'general-style' || section.id === 'line-style')
  const iconSections = iconMode
    ? sections.filter((section) => {
        if (isImageLike && section.id === 'media-icon-style') return false
        if (isShapeLike && (section.id === 'general-style' || section.id === 'line-style')) return false
        return true
      })
    : sections

  const renderFieldControl = (field: FieldSpec) => {
    if (field.kind === 'text') {
      const val = String((node[field.key] as string | undefined) ?? '')
      if (node.type === 'text-box') {
        return (
          <label key={String(field.key)} className="block space-y-1">
            <span className="text-[10px] text-slate-400">{field.label}</span>
            <textarea
              rows={4}
              value={val}
              onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
              placeholder={field.placeholder}
              className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        )
      }
      return (
        <label key={String(field.key)} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'number') {
      const val = Number((node[field.key] as number | undefined) ?? field.fallback ?? 0)
      return (
        <label key={String(field.key)} className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300">{field.label}</span>
          <DraftNumberInput
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onValueChange={(next) => onChange({ [field.key]: next } as Partial<Node2D>)}
            className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100"
          />
        </label>
      )
    }

    if (field.kind === 'range') {
      const fallback = field.key === 'animSpeed' ? 1 : field.min
      const val = Number((node[field.key] as number | undefined) ?? fallback)
      return (
        <label key={String(field.key)} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(1)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => onChange({ [field.key]: Number(e.target.value) } as Partial<Node2D>)}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'color') {
      const raw = String((node[field.key] as string | undefined) ?? field.fallback ?? '#38bdf8')
      const display = formatPaintDisplay(raw, field.fallback ?? '#38bdf8', locale)
      return (
        <div key={String(field.key)} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="max-w-[96px] truncate font-mono text-[10px] text-slate-500" title={display}>{display}</span>
            <GradientColorPicker
              value={raw}
              fallback={field.fallback ?? '#38bdf8'}
              onChange={(next) => onChange({ [field.key]: next } as Partial<Node2D>)}
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'boolean') {
      const checked = Boolean(node[field.key])
      return (
        <label key={String(field.key)} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange({ [field.key]: e.target.checked } as Partial<Node2D>)}
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'select') {
      const keyStr = String(field.key)
      const isBoldKey = keyStr === 'fontWeight' || keyStr.endsWith('FontWeight')
      const isItalicKey = keyStr === 'fontStyle' || keyStr.endsWith('FontStyle')
      if (isBoldKey || isItalicKey) {
        const val = String((node[field.key] as string | undefined) ?? field.options[0]?.value ?? 'normal')
        const active = isBoldKey ? val === 'bold' : val === 'italic'
        return (
          <div key={keyStr} className="flex items-center gap-1.5">
            <span className="text-[9px] text-slate-500">{field.label}</span>
            <button
              type="button"
              title={isBoldKey ? T('加粗', 'Bold') : T('倾斜', 'Italic')}
              aria-pressed={active}
              onClick={() =>
                onChange({ [field.key]: active ? 'normal' : isBoldKey ? 'bold' : 'italic' } as Partial<Node2D>)
              }
              className={`flex h-7 w-9 items-center justify-center rounded border transition-colors ${
                active
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              {isBoldKey ? <Bold className="size-3.5" /> : <Italic className="size-3.5" />}
            </button>
          </div>
        )
      }
      if (isFontFamilyKey(keyStr)) {
        return (
          <label key={String(field.key)} className="block space-y-1">
            <span className="text-[10px] text-slate-400">{field.label}</span>
            <FontFamilySelect
              value={node[field.key]}
              onChange={(value) => onChange({ [field.key]: value } as Partial<Node2D>)}
              locale={locale}
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
            />
          </label>
        )
      }
      const val = String((node[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={String(field.key)} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'tags') {
      const list = (node[field.key] as string[] | undefined) ?? []
      return (
        <label key={field.key} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(',')}
            onChange={(e) => {
              const parts = e.target.value
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean)
              onChange({ [field.key]: parts } as Partial<Node2D>)
            }}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
          />
        </label>
      )
    }

    if (field.kind === 'wVideoChannels') {
      const wc = node.widgetConfig ?? {}
      const defaultGrid = node.type === 'video-wall2d' ? 2 : 1
      const rows = Math.max(1, Math.min(6, Math.round(wc.videoRows ?? defaultGrid)))
      const cols = Math.max(1, Math.min(6, Math.round(wc.videoCols ?? defaultGrid)))
      const count = rows * cols
      const sourceMode = wc.videoSourceMode ?? 'url'
      const rawList = wc.videoChannels ?? []
      const channels = Array.from({ length: count }, (_, i) => ({
        url: rawList[i]?.url ?? (i === 0 ? node.mediaUrl ?? '' : ''),
        deviceId: rawList[i]?.deviceId ?? '',
        channelId: rawList[i]?.channelId ?? '',
        label: rawList[i]?.label ?? '',
      }))
      const updateChannel = (
        idx: number,
        patch: Partial<{ url: string; deviceId: string; channelId: string; label: string }>,
      ) => {
        const next = channels.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch))
        onChange({
          ...(idx === 0 && patch.url !== undefined ? { mediaUrl: patch.url } : {}),
          widgetConfig: {
            ...wc,
            videoChannels: next,
          },
        })
      }
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{field.label}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-sky-300">
              {rows}×{cols} = {count} 路
            </span>
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
            {channels.map((ch, idx) => (
              <div
                key={idx}
                className="space-y-1 rounded border border-slate-800 bg-slate-950/70 p-1.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-medium text-sky-400">
                    画面 {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={ch.label}
                    placeholder={`CAM-${String(idx + 1).padStart(2, '0')}`}
                    onChange={(e) => updateChannel(idx, { label: e.target.value })}
                    className="w-24 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
                  />
                </div>
                {sourceMode === 'device' ? (
                  <div className="grid grid-cols-2 gap-1">
                    <input
                      type="text"
                      value={ch.deviceId}
                      placeholder="设备 ID"
                      onChange={(e) => updateChannel(idx, { deviceId: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                    />
                    <input
                      type="text"
                      value={ch.channelId}
                      placeholder="通道 ID"
                      onChange={(e) => updateChannel(idx, { channelId: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={ch.url}
                    placeholder="视频地址 (HLS / RTSP / WebRTC / MP4)"
                    onChange={(e) => updateChannel(idx, { url: e.target.value })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (field.kind === 'wVideoUrlList' || field.kind === 'wVideoDeviceList') {
      const wc = node.widgetConfig ?? {}
      const en = locale === 'en-US'
      const defaultGrid = node.type === 'video-wall2d' ? 2 : 1
      const rows = Math.max(1, Math.min(6, Math.round(wc.videoSpecsRow ?? wc.videoRows ?? defaultGrid)))
      const cols = Math.max(1, Math.min(6, Math.round(wc.videoSpecsColumn ?? wc.videoCols ?? defaultGrid)))
      const count = rows * cols
      const legacy = wc.videoChannels ?? []
      const rowLabel = (idx: number) => `${en ? 'Screen' : '画面'} ${idx + 1}`
      const patchVideoWall = (patch: Partial<NonNullable<Node2D['widgetConfig']>>) =>
        onChange({ widgetConfig: { ...wc, ...patch } })
      if (field.kind === 'wVideoUrlList') {
        const urls = Array.from({ length: count }, (_, i) =>
          wc.videosURL?.[i] ?? legacy[i]?.url ?? (i === 0 ? node.mediaUrl ?? '' : ''),
        )
        const updateUrl = (idx: number, value: string) => {
          const next = urls.map((url, i) => (i === idx ? value : url))
          patchVideoWall({ videosURL: next })
        }
        return (
          <div key={field.key} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span title={field.label}>{field.label}</span>
              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-sky-300">
                {rows}×{cols} = {count}
              </span>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
              {urls.map((url, idx) => (
                <div key={idx} className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 p-1.5">
                  <span className="w-12 shrink-0 text-[10px] text-sky-400">{rowLabel(idx)}</span>
                  <input
                    type="text"
                    value={url}
                    placeholder={en ? 'Video URL (HLS / RTSP / WebRTC / MP4)' : '视频地址 (HLS / RTSP / WebRTC / MP4)'}
                    title={url || undefined}
                    onChange={(e) => updateUrl(idx, e.target.value)}
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )
      }
      const deviceIds = Array.from({ length: count }, (_, i) =>
        wc.videosId?.[i] ?? legacy[i]?.deviceId ?? (i === 0 ? wc.videoDeviceId ?? '' : ''),
      )
      const channels = Array.from({ length: count }, (_, i) =>
        wc.GBChannel?.[i] ?? legacy[i]?.channelId ?? (i === 0 ? wc.videoChannelId ?? '' : ''),
      )
      const updateDevice = (idx: number, value: string) => {
        const nextIds = deviceIds.map((id, i) => (i === idx ? value : id))
        patchVideoWall({ videosId: nextIds, GBChannel: channels })
      }
      const updateChannel = (idx: number, value: string) => {
        const nextChannels = channels.map((channel, i) => (i === idx ? value : channel))
        patchVideoWall({ videosId: deviceIds, GBChannel: nextChannels })
      }
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
            <span title={field.label}>{field.label}</span>
            <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-sky-300">
              {rows}×{cols} = {count}
            </span>
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
            {deviceIds.map((deviceId, idx) => (
              <div key={idx} className="space-y-1 rounded border border-slate-800 bg-slate-950/70 p-1.5">
                <div className="text-[10px] text-sky-400">{rowLabel(idx)}</div>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="text"
                    value={deviceId}
                    placeholder={en ? 'Device ID' : '设备 ID'}
                    title={deviceId || undefined}
                    onChange={(e) => updateDevice(idx, e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={channels[idx] ?? ''}
                    placeholder={en ? 'Channel ID' : '通道 ID'}
                    title={channels[idx] || undefined}
                    onChange={(e) => updateChannel(idx, e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (field.kind === 'wKeyValue') {
      const wc = node.widgetConfig ?? {}
      const rows = wc.iframeAttrs ?? []
      const updateRows = (next: Array<{ key: string; value: string }>) =>
        onChange({ widgetConfig: { ...wc, iframeAttrs: next } })
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400" title={field.tooltip}>
              {field.label}
            </span>
            <button
              type="button"
              onClick={() => updateRows([...rows, { key: '', value: '' }])}
              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-700"
            >
              + 添加
            </button>
          </div>
          {field.tooltip ? (
            <p className="text-[9px] leading-tight text-slate-500">{field.tooltip}</p>
          ) : null}
          {rows.length > 0 ? (
            <div className="space-y-1">
              {rows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={row.key}
                    placeholder="属性名"
                    onChange={(e) =>
                      updateRows(rows.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))
                    }
                    className="w-24 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={row.value}
                    placeholder="属性值"
                    onChange={(e) =>
                      updateRows(rows.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))
                    }
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => updateRows(rows.filter((_, i) => i !== idx))}
                    className="shrink-0 rounded px-1 py-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    title="删除"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded border border-dashed border-slate-800 py-1.5 text-center text-[10px] text-slate-500">
              暂无自定义属性
            </div>
          )}
        </div>
      )
    }

    if (field.kind === 'wImageUpload') {
      const wc = node.widgetConfig ?? {}
      const carouselIconKeys = new Set([
        'paginationIcon',
        'carouselSelectPagIcon',
        'navigationPreIcon',
        'navigationNextIcon',
        'carouselHoverNavPreIcon',
        'carouselHoverNavNextIcon',
        'carouselActiveNavPreIcon',
        'carouselActiveNavNextIcon',
        'carouselDisabledNavPreIcon',
        'carouselDisabledNavNextIcon',
      ])
      const isIconUpload =
        ((node.type === 'split-box' || node.type === 'border-box') && field.key === 'icon') ||
        (node.type === 'carousel' && carouselIconKeys.has(String(field.key)))
      if (isIconUpload) {
        return (
          <SplitBoxIconUpload
            key={field.key}
            value={String(wc[field.key] ?? '')}
            locale={locale}
            label={field.label}
            onChange={(next) =>
              onChange({
                widgetConfig: { ...wc, [field.key]: next || undefined },
              })
            }
          />
        )
      }
      if (node.type === 'transfer-box' && (field.key === 'checkIcon' || field.key === 'uncheckIcon' || field.key === 'halfcheckIcon')) {
        return (
          <TransferIconUpload
            key={field.key}
            label={field.label}
            value={String(wc[field.key] ?? '')}
            locale={locale}
            kind="icon"
            onChange={(next) =>
              onChange({
                widgetConfig: { ...wc, [field.key]: next || undefined },
              })
            }
          />
        )
      }
      if (node.type === 'rotate-panel' && (field.key === 'backgroundImage' || field.key === 'toolTipImage')) {
        return (
          <RotatePanelImageUpload
            key={field.key}
            label={field.label}
            value={String(wc[field.key] ?? '')}
            locale={locale}
            kind={field.key === 'backgroundImage' ? 'image' : 'icon'}
            onChange={(next) =>
              onChange({
                widgetConfig: { ...wc, [field.key]: next || undefined },
              })
            }
          />
        )
      }
      if (node.type === 'calendar-box' && field.key === 'toolTipImage') {
        return (
          <CalendarImageUpload
            key={field.key}
            label={field.label}
            value={String(wc[field.key] ?? '')}
            locale={locale}
            onChange={(next) =>
              onChange({
                widgetConfig: { ...wc, [field.key]: next || undefined },
              })
            }
          />
        )
      }
      if (node.type === 'top-menu' && field.key === 'toolTipImage') {
        return (
          <TopMenuImageUpload
            key={field.key}
            label={field.label}
            value={String(wc[field.key] ?? '')}
            locale={locale}
            kind="icon"
            onChange={(next) =>
              onChange({
                widgetConfig: { ...wc, [field.key]: next || undefined },
              })
            }
          />
        )
      }
      return (
        <WidgetImageDropField
          key={field.key}
          label={field.label}
          value={String(wc[field.key] ?? '')}
          locale={locale}
          category={isIconUpload || /Icon(?:Image)?$/i.test(String(field.key)) ? 'icon' : 'image'}
          onChange={(next) =>
            onChange({
              widgetConfig: { ...wc, [field.key]: next || undefined },
            })
          }
        />
      )
    }

    if (field.kind === 'wCode') {
      const wc = node.widgetConfig ?? {}
      if (isComponentEventFunctionKey(field.key)) {
        const value = resolveNodeComponentEventCode(node)
        return (
          <ComponentEventFunctionField
            key={field.key}
            label={field.label}
            value={value}
            locale={locale}
            onChange={(next) => {
              onChange(buildNodeComponentEventPatch(node, next))
            }}
          />
        )
      }
      const isTopMenuVisibleFn = field.key === 'isVisible'
      const isCalendarDateSelectableFn = field.key === 'dateSelectableFunc'
      const isTimelineGetContent = field.key === 'getContent'
      const isCarouselItemDraw = field.key === 'carouselItemDraw'
      const isCollapseInfoFunction =
        field.key === 'getToolTipFormatter' || field.key === 'getToolTipSize' || field.key === 'getToolTipAttr' || field.key === 'isDraggable'
      const isTooltipFunction =
        field.key === 'toolTipFormatterCode' || field.key === 'toolTipSizeCode' || field.key === 'toolTipAttrCode'
      const val =
        field.key === 'mediaUrl'
          ? (node.mediaUrl ?? '')
          : String((wc as Record<string, unknown>)[field.key] ?? '')
      const isHtml = field.key === 'mediaUrl'
      const hasContent = val.trim().length > 0
      const isDialogFunction =
        field.key === 'dialogOkCode' || field.key === 'dialogCancelCode' || field.key === 'dialogCloseCode'
      const isLegendFunction = field.key.startsWith('legend') && field.key.endsWith('Code')
      const isClockFunction = field.key === 'clockFormatterCode'
      const functionArgs =
        isTopMenuVisibleFn || isCalendarDateSelectableFn || isTimelineGetContent || isCollapseInfoFunction || isTooltipFunction || isClockFunction
          ? 'info, data, view'
          : isCarouselItemDraw
            ? 'ctx, params, data, view, defaultDraw'
            : field.key === 'viewLoadedCode'
              ? 'view, data, event'
              : isDialogFunction
                ? 'dialog, event'
                : isLegendFunction
                  ? 'item, index, event'
                  : 'iframe, data, event'
      const sampleCode = isHtml
        ? `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  html, body { margin: 0; padding: 12px; width: 100%; height: 100%; box-sizing: border-box; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; }
  h3 { margin: 0 0 6px; font-size: 14px; color: #38bdf8; }
</style>
</head>
<body>
  <h3>自定义 HTML 面板</h3>
  <p>可编写任意 HTML / CSS / JS。</p>
</body>
</html>`
        : isTimelineGetContent
          ? `  // 返回时间节点内容文本\n  return info.data.displayName;`
          : isCalendarDateSelectableFn
            ? `  // 返回该日期是否可选，返回 false 表示禁用\n  return info?.date != null;`
            : isTopMenuVisibleFn
              ? `  // 返回当前菜单项是否可见\n  return info?.label !== '';`
              : isCarouselItemDraw
                ? `  // 自定义轮播项绘制\n  defaultDraw();`
                : isCollapseInfoFunction
                  ? field.key === 'getToolTipFormatter'
                    ? `  // 返回提示文本\n  return info?.label ?? '';`
                    : field.key === 'getToolTipSize'
                      ? `  // 返回提示尺寸\n  return { width: 160, height: 40 };`
                      : field.key === 'getToolTipAttr'
                        ? `  // 返回提示框样式\n  return { background: '#0f172a', color: '#e2e8f0' };`
                        : `  // 返回该面板是否可拖拽\n  return true;`
                  : isTooltipFunction
                    ? field.key === 'toolTipFormatterCode'
                      ? `  // 返回提示文本\n  return info?.label ?? '';`
                      : field.key === 'toolTipSizeCode'
                        ? `  // 返回提示框尺寸\n  return { width: 120, height: 32 };`
                        : `  // 返回提示框样式\n  return { background: '#0f172a', color: '#e2e8f0' };`
                    : field.key === 'viewLoadedCode'
                      ? `  // 嵌入视图加载完成后触发\n  console.log('嵌入视图已加载:', view, data);`
                      : isDialogFunction
                        ? `  // 弹框按钮点击时触发\n  console.log('弹框按钮事件:', dialog, event);`
                        : isLegendFunction
                          ? `  // 图例项尺寸/点击时触发\n  console.log('图例事件:', item, index, event);`
                          : isClockFunction
                            ? `  // 自定义时间格式化函数(info.date 为当前日期)\n  return info.date.toLocaleString();`
                            : `  // IFRAME / HTML 文档加载完成后触发\n  console.log('文档已加载:', iframe, data);`

      if (!isHtml) {
        return (
          <CommonFunctionField
            key={field.key}
            fieldKey={field.key}
            label={field.label}
            value={val}
            locale={locale}
            functionArgs={functionArgs}
            sampleCode={sampleCode}
            onChange={(next) => onChange({ widgetConfig: { ...wc, [field.key]: next } })}
          />
        )
      }

      return (
        <div key={field.key} className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setCodeModal({
                  key: field.key,
                  title: `${node.name} · ${field.label}`,
                  mode: isHtml ? 'html' : 'function',
                  functionArgs,
                  sampleCode,
                  value: val,
                  storage: 'widgetConfig',
                })
              }
              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${
                hasContent
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
              }`}
            >
              <Code2 className="size-3" />
              {isHtml ? (hasContent ? '编辑 HTML' : '编写 HTML') : hasContent ? '已配置函数' : '配置函数'}
            </button>
            {hasContent ? (
              <button
                type="button"
                title="清空"
                onClick={() => {
                  if (field.key === 'mediaUrl') {
                    onChange({ mediaUrl: '' })
                  } else {
                    onChange({ widgetConfig: { ...wc, [field.key]: '' } })
                  }
                }}
                className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
              >
                ×
              </button>
            ) : null}
          </div>
        </div>
      )
    }

    if (field.kind === 'wSceneSelect') {
      const wc = node.widgetConfig ?? {}
      const byCat = useSceneListStore.getState().scenesByCategory
      const currentDocId = useStudioStore.getState().document.id
      const groups: Array<{ label: string; mode: '2d' | '3d'; items: Array<{ id: string; name: string }> }> = [
        {
          label: '工业组态 (2D)',
          mode: '2d',
          items: byCat.scada.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
        {
          label: '数据大屏 (2D)',
          mode: '2d',
          items: byCat.dashboard.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
        {
          label: '3D 场景',
          mode: '3d',
          items: byCat.scene3d.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
      ]
      const currentId = wc.embedSceneId ?? ''
      return (
        <div key={field.key} className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400">{field.label}</span>
            {currentId ? (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    widgetConfig: {
                      ...wc,
                      embedSceneId: undefined,
                      embedSceneName: undefined,
                      embedSceneMode: undefined,
                    },
                  })
                }
                className="text-[10px] text-slate-400 hover:text-rose-400"
              >
                清空
              </button>
            ) : null}
          </div>
          <select
            value={currentId}
            onChange={(e) => {
              const nextId = e.target.value
              if (!nextId) {
                onChange({
                  widgetConfig: {
                    ...wc,
                    embedSceneId: undefined,
                    embedSceneName: undefined,
                    embedSceneMode: undefined,
                  },
                })
                return
              }
              let matchedName = nextId
              let matchedMode: '2d' | '3d' = '2d'
              for (const g of groups) {
                const found = g.items.find((it) => it.id === nextId)
                if (found) {
                  matchedName = found.name
                  matchedMode = g.mode
                  break
                }
              }
              onChange({
                widgetConfig: {
                  ...wc,
                  embedSceneId: nextId,
                  embedSceneName: matchedName,
                  embedSceneMode: matchedMode,
                },
              })
            }}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="">— 请选择嵌入视图场景 —</option>
            {groups.map((g) =>
              g.items.length > 0 ? (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name}
                    </option>
                  ))}
                </optgroup>
              ) : null,
            )}
          </select>
        </div>
      )
    }

    if (field.kind === 'wNodeSelect') {
      const allNodes = useStudioStore.getState().document.nodes2d
      const candidates = allNodes.filter((n) => n.id !== node.id && n.type !== 'edge2d')
      const currentVal = node.widgetConfig?.animTargetNodeId ?? ''
      return (
        <label key={field.key} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={currentVal}
            onChange={(e) =>
              onChange({
                widgetConfig: {
                  ...(node.widgetConfig ?? {}),
                  animTargetNodeId: e.target.value || undefined,
                },
              })
            }
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="">— 请选择画布中的目标节点 —</option>
            {candidates.map((cand) => (
              <option key={cand.id} value={cand.id}>
                {cand.name} ({cand.type})
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'wImageList') {
      const imgs = node.widgetConfig?.frameImages ?? []
      const updateImgs = (next: string[]) =>
        onChange({
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            frameImages: next,
            ...(next.length > 0 ? { frameCount: next.length } : {}),
          },
        })
      const moveImg = (idx: number, delta: -1 | 1) => {
        const target = idx + delta
        if (target < 0 || target >= imgs.length) return
        const next = [...imgs]
        const [moved] = next.splice(idx, 1)
        next.splice(target, 0, moved!)
        updateImgs(next)
      }
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              {field.label}
              {imgs.length > 0 ? <span className="ml-1 text-sky-400">({imgs.length} 帧)</span> : null}
            </span>
            {imgs.length > 0 ? (
              <button
                type="button"
                onClick={() => updateImgs([])}
                className="text-[10px] text-slate-500 hover:text-rose-400"
              >
                清空
              </button>
            ) : null}
          </div>
          <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-sky-500/50 bg-slate-800/80 px-2 py-1.5 text-[11px] text-sky-300 transition hover:border-sky-400 hover:bg-slate-800">
            + 批量上传帧图片(可多选)
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                const fileList = Array.from(e.target.files ?? []).sort((a, b) =>
                  a.name.localeCompare(b.name, undefined, { numeric: true }),
                )
                if (fileList.length === 0) return
                const added: string[] = []
                for (let i = 0; i < fileList.length; i++) {
                  const url = await uploadToBackend(fileList[i]!, 'image')
                  if (url) added.push(url)
                }
                if (added.length > 0) updateImgs([...imgs, ...added])
                e.target.value = ''
              }}
            />
          </label>
          {imgs.length > 0 ? (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-slate-800 bg-slate-950/70 p-1">
              {imgs.map((src, idx) => (
                <div
                  key={`${src.slice(-16)}-${idx}`}
                  className="flex items-center gap-1.5 rounded bg-slate-900/80 px-1.5 py-1"
                >
                  <span className="w-5 shrink-0 font-mono text-[10px] text-slate-500">#{idx + 1}</span>
                  <img
                    src={src}
                    alt={`帧 ${idx + 1}`}
                    className="h-7 w-7 shrink-0 rounded border border-slate-700 bg-slate-950 object-contain"
                  />
                  <span className="min-w-0 flex-1 truncate text-[10px] text-slate-300">第 {idx + 1} 帧</span>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImg(idx, -1)}
                    title="上移"
                    className="rounded px-1 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === imgs.length - 1}
                    onClick={() => moveImg(idx, 1)}
                    title="下移"
                    className="rounded px-1 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => updateImgs(imgs.filter((_, i) => i !== idx))}
                    title="删除"
                    className="rounded px-1 text-[10px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )
    }

    if (field.kind === 'videoUpload') {
      const applyVideoFile = async (file: File | undefined) => {
        if (!file || !file.type.startsWith('video/')) return
        const url = await uploadToBackend(file, 'resource')
        if (!url) return
        onChange({ mediaUrl: url })
      }
      return (
        <div
          key={field.key}
          className="space-y-1.5 rounded border border-dashed border-slate-800 p-1.5"
          onDragOver={(e) => {
            e.preventDefault()
          }}
          onDrop={(e) => {
            e.preventDefault()
            void applyVideoFile(e.dataTransfer.files?.[0])
          }}
        >
          <div className="text-[10px] text-slate-400">{field.label}</div>
          <div className="flex items-center gap-1.5">
            <input
              value={node.mediaUrl ?? ''}
              onChange={(e) => onChange({ mediaUrl: e.target.value })}
              placeholder={field.placeholder}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
            />
            <label className="shrink-0 cursor-pointer rounded border border-slate-700 bg-slate-800 px-1.5 py-1 text-[10px] text-sky-300 hover:border-sky-500">
              选择视频
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  void applyVideoFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          <div className="rounded border border-dashed border-slate-800 bg-slate-950/50 px-1.5 py-1 text-[9px] text-slate-500">
            可拖拽视频文件到此处上传
          </div>
        </div>
      )
    }

    if (field.kind === 'imageUpload') {
      const value = String((node[field.key] as string | undefined) ?? '')
      return (
        <ImageUploadControl
          key={String(field.key)}
          label={field.label}
          name={node.name}
          imageUrl={value}
          locale={locale}
          onChange={(patch) =>
            field.key === 'imageUrl'
              ? onChange(patch)
              : onChange({ [field.key]: patch.imageUrl } as Partial<Node2D>)
          }
        />
      )
    }

    if (field.kind === 'imagePicker') {
      const value = String((node[field.key] as string | undefined) ?? '')
      return (
        <ImagePickerField
          key={String(field.key)}
          label={field.label}
          value={value}
          locale={locale}
          onSelect={(res) =>
            onChange({
              imageUrl: res.imageUrl,
              iconName: res.iconName,
              ...(res.iconName?.startsWith('vector:') && !node.blendColor ? { blendColor: '#38bdf8' } : {}),
            } as Partial<Node2D>)
          }
          onClear={() => onChange({ imageUrl: undefined, iconName: undefined })}
        />
      )
    }

    if (field.kind === 'audioPicker') {
      const value = String((node[field.key] as string | undefined) ?? '')
      return (
        <AudioPickerField
          key={String(field.key)}
          label={field.label}
          value={value}
          locale={locale}
          onChange={(next) => onChange({ mediaUrl: next || undefined } as Partial<Node2D>)}
        />
      )
    }

    if (field.kind === 'fontFamilyToggle') {
      const family = String((node[field.key] as string | undefined) ?? '')
      const isBold = node.fontWeight === 'bold'
      const isItalic = node.fontStyle === 'italic'
      return (
        <div key={String(field.key)} className="flex items-end gap-1">
          <label className="block min-w-0 flex-1 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{field.label}</span>
            <FontFamilySelect
              value={family}
              onChange={(value) => onChange({ [field.key]: value } as Partial<Node2D>)}
              locale={locale}
            />
          </label>
          <button
            type="button"
            title={T('加粗', 'Bold')}
            aria-pressed={isBold}
            onClick={() => onChange({ fontWeight: isBold ? 'normal' : 'bold' })}
            className={`flex h-7 w-8 shrink-0 items-center justify-center rounded border transition-colors ${
              isBold
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            title={T('倾斜', 'Italic')}
            aria-pressed={isItalic}
            onClick={() => onChange({ fontStyle: isItalic ? 'normal' : 'italic' })}
            className={`flex h-7 w-8 shrink-0 items-center justify-center rounded border transition-colors ${
              isItalic
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Italic className="size-3.5" />
          </button>
        </div>
      )
    }

    if (field.kind === 'fontEditor') {
      const family = String(node.fontFamily ?? '')
      const size = Number(node.fontSize ?? 14)
      const isBold = node.fontWeight === 'bold'
      const isItalic = node.fontStyle === 'italic'
      return (
        <div key={String(field.key)} className="space-y-1.5">
          <span className="block text-[10px] text-slate-400">{field.label}</span>
          <div className="flex items-end gap-1.5">
            <label className="block min-w-0 flex-1 space-y-0.5">
              <FontFamilySelect
                value={family}
                onChange={(value) => onChange({ fontFamily: value })}
                locale={locale}
              />
            </label>
            <button
              type="button"
              title={T('加粗', 'Bold')}
              aria-label={T('加粗', 'Bold')}
              aria-pressed={isBold}
              onClick={() => onChange({ fontWeight: isBold ? 'normal' : 'bold' })}
              className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                isBold ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              <Bold className="size-3.5" />
            </button>
            <button
              type="button"
              title={T('倾斜', 'Italic')}
              aria-label={T('倾斜', 'Italic')}
              aria-pressed={isItalic}
              onClick={() => onChange({ fontStyle: isItalic ? 'normal' : 'italic' })}
              className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                isItalic ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              <Italic className="size-3.5" />
            </button>
          </div>
          <label className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] text-slate-400">{T('字号', 'Size')}</span>
            <input
              type="range"
              min={6}
              max={96}
              step={1}
              value={size}
              onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              className="min-w-0 flex-1 accent-sky-500"
            />
            <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{size}px</span>
          </label>
        </div>
      )
    }

    const patchChartCfg = (patch: Partial<NonNullable<Node2D['chartConfig']>>) => {
      const extra: Partial<Node2D> = {}
      if ((node.type === 'progress' || node.type === 'ring-progress') && patch.progressType) {
        if ((patch.progressType === 'circle' || patch.progressType === 'dashboard') && node.height < 96) {
          extra.width = 156
          extra.height = 156
        } else if (patch.progressType === 'line' && node.height >= 120 && node.width <= 180) {
          extra.width = 240
          extra.height = 36
        }
      }
      onChange({ ...extra, chartConfig: { ...(node.chartConfig ?? {}), ...patch } })
    }

    if (field.kind === 'cfgText') {
      const val = String((node.chartConfig?.[field.key] as string | undefined) ?? '')
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.value })}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'cfgRange') {
      const val = Number((node.chartConfig?.[field.key] as number | undefined) ?? field.fallback)
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(2)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: Number(e.target.value) })}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'cfgColor') {
      const raw = String((node.chartConfig?.[field.key] as string | undefined) ?? field.fallback)
      const display = formatPaintDisplay(raw, field.fallback ?? '#38bdf8', locale)
      return (
        <div key={`cfg-${String(field.key)}`} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="max-w-[96px] truncate font-mono text-[10px] text-slate-500" title={display}>{display}</span>
            <GradientColorPicker
              value={raw}
              fallback={field.fallback}
              onChange={(next) => patchChartCfg({ [field.key]: next })}
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'cfgBoolean') {
      const raw = node.chartConfig?.[field.key] as boolean | undefined
      const checked = raw !== undefined ? raw : Boolean(field.fallback)
      return (
        <label key={`cfg-${String(field.key)}`} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.checked })}
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'cfgSelect') {
      const val = String((node.chartConfig?.[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    const patchWidgetCfg = (patch: Partial<NonNullable<Node2D['widgetConfig']>>) => {
      onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } })
    }

    if (field.kind === 'wText') {
      const val = String((node.widgetConfig?.[field.key] as string | undefined) ?? '')
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wMultiline') {
      const rawValue = node.widgetConfig?.[field.key]
      const isStructured = rawValue !== null && typeof rawValue === 'object'
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          {isStructured ? (
            <JsonMultilineField
              value={rawValue}
              placeholder={field.placeholder}
              onChange={(value) => patchWidgetCfg({ [field.key]: value as never })}
            />
          ) : (
            <textarea
              rows={3}
              value={String(rawValue ?? '')}
              onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
              placeholder={field.placeholder}
              className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
            />
          )}
        </label>
      )
    }

    if (field.kind === 'wFont') {
      const raw = String((node.widgetConfig?.[field.key] as string | undefined) ?? field.fallback ?? '20px sans-serif, Arial')
      const parts = parseWidgetFont(raw, field.fallback)
      const update = (patch: Partial<typeof parts>) =>
        patchWidgetCfg({ [field.key]: serializeWidgetFont({ ...parts, ...patch }) })
      return (
        <div key={`w-${String(field.key)}`} className="space-y-1.5">
          <span className="block text-[10px] text-slate-400">{field.label}</span>
          <div className="flex items-end gap-1.5">
            <label className="block min-w-0 flex-1 space-y-0.5">
              <FontFamilySelect
                value={parts.fontFamily}
                onChange={(value) => update({ fontFamily: value })}
                locale={locale}
              />
            </label>
            <button
              type="button"
              title={T('加粗', 'Bold')}
              aria-label={T('加粗', 'Bold')}
              aria-pressed={parts.fontWeight === 'bold'}
              onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
              className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                parts.fontWeight === 'bold'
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
              aria-pressed={parts.fontStyle === 'italic'}
              onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
              className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                parts.fontStyle === 'italic'
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              <Italic className="size-3.5" />
            </button>
          </div>
          <label className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] text-slate-400">{T('字号', 'Size')}</span>
            <input
              type="range"
              min={6}
              max={96}
              step={1}
              value={parts.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              className="min-w-0 flex-1 accent-sky-500"
            />
            <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
          </label>
        </div>
      )
    }

    if (field.kind === 'wNumber') {
      const rawValue = node.widgetConfig?.[field.key]
      const uniformArray =
        node.type === 'border-box' &&
        (field.key === 'layoutSplitterSize' || field.key === 'iconWidth' || field.key === 'iconHeight')
      const rawNumber = uniformArray
        ? Array.isArray(rawValue)
          ? rawValue[0]
          : rawValue
        : rawValue
      const val = Number((rawNumber as number | undefined) ?? field.fallback ?? 0)
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <DraftNumberInput
            value={val}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            onValueChange={(next) =>
              patchWidgetCfg({
                [field.key]: uniformArray ? [next, next, next, next] : next,
              })
            }
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wRange') {
      const val = Number((node.widgetConfig?.[field.key] as number | undefined) ?? field.fallback)
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(2)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: Number(e.target.value) })}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wColor') {
      const rawValue = node.widgetConfig?.[field.key]
      const uniformArray = node.type === 'border-box' && field.key === 'splitterColor'
      const rawColor = uniformArray
        ? Array.isArray(rawValue)
          ? rawValue[0]
          : rawValue
        : rawValue
      const raw = String((rawColor as string | undefined) ?? field.fallback)
      const display = formatPaintDisplay(raw, field.fallback ?? '#38bdf8', locale)
      return (
        <div key={`w-${String(field.key)}`} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="max-w-[96px] truncate font-mono text-[10px] text-slate-500" title={display}>{display}</span>
            <GradientColorPicker
              value={raw}
              fallback={field.fallback}
              onChange={(next) =>
                patchWidgetCfg({
                  [field.key]: uniformArray ? [next, next, next, next] : next,
                })
              }
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'wBoolean') {
      const rawValue = node.widgetConfig?.[field.key]
      const uniformArray =
        node.type === 'border-box' &&
        (field.key === 'layoutSplitterVisible' || field.key === 'splitterResizable' || field.key === 'iconVisible')
      const rawBool = uniformArray
        ? Array.isArray(rawValue)
          ? rawValue[0]
          : rawValue
        : rawValue
      const checked = rawBool !== undefined ? Boolean(rawBool) : Boolean(field.fallback)
      return (
        <label key={`w-${String(field.key)}`} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: uniformArray
                  ? [e.target.checked, e.target.checked, e.target.checked, e.target.checked]
                  : e.target.checked,
              })
            }
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'wFontFamilyToggle') {
      const wc = node.widgetConfig ?? {}
      const family = String(wc[field.key] ?? '')
      const weight = wc[field.weightKey] ?? 'normal'
      const style = wc[field.styleKey] ?? 'normal'
      const patch = (patchValue: Record<string, unknown>) =>
        onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patchValue } })
      return (
        <div key={String(field.key)} className="flex items-end gap-1.5">
          <label className="block min-w-0 flex-1 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">{field.label}</span>
            <FontFamilySelect
              value={family}
              onChange={(value) => patch({ [field.key]: value })}
              locale={locale}
            />
          </label>
          <button
            type="button"
            title={T('加粗', 'Bold')}
            aria-label={T('加粗', 'Bold')}
            aria-pressed={weight === 'bold'}
            onClick={() => patch({ [field.weightKey]: weight === 'bold' ? 'normal' : 'bold' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              weight === 'bold'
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
            aria-pressed={style === 'italic'}
            onClick={() => patch({ [field.styleKey]: style === 'italic' ? 'normal' : 'italic' })}
            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
              style === 'italic'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Italic className="size-3.5" />
          </button>
        </div>
      )
    }

    if (field.kind === 'wSelect') {
      const keyStr = String(field.key)
      const isBoldKey = keyStr === 'fontWeight' || keyStr.endsWith('FontWeight')
      const isItalicKey = keyStr === 'fontStyle' || keyStr.endsWith('FontStyle')
      if (isBoldKey || isItalicKey) {
        const val = String((node.widgetConfig?.[field.key] as string | undefined) ?? field.options[0]?.value ?? 'normal')
        const active = isBoldKey ? val === 'bold' : val === 'italic'
        return (
          <div key={`w-${keyStr}`} className="flex items-center gap-1.5">
            <span className="text-[9px] text-slate-500">{field.label}</span>
            <button
              type="button"
              title={isBoldKey ? T('加粗', 'Bold') : T('倾斜', 'Italic')}
              aria-pressed={active}
              onClick={() =>
                patchWidgetCfg({ [field.key]: active ? 'normal' : isBoldKey ? 'bold' : 'italic' })
              }
              className={`flex h-7 w-9 items-center justify-center rounded border transition-colors ${
                active
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              {isBoldKey ? <Bold className="size-3.5" /> : <Italic className="size-3.5" />}
            </button>
          </div>
        )
      }
      if (isFontFamilyKey(keyStr)) {
        return (
          <label key={`w-${String(field.key)}`} className="block space-y-1">
            <span className="text-[10px] text-slate-400">{field.label}</span>
            <FontFamilySelect
              value={node.widgetConfig?.[field.key]}
              onChange={(value) => patchWidgetCfg({ [field.key]: value })}
              locale={locale}
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
            />
          </label>
        )
      }
      const val = String((node.widgetConfig?.[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'wNumberList') {
      const list = (node.widgetConfig?.[field.key] as number[] | undefined) ?? []
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(', ')}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: e.target.value
                  .split(/[,，]/)
                  .map((s) => Number(s.trim()))
                  .filter((n) => Number.isFinite(n)),
              })
            }
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wBooleanList') {
      const list = (node.widgetConfig?.[field.key] as boolean[] | undefined) ?? []
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.map((v) => (v ? 'true' : 'false')).join(', ')}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: e.target.value
                  .split(/[,，]/)
                  .map((s) => s.trim().toLowerCase())
                  .filter((s) => s === 'true' || s === 'false')
                  .map((s) => s === 'true'),
              })
            }
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wColorList') {
      const list = (node.widgetConfig?.[field.key] as string[] | undefined) ?? []
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(', ')}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: e.target.value
                  .split(/[,，]/)
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'flowSpacing') {
      const wc = node.widgetConfig ?? {}
      const spacingLabels: [string, string, string, string] =
        locale === 'en-US' ? ['Top', 'Right', 'Bottom', 'Left'] : ['上', '右', '下', '左']
      return (
        <VBoxSpacingField
          key={field.key}
          label={field.label}
          value={wc[field.key]}
          itemLabels={spacingLabels}
          onChange={(next) =>
            onChange({
              widgetConfig: {
                ...wc,
                [field.key]: next,
              },
            })
          }
        />
      )
    }

    if (field.kind === 'flowTrackStyle') {
      return (
        <FlowTrackStyleEditor
          key={field.key}
          node={node}
          onChange={onChange}
          locale={locale}
        />
      )
    }

    if (field.kind === 'collapseSpacing') {
      const wc = node.widgetConfig ?? {}
      return (
        <CollapseSpacingField
          key={field.key}
          label={field.label}
          value={wc[field.key]}
          locale={locale}
          onChange={(next) =>
            onChange({
              widgetConfig: {
                ...wc,
                [field.key]: next,
              },
            })
          }
        />
      )
    }

    if (field.kind === 'vBoxSpacing') {
      const wc = node.widgetConfig ?? {}
      return (
        <VBoxSpacingField
          key={field.key}
          label={field.label}
          value={wc[field.key]}
          itemLabels={field.itemLabels}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={(next) =>
            onChange({
              widgetConfig: {
                ...wc,
                [field.key]: next,
              },
            })
          }
        />
      )
    }

    if (field.kind === 'vBoxAutoScroll') {
      return (
        <VBoxAutoScrollEditor
          key={field.key}
          node={node}
          onChange={onChange}
          locale={locale}
          label={field.label}
        />
      )
    }

    if (field.kind === 'wTags') {
      const list = (node.widgetConfig?.[field.key] as string[] | undefined) ?? []
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(', ')}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: e.target.value
                  .split(/[,，]/)
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'dashPattern') {
      const value = node[field.key]
      return (
        <DashPatternControl
          key={field.key}
          label={field.label}
          value={
            Array.isArray(value)
              ? value
              : field.key === 'dashCustomPattern'
                ? [8, 4]
                : undefined
          }
          borderType={
            field.key === 'borderDashPattern' && typeof node.widgetConfig?.borderType === 'string'
              ? node.widgetConfig.borderType
              : undefined
          }
          locale={locale}
          onChange={(next) =>
            onChange({
              [field.key]: field.key === 'dashCustomPattern' && next === undefined ? [] : next,
            } as Partial<Node2D>)
          }
        />
      )
    }

    return null
  }

  const resolveFieldBindMeta = (field: FieldSpec): { property: string; label: string; valueType: CustomProperty['type'] } => {
    const prefix =
      field.kind.startsWith('cfg')
        ? 'chartConfig.'
        : field.kind.startsWith('w') || field.kind.startsWith('vBox')
          ? 'widgetConfig.'
          : ''
    const property = `${prefix}${String(field.key)}`
    const valueType: CustomProperty['type'] =
      field.kind === 'number' || field.kind === 'range' || field.kind === 'cfgRange' || field.kind === 'wNumber' || field.kind === 'wRange'
        ? 'number'
        : field.kind === 'boolean' || field.kind === 'cfgBoolean' || field.kind === 'wBoolean'
          ? 'boolean'
          : field.kind === 'color' || field.kind === 'cfgColor' || field.kind === 'wColor'
            ? 'color'
            : 'string'
    return { property, label: field.label, valueType }
  }

  const renderField = (field: FieldSpec) => {
    if (field.visibleWhen && !field.visibleWhen(node)) return null
    const control = renderFieldControl(field)
    if (!control) return null
    const fieldBindable = field.kind === 'imagePicker' && field.bindable
    if (!isAssetDesignMode && !fieldBindable) return control
    const meta = resolveFieldBindMeta(field)
    const bound = getBindingFor(meta.property)
    const boundKeys = parseBoundAttrs(bound)
    const primaryProp = boundKeys.length === 1 ? availableIconProps.find((p) => p.key === boundKeys[0]) : undefined
    const boundSummary = formatBindingSlotSummary(bound)
    return (
      <div key={`wrap-${meta.property}`} className="space-y-0.5">
        <div className="flex items-end gap-1">
          <div className="min-w-0 flex-1">{control}</div>
          <button
            type="button"
            title={
              bound
                ? T(`已绑定 ${boundSummary || bound.sourceId}(点击编辑或解绑)`, `Bound to ${boundSummary || bound.sourceId} (click to edit or unbind)`)
                : isAssetDesignMode
                  ? T(`将「${meta.label}」绑定到资产属性 (attr@)`, `Bind "${meta.label}" to asset property (attr@)`)
                  : T(`将「${meta.label}」绑定到数据源`, `Bind "${meta.label}" to data source`)
            }
            onClick={() => openBindModal(meta.property, meta.label, meta.valueType)}
            className={`shrink-0 rounded border p-1 transition ${
              bound
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-slate-800 bg-slate-950/70 text-slate-500 hover:border-sky-500/60 hover:text-sky-300'
            }`}
          >
            <Link2 className="size-3" />
          </button>
        </div>
        {bound ? (
          <div className="flex items-center justify-between gap-1 pl-0.5 text-[10px] text-emerald-400/90">
            <span className="truncate font-mono">{bound.sourceId}</span>
            {primaryProp !== undefined ? (
              <span className="truncate text-slate-400" title={String(primaryProp.value ?? '')}>
                当前值: {String(primaryProp.value ?? '') || '—'}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    )
  }

  const renderPipePresets = () => (
    <div className="space-y-1">
      <span className="block text-[9px] leading-3 text-slate-500">预置样式</span>
      <div className="grid grid-cols-4 gap-1">
        {PIPE_PRESET_IDS.map((id) => {
          const style = resolvePipePresetStyle(id, 2)
          const strokeWidth = Math.max(1, Math.min(5, Number(style.strokeWidth ?? 2)))
          const strokeDash = style.borderDashPattern?.map((n) => Math.max(0.5, n * 0.4)).join(' ')
          const dashStroke = style.dashCustomPattern?.map((n) => Math.max(0.5, n * 0.4)).join(' ')
          const dashWidth = Math.max(1, Math.min(5, Number(style.dashWidth ?? 2)))
          const flowStroke = style.flowGradientColor || '#38bdf8'
          const flowDash = `${Math.max(1, Number(style.flowLength ?? 4) * 0.35)} ${Math.max(1, Number(style.flowGap ?? 8) * 0.35)}`
          const selected = node.pipelinePreset === id
          return (
            <button
              key={id}
              type="button"
              title={`预置样式 ${id}`}
              onClick={() => onChange(buildPipePresetPatch(id, node))}
              className={`flex h-7 items-center justify-center rounded border p-0.5 transition-colors ${
                selected
                  ? 'border-sky-500 bg-sky-500/20'
                  : 'border-slate-700 bg-slate-950 hover:border-sky-500/70'
              }`}
            >
              <svg viewBox="0 0 64 20" className="h-full w-full" aria-hidden="true">
                <line
                  x1="5"
                  y1="10"
                  x2="59"
                  y2="10"
                  stroke={style.stroke || '#38bdf8'}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDash || undefined}
                  strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                />
                {style.border3d ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.border3dColor || '#ffffff'}
                    strokeWidth={Math.max(0.8, strokeWidth * 0.35)}
                    strokeDasharray={strokeDash || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.dashEnabled ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.dashColor || '#ffffff'}
                    strokeWidth={dashWidth}
                    strokeDasharray={dashStroke || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.dashEnabled && style.dash3d ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.dash3dColor || '#070A1C'}
                    strokeWidth={Math.max(0.8, dashWidth * 0.35)}
                    strokeDasharray={dashStroke || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.flowEnabled && id === 22
                  ? [18, 34, 50].map((x) => (
                      <polygon
                        key={`arrow-${x}`}
                        points={`${x + 5},10 ${x - 1},7.5 ${x - 1},12.5`}
                        fill={flowStroke}
                      />
                    ))
                  : null}
                {style.flowEnabled && id !== 22 ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={flowStroke}
                    strokeWidth={Math.max(1.5, strokeWidth * 0.65)}
                    strokeDasharray={flowDash}
                    strokeLinecap="butt"
                  />
                ) : null}
              </svg>
            </button>
          )
        })}
      </div>
    </div>
  )

  const renderSections = (list: ComponentStyleSection[]) =>
    list.map((section) => {
      if (node.type === 'select') {
        if (section.id === 'select-base') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SelectBaseFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'select-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SelectControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'select-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SelectStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'select-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SelectFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'checkbox-button') {
        if (section.id === 'checkbox-button-component') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CheckboxButtonComponentFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'checkbox-button-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CheckboxButtonControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'checkbox-button-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CheckboxButtonStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'checkbox-button-tooltip') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CheckboxButtonTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'checkbox-button-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CheckboxButtonFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'date-picker') {
        if (section.id === 'date-picker-base') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <DatePickerBaseFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'date-picker-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <DatePickerControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'date-picker-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <DatePickerStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'color-picker') {
        if (section.id === 'color-picker-base') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ColorPickerBaseFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'color-picker-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ColorPickerControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'color-picker-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ColorPickerStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'slider') {
        if (section.id === 'slider-base') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderBaseFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'slider-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderStyleFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'slider-tooltip') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'slider-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'slider-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      const sliderFamilyConfig = node.type === 'range-slider'
        ? { id: 'range-slider', Base: RangeSliderBaseFields, Control: RangeSliderControlFields }
        : node.type === 'multi-slider'
          ? { id: 'multi-slider', Base: MultiSliderBaseFields, Control: MultiSliderControlFields }
          : node.type === 'arc-slider'
            ? { id: 'arc-slider', Base: ArcSliderBaseFields, Control: ArcSliderControlFields }
            : node.type === 'arc-range-slider'
              ? { id: 'arc-range-slider', Base: ArcRangeSliderBaseFields, Control: ArcRangeSliderControlFields }
              : null
      if (node.type === 'data-list' || node.type === 'data-tree') {
        const c = node.type === 'data-tree'
          ? { id: 'data-tree', base: TreeBaseFields, style: TreeStyleFields, tooltip: TreeTooltipFields, control: TreeControlFields, selection: TreeSelectionFields, edit: TreeEditFields, fn: TreeFunctionFields }
          : { id: 'data-list', base: ListBaseFields, style: ListStyleFields, tooltip: ListTooltipFields, control: ListControlFields, selection: ListSelectionFields, edit: ListEditFields, fn: ListFunctionFields }
        if (section.id === `${c.id}-base`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.base node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-style`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.style node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-tooltip`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.tooltip node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-control`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.control node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-selection`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.selection node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-edit`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.edit node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-function`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.fn node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'table') {
        if (section.id === 'table-head') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableHeadFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'table-body') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableBodyFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'table-selection') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableSelectionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'table-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'table-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'table-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TableFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'tree-table') {
        const c = { id: 'tree-table', base: TreeTableBaseFields, head: TreeTableHeadFields, style: TreeTableStyleFields, tooltip: TreeTableTooltipFields, control: TreeTableControlFields, selection: TreeTableSelectionFields, fn: TreeTableFunctionFields }
        if (section.id === `${c.id}-base`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.base node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-head`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.head node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-style`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.style node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-tooltip`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.tooltip node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-control`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.control node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-selection`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.selection node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === `${c.id}-function`) return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><c.fn node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'icon-group') {
        if (section.id === 'icon-group-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><IconGroupBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'icon-group-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><IconGroupStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'icon-group-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><IconGroupTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'icon-group-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><IconGroupControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'icon-group-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><IconGroupFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'pagination') {
        if (section.id === 'pagination-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-button') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationButtonFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-icon') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationIconFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-border') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationBorderFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pagination-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PaginationFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'form-box') {
        if (section.id === 'form-box-config') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormBoxConfigFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-box-grid') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormBoxGridFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-box-scroll') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormBoxScrollFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-box-attach') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormBoxAttachFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-box-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormBoxFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'form-input') {
        if (section.id === 'form-input-form') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputFormFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-input-error') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputErrorFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-input-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-input-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-input-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'form-input-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><FormInputFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'progress') {
        if (section.id === 'progress-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ProgressBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'progress-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ProgressStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'progress-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ProgressFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'gauge') {
        if (section.id === 'gauge-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><GaugeBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'gauge-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><GaugeControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'gauge-pointer') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><GaugePointerFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'gauge-value-line') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><GaugeValueLineFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-pie') {
        if (section.id === 'pie-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-shape') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieShapeFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-angle') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieAngleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-ring') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieRingFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><PieFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-pie3d') {
        if (section.id === 'pie3d-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-shape') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DShapeFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-angle') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DAngleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'pie3d-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><Pie3DFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-treemap') {
        if (section.id === 'treemap-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TreeMapBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'treemap-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TreeMapControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'treemap-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TreeMapStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'treemap-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TreeMapTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'treemap-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TreeMapFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-sunburst') {
        if (section.id === 'sunburst-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-shape') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstShapeFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-angle') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstAngleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-ring') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstRingFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sunburst-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SunburstFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-axis') {
        if (section.id === 'axis-component') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AxisComponentFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'axis-x') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><AxisConfigFields node={node} axis="x" onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'axis-y') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><AxisConfigFields node={node} axis="y" onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'axis-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><AxisFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'axis-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><AxisTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-chord') {
        if (section.id === 'chord-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'chord-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'chord-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'chord-layout') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordLayoutFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'chord-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'chord-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><ChordFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-funnel') {
        if (section.id === 'funnel-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><FunnelBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'funnel-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><FunnelControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'funnel-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><FunnelStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'funnel-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><FunnelTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'funnel-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><FunnelFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-wordcloud') {
        if (section.id === 'wordcloud-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><WordCloudBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'wordcloud-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><WordCloudControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'wordcloud-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><WordCloudStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'wordcloud-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><WordCloudTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'wordcloud-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} defaultOpen><WordCloudFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-sankey') {
        if (section.id === 'sankey-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sankey-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sankey-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sankey-layout') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyLayoutFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sankey-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'sankey-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><SankeyFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-rank') {
        if (section.id === 'rank-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RankChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rank-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RankChartControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rank-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RankChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rank-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RankChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-butterfly') {
        if (section.id === 'butterfly-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'butterfly-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><ButterflyChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-circle-pack') {
        if (section.id === 'circle-pack-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CirclePackBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'circle-pack-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CirclePackControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'circle-pack-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CirclePackStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'circle-pack-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CirclePackTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'circle-pack-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CirclePackFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-rose') {
        if (section.id === 'rose-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-shape') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseShapeFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-angle') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseAngleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-ring') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseRingFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'rose-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RoseFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-candlestick') {
        if (section.id === 'candlestick-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'candlestick-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'candlestick-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'candlestick-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'candlestick-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'candlestick-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><CandlestickChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-boxplot') {
        if (section.id === 'boxplot-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'boxplot-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'boxplot-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'boxplot-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'boxplot-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'boxplot-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BoxplotChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-hbar' || node.type === 'chart-stacked-hbar' || node.type === 'chart-percent-hbar') {
        if (section.id === 'hbar-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'hbar-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'hbar-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'hbar-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'hbar-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'hbar-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><HBarChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-bar' || node.type === 'chart-stacked-column' || node.type === 'chart-histogram') {
        if (section.id === 'bar-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bar-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bar-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bar-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bar-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bar-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BarChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-area' || node.type === 'chart-stacked-area') {
        if (section.id === 'area-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'area-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'area-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'area-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'area-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'area-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><AreaChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-dot') {
        if (section.id === 'dot-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><DotChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'dot-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><DotChartControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'dot-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><DotChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'dot-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><DotChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'dot-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><DotChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-bubble') {
        if (section.id === 'bubble-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BubbleChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bubble-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BubbleChartControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bubble-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BubbleChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bubble-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BubbleChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'bubble-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><BubbleChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-line') {
        if (section.id === 'line-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'line-focus') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartFocusFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'line-visual-map') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartVisualMapFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'line-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'line-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'line-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LineChartFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-tree') {
        if (section.id === 'tidy-tree-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'tidy-tree-selection') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeSelectionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'tidy-tree-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'tidy-tree-layout') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeLayoutFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'tidy-tree-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'tidy-tree-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><TidyTreeFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-radar') {
        if (section.id === 'radar-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'radar-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'radar-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'radar-coordinate') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarCoordinateFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'radar-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'radar-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RadarFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'chart-ring') {
        if (section.id === 'ring-base') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingBaseFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-shape') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingShapeFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-angle') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingAngleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingStyleFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-background') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingBackgroundFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-tooltip') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingTooltipFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'ring-function') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><RingFunctionFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (node.type === 'liquid') {
        if (section.id === 'liquid-component') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LiquidComponentFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'liquid-control') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LiquidControlFields node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
        if (section.id === 'liquid-style') return <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen><LiquidStyleTables node={node} onChange={onChange} locale={locale} /></CollapsibleInspectorGroup>
      }
      if (sliderFamilyConfig) {
        if (section.id === `${sliderFamilyConfig.id}-base`) {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <sliderFamilyConfig.Base node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === `${sliderFamilyConfig.id}-style`) {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderStyleFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === `${sliderFamilyConfig.id}-tooltip`) {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === `${sliderFamilyConfig.id}-control`) {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <sliderFamilyConfig.Control node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === `${sliderFamilyConfig.id}-function`) {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SliderFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'button-group') {
        if (section.id === 'button-group-base') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ButtonGroupComponentFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'button-group-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ButtonGroupControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'button-group-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ButtonGroupStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'button-group-tooltip') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ButtonGroupTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'button-group-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <ButtonGroupFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'category-nav') {
        if (section.id === 'category-nav-component') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CategoryNavComponentFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'category-nav-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CategoryNavStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'category-nav-tooltip') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CategoryNavTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'category-nav-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <CategoryNavFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'side-menu') {
        if (section.id === 'side-menu-component') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SideMenuComponentFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'side-menu-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SideMenuStyleTables node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'side-menu-control') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SideMenuControlFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'side-menu-tooltip') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SideMenuTooltipFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'side-menu-function') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <SideMenuFunctionFields node={node} onChange={onChange} locale={locale} />
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'carousel') {
        if (section.id === 'carousel-component') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <div className="space-y-2">
                {section.fields.map(renderField)}
                <CollapsibleInspectorGroup title={T('切换效果', 'Switch Effect')} defaultOpen={false}>
                  <div className="space-y-2">{getCarouselEffectFields(locale).map(renderField)}</div>
                </CollapsibleInspectorGroup>
              </div>
            </CollapsibleInspectorGroup>
          )
        }
        if (section.id === 'carousel-style') {
          return (
            <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
              <div className="space-y-2">
                {getCarouselStyleTables(locale).map((table) => (
                  <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                    <div className="space-y-2">{table.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                ))}
              </div>
            </CollapsibleInspectorGroup>
          )
        }
      }
      if (node.type === 'count-card' && (section.id === 'count-card-styles' || section.id === 'count-card-control')) {
        const styleTables = section.id === 'count-card-styles' ? getCountCardStyleTables(locale) : []
        const transitionFields = section.id === 'count-card-control' ? getCountCardTransitionFields(locale) : []
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              {styleTables.map((table) => (
                <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                  <div className="space-y-2">{table.fields.map(renderField)}</div>
                </CollapsibleInspectorGroup>
              ))}
              {transitionFields.length > 0 ? (
                <div className="overflow-hidden rounded border border-slate-800">
                  <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                    {locale === 'en-US' ? 'Transition' : '过渡'}
                  </div>
                  <div className="space-y-1.5 bg-slate-950/40 p-2">
                    {transitionFields.map((field) => renderField(field))}
                  </div>
                </div>
              ) : null}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'h-box' && section.id === 'h-box-scroll') {
        const mainFields = section.fields.filter((field) => field.kind !== 'vBoxAutoScroll')
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {mainFields.map(renderField)}
              <CollapsibleInspectorGroup title={T('悬浮样式', 'Hover Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="hoverStyle" />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={T('按下样式', 'Pressed Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="activeStyle" />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={T('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
                <VBoxAutoScrollEditor
                  node={node}
                  onChange={onChange}
                  locale={locale}
                  label=""
                  embedded
                />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'v-box' && section.id === 'v-box-scroll') {
        const mainFields = section.fields.filter((field) => field.kind !== 'vBoxAutoScroll')
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {mainFields.map(renderField)}
              <CollapsibleInspectorGroup title={T('悬浮样式', 'Hover Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="hoverStyle" />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={T('按下样式', 'Pressed Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="activeStyle" />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={T('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
                <VBoxAutoScrollEditor
                  node={node}
                  onChange={onChange}
                  locale={locale}
                  label=""
                  embedded
                />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'flow-box' && section.id === 'flow-box-scroll') {
        const mainFields = section.fields.filter((field) => field.kind !== 'flowTrackStyle')
        const styleFields = section.fields.filter((field) => field.kind === 'flowTrackStyle')
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {mainFields.map(renderField)}
              {styleFields.map((field) => (
                <CollapsibleInspectorGroup key={String(field.key)} title={field.label} defaultOpen={false}>
                  <FlowTrackStyleEditor node={node} onChange={onChange} locale={locale} />
                </CollapsibleInspectorGroup>
              ))}
              <CollapsibleInspectorGroup title={T('悬浮样式', 'Hover Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="hoverStyle" />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={T('按下样式', 'Pressed Style')} defaultOpen={false}>
                <HBoxScrollStateEditor node={node} onChange={onChange} locale={locale} styleKey="activeStyle" />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'weather-ctrl' && section.id === 'weather-ctrl-cdp') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <WeatherItemsEditor node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'collapse-panel' && section.id === 'collapse-panel-component') {
        const gapField = section.fields.find((field) => field.key === 'gap')
        const iconGapField = section.fields.find((field) => field.key === 'iconLabelGap')
        const otherFields = section.fields.filter((field) => field.key !== 'gap' && field.key !== 'iconLabelGap')
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {otherFields.slice(0, 1).map(renderField)}
              <div className="grid grid-cols-2 gap-1.5">
                {gapField ? renderField(gapField) : null}
                {iconGapField ? renderField(iconGapField) : null}
              </div>
              {otherFields.slice(1).map(renderField)}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'collapse-panel' && section.id === 'collapse-panel-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <CollapseLoadingStyleEditor node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'collapse-panel' && section.id === 'collapse-panel-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <CollapseStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tab-box' && section.id === 'tab-box-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <TabBoxStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'text-box' && section.id === 'text-box-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <TextBoxStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'transfer-box' && section.id === 'transfer-box-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <TransferStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'rotate-panel' && section.id === 'rotate-panel-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <RotatePanelStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'top-menu' && section.id === 'top-menu-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <TopMenuStyleTables node={node} onChange={onChange} locale={locale} part="control" showDropdownOptions={false} />
              <TopMenuDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'top-menu' && section.id === 'top-menu-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <TopMenuStyleTables node={node} onChange={onChange} locale={locale} part="style" />
          </CollapsibleInspectorGroup>
        )
      }

      if (node.type === 'calendar-box' && section.id === 'calendar-box-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <CalendarBaseTables node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'calendar-box' && section.id === 'calendar-box-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <CalendarStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'timeline-box' && section.id === 'timeline-box-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <TimelineBaseTables node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'timeline-box' && section.id === 'timeline-box-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <TimelineStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'timeline-box' && section.id === 'timeline-box-animation') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">{section.fields.map(renderField)}</div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'flop' && section.id === 'flop-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <FlopBaseTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'flop' && section.id === 'flop-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <FlopStyleTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'flop' && section.id === 'flop-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <FlopControlTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'perspective-box' && section.id === 'perspective-box-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <PerspectiveBaseTables node={node} onChange={onChange} locale={locale} />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'heatmap2d' && section.id === 'heatmap2d-cdp') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <HeatmapGradientEditor node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'button' && section.id === 'button-base') {
        const renderButtonBaseTable = () => (
          <div className="space-y-2">
            <div className="overflow-hidden rounded border border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                <span>{T('内边距', 'Padding')}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 bg-slate-950/40 p-2">
                {renderField({ kind: 'wNumber', key: 'buttonPaddingTop', label: T('上', 'Top'), min: 0, max: 400, step: 1, fallback: 0 })}
                {renderField({ kind: 'wNumber', key: 'buttonPaddingRight', label: T('右', 'Right'), min: 0, max: 400, step: 1, fallback: 10 })}
                {renderField({ kind: 'wNumber', key: 'buttonPaddingBottom', label: T('下', 'Bottom'), min: 0, max: 400, step: 1, fallback: 0 })}
                {renderField({ kind: 'wNumber', key: 'buttonPaddingLeft', label: T('左', 'Left'), min: 0, max: 400, step: 1, fallback: 10 })}
              </div>
            </div>
            <div className="overflow-hidden rounded border border-slate-800">
              <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                {T('过渡动画', 'Transition')}
              </div>
              <div className="space-y-1.5 bg-slate-950/40 p-2">
                {renderField({ kind: 'wBoolean', key: 'buttonTransitionEnabled', label: T('启用过渡', 'Enable Transition'), fallback: false })}
                <div className="grid grid-cols-2 gap-1.5">
                  {renderField({ kind: 'wNumber', key: 'buttonTransitionDuration', label: T('持续时间', 'Duration'), min: 0, max: 60000, step: 50, fallback: 300 })}
                  {renderField({ kind: 'wNumber', key: 'buttonTransitionFrames', label: T('帧数', 'Frames'), min: 0, max: 60000, step: 1, fallback: 0 })}
                </div>
                {renderField({
                  kind: 'wSelect',
                  key: 'buttonTransitionEasing',
                  label: T('缓动函数', 'Easing'),
                  options: [
                    { value: '', label: T('无', 'None') },
                    { value: 'easeIn', label: 'easeIn' },
                    { value: 'easeOut', label: 'easeOut' },
                    { value: 'easeBoth', label: 'easeBoth' },
                    { value: 'easeInStrong', label: 'easeInStrong' },
                    { value: 'easeOutStrong', label: 'easeOutStrong' },
                    { value: 'easeBothStrong', label: 'easeBothStrong' },
                    { value: 'elasticIn', label: 'elasticIn' },
                    { value: 'elasticOut', label: 'elasticOut' },
                    { value: 'elasticBoth', label: 'elasticBoth' },
                    { value: 'backIn', label: 'backIn' },
                    { value: 'backOut', label: 'backOut' },
                    { value: 'backBoth', label: 'backBoth' },
                    { value: 'bounceIn', label: 'bounceIn' },
                    { value: 'bounceOut', label: 'bounceOut' },
                    { value: 'bounceBoth', label: 'bounceBoth' },
                  ],
                })}
              </div>
            </div>
          </div>
        )
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              {renderButtonBaseTable()}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'button' && section.id === 'button-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(buttonStylePages) as ButtonStylePageId[]).map((pageId) => {
                const page = buttonStylePages[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <div className="space-y-2">
                        {renderField({ kind: 'wBoolean', key: 'buttonLabelVisible', label: T('显示文本', 'Show Text'), fallback: true })}
                        {renderField({ kind: 'color', key: 'textColor', label: T('颜色', 'Color'), fallback: '#ffffff' })}
                        <div className="flex items-end gap-1.5">
                          <label className="block min-w-0 flex-1 space-y-0.5">
                            <span className="block truncate text-[9px] leading-3 text-slate-500">{T('字体', 'Font')}</span>
                            <FontFamilySelect
                              value={node.fontFamily}
                              onChange={(value) => onChange({ fontFamily: value })}
                              locale={locale}
                            />
                          </label>
                          <button
                            type="button"
                            title={T('加粗', 'Bold')}
                            aria-label={T('加粗', 'Bold')}
                            aria-pressed={node.fontWeight === 'bold'}
                            onClick={() => onChange({ fontWeight: node.fontWeight === 'bold' ? 'normal' : 'bold' })}
                            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                              node.fontWeight === 'bold'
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
                            aria-pressed={node.fontStyle === 'italic'}
                            onClick={() => onChange({ fontStyle: node.fontStyle === 'italic' ? 'normal' : 'italic' })}
                            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                              node.fontStyle === 'italic'
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                            }`}
                          >
                            <Italic className="size-3.5" />
                          </button>
                        </div>
                        {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 96, step: 1, suffix: 'px' })}
                        <div className="grid grid-cols-2 gap-1.5">
                          {renderField({ kind: 'wNumber', key: 'buttonLabelOffsetX', label: T('横偏移', 'Offset X'), step: 1, fallback: 0 })}
                          {renderField({ kind: 'wNumber', key: 'buttonLabelOffsetY', label: T('纵偏移', 'Offset Y'), step: 1, fallback: 0 })}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {renderField({ kind: 'wNumber', key: 'buttonLabelLineHeight', label: T('文本行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 })}
                          {renderField({ kind: 'wNumber', key: 'buttonLabelVGap', label: T('纵间距', 'Vertical Gap'), step: 1, fallback: 0 })}
                        </div>
                        {renderField({
                          kind: 'wSelect',
                          key: 'buttonLabelDecoration',
                          label: T('文本装饰', 'Text Decoration'),
                          options: [
                            { value: 'none', label: T('无', 'None') },
                            { value: 'underline', label: T('下划线', 'Underline') },
                            { value: 'overline', label: T('上划线', 'Overline') },
                            { value: 'line-through', label: T('删除线', 'Line Through') },
                          ],
                        })}
                        {renderField({ kind: 'wNumber', key: 'buttonLabelLetterSpacing', label: T('字间距', 'Letter Spacing'), min: -20, max: 64, step: 1, fallback: 0 })}
                        <div className="grid grid-cols-2 gap-1.5">
                          {renderField({ kind: 'wNumber', key: 'buttonLabelStrokeWidth', label: T('描边宽度', 'Stroke Width'), min: 0, max: 32, step: 0.5, fallback: 0 })}
                          {renderField({ kind: 'wColor', key: 'buttonLabelStrokeColor', label: T('描边颜色', 'Stroke Color'), fallback: '#000000' })}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {renderField({ kind: 'wColor', key: 'buttonLabelShadowColor', label: T('阴影颜色', 'Shadow Color'), fallback: '#000000' })}
                          {renderField({ kind: 'wNumber', key: 'buttonLabelShadowBlur', label: T('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 0 })}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {renderField({ kind: 'wNumber', key: 'buttonLabelShadowOffsetX', label: T('阴影 X', 'Shadow Offset X'), step: 1, fallback: 0 })}
                          {renderField({ kind: 'wNumber', key: 'buttonLabelShadowOffsetY', label: T('阴影 Y', 'Shadow Offset Y'), step: 1, fallback: 0 })}
                        </div>
                      </div>
                    </CollapsibleInspectorGroup>
                  )
                }
                if (pageId === 'hover' || pageId === 'active' || pageId === 'disabled') {
                  const familyKey = `${pageId}FontFamily` as const
                  const weightKey = `${pageId}FontWeight` as const
                  const styleKey = `${pageId}FontStyle` as const
                  const wc = node.widgetConfig ?? {}
                  const fontFamilyVal = String(wc[familyKey] ?? '')
                  const weightVal = wc[weightKey] ?? 'normal'
                  const styleVal = wc[styleKey] ?? 'normal'
                  const patchCfg = (patch: Record<string, unknown>) =>
                    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } })
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <div className="space-y-2">
                        {page.fields.map((field) => {
                          if (field.key === weightKey || field.key === styleKey) return null
                          if (field.key === familyKey) {
                            return (
                              <div key={String(field.key)} className="flex items-end gap-1.5">
                                <label className="block min-w-0 flex-1 space-y-0.5">
                                  <span className="block truncate text-[9px] leading-3 text-slate-500">{field.label}</span>
                                  <FontFamilySelect
                                    value={fontFamilyVal}
                                    onChange={(value) => patchCfg({ [familyKey]: value })}
                                    locale={locale}
                                  />
                                </label>
                                <button
                                  type="button"
                                  title={T('加粗', 'Bold')}
                                  aria-label={T('加粗', 'Bold')}
                                  aria-pressed={weightVal === 'bold'}
                                  onClick={() => patchCfg({ [weightKey]: weightVal === 'bold' ? 'normal' : 'bold' })}
                                  className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                                    weightVal === 'bold'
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
                                  aria-pressed={styleVal === 'italic'}
                                  onClick={() => patchCfg({ [styleKey]: styleVal === 'italic' ? 'normal' : 'italic' })}
                                  className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                                    styleVal === 'italic'
                                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                                  }`}
                                >
                                  <Italic className="size-3.5" />
                                </button>
                              </div>
                            )
                          }
                          return renderField(field)
                        })}
                      </div>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'video2d' && section.id === 'video-backend') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen={false}>
            <div className="space-y-2">{section.fields.map(renderField)}</div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'area-select' && section.id === 'area-select-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">{section.fields.map(renderField)}</div>
            <CollapsibleInspectorGroup title={T('过渡动画', 'Transition Animation')} defaultOpen={false}>
              <div className="space-y-2">
                {renderField({ kind: 'wBoolean', key: 'areaTransitionEnabled', label: T('启用过渡', 'Enable Transition'), fallback: false })}
                {renderField({ kind: 'wNumber', key: 'areaTransitionDuration', label: T('持续时间', 'Duration'), min: 0, max: 10000, step: 50, fallback: 0 })}
                {renderField({ kind: 'wNumber', key: 'areaTransitionFrames', label: T('帧数', 'Frames'), min: 0, max: 10000, step: 1, fallback: 0 })}
                {renderField({
                  kind: 'wSelect',
                  key: 'areaTransitionEasing',
                  label: T('缓动函数', 'Easing'),
                  options: [
                    { value: 'linear', label: T('线性', 'Linear') },
                    { value: 'ease', label: T('缓动', 'Ease') },
                    { value: 'easeIn', label: T('缓入', 'Ease In') },
                    { value: 'easeOut', label: T('缓出', 'Ease Out') },
                    { value: 'easeInOut', label: T('缓入缓出', 'Ease In Out') },
                    { value: 'bounceOut', label: T('弹跳', 'Bounce') },
                  ],
                })}
              </div>
            </CollapsibleInspectorGroup>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'area-select' && section.id === 'area-select-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <AreaSelectDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'area-select' && section.id === 'area-select-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(areaSelectStylePages) as AreaSelectStylePageId[]).map((pageId) => {
                const page = areaSelectStylePages[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <CollapsibleInspectorGroup title={T('基础', 'Basic')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'color', key: 'textColor', label: T('文字颜色', 'Text Color'), fallback: '#606266' })}
                          {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: T('字体', 'Font'), options: fontToggleOptions })}
                          {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' })}
                          {renderField({
                            kind: 'select',
                            key: 'textAlign',
                            label: T('水平对齐', 'Horizontal Alignment'),
                            options: [
                              { value: 'left', label: T('左对齐', 'Left') },
                              { value: 'center', label: T('居中', 'Center') },
                              { value: 'right', label: T('右对齐', 'Right') },
                            ],
                          })}
                          {renderField({
                            kind: 'wSelect',
                            key: 'areaTextOverflow',
                            label: T('文本溢出', 'Text Overflow'),
                            options: [
                              { value: 'clip', label: T('裁剪', 'Clip') },
                              { value: 'ellipsis', label: T('省略号', 'Ellipsis') },
                            ],
                          })}
                          {renderField({ kind: 'wText', key: 'areaFormatter', label: T('格式化文本', 'Formatter'), placeholder: '{a}' })}
                        </div>
                      </CollapsibleInspectorGroup>
                      <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wColor', key: 'textShadowColor', label: T('阴影颜色', 'Shadow Color'), fallback: '#000000' })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'textShadowBlur', label: T('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'textShadowOffsetX', label: T('阴影 X', 'Shadow Offset X'), min: -32, max: 32, step: 1, fallback: 0 })}
                          </div>
                          {renderField({ kind: 'wNumber', key: 'textShadowOffsetY', label: T('阴影 Y', 'Shadow Offset Y'), min: -32, max: 32, step: 1, fallback: 0 })}
                        </div>
                      </CollapsibleInspectorGroup>
                    </CollapsibleInspectorGroup>
                  )
                }
                const borderType =
                  pageId === 'border'
                    ? (node.widgetConfig?.borderType ?? 'solid')
                    : undefined
                const pageFields =
                  pageId === 'border' && borderType !== 'dashed'
                    ? page.fields.filter((field) => field.key !== 'areaBorderPattern' && field.key !== 'borderDashOffset')
                    : page.fields
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{pageFields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if ((node.type === 'input' || node.type === 'input-number' || node.type === 'input-password') && section.id === 'input-component') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <div className="overflow-hidden rounded border border-slate-800">
                <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                  {T('内边距', 'Padding')}
                </div>
                <div className="grid grid-cols-4 gap-1.5 bg-slate-950/40 p-2">
                  {renderField({ kind: 'wNumber', key: 'inputPaddingTop', label: T('上', 'Top'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingRight', label: T('右', 'Right'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingBottom', label: T('下', 'Bottom'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingLeft', label: T('左', 'Left'), min: 0, max: 64, step: 1, fallback: 8 })}
                </div>
              </div>
              {node.type !== 'input-password' ? (
                <CollapsibleInspectorGroup title={T('过渡', 'Transition')} defaultOpen={false}>
                  <div className="space-y-2">{getInputTransitionFields(locale).map(renderField)}</div>
                </CollapsibleInspectorGroup>
              ) : null}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if ((node.type === 'input' || node.type === 'input-number' || node.type === 'input-password') && section.id === 'input-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(node.type === 'input-number' ? getInputNumberStyleTables(locale) : node.type === 'input-password' ? getInputPasswordStyleTables(locale) : getInputStyleTables(locale)).map((table) =>
                table.id === 'input-label-style' ? (
                  <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                    <CollapsibleInspectorGroup title={T('基础', 'Basic')} defaultOpen>
                      <div className="space-y-2">{table.fields.map(renderField)}</div>
                    </CollapsibleInspectorGroup>
                    <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
                      <div className="space-y-2">{getInputLabelShadowFields(locale).map(renderField)}</div>
                    </CollapsibleInspectorGroup>
                  </CollapsibleInspectorGroup>
                ) : (
                  <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                    <div className="space-y-2">{table.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                ),
              )}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tpl-select' && section.id === 'tpl-select-component') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <div className="overflow-hidden rounded border border-slate-800">
                <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">{T('内边距', 'Padding')}</div>
                <div className="grid grid-cols-4 gap-1.5 bg-slate-950/40 p-2">
                  {renderField({ kind: 'wNumber', key: 'inputPaddingTop', label: T('上', 'Top'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingRight', label: T('右', 'Right'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingBottom', label: T('下', 'Bottom'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingLeft', label: T('左', 'Left'), min: 0, max: 64, step: 1, fallback: 8 })}
                </div>
              </div>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tpl-select' && section.id === 'tpl-select-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <TemplateSelectTransitionFields node={node} onChange={onChange} locale={locale} />
              <TemplateSelectDropdownPropertiesEditor node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tpl-select' && section.id === 'tpl-select-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {getTemplateSelectStyleTables(locale).map((table) => (
                <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                  {table.id === 'tpl-select-dropdown-icon-style' ? (
                    <TemplateSelectDropdownIconEditor node={node} onChange={onChange} locale={locale} />
                  ) : (
                    <div className="space-y-2">{table.fields.map(renderField)}</div>
                  )}
                </CollapsibleInspectorGroup>
              ))}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tpl-multi-select' && section.id === 'tpl-multi-select-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <MultiSelectDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
              <MultiSelectTransitionFields node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'tpl-multi-select' && section.id === 'tpl-multi-select-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <MultiSelectStyleTables node={node} onChange={onChange} locale={locale} part="style" />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'multi-select' && section.id === 'multi-select-component') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map((field) =>
                String(field.key) === 'selectedOption' ? (
                  <MultiSelectValueField
                    key="multi-select-selected-option"
                    node={node}
                    locale={locale}
                    onChange={(value) => onChange({ selectedOption: value })}
                  />
                ) : (
                  renderField(field)
                ),
              )}
              <div className="overflow-hidden rounded border border-slate-800">
                <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                  {T('内边距', 'Padding')}
                </div>
                <div className="grid grid-cols-4 gap-1.5 bg-slate-950/40 p-2">
                  {renderField({ kind: 'wNumber', key: 'inputPaddingTop', label: T('上', 'Top'), min: 0, max: 64, step: 1, fallback: 5 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingRight', label: T('右', 'Right'), min: 0, max: 64, step: 1, fallback: 0 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingBottom', label: T('下', 'Bottom'), min: 0, max: 64, step: 1, fallback: 5 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingLeft', label: T('左', 'Left'), min: 0, max: 64, step: 1, fallback: 8 })}
                </div>
              </div>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'multi-select' && section.id === 'multi-select-control') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <MultiSelectDropdownOptionsFields node={node} onChange={onChange} locale={locale} />
              <MultiSelectTransitionFields node={node} onChange={onChange} locale={locale} />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'multi-select' && section.id === 'multi-select-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <MultiSelectStyleTables node={node} onChange={onChange} locale={locale} part="style" />
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'textarea' && section.id === 'textarea-component') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {section.fields.map(renderField)}
              <div className="overflow-hidden rounded border border-slate-800">
                <div className="border-b border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400">
                  {T('内边距', 'Padding')}
                </div>
                <div className="grid grid-cols-4 gap-1.5 bg-slate-950/40 p-2">
                  {renderField({ kind: 'wNumber', key: 'inputPaddingTop', label: T('上', 'Top'), min: 0, max: 64, step: 1, fallback: 8 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingRight', label: T('右', 'Right'), min: 0, max: 64, step: 1, fallback: 8 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingBottom', label: T('下', 'Bottom'), min: 0, max: 64, step: 1, fallback: 8 })}
                  {renderField({ kind: 'wNumber', key: 'inputPaddingLeft', label: T('左', 'Left'), min: 0, max: 64, step: 1, fallback: 8 })}
                </div>
              </div>
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'textarea' && section.id === 'textarea-style') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {getTextareaStyleTables(locale).map((table) => (
                <CollapsibleInspectorGroup key={table.id} title={table.title} defaultOpen={false}>
                  <div className="space-y-2">{table.fields.map(renderField)}</div>
                </CollapsibleInspectorGroup>
              ))}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'search-box' && section.id === 'search-box-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(searchStylePages) as SearchStylePageId[]).map((pageId) => {
                const page = searchStylePages[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <CollapsibleInspectorGroup title={T('基础', 'Basic')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'color', key: 'textColor', label: T('文字颜色', 'Text Color'), fallback: '#606266' })}
                          {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: T('字体', 'Font'), options: fontToggleOptions })}
                          {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' })}
                          {renderField({
                            kind: 'select',
                            key: 'textAlign',
                            label: T('水平对齐', 'Horizontal Alignment'),
                            options: [
                              { value: 'left', label: T('左对齐', 'Left') },
                              { value: 'center', label: T('居中', 'Center') },
                              { value: 'right', label: T('右对齐', 'Right') },
                            ],
                          })}
                          {renderField({
                            kind: 'wSelect',
                            key: 'searchTextOverflow',
                            label: T('文本溢出', 'Text Overflow'),
                            options: [
                              { value: 'clip', label: T('裁剪', 'Clip') },
                              { value: 'ellipsis', label: T('省略号', 'Ellipsis') },
                            ],
                          })}
                          {renderField({ kind: 'wText', key: 'searchFormatter', label: T('格式化文本', 'Formatter'), placeholder: '{a}' })}
                        </div>
                      </CollapsibleInspectorGroup>
                      <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wColor', key: 'textShadowColor', label: T('阴影颜色', 'Shadow Color'), fallback: '#000000' })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'textShadowBlur', label: T('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'textShadowOffsetX', label: T('阴影 X', 'Shadow Offset X'), min: -32, max: 32, step: 1, fallback: 0 })}
                          </div>
                          {renderField({ kind: 'wNumber', key: 'textShadowOffsetY', label: T('阴影 Y', 'Shadow Offset Y'), min: -32, max: 32, step: 1, fallback: 0 })}
                        </div>
                      </CollapsibleInspectorGroup>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'switch' && section.id === 'switch-button-styles') {
        const slideTextBold = node.widgetConfig?.switchSlideTextBold === true
        const slideTextItalic = node.widgetConfig?.switchSlideTextItalic === true
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(switchStylePages) as SwitchStylePageId[]).map((pageId) => {
                const page = switchStylePages[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <CollapsibleInspectorGroup title={T('基础', 'Basic')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wBoolean', key: 'switchLabelOnButtonLeft', label: T('标签在按钮左侧', 'Label Left Of Button'), fallback: false })}
                          {renderField({ kind: 'color', key: 'textColor', label: T('文字颜色', 'Text Color'), fallback: '#e2e8f0' })}
                          {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: T('字体', 'Font'), options: fontToggleOptions })}
                          {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' })}
                          {renderField({
                            kind: 'wSelect',
                            key: 'switchLabelDecoration',
                            label: T('文本装饰', 'Text Decoration'),
                            options: [
                              { value: 'none', label: T('无', 'None') },
                              { value: 'underline', label: T('下划线', 'Underline') },
                              { value: 'overline', label: T('上划线', 'Overline') },
                              { value: 'line-through', label: T('删除线', 'Line Through') },
                            ],
                          })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'switchLabelStrokeWidth', label: T('描边宽度', 'Stroke Width'), min: 0, max: 32, step: 0.5, fallback: 0 })}
                            {renderField({ kind: 'wColor', key: 'switchLabelStrokeColor', label: T('描边颜色', 'Stroke Color'), fallback: '#ffffff' })}
                          </div>
                        </div>
                      </CollapsibleInspectorGroup>
                      <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wColor', key: 'switchLabelShadowColor', label: T('阴影颜色', 'Shadow Color'), fallback: '#000000' })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'switchLabelShadowBlur', label: T('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'switchLabelShadowOffsetX', label: T('阴影 X', 'Shadow Offset X'), min: -100, max: 100, step: 1, fallback: 0 })}
                          </div>
                          {renderField({ kind: 'wNumber', key: 'switchLabelShadowOffsetY', label: T('阴影 Y', 'Shadow Offset Y'), min: -100, max: 100, step: 1, fallback: 0 })}
                        </div>
                      </CollapsibleInspectorGroup>
                    </CollapsibleInspectorGroup>
                  )
                }
                if (pageId === 'slideBlock') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <div className="space-y-2">
                        {page.fields.map((field) => {
                          if (field.key === 'switchSlideTextFontFamily') {
                            const wc = node.widgetConfig ?? {}
                            const family = String(wc.switchSlideTextFontFamily ?? '')
                            return (
                              <div key={String(field.key)} className="flex items-end gap-1.5">
                                <label className="block min-w-0 flex-1 space-y-0.5">
                                  <span className="block truncate text-[9px] leading-3 text-slate-500">{field.label}</span>
                                  <select
                                    value={family}
                                    onChange={(e) =>
                                      onChange({
                                        widgetConfig: { ...(node.widgetConfig ?? {}), switchSlideTextFontFamily: e.target.value },
                                      })
                                    }
                                    className={compactSelectClass}
                                  >
                                    {(field.kind === 'wSelect' ? field.options : []).map((o) => (
                                      <option key={o.value} value={o.value}>
                                        {o.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <button
                                  type="button"
                                  title={T('加粗', 'Bold')}
                                  aria-label={T('加粗', 'Bold')}
                                  aria-pressed={slideTextBold}
                                  onClick={() =>
                                    onChange({
                                      widgetConfig: {
                                        ...(node.widgetConfig ?? {}),
                                        switchSlideTextBold: !slideTextBold,
                                      },
                                    })
                                  }
                                  className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                                    slideTextBold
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
                                  aria-pressed={slideTextItalic}
                                  onClick={() =>
                                    onChange({
                                      widgetConfig: {
                                        ...(node.widgetConfig ?? {}),
                                        switchSlideTextItalic: !slideTextItalic,
                                      },
                                    })
                                  }
                                  className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                                    slideTextItalic
                                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                                  }`}
                                >
                                  <Italic className="size-3.5" />
                                </button>
                              </div>
                            )
                          }
                          return <Fragment key={String(field.key)}>{renderField(field)}</Fragment>
                        })}
                      </div>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'toggle-button' && section.id === 'toggle-button-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(toggleStylePages) as ToggleStylePageId[]).map((pageId) => {
                const page = toggleStylePages[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <CollapsibleInspectorGroup title={T('基础', 'Basic')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wBoolean', key: 'toggleLabelVisible', label: T('显示文本', 'Show Text'), fallback: true })}
                          {renderField({ kind: 'color', key: 'textColor', label: T('文字颜色', 'Text Color'), fallback: '#cbd5e1' })}
                          {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: T('字体', 'Font'), options: fontToggleOptions })}
                          {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'toggleLabelOffsetX', label: T('横偏移', 'Offset X'), step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'toggleLabelOffsetY', label: T('纵偏移', 'Offset Y'), step: 1, fallback: 0 })}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'toggleLabelLineHeight', label: T('文本行高', 'Line Height'), min: 0, max: 120, step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'toggleLabelVGap', label: T('纵间距', 'Vertical Gap'), step: 1, fallback: 0 })}
                          </div>
                          {renderField({
                            kind: 'wSelect',
                            key: 'toggleLabelDecoration',
                            label: T('文本装饰', 'Text Decoration'),
                            options: [
                              { value: 'none', label: T('无', 'None') },
                              { value: 'underline', label: T('下划线', 'Underline') },
                              { value: 'overline', label: T('上划线', 'Overline') },
                              { value: 'line-through', label: T('删除线', 'Line Through') },
                            ],
                          })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'toggleLabelLetterSpacing', label: T('字符间距', 'Letter Spacing'), step: 0.5, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'toggleLabelStrokeWidth', label: T('描边宽度', 'Stroke Width'), min: 0, max: 8, step: 0.5, fallback: 0 })}
                          </div>
                          {renderField({ kind: 'wColor', key: 'toggleLabelStrokeColor', label: T('描边颜色', 'Stroke Color'), fallback: '#ffffff' })}
                        </div>
                      </CollapsibleInspectorGroup>
                      <CollapsibleInspectorGroup title={T('阴影', 'Shadow')} defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'wColor', key: 'toggleLabelShadowColor', label: T('阴影颜色', 'Shadow Color'), fallback: '#000000' })}
                          <div className="grid grid-cols-2 gap-1.5">
                            {renderField({ kind: 'wNumber', key: 'toggleLabelShadowBlur', label: T('阴影模糊', 'Shadow Blur'), min: 0, max: 40, step: 1, fallback: 0 })}
                            {renderField({ kind: 'wNumber', key: 'toggleLabelShadowOffsetX', label: T('横偏移', 'Offset X'), step: 1, fallback: 0 })}
                          </div>
                          {renderField({ kind: 'wNumber', key: 'toggleLabelShadowOffsetY', label: T('纵偏移', 'Offset Y'), step: 1, fallback: 0 })}
                        </div>
                      </CollapsibleInspectorGroup>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'legend' && section.id === 'feat-legend-base') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">{section.fields.map(renderField)}</div>
            <CollapsibleInspectorGroup
              title="配色方案"
              badge={`${(node.chartConfig?.colors && node.chartConfig.colors.length > 0 ? node.chartConfig.colors : ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee']).length} 色`}
              defaultOpen={false}
            >
              <ColorSchemeField node={node} onChange={onChange} />
            </CollapsibleInspectorGroup>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'legend' && section.id === 'legend-box-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(LEGEND_STYLE_PAGES) as LegendStylePageId[]).map((pageId) => {
                const page = LEGEND_STYLE_PAGES[pageId]
                if (pageId === 'label') {
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <CollapsibleInspectorGroup title="基础" defaultOpen>
                        <div className="space-y-2">
                          {renderField({ kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#cbd5e1' })}
                          {renderField({ kind: 'wColor', key: 'legendLabelBackground', label: '文字背景', fallback: '#0f172a' })}
                          {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: T('字体', 'Font'), options: fontToggleOptions })}
                          {renderField({ kind: 'range', key: 'fontSize', label: T('字号', 'Font Size'), min: 8, max: 48, step: 1, suffix: 'px' })}
                          {renderField({ kind: 'wNumber', key: 'legendLabelHeight', label: '文本高度', min: 0, max: 200, step: 1, fallback: 0 })}
                        </div>
                      </CollapsibleInspectorGroup>
                      <div className="space-y-2">{page.fields.map(renderField)}</div>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      if (node.type === 'dialog-box' && section.id === 'dialog-box-styles') {
        return (
          <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
            <div className="space-y-2">
              {(Object.keys(DIALOG_STYLE_PAGES) as DialogStylePageId[]).map((pageId) => {
                const page = DIALOG_STYLE_PAGES[pageId]
                if (pageId === 'head') {
                  const wc = node.widgetConfig ?? {}
                  const titleBold = wc.dialogTitleFontWeight === 'bold'
                  const titleItalic = wc.dialogTitleFontStyle === 'italic'
                  const headFields = page.fields
                  const topFields = headFields.slice(0, 2)
                  const restFields = headFields.slice(2)
                  return (
                    <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                      <div className="space-y-2">
                        {topFields.map(renderField)}
                        <div className="flex items-end gap-1.5">
                          <label className="block min-w-0 flex-1 space-y-0.5">
                            <span className="block truncate text-[9px] leading-3 text-slate-500">标题字体</span>
                            <FontFamilySelect
                              value={wc.dialogTitleFontFamily}
                              onChange={(value) =>
                                onChange({
                                  widgetConfig: { ...wc, dialogTitleFontFamily: value },
                                })
                              }
                              locale={locale}
                            />
                          </label>
                          <button
                            type="button"
                            title="加粗"
                            aria-label="加粗"
                            aria-pressed={titleBold}
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...wc,
                                  dialogTitleFontWeight: titleBold ? 'normal' : 'bold',
                                },
                              })
                            }
                            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                              titleBold
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                            }`}
                          >
                            <Bold className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title="倾斜"
                            aria-label="倾斜"
                            aria-pressed={titleItalic}
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...wc,
                                  dialogTitleFontStyle: titleItalic ? 'normal' : 'italic',
                                },
                              })
                            }
                            className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
                              titleItalic
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                            }`}
                          >
                            <Italic className="size-3.5" />
                          </button>
                        </div>
                        {renderField({
                          kind: 'wNumber',
                          key: 'dialogTitleFontSize',
                          label: '标题字号',
                          min: 10,
                          max: 36,
                          step: 1,
                          fallback: 12,
                        })}
                        {restFields.map(renderField)}
                      </div>
                    </CollapsibleInspectorGroup>
                  )
                }
                return (
                  <CollapsibleInspectorGroup key={pageId} title={page.title} defaultOpen={false}>
                    <div className="space-y-2">{page.fields.map(renderField)}</div>
                  </CollapsibleInspectorGroup>
                )
              })}
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      return (
        <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
          {section.id === 'pipe2d-line' && node.type === 'pipe2d' ? renderPipePresets() : null}
          <div className="space-y-2">{section.fields.map(renderField)}</div>
        </CollapsibleInspectorGroup>
      )
    })

  const renderNumber = (
    key: keyof Node2D,
    label: string,
    fallback = 0,
    step = 1,
    min?: number,
    max?: number,
  ) => (
    <label key={String(key)} className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-slate-300">{label}</span>
      <DraftNumberInput
        min={min}
        max={max}
        step={step}
        value={Number((node[key] as number | undefined) ?? fallback)}
        onValueChange={(next) => onChange({ [key]: next } as Partial<Node2D>)}
        className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100"
      />
    </label>
  )

  const renderToggle = (key: keyof Node2D, label: string, fallback = false) => (
    <label key={String(key)} className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <input
        type="checkbox"
        checked={Boolean((node[key] as boolean | undefined) ?? fallback)}
        onChange={(e) => onChange({ [key]: e.target.checked } as Partial<Node2D>)}
        className="accent-sky-500"
      />
      <span>{label}</span>
    </label>
  )



  const commonNumField = (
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

  const commonColorField = (label: string, key: keyof Node2D, fallback: string) => (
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



  const componentTypeLabel =
    locale === 'en-US'
      ? node.type === 'text'
        ? 'Text'
        : node.type === 'pipe2d'
          ? 'Pipeline'
          : node.type === 'edge'
            ? 'Edge'
            : node.type === 'cross-line'
              ? 'Cross Line'
              : node.type === 'embed-view'
                ? 'Embed View'
                : node.type
      : node.type === 'text'
        ? '文本'
        : getWidgetDef(node.type)?.label ?? node.type

  const renderTextComponentSection = () => {
    if (node.type !== 'text') return null
    return (
      <CollapsibleInspectorGroup title="组件" defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">内容</span>
          <textarea
            rows={3}
            value={node.text ?? ''}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="请输入文本内容"
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        {renderField({ kind: 'fontFamilyToggle', key: 'fontFamily', label: '字体', options: fontToggleOptions })}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="min-w-0">{renderField({ kind: 'range', key: 'fontSize', label: '字体大小', min: 6, max: 200, step: 1, suffix: 'px' })}</div>
          {commonColorField('文本颜色', 'textColor', '#e2e8f0')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('背景', 'textBackground', '#0f172a')}
          {commonNumField('字符间距', 'letterSpacing', 0, { step: 0.5 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">左右对齐</span>
            <select
              value={node.textAlign ?? 'left'}
              onChange={(e) => onChange({ textAlign: e.target.value as Node2D['textAlign'] })}
              className={compactSelectClass}
            >
              <option value="left">左对齐</option>
              <option value="center">水平居中</option>
              <option value="right">右对齐</option>
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">上下对齐</span>
            <select
              value={node.verticalAlign ?? 'top'}
              onChange={(e) => onChange({ verticalAlign: e.target.value as Node2D['verticalAlign'] })}
              className={compactSelectClass}
            >
              <option value="top">顶部对齐</option>
              <option value="middle">垂直居中</option>
              <option value="bottom">底部对齐</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonNumField('垂直间距', 'lineHeight', 1.2, { min: 1, max: 3, step: 0.1 })}
          {commonNumField('圆角半径', 'cornerRadius', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('描边颜色', 'textBorderColor', '#38bdf8')}
          {commonNumField('描边宽度', 'textBorderWidth', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('边框颜色', 'textFrameColor', '#ffffff')}
          {commonNumField('边框宽度', 'textFrameWidth', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">文本装饰</span>
            <select
              value={node.textDecoration ?? 'none'}
              onChange={(e) => onChange({ textDecoration: e.target.value as Node2D['textDecoration'] })}
              className={compactSelectClass}
            >
              <option value="none">无</option>
              <option value="overline">上划线</option>
              <option value="underline">下划线</option>
              <option value="line-through">删除线</option>
            </select>
          </label>
        </div>
      </CollapsibleInspectorGroup>
    )
  }


  return (
    <div className="space-y-3.5">
      {!iconMode ? <NodeBasicSection node={node} componentTypeLabel={componentTypeLabel} onChange={onChange} locale={locale} /> : null}

      {iconMode && isImageLike ? (
        <CollapsibleInspectorGroup title="图片" defaultOpen>
          <div className="space-y-2">
            {renderField({ kind: 'imageUpload', key: 'imageUrl', label: '图片资源' })}
            {renderField({
              kind: 'select',
              key: 'imageStretch',
              label: '拉伸方式',
              options: [
                { value: 'fill', label: '拉伸填充' },
                { value: 'uniform', label: '等比缩放' },
                { value: 'center', label: '居中显示' },
              ],
            })}
          </div>
        </CollapsibleInspectorGroup>
      ) : null}

      {iconMode && isShapeLike ? (
        <>
          <CollapsibleInspectorGroup title="图形" defaultOpen>
            <div className="space-y-1.5">
              {renderField({ kind: 'color', key: 'fill', label: '背景', fallback: '#1e293b' })}
              {renderNumber('strokeWidth', '边框宽度', 0, 1, 0)}
              {renderField({ kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' })}
              {renderField({
                kind: 'select',
                key: 'borderPattern',
                label: '边框样式',
                options: [
                  { value: 'solid', label: '实线' },
                  { value: 'dashed', label: '虚线' },
                  { value: 'dotted', label: '点线' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'capStyle',
                label: '端点样式',
                options: [
                  { value: 'butt', label: '平直' },
                  { value: 'round', label: '圆形' },
                  { value: 'square', label: '方形' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'joinStyle',
                label: '转角样式',
                options: [
                  { value: 'miter', label: '尖角' },
                  { value: 'round', label: '圆角' },
                  { value: 'bevel', label: '斜角' },
                ],
              })}
              {node.type === 'rect' || node.type === 'round-rect' || node.type === 'panel'
                ? renderNumber('cornerRadius', '圆角半径', node.type === 'round-rect' ? 16 : 0, 1, 0)
                : null}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="虚线" defaultOpen>
            <div className="space-y-1.5">
              {renderToggle('dashEnabled', '虚线', false)}
              {renderField({
                kind: 'select',
                key: 'dashPattern',
                label: '虚线样式',
                options: [
                  { value: 'solid', label: '实线' },
                  { value: 'dashed', label: '虚线' },
                  { value: 'dotted', label: '点线' },
                ],
              })}
              {renderNumber('dashWidth', '宽度', 1, 1, 0)}
              {renderField({ kind: 'color', key: 'dashColor', label: '颜色', fallback: '#38bdf8' })}
              {renderToggle('dash3d', '立体', false)}
              {renderField({ kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' })}
              {renderNumber('dashOffset', '虚线偏移', 0, 1)}
            </div>
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {renderTextComponentSection()}

      {renderSections(iconMode ? iconSections : sections)}

      {!iconMode ? (
        <NodeCommonSections
          node={node}
          layers={layers}
          sceneNodes={sceneNodes}
          onChange={onChange}
          locale={locale}
          hideKeys={node.type === 'image-card' ? new Set<keyof Node2D>(['blendColor', 'stretch']) : undefined}
          stateField={renderCommonStateField()}
        />
      ) : null}

      {node.type.startsWith('chart-') &&
      node.type !== 'chart-pie' &&
      node.type !== 'chart-pie3d' &&
      node.type !== 'chart-area' &&
      node.type !== 'chart-line' &&
      node.type !== 'chart-dot' &&
      node.type !== 'chart-bubble' &&
      node.type !== 'chart-candlestick' &&
      node.type !== 'chart-boxplot' &&
      node.type !== 'chart-butterfly' &&
      node.type !== 'chart-rank' &&
      node.type !== 'chart-sankey' &&
      node.type !== 'chart-treemap' &&
      node.type !== 'chart-bar' &&
      node.type !== 'chart-stacked-column' &&
      node.type !== 'chart-hbar' &&
      node.type !== 'chart-stacked-hbar' &&
      node.type !== 'chart-percent-hbar' &&
      node.type !== 'chart-histogram' &&
      node.type !== 'chart-axis' &&
      node.type !== 'chart-wordcloud' &&
      node.type !== 'chart-funnel' &&
      node.type !== 'chart-chord' ? (
        <CollapsibleInspectorGroup
          title="配色方案"
          badge={`${(node.chartConfig?.colors && node.chartConfig.colors.length > 0 ? node.chartConfig.colors : ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee']).length} 色`}
          defaultOpen
        >
          <ColorSchemeField node={node} onChange={onChange} />
        </CollapsibleInspectorGroup>
      ) : null}

      {node.type.startsWith('chart-') &&
      node.type !== 'chart-pie' &&
      node.type !== 'chart-pie3d' &&
      node.type !== 'chart-area' &&
      node.type !== 'chart-line' &&
      node.type !== 'chart-dot' &&
      node.type !== 'chart-bubble' &&
      node.type !== 'chart-treemap' &&
      node.type !== 'chart-bar' &&
      node.type !== 'chart-stacked-column' &&
      node.type !== 'chart-hbar' &&
      node.type !== 'chart-stacked-hbar' &&
      node.type !== 'chart-percent-hbar' &&
      node.type !== 'chart-histogram' &&
      node.type !== 'chart-candlestick' &&
      node.type !== 'chart-boxplot' &&
      node.type !== 'chart-butterfly' &&
      node.type !== 'chart-rank' &&
      node.type !== 'chart-sankey' &&
      node.type !== 'chart-ring' &&
      node.type !== 'chart-rose' &&
      node.type !== 'chart-radar' &&
      node.type !== 'chart-circle-pack' &&
      node.type !== 'chart-funnel' &&
      node.type !== 'chart-tree' &&
      node.type !== 'chart-axis' &&
      node.type !== 'chart-wordcloud' &&
      node.type !== 'chart-chord' ? (
        <>
          <CollapsibleInspectorGroup
            title="横轴列表"
            badge={`${(node.chartConfig?.xAxisList && node.chartConfig.xAxisList.length > 0 ? node.chartConfig.xAxisList : [{}]).length} 条`}
            defaultOpen={false}
          >
            {(() => {
              const isHoriz =
                (node.type as string) === 'chart-hbar' ||
                (node.type as string) === 'chart-stacked-hbar' ||
                (node.type as string) === 'chart-percent-hbar'
              const isValueX = isHoriz || node.type === 'chart-scatter'
              const defaultXAxis: NonNullable<NonNullable<Node2D['chartConfig']>['xAxisList']>[number] = {
                name: node.chartConfig?.xAxisName ?? '',
                type: (isValueX ? 'value' : 'category') as 'category' | 'value' | 'time' | 'log',
                position: 'bottom' as const,
                visible: node.chartConfig?.showXAxis !== false,
                reverse: false,
                offset: 0,
                boundaryGap: (node.type as string) === 'chart-bar' || (node.type as string) === 'chart-stacked-column' || (node.type as string) === 'chart-histogram',
                showAxisLine: true,
                axisLineColor: '#475569',
                showAxisTick: false,
                labelColor: node.chartConfig?.axisColor ?? '#94a3b8',
                labelFontSize: node.chartConfig?.axisFontSize ?? 10,
                labelRotate: node.chartConfig?.xAxisLabelRotate ?? 0,
                labelFormatter: '',
                showSplitLine: isValueX && node.chartShowGrid !== false,
                splitLineType: (node.chartConfig?.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
                splitLineColor: node.chartConfig?.splitLineColor ?? '#334155',
              }
              const list =
                node.chartConfig?.xAxisList && node.chartConfig.xAxisList.length > 0
                  ? node.chartConfig.xAxisList
                  : [defaultXAxis]
              const setList = (next: typeof list) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), xAxisList: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持多条底部/顶部横轴独立配置</span>
                    <button
                      type="button"
                      onClick={() =>
                        setList([
                          ...list,
                          {
                            ...defaultXAxis,
                            name: `横轴${list.length + 1}`,
                            position: list.length % 2 === 1 ? 'top' : 'bottom',
                            offset: list.length >= 2 ? 24 : 0,
                            showSplitLine: false,
                          },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加横轴
                    </button>
                  </div>
                  {list.map((ax, idx) => {
                    const patchAx = (patch: Partial<typeof ax>) =>
                      setList(list.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
                    return (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-sky-300">横轴 X{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-slate-400">
                              <input
                                type="checkbox"
                                checked={ax.visible !== false}
                                onChange={(e) => patchAx({ visible: e.target.checked })}
                                className="accent-sky-400"
                              />
                              显示
                            </label>
                            {list.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => setList(list.filter((_, i) => i !== idx))}
                                className="text-rose-400 hover:underline"
                              >
                                删除
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">名称 / 单位</span>
                            <input
                              type="text"
                              value={ax.name ?? ''}
                              placeholder="如：时间 / h"
                              onChange={(e) => patchAx({ name: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">轴类型</span>
                            <select
                              value={ax.type ?? (isValueX ? 'value' : 'category')}
                              onChange={(e) => patchAx({ type: e.target.value as 'category' | 'value' | 'time' | 'log' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="category">类目轴</option>
                              <option value="value">数值轴</option>
                              <option value="time">时间轴</option>
                              <option value="log">对数轴</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">位置</span>
                            <select
                              value={ax.position ?? 'bottom'}
                              onChange={(e) => patchAx({ position: e.target.value as 'bottom' | 'top' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="bottom">底部</option>
                              <option value="top">顶部</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">偏移 (px)</span>
                            <DraftNumberInput
                              min={0}
                              max={120}
                              value={ax.offset ?? 0}
                              onValueChange={(next) => patchAx({ offset: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最小值 (留空自动)</span>
                            <NumberInput
                              value={ax.min ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最大值 (留空自动)</span>
                            <NumberInput
                              value={ax.max ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签旋转 (°)</span>
                            <DraftNumberInput
                              min={-90}
                              max={90}
                              step={15}
                              value={ax.labelRotate ?? 0}
                              onValueChange={(next) => patchAx({ labelRotate: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">字号 (px)</span>
                            <DraftNumberInput
                              min={8}
                              max={18}
                              value={ax.labelFontSize ?? 10}
                              onValueChange={(next) => patchAx({ labelFontSize: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签格式</span>
                            <input
                              type="text"
                              value={ax.labelFormatter ?? ''}
                              placeholder="{value}"
                              onChange={(e) => patchAx({ labelFormatter: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <label className="space-y-0.5">
                              <span className="text-slate-400">字色</span>
                              <GradientColorPicker
                                value={ax.labelColor ?? '#94a3b8'}
                                fallback="#94a3b8"
                                onChange={(next) => patchAx({ labelColor: next })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-slate-400">轴色</span>
                              <GradientColorPicker
                                value={ax.axisLineColor ?? '#475569'}
                                fallback="#475569"
                                onChange={(next) => patchAx({ axisLineColor: next })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-1.5 text-slate-300">
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showAxisLine !== false} onChange={(e) => patchAx({ showAxisLine: e.target.checked })} className="accent-sky-400" />
                            轴线
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showAxisTick)} onChange={(e) => patchAx({ showAxisTick: e.target.checked })} className="accent-sky-400" />
                            刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.reverse)} onChange={(e) => patchAx({ reverse: e.target.checked })} className="accent-sky-400" />
                            反向
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showSplitLine)} onChange={(e) => patchAx({ showSplitLine: e.target.checked })} className="accent-sky-400" />
                            网格线
                          </label>
                        </div>
                        {ax.showSplitLine ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={ax.splitLineType ?? 'dashed'}
                              onChange={(e) => patchAx({ splitLineType: e.target.value as 'dashed' | 'solid' | 'dotted' })}
                              className="flex-1 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-200"
                            >
                              <option value="dashed">虚线网格</option>
                              <option value="solid">实线网格</option>
                              <option value="dotted">点线网格</option>
                            </select>
                            <GradientColorPicker
                              value={ax.splitLineColor ?? '#334155'}
                              fallback="#334155"
                              onChange={(next) => patchAx({ splitLineColor: next })}
                              className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup
            title="纵轴列表"
            badge={`${(node.chartConfig?.yAxisList && node.chartConfig.yAxisList.length > 0 ? node.chartConfig.yAxisList : [{}]).length} 条`}
            defaultOpen={false}
          >
            {(() => {
              const isHoriz =
                (node.type as string) === 'chart-hbar' ||
                (node.type as string) === 'chart-stacked-hbar' ||
                (node.type as string) === 'chart-percent-hbar'
              const defaultYAxis: NonNullable<NonNullable<Node2D['chartConfig']>['yAxisList']>[number] = {
                name: node.chartConfig?.yAxisName ?? '',
                type: (isHoriz ? 'category' : 'value') as 'value' | 'category' | 'time' | 'log',
                position: 'left' as const,
                visible: node.chartConfig?.showYAxis !== false,
                reverse: false,
                offset: 0,
                alignTicks: true,
                showAxisLine: true,
                axisLineColor: '#475569',
                showAxisTick: false,
                labelColor: node.chartConfig?.axisColor ?? '#94a3b8',
                labelFontSize: node.chartConfig?.axisFontSize ?? 10,
                labelRotate: 0,
                labelFormatter: '',
                showSplitLine: !isHoriz && node.chartShowGrid !== false,
                splitLineType: (node.chartConfig?.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
                splitLineColor: node.chartConfig?.splitLineColor ?? '#334155',
              }
              const list =
                node.chartConfig?.yAxisList && node.chartConfig.yAxisList.length > 0
                  ? node.chartConfig.yAxisList
                  : [defaultYAxis]
              const setList = (next: typeof list) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), yAxisList: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持双 Y 轴 / 多纵轴(左/右侧)</span>
                    <button
                      type="button"
                      onClick={() =>
                        setList([
                          ...list,
                          {
                            ...defaultYAxis,
                            name: `纵轴${list.length + 1}`,
                            position: list.length % 2 === 1 ? 'right' : 'left',
                            offset: list.length >= 2 ? 40 : 0,
                            showSplitLine: false,
                          },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加纵轴
                    </button>
                  </div>
                  {list.map((ax, idx) => {
                    const patchAx = (patch: Partial<typeof ax>) =>
                      setList(list.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
                    return (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-emerald-300">纵轴 Y{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-slate-400">
                              <input
                                type="checkbox"
                                checked={ax.visible !== false}
                                onChange={(e) => patchAx({ visible: e.target.checked })}
                                className="accent-sky-400"
                              />
                              显示
                            </label>
                            {list.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => setList(list.filter((_, i) => i !== idx))}
                                className="text-rose-400 hover:underline"
                              >
                                删除
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">名称 / 单位</span>
                            <input
                              type="text"
                              value={ax.name ?? ''}
                              placeholder="如：℃ / kW"
                              onChange={(e) => patchAx({ name: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">轴类型</span>
                            <select
                              value={ax.type ?? (isHoriz ? 'category' : 'value')}
                              onChange={(e) => patchAx({ type: e.target.value as 'value' | 'category' | 'time' | 'log' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="value">数值轴</option>
                              <option value="category">类目轴</option>
                              <option value="time">时间轴</option>
                              <option value="log">对数轴</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">位置</span>
                            <select
                              value={ax.position ?? 'left'}
                              onChange={(e) => patchAx({ position: e.target.value as 'left' | 'right' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="left">左侧</option>
                              <option value="right">右侧</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">偏移 (px)</span>
                            <DraftNumberInput
                              min={0}
                              max={120}
                              value={ax.offset ?? 0}
                              onValueChange={(next) => patchAx({ offset: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最小值 (留空自动)</span>
                            <NumberInput
                              value={ax.min ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最大值 (留空自动)</span>
                            <NumberInput
                              value={ax.max ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">分割段数</span>
                            <NumberInput
                              min={2}
                              max={20}
                              value={ax.splitNumber ?? ''}
                              placeholder="默认 5"
                              onChange={(e) => patchAx({ splitNumber: e.target.value === '' ? undefined : Math.max(2, Number(e.target.value)) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">字号 (px)</span>
                            <DraftNumberInput
                              min={8}
                              max={18}
                              value={ax.labelFontSize ?? 10}
                              onValueChange={(next) => patchAx({ labelFontSize: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签格式</span>
                            <input
                              type="text"
                              value={ax.labelFormatter ?? ''}
                              placeholder="{value}%"
                              onChange={(e) => patchAx({ labelFormatter: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <label className="space-y-0.5">
                              <span className="text-slate-400">字色</span>
                              <GradientColorPicker
                                value={ax.labelColor ?? '#94a3b8'}
                                fallback="#94a3b8"
                                onChange={(next) => patchAx({ labelColor: next })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-slate-400">轴色</span>
                              <GradientColorPicker
                                value={ax.axisLineColor ?? '#475569'}
                                fallback="#475569"
                                onChange={(next) => patchAx({ axisLineColor: next })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-1.5 text-slate-300">
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showAxisLine !== false} onChange={(e) => patchAx({ showAxisLine: e.target.checked })} className="accent-sky-400" />
                            轴线
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showAxisTick)} onChange={(e) => patchAx({ showAxisTick: e.target.checked })} className="accent-sky-400" />
                            刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.reverse)} onChange={(e) => patchAx({ reverse: e.target.checked })} className="accent-sky-400" />
                            反向
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.alignTicks !== false} onChange={(e) => patchAx({ alignTicks: e.target.checked })} className="accent-sky-400" />
                            对齐刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showSplitLine !== false} onChange={(e) => patchAx({ showSplitLine: e.target.checked })} className="accent-sky-400" />
                            网格线
                          </label>
                        </div>
                        {ax.showSplitLine !== false ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={ax.splitLineType ?? 'dashed'}
                              onChange={(e) => patchAx({ splitLineType: e.target.value as 'dashed' | 'solid' | 'dotted' })}
                              className="flex-1 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-200"
                            >
                              <option value="dashed">虚线网格</option>
                              <option value="solid">实线网格</option>
                              <option value="dotted">点线网格</option>
                            </select>
                            <GradientColorPicker
                              value={ax.splitLineColor ?? '#334155'}
                              fallback="#334155"
                              onChange={(next) => patchAx({ splitLineColor: next })}
                              className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>
        </>
      ) : null}

            {iconMode ? (
        <>
          <CollapsibleInspectorGroup title="控制" defaultOpen>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {renderToggle('selectable', '可选择', true)}
              {renderToggle('movable', '可移动', true)}
              {renderToggle('editable', '可编辑', true)}
              {renderToggle('pixelPerfect', '像素对齐', true)}
              {renderToggle('interactive', '可交互', true)}
              {renderToggle('visible', '可见', true)}
              {renderToggle('gray', '灰度', false)}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="变换" defaultOpen>
            <div className="space-y-1.5">
              {renderNumber('x', 'X', 0, 1)}
              {renderNumber('y', 'Y', 0, 1)}
              {renderNumber('width', '宽', 140, 1)}
              {renderNumber('height', '高', 84, 1)}
              {renderNumber('anchorX', '锚点 X', 0, 0.01, 0, 1)}
              {renderNumber('anchorY', '锚点 Y', 0, 0.01, 0, 1)}
              {renderNumber('scaleX', 'X 缩放', 1, 0.01)}
              {renderNumber('scaleY', 'Y 缩放', 1, 0.01)}
              {renderNumber('rotation', '旋转 (°)', 0, 1)}
              {renderField({ kind: 'range', key: 'opacity', label: '不透明度', min: 0, max: 1, step: 0.05, suffix: '' })}
              {renderNumber('clipPercentage', '裁剪比例', 1, 0.01, 0, 1)}
              {renderField({
                kind: 'select',
                key: 'clipDirection',
                label: '裁剪方向',
                options: [
                  { value: 'none', label: '无' },
                  { value: 'left', label: '从左' },
                  { value: 'right', label: '从右' },
                  { value: 'top', label: '从上' },
                  { value: 'bottom', label: '从下' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'cursor',
                label: '鼠标样式',
                options: [
                  { value: 'default', label: '默认' },
                  { value: 'pointer', label: '指针' },
                  { value: 'move', label: '移动' },
                  { value: 'crosshair', label: '十字' },
                  { value: 'not-allowed', label: '禁用' },
                ],
              })}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="基础" defaultOpen>
            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">名称</span>
                <input
                  value={node.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
              {renderField({ kind: 'text', key: 'prefix', label: '前缀', placeholder: '可选前缀' })}
              {onIconActiveStateChange ? (
                <label className="block space-y-1">
                  <span className="text-[10px] text-slate-400" title="切换图标当前预览状态">
                    状态
                  </span>
                  <select
                    value={iconActiveState ?? stateOptions[0]?.value ?? ''}
                    onChange={(e) => onIconActiveStateChange(e.target.value)}
                    disabled={stateOptions.length === 0}
                    title="切换图标当前预览状态"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 disabled:opacity-50"
                  >
                    {stateOptions.length > 0 ? (
                      stateOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))
                    ) : (
                      <option value="">默认</option>
                    )}
                  </select>
                </label>
              ) : (
                renderField({
                  kind: 'select',
                  key: 'state',
                  label: '状态',
                  options: [
                    { value: '', label: '默认' },
                    ...stateOptions,
                  ],
                })
              )}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="阴影" defaultOpen>
            <div className="space-y-1.5">
              {renderToggle('shadowEnabled', '启用阴影', false)}
              {renderToggle('shadowInset', '内阴影', false)}
              {renderField({ kind: 'color', key: 'shadowColor', label: '阴影颜色', fallback: '#000000' })}
              {renderNumber('shadowBlur', '模糊', 6, 1, 0)}
              {renderNumber('shadowOffsetX', '偏移 X', 3, 1)}
              {renderNumber('shadowOffsetY', '偏移 Y', 3, 1)}
            </div>
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {!iconMode ? (
        <>
          {!hasDataBinding && !isDataBindingDisabledType(node.type) ? (
            <section className="rounded-lg border border-dashed border-slate-700 bg-slate-950/60 p-2 text-[11px] text-slate-400">
              <div className="flex items-center justify-between gap-2">
                <span>纯静态装饰图元(未启用数据与交互)</span>
                <button
                  type="button"
                  onClick={onEnableDataBinding}
                  className="flex shrink-0 items-center gap-0.5 rounded bg-emerald-600/20 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/35"
                >
                  <Sparkles className="size-3" /> 启用数据
                </button>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
      {bindModal ? (
        isAssetDesignMode ? (
          <PropertyBindingDialog
            key={`${node.id}-${bindModal.property}`}
            open
            title={bindModal.label}
            targetProperty={bindModal.property}
            valueType={bindModal.valueType}
            availableProps={availableIconProps}
            initialAttrs={parseBoundAttrs(getBindingFor(bindModal.property))}
            initialExpression={getBindingFor(bindModal.property)?.expression}
            onCreateProp={onCreateIconProp}
            onClose={() => setBindModal(null)}
            onConfirm={(res) => savePropertyBinding(res.boundAttrs, res.expression)}
          />
        ) : (
          <DataSourceBindingDialog
            key={`${node.id}-ds-${bindModal.property}`}
            open
            title={bindModal.label}
            targetProperty={bindModal.property}
            valueType={bindModal.valueType}
            initialBinding={getBindingFor(bindModal.property)}
            onClose={() => setBindModal(null)}
            onConfirm={(slot) => saveDataSourceBinding(slot)}
          />
        )
      ) : null}
      {codeModal ? (
        <CodeEditorModal
          open
          title={codeModal.title}
          mode={codeModal.mode}
          functionArgs={codeModal.functionArgs}
          value={codeModal.value}
          sampleCode={codeModal.sampleCode}
          onClose={() => setCodeModal(null)}
          onSave={(nextVal) => {
            if (codeModal.storage === 'eventHandlers') {
              onChange(buildNodeComponentEventPatch(node, nextVal))
            } else if (codeModal.key === 'mediaUrl') {
              onChange({ mediaUrl: nextVal })
            } else {
              onChange({
                widgetConfig: {
                  ...(node.widgetConfig ?? {}),
                  [codeModal.key]: nextVal,
                },
              })
            }
          }}
        />
      ) : null}
    </div>
  )
}
