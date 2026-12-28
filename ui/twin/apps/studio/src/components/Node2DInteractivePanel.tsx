import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  supportsNodeComponentEvent,
} from '@twin-studio/engine-2d'
import type { Canvas2DEventAction, Node2D } from '@twin-studio/schema'
import { ChevronDown, ChevronRight, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { ActionTabsEditor } from '@/components/Canvas2DEventModal'
import { CodeEditorModal } from '@/components/CodeEditorModal'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

/** 16 个节点交互事件（精确顺序与中文文案） */
export const NODE_2D_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'onClick', label: '单击', args: '(rt, view, data, event)', hint: '// 单击组件时触发\n' },
  { key: 'onDoubleClick', label: '双击', args: '(rt, view, data, event)', hint: '// 双击组件时触发\n' },
  { key: 'onEnter', label: '进入', args: '(rt, view, data, event)', hint: '// 鼠标移入组件时触发\n' },
  { key: 'onLeave', label: '离开', args: '(rt, view, data, event)', hint: '// 鼠标移出组件时触发\n' },
  { key: 'onUp', label: '抬起', args: '(rt, view, data, event)', hint: '// 鼠标抬起时触发\n' },
  { key: 'onDown', label: '按下', args: '(rt, view, data, event)', hint: '// 鼠标按下时触发\n' },
  { key: 'onAddSelect', label: '选中', args: '(rt, view, data, event)', hint: '// 组件被选中时触发\n' },
  { key: 'onRemovedSelect', label: '取消选中', args: '(rt, view, data, event)', hint: '// 组件取消选中时触发\n' },
  { key: 'onValueChange', label: '值变化', args: '(rt, view, data, event)', hint: '// 组件值变化时触发\n' },
  { key: 'onContextMenu', label: '右键菜单', args: '(rt, view, data, event)', hint: '// 右键菜单触发\n' },
  { key: 'onMove', label: '移动', args: '(rt, view, data, event)', hint: '// 鼠标在组件上移动时触发\n' },
  { key: 'onHover', label: '悬停', args: '(rt, view, data, event)', hint: '// 鼠标悬停组件时触发\n' },
  { key: 'onBeginDrag', label: '开始拖拽', args: '(rt, view, data, event)', hint: '// 开始拖拽组件时触发\n' },
  { key: 'onEndDrag', label: '结束拖拽', args: '(rt, view, data, event)', hint: '// 结束拖拽组件时触发\n' },
  { key: 'onDrag', label: '拖拽', args: '(rt, view, data, event)', hint: '// 拖拽过程中触发\n' },
  { key: 'onScroll', label: '滚动', args: '(rt, view, data, event)', hint: '// 鼠标滚轮滚动时触发\n' },
]


/** 数据列表专属交互事件（对齐 CDP list） */
export const DATA_LIST_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 列表初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击列表节点时触发\n' },
  { key: 'doubleClickData', label: '双击节点', args: '(rt, view, data, event)', hint: '// 双击列表节点时触发\n' },
  { key: 'enterData', label: '进入节点', args: '(rt, view, data, event)', hint: '// 鼠标进入列表节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标离开列表节点时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 列表选中项变化时触发\n' },
  { key: 'scrollToTop', label: '滚动至顶部', args: '(rt, view, data, event)', hint: '// 列表滚动到顶部时触发\n' },
  { key: 'scrollToBottom', label: '滚动至底部', args: '(rt, view, data, event)', hint: '// 列表滚动到底部时触发\n' },
]

