import type { Node2D, Node2DType } from '@twin-studio/schema'
import type { ReactNode } from 'react'

import { ANIMATION_WIDGETS } from './animation'
import { BASIC_WIDGETS } from './basic'
import { CHART_WIDGETS } from './chart'
import { DATA_WIDGETS } from './data'
import { FORM_WIDGETS } from './form'
import { FUNCTION_WIDGETS } from './function'
import {
  WIDGET_CATEGORY_META,
  type ComponentStyleSection,
  type FieldSpec,
  type WidgetCanvasContext,
  type WidgetCategory,
  type WidgetCategoryMeta,
  type WidgetDataEditorKind,
  type WidgetDefinition,
} from './types'

export {
  ANIMATION_WIDGETS,
  BASIC_WIDGETS,
  CHART_WIDGETS,
  DATA_WIDGETS,
  FORM_WIDGETS,
  FUNCTION_WIDGETS,
  WIDGET_CATEGORY_META,
}
export type {
  ComponentStyleSection,
  FieldSpec,
  WidgetCanvasContext,
  WidgetCategory,
  WidgetCategoryMeta,
  WidgetDataEditorKind,
  WidgetDefinition,
}

/** 全部 6 大分类 162 个 2D 组件的统一注册表（画布渲染与设计器面板共用同一数据源） */
export const ALL_WIDGETS: WidgetDefinition[] = [
  ...BASIC_WIDGETS,
  ...FUNCTION_WIDGETS,
  ...DATA_WIDGETS,
  ...ANIMATION_WIDGETS,
  ...CHART_WIDGETS,
  ...FORM_WIDGETS,
]

export const WIDGET_MAP: ReadonlyMap<Node2DType, WidgetDefinition> = new Map(
  ALL_WIDGETS.map((w) => [w.type, w]),
)

/** 资源库图标/面板设计器可用组件列表（与 2D 工业组态完全一致，共用全部 6 大分类 162 个组件） */
export const ICON_DESIGNER_WIDGETS: WidgetDefinition[] = ALL_WIDGETS

export function getWidgetDef(type: Node2DType): WidgetDefinition | undefined {
  return WIDGET_MAP.get(type)
}

export function getWidgetsByCategory(category: WidgetCategory): WidgetDefinition[] {
  return ALL_WIDGETS.filter((w) => w.category === category)
}

export function getWidgetDataEditorKind(type: Node2DType): WidgetDataEditorKind {
  return WIDGET_MAP.get(type)?.dataEditorKind ?? 'none'
}

export function getWidgetCustomInspectorSections(node: Node2D, locale?: string): ComponentStyleSection[] | null {
  return WIDGET_MAP.get(node.type)?.getInspectorSections?.(node, locale) ?? null
}

export function renderWidgetGlyph(type: Node2DType, className = 'size-8'): ReactNode | null {
  const def = WIDGET_MAP.get(type)
  return def ? def.renderGlyph(className) : null
}

export function renderWidgetCanvas(ctx: WidgetCanvasContext): ReactNode | null {
  const def = WIDGET_MAP.get(ctx.node.type)
  return def?.renderCanvas ? def.renderCanvas(ctx) : null
}