/** 树形列表专属交互事件（对齐 CDP tree） */
export const DATA_TREE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 树形列表初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击树节点时触发\n' },
  { key: 'doubleClickData', label: '双击节点', args: '(rt, view, data, event)', hint: '// 双击树节点时触发\n' },
  { key: 'enterData', label: '进入节点', args: '(rt, view, data, event)', hint: '// 鼠标进入树节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标离开树节点时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 树节点选中项变化时触发\n' },
  { key: 'expand', label: '展开节点', args: '(rt, view, data, event)', hint: '// 展开树节点时触发\n' },
  { key: 'collapse', label: '折叠节点', args: '(rt, view, data, event)', hint: '// 折叠树节点时触发\n' },
  { key: 'scrollToTop', label: '滚动至顶部', args: '(rt, view, data, event)', hint: '// 树形列表滚动到顶部时触发\n' },
  { key: 'scrollToBottom', label: '滚动至底部', args: '(rt, view, data, event)', hint: '// 树形列表滚动到底部时触发\n' },
]

/** 树形表格专属交互事件（对齐 CDP treeTable） */
export const TREE_TABLE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 树形表格初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击树形表格节点时触发\n' },
  { key: 'doubleClickData', label: '双击节点', args: '(rt, view, data, event)', hint: '// 双击树形表格节点时触发\n' },
  { key: 'enterData', label: '进入节点', args: '(rt, view, data, event)', hint: '// 鼠标进入树形表格节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标离开树形表格节点时触发\n' },
  { key: 'clickCell', label: '点击单元格', args: '(rt, view, data, event)', hint: '// 点击树形表格单元格时触发\n' },
  { key: 'clickHead', label: '点击表头', args: '(rt, view, data, event)', hint: '// 点击树形表格表头时触发\n' },
  { key: 'clickButton', label: '点击按钮', args: '(rt, view, data, event)', hint: '// 点击树形表格按钮时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 树形表格选中项变化时触发\n' },
  { key: 'scrollToTop', label: '滚动至顶部', args: '(rt, view, data, event)', hint: '// 树形表格滚动到顶部时触发\n' },
  { key: 'scrollToBottom', label: '滚动至底部', args: '(rt, view, data, event)', hint: '// 树形表格滚动到底部时触发\n' },
]


/** 数据表格专属交互事件（对齐 CDP table） */
export const TABLE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 表格初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击表格节点时触发\n' },
  { key: 'doubleClickData', label: '双击节点', args: '(rt, view, data, event)', hint: '// 双击表格节点时触发\n' },
  { key: 'enterData', label: '进入节点', args: '(rt, view, data, event)', hint: '// 鼠标进入表格节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标离开表格节点时触发\n' },
  { key: 'clickCell', label: '点击单元格', args: '(rt, view, data, event)', hint: '// 点击表格单元格时触发\n' },
  { key: 'clickHead', label: '点击表头', args: '(rt, view, data, event)', hint: '// 点击表格表头时触发\n' },
  { key: 'clickButton', label: '点击按钮', args: '(rt, view, data, event)', hint: '// 点击表格单元格按钮时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 表格选中项变化时触发\n' },
  { key: 'scrollToTop', label: '滚动至顶部', args: '(rt, view, data, event)', hint: '// 表格滚动到顶部时触发\n' },
  { key: 'scrollToBottom', label: '滚动至底部', args: '(rt, view, data, event)', hint: '// 表格滚动到底部时触发\n' },
]

/** 分页按钮专属交互事件（对齐 CDP pagination，与组件事件同区） */
export const PAGINATION_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 分页组件初始化时触发\n' },
  { key: 'change', label: '值变化', args: '(rt, view, data, event)', hint: '// 分页当前页变化时触发\n' },
]

/** 图标组专属交互事件（对齐 CDP iconGroup，与组件事件同区） */
export const ICON_GROUP_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 图标组初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击图标节点时触发\n' },
  { key: 'enterData', label: '进入节点', args: '(rt, view, data, event)', hint: '// 鼠标进入图标节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标离开图标节点时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 图标组选中项变化时触发\n' },
]

/** 水波图专属交互事件（图表数据项事件，与组件事件同区） */
export const LIQUID_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 水波图初始化时触发\n' },
  { key: 'clickData', label: '点击图形', args: '(rt, view, data, event)', hint: '// 点击水波图图形/数据项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入水波图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开水波图数据项时触发\n' },
]

/** 表单文本输入专属交互事件（对齐 CDP form input，与组件事件同区） */
export const FORM_INPUT_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 文本输入初始化时触发\n' },
  { key: 'valueChange', label: '值变化', args: '(rt, view, data, event)', hint: '// 文本输入值变化时触发\n' },
  { key: 'click', label: '单击', args: '(rt, view, data, event)', hint: '// 单击文本输入时触发\n' },
  { key: 'mouseenter', label: '进入', args: '(rt, view, data, event)', hint: '// 鼠标进入文本输入时触发\n' },
  { key: 'mouseleave', label: '离开', args: '(rt, view, data, event)', hint: '// 鼠标离开文本输入时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 文本输入选中状态变化时触发\n' },
  { key: 'clear', label: '清空', args: '(rt, view, data, event)', hint: '// 点击清空按钮时触发\n' },
]

/** 饼图专属交互事件（对齐 CDP pie，与组件事件同区） */
export const PIE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 饼图初始化时触发\n' },
  { key: 'clickData', label: '单击数据项', args: '(rt, view, data, event)', hint: '// 单击饼图分片时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入饼图分片时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开饼图分片时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 饼图选中分片变化时触发\n' },
]


/** 矩形树图专属交互事件（对齐 CDP treeMap） */
export const TREE_MAP_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 矩形树图初始化时触发\n' },
  { key: 'clickData', label: '单击数据项', args: '(rt, view, data, event)', hint: '// 单击矩形树图数据块时触发\n' },
]

/** 环图专属交互事件（对齐 CDP ring / pie 事件，与组件事件同区） */
export const RING_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 环图初始化时触发\n' },
  { key: 'clickData', label: '单击数据项', args: '(rt, view, data, event)', hint: '// 单击环图扇环数据项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入环图扇环数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开环图扇环数据项时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 环图选中数据项变化时触发\n' },
]

export const RADAR_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 雷达图初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击雷达图节点时触发\n' },
  { key: 'clickSymbol', label: '点击图标', args: '(rt, view, data, event)', hint: '// 点击雷达图图标时触发\n' },
  { key: 'clickName', label: '点击指示器名称', args: '(rt, view, data, event)', hint: '// 点击雷达图指示器名称时触发\n' },
  { key: 'clickLabel', label: '点击文本', args: '(rt, view, data, event)', hint: '// 点击雷达图文本时触发\n' },
]

export const TIDY_TREE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 架构图初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击架构图节点时触发\n' },
  { key: 'clickLabel', label: '点击文本', args: '(rt, view, data, event)', hint: '// 点击架构图文本时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 架构图选择项变化时触发\n' },
]

export const LINE_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 折线图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击折线图数据点时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击折线图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击折线图数据项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入折线图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开折线图数据项时触发\n' },
]

export const BUBBLE_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 气泡图初始化时触发\n' },
  { key: 'clickData', label: '单击数据项', args: '(rt, view, data, event)', hint: '// 单击气泡图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击气泡图系列或图例时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击气泡图数据项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入气泡图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开气泡图数据项时触发\n' },
]


export const BAR_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 柱状图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击柱状图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击柱状图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击柱状图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入柱状图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开柱状图数据项时触发\n' },
]

export const STACKED_COLUMN_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 堆叠柱状图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击堆叠柱状图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击堆叠柱状图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击堆叠柱状图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入堆叠柱状图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开堆叠柱状图数据项时触发\n' },
]

export const HBAR_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 条形图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击条形图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击条形图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击条形图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入条形图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开条形图数据项时触发\n' },
]

export const STACKED_HBAR_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 堆叠条形图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击堆叠条形图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击堆叠条形图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击堆叠条形图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入堆叠条形图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开堆叠条形图数据项时触发\n' },
]

export const PERCENT_HBAR_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 百分比条形图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击百分比条形图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击百分比条形图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击百分比条形图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入百分比条形图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开百分比条形图数据项时触发\n' },
]

export const HISTOGRAM_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 直方图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击直方图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击直方图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击直方图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入直方图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开直方图数据项时触发\n' },
]

export const CANDLESTICK_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// K线图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击K线图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击K线图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击K线图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入K线图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开K线图数据项时触发\n' },
]

export const BOXPLOT_CHART_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 箱线图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击箱线图数据项时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击箱线图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击箱线图图形项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入箱线图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开箱线图数据项时触发\n' },
]

export const CIRCLE_PACK_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 圆堆图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击圆堆图数据项时触发\n' },
  { key: 'enterData', label: '进入数据项', args: '(rt, view, data, event)', hint: '// 鼠标进入圆堆图数据项时触发\n' },
  { key: 'leaveData', label: '离开数据项', args: '(rt, view, data, event)', hint: '// 鼠标离开圆堆图数据项时触发\n' },
  { key: 'rootChange', label: '根节点变化', args: '(rt, view, data, event)', hint: '// 圆堆图钻取根节点变化时触发\n' },
]

export const BUTTERFLY_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 蝴蝶图初始化时触发\n' },
  { key: 'clickSeries', label: '点击系列', args: '(rt, view, data, event)', hint: '// 点击蝴蝶图系列时触发\n' },
  { key: 'clickItem', label: '点击项', args: '(rt, view, data, event)', hint: '// 点击蝴蝶图图形项时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击蝴蝶图数据项时触发\n' },
  { key: 'enterItem', label: '进入图形项', args: '(rt, view, data, event)', hint: '// 鼠标进入蝴蝶图图形项时触发\n' },
  { key: 'leaveItem', label: '离开图形项', args: '(rt, view, data, event)', hint: '// 鼠标离开蝴蝶图图形项时触发\n' },
  { key: 'clickAxisLabel', label: '点击轴标签', args: '(rt, view, data, event)', hint: '// 点击蝴蝶图轴标签时触发\n' },
]

export const RANK_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 排行图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击排行图数据项时触发\n' },
  { key: 'enterItem', label: '进入图形项', args: '(rt, view, data, event)', hint: '// 鼠标进入排行图图形项时触发\n' },
  { key: 'leaveItem', label: '离开图形项', args: '(rt, view, data, event)', hint: '// 鼠标离开排行图图形项时触发\n' },
  { key: 'ranking', label: '排名变化', args: '(rt, view, data, event)', hint: '// 排行图动画排名变化时触发\n' },
  { key: 'onStepRankChange', label: '快照切换', args: '(rt, view, data, event)', hint: '// 排行图快照切换时触发\n' },
  { key: 'onRankEnded', label: '排行结束', args: '(rt, view, data, event)', hint: '// 排行图动画结束时触发\n' },
]

export const SANKEY_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 桑基图初始化时触发\n' },
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击桑基图节点时触发\n' },
  { key: 'clickLabel', label: '点击文本', args: '(rt, view, data, event)', hint: '// 点击桑基图文本时触发\n' },
  { key: 'selectionChange', label: '选中变化', args: '(rt, view, data, event)', hint: '// 桑基图选中项变化时触发\n' },
]

export const CHANGE_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 组件初始化时触发\n' },
  { key: 'change', label: '值变化', args: '(rt, view, data, event)', hint: '// 组件值变化时触发\n' },
]

export const SUNBURST_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'init', label: '初始化', args: '(rt, view, data, event)', hint: '// 旭日图初始化时触发\n' },
  { key: 'clickData', label: '点击数据', args: '(rt, view, data, event)', hint: '// 点击旭日图数据项时触发\n' },
  { key: 'rootChange', label: '根节点变化', args: '(rt, view, data, event)', hint: '// 旭日图钻取根节点变化时触发\n' },
]

export const BUTTON_GROUP_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'click', label: '点击', args: '(rt, view, data, event)', hint: '// 点击按钮组时触发\n' },
  { key: 'dblclick', label: '双击', args: '(rt, view, data, event)', hint: '// 双击按钮组时触发\n' },
  { key: 'change', label: '选中变化', args: '(rt, view, data, event)', hint: '// 按钮组选中状态变化时触发\n' },
]

export function getNode2DComponentEvents(type: string) {
  if (type === 'button-group') return BUTTON_GROUP_INTERACTIVE_EVENTS
  if (['input', 'input-number', 'input-password', 'textarea', 'select', 'multi-select', 'tpl-select', 'tpl-multi-select', 'date-picker', 'color-picker', 'slider', 'range-slider', 'multi-slider', 'arc-slider', 'arc-range-slider', 'switch', 'toggle-button', 'checkbox-button'].includes(type)) return CHANGE_INTERACTIVE_EVENTS
  if (type === 'liquid') return LIQUID_INTERACTIVE_EVENTS
  if (type === 'data-list') return DATA_LIST_INTERACTIVE_EVENTS
  if (type === 'data-tree') return DATA_TREE_INTERACTIVE_EVENTS
  if (type === 'tree-table') return TREE_TABLE_INTERACTIVE_EVENTS
  if (type === 'table') return TABLE_INTERACTIVE_EVENTS
  if (type === 'pagination') return PAGINATION_INTERACTIVE_EVENTS
  if (type === 'icon-group') return ICON_GROUP_INTERACTIVE_EVENTS
  if (type === 'form-input') return FORM_INPUT_INTERACTIVE_EVENTS
  if (type === 'chart-pie' || type === 'chart-pie3d' || type === 'chart-rose' || type === 'chart-ring' || type === 'chart-funnel' || type === 'chart-chord' || type === 'chart-wordcloud') return PIE_INTERACTIVE_EVENTS
  if (type === 'chart-radar') return RADAR_INTERACTIVE_EVENTS
  if (type === 'chart-sunburst') return SUNBURST_INTERACTIVE_EVENTS
  if (type === 'chart-treemap') return TREE_MAP_INTERACTIVE_EVENTS
  if (type === 'chart-circle-pack') return CIRCLE_PACK_INTERACTIVE_EVENTS
  if (type === 'chart-butterfly') return BUTTERFLY_INTERACTIVE_EVENTS
  if (type === 'chart-rank') return RANK_INTERACTIVE_EVENTS
  if (type === 'chart-sankey') return SANKEY_INTERACTIVE_EVENTS
  if (type === 'chart-tree') return TIDY_TREE_INTERACTIVE_EVENTS
  if (type === 'chart-line' || type === 'chart-dot' || type === 'chart-area' || type === 'chart-stacked-area' || type === 'chart-axis') return LINE_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-bubble') return BUBBLE_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-bar') return BAR_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-stacked-column') return STACKED_COLUMN_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-hbar') return HBAR_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-stacked-hbar') return STACKED_HBAR_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-percent-hbar') return PERCENT_HBAR_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-histogram') return HISTOGRAM_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-candlestick') return CANDLESTICK_CHART_INTERACTIVE_EVENTS
  if (type === 'chart-boxplot') return BOXPLOT_CHART_INTERACTIVE_EVENTS
  return []
}

export function Node2DInteractivePanel({
  node,
  nodes2d,
  onChange,
  onHandlersChange,
  onPatchNode,
}: {
  node: Node2D
  nodes2d: Node2D[]
  onChange: (next: Record<string, Canvas2DEventAction[]>) => void
  onHandlersChange?: (next: Record<string, string>) => void
  onPatchNode?: (patch: Partial<Node2D>) => void
}) {
  const [sectionOpen, setSectionOpen] = useState(true)
  const [drawingOpen, setDrawingOpen] = useState(true)
  const [handlerModalOpen, setHandlerModalOpen] = useState(false)
  const [modalEventKey, setModalEventKey] = useState<string | null>(null)
  const [modalKind, setModalKind] = useState<'data' | 'component'>('data')
  const [draftActions, setDraftActions] = useState<Record<string, Canvas2DEventAction[]>>({})

  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)

  useEffect(() => {
    if (!modalEventKey) return
    void ensureSceneSummaries()
  }, [modalEventKey, ensureSceneSummaries])
  const allAssets = useResourceStore((s) => s.assets)
  const docLayers = useStudioStore((s) => s.document.layers)

  const sceneOptions = useMemo(
    () =>
      [...scenesByCategory.dashboard, ...scenesByCategory.scada, ...scenesByCategory.scene3d].map((s) => ({
        id: s.id,
        name: s.name,
      })),
    [scenesByCategory],
  )
  const iconAssets = useMemo(
    () => allAssets.filter((a) => a.kind === 'symbol').map((a) => ({ id: a.id, name: a.name })),
    [allAssets],
  )
  const panelAssets = useMemo(
    () => allAssets.filter((a) => a.kind === 'panel').map((a) => ({ id: a.id, name: a.name })),
    [allAssets],
  )
  const layerNames = useMemo(() => {
    const set = new Set<string>()
    for (const l of docLayers ?? []) {
      if (l.name && l.name.trim()) set.add(l.name.trim())
    }
    for (const n of nodes2d) {
      if (n.layerId && n.layerId.trim()) set.add(n.layerId.trim())
    }
    return Array.from(set)
  }, [docLayers, nodes2d])

  const componentEventDefs = useMemo(() => getNode2DComponentEvents(node.type), [node.type])
  const interactiveActions = node.interactiveActions ?? {}
  const configuredCount = NODE_2D_INTERACTIVE_EVENTS.filter(
    (ev) => (interactiveActions[ev.key]?.length ?? 0) > 0,
  ).length

  const openModal = (eventKey: string, kind: 'data' | 'component' = 'data') => {
    setDraftActions(structuredClone(interactiveActions))
    setModalKind(kind)
    setModalEventKey(eventKey)
  }

  const modalEventDefs = modalKind === 'component' ? componentEventDefs : NODE_2D_INTERACTIVE_EVENTS
  const activeDef =
    modalEventDefs.find((d) => d.key === modalEventKey) ?? modalEventDefs[0] ?? NODE_2D_INTERACTIVE_EVENTS[0]!

  const handleConfirm = () => {
    const cleaned: Record<string, Canvas2DEventAction[]> = {}
    for (const [k, list] of Object.entries(draftActions)) {
      if (list.length > 0) cleaned[k] = list
    }
    onChange(cleaned)
    setModalEventKey(null)
  }

  return (
    <div className="space-y-3">
      {/* 数据交互：2 列 16 个事件按钮网格 */}
      <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
        <button
          type="button"
          onClick={() => setSectionOpen((v) => !v)}
          className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
        >
          <span className="flex items-center gap-1">
            {sectionOpen ? (
              <ChevronDown className="size-3 text-slate-400" />
            ) : (
              <ChevronRight className="size-3 text-slate-500" />
            )}
            <span>数据交互</span>
          </span>
          <span className="text-[10px] font-normal text-slate-500">{configuredCount}</span>
        </button>

        {sectionOpen ? (
          <div className="grid grid-cols-2 gap-1.5 border-t border-slate-800/70 p-2.5">
            {NODE_2D_INTERACTIVE_EVENTS.map((ev) => {
              const count = interactiveActions[ev.key]?.length ?? 0
              const configured = count > 0
              return (
                <button
                  key={ev.key}
                  type="button"
                  onClick={() => openModal(ev.key, 'data')}
                  className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-center text-[11px] transition ${
                    configured
                      ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                      : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate text-center">{ev.label}</span>
                  {configured ? (
                    <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                      {count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </section>

      {/* 组件事件处理（与「属性 → 组件事件」双向同步；纯几何图元不展示，避免无效入口） */}
      {(onPatchNode || onHandlersChange) && supportsNodeComponentEvent(node) ? (() => {
        const currentComponentEventCode = resolveNodeComponentEventCode(node)
        const hasCode = currentComponentEventCode.trim().length > 0
        return (
          <>
            <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
              <button
                type="button"
                onClick={() => setDrawingOpen((v) => !v)}
                className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
              >
                <span className="flex items-center gap-1">
                  {drawingOpen ? (
                    <ChevronDown className="size-3 text-slate-400" />
                  ) : (
                    <ChevronRight className="size-3 text-slate-500" />
                  )}
                  <span>组件交互</span>
                </span>
                {hasCode ? (
                  <span className="rounded-full bg-emerald-500/20 px-1.5 text-[9px] text-emerald-300">已配置</span>
                ) : null}
              </button>
              {drawingOpen ? (
                <div className="space-y-3 border-t border-slate-800/70 p-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHandlerModalOpen(true)}
                      className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-center text-[11px] transition ${
                        hasCode
                          ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                          : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate text-center">事件处理</span>
                      {hasCode ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                          已配置
                        </span>
                      ) : null}
                    </button>
                    {componentEventDefs.map((ev) => {
                      const count = interactiveActions[ev.key]?.length ?? 0
                      const configured = count > 0
                      return (
                        <button
                          key={ev.key}
                          type="button"
                          onClick={() => openModal(ev.key, 'component')}
                          className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-center text-[11px] transition ${
                            configured
                              ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                              : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate text-center">{ev.label}</span>
                          {configured ? (
                            <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                              {count}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : null}
            </section>

            <CodeEditorModal
              open={handlerModalOpen}
              title={`组件事件处理 · ${node.name}`}
              mode="function"
              functionArgs="event, data, view, rt"
              sampleCode="  console.log('组件事件:', event, data, view, rt);"
              value={currentComponentEventCode}
              onClose={() => setHandlerModalOpen(false)}
              onSave={(code) => {
                const patch = buildNodeComponentEventPatch(node, code)
                if (onPatchNode) {
                  onPatchNode(patch)
                } else if (onHandlersChange && patch.eventHandlers) {
                  onHandlersChange(patch.eventHandlers)
                }
                setHandlerModalOpen(false)
              }}
            />
          </>
        )
      })() : null}

      {/* 交互行为弹框（遵循全局浅色/深色主题 designer-shell） */}
      {modalEventKey && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
              onClick={() => setModalEventKey(null)}
            >
              <div
                className="flex h-[680px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* 标题栏 */}
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">交互行为</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-sky-300">{node.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalEventKey(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* 主体：左侧 16 事件页签 + 右侧 26 种动作编排 */}
                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <div className="flex w-40 shrink-0 flex-col gap-1 overflow-y-auto border-r border-slate-800 bg-slate-950/60 p-2">
                    {modalEventDefs.map((ev) => {
                      const count = draftActions[ev.key]?.length ?? 0
                      const isActive = activeDef.key === ev.key
                      return (
                        <button
                          key={ev.key}
                          type="button"
                          onClick={() => setModalEventKey(ev.key)}
                          className={`flex w-full items-center justify-between gap-1 rounded-md px-2.5 py-1.5 text-center text-xs font-medium transition ${
                            isActive
                              ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate text-center">{ev.label}</span>
                          {count > 0 ? (
                            <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">
                              {count}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex min-h-0 flex-1 flex-col p-4">
                    <ActionTabsEditor
                      key={activeDef.key}
                      actions={draftActions[activeDef.key] ?? []}
                      nodes2d={nodes2d}
                      sceneOptions={sceneOptions}
                      iconAssets={iconAssets}
                      panelAssets={panelAssets}
                      layerNames={layerNames}
                      showCondition
                      argsSignature={activeDef.args}
                      scriptHint={activeDef.hint}
                      onChange={(next) =>
                        setDraftActions((prev) => ({
                          ...prev,
                          [activeDef.key]: next,
                        }))
                      }
                    />
                  </div>
                </div>

                {/* 底部操作栏 */}
                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setModalEventKey(null)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
