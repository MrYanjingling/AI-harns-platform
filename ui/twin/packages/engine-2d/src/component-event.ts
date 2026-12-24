import type { Node2D, Node2DType } from '@twin-studio/schema'

/**
 * 各 2D 组件在属性面板中历史使用的私有组件事件字段映射表。
 * 统一通过 resolveNodeComponentEventCode / buildNodeComponentEventPatch 读写，
 * 保证「属性 → 组件事件」与「交互 → 组件交互（事件处理）」双向完全同步且向后兼容旧存档。
 */
export const LEGACY_WIDGET_EVENT_KEY_BY_TYPE: Partial<Record<Node2DType, string>> = {
  button: 'buttonEventCode',
  'toggle-button': 'toggleClickCode',
  input: 'inputHandleEventCode',
  'input-number': 'inputHandleEventCode',
  'input-password': 'inputHandleEventCode',
  textarea: 'inputHandleEventCode',
  'multi-select': 'inputHandleEventCode',
  'tpl-select': 'inputHandleEventCode',
  'tpl-multi-select': 'inputHandleEventCode',
  'search-box': 'searchHandleEventCode',
  'tab-box': 'tabBoxEventHandler',
  'rotate-panel': 'rotatePanelEventHandler',
  'top-menu': 'menuEventHandler',
  'calendar-box': 'calendarEventHandler',
  'timeline-box': 'timelineEventHandler',
  carousel: 'carouselEventHandler',
  'transfer-box': 'transferEventHandler',
}

/** 嵌套配置对象中存放 `handleEvent` 的组件映射表 */
export const NESTED_WIDGET_CONFIG_EVENT_KEY_BY_TYPE: Partial<Record<Node2DType, string>> = {
  'button-group': 'buttonGroupConfig',
  'category-nav': 'categoryConfig',
  'checkbox-button': 'checkboxGroupConfig',
  'data-list': 'listConfig',
  'data-tree': 'treeConfig',
  table: 'tableConfig',
  'tree-table': 'treeTableConfig',
  'icon-group': 'iconGroupConfig',
  pagination: 'paginationConfig',
  select: 'selectConfig',
  'side-menu': 'sideMenuConfig',
  slider: 'sliderConfig',
  'range-slider': 'sliderConfig',
  'multi-slider': 'sliderConfig',
  'arc-slider': 'sliderConfig',
  'arc-range-slider': 'sliderConfig',
}

/** 纯静态几何图元与组合（默认不产生组件内部业务事件 DrawingEvent；若历史存档已配置脚本则仍兼容展示与执行） */
const PURE_PRIMITIVE_NODE_TYPES = new Set<Node2DType>([
  'group2d',
  'rect',
  'circle',
  'ellipse',
  'triangle',
  'polygon',
  'star',
  'line',
  'irregular',
  'pipe2d',
  'edge',
  'cross-line',
  'bus-line',
  'text',
  'image',
  'symbol',
  'resource-instance',
])

export function supportsNodeComponentEvent(node: Pick<Node2D, 'type' | 'eventHandlers' | 'widgetConfig'>): boolean {
  if (resolveNodeComponentEventCode(node).length > 0) return true
  return !PURE_PRIMITIVE_NODE_TYPES.has(node.type)
}

export function resolveNodeComponentEventCode(
  node: Pick<Node2D, 'type' | 'eventHandlers' | 'widgetConfig'> | null | undefined,
): string {
  if (!node) return ''
  const fromHandlers = node.eventHandlers?.handleDrawingEvent?.trim()
  if (fromHandlers) return node.eventHandlers!.handleDrawingEvent!

  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const nestedKey = NESTED_WIDGET_CONFIG_EVENT_KEY_BY_TYPE[node.type]
  if (nestedKey && wc[nestedKey] && typeof wc[nestedKey] === 'object') {
    const nestedCfg = wc[nestedKey] as Record<string, unknown>
    if (typeof nestedCfg.handleEvent === 'string' && nestedCfg.handleEvent.trim()) {
      return nestedCfg.handleEvent
    }
  }

  const fromHandleEvent = typeof wc.handleEvent === 'string' ? wc.handleEvent.trim() : ''
  if (fromHandleEvent) return String(wc.handleEvent)

  const legacyKey = LEGACY_WIDGET_EVENT_KEY_BY_TYPE[node.type]
  if (legacyKey && typeof wc[legacyKey] === 'string' && String(wc[legacyKey]).trim()) {
    return String(wc[legacyKey])
  }

  for (const key of Object.values(LEGACY_WIDGET_EVENT_KEY_BY_TYPE)) {
    if (key && typeof wc[key] === 'string' && String(wc[key]).trim()) {
      return String(wc[key])
    }
  }
  return ''
}

export function buildNodeComponentEventPatch(
  node: Pick<Node2D, 'type' | 'eventHandlers' | 'widgetConfig'>,
  rawCode: string,
): Partial<Node2D> {
  const trimmed = rawCode.trim()
  const nextHandlers: Record<string, string> = { ...(node.eventHandlers ?? {}) }
  const nextWc: Record<string, unknown> = { ...(node.widgetConfig ?? {}) }
  const legacyKey = LEGACY_WIDGET_EVENT_KEY_BY_TYPE[node.type]
  const nestedKey = NESTED_WIDGET_CONFIG_EVENT_KEY_BY_TYPE[node.type]

  if (trimmed) {
    nextHandlers.handleDrawingEvent = rawCode
    nextWc.handleEvent = rawCode
    if (legacyKey) nextWc[legacyKey] = rawCode
    if (nestedKey) {
      const prevNested =
        nextWc[nestedKey] && typeof nextWc[nestedKey] === 'object'
          ? (nextWc[nestedKey] as Record<string, unknown>)
          : {}
      nextWc[nestedKey] = { ...prevNested, handleEvent: rawCode }
    }
  } else {
    delete nextHandlers.handleDrawingEvent
    delete nextWc.handleEvent
    if (legacyKey) delete nextWc[legacyKey]
    if (nestedKey && nextWc[nestedKey] && typeof nextWc[nestedKey] === 'object') {
      nextWc[nestedKey] = { ...(nextWc[nestedKey] as Record<string, unknown>), handleEvent: '' }
    }
  }

  return {
    eventHandlers: nextHandlers,
    widgetConfig: nextWc as Node2D['widgetConfig'],
  }
}

export type ComponentEventRuntimeHook = (
  node: Node2D,
  event: Record<string, unknown>,
  code: string,
  fallbackView?: Record<string, unknown>,
) => void

let runtimeHook: ComponentEventRuntimeHook | null = null

export function registerComponentEventRuntimeHook(hook: ComponentEventRuntimeHook | null): void {
  runtimeHook = hook
}

const HANDLED_EVENT_MARK = Symbol.for('twin.componentEventHandled')

function createFallbackNodeProxy(node: Node2D): Record<string, unknown> {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  return new Proxy(node as unknown as Record<string, unknown>, {
    get(target, prop, receiver) {
      if (prop === 'getId') return () => node.id
      if (prop === 'getName') return () => node.name
      if (prop === 'getDisplayName') return () => node.text || node.name
      if (prop === 'getTag') return () => (wc.tag as string | undefined) || node.name || node.id
      if (prop === 'a' || prop === 'ca') {
        return (key?: string, val?: unknown) => {
          if (key === undefined) return wc
          if (val !== undefined) {
            wc[key] = val
            return undefined
          }
          if (key in wc) return wc[key]
          const custom = (node.customProperties ?? []).find((p) => p.key === key)
          if (custom) return custom.value
          return (target as Record<string, unknown>)[key]
        }
      }
      if (prop === 's') {
        return (key?: string) => {
          if (!key) return target
          if (key === '2d.visible') return node.visible
          return (target as Record<string, unknown>)[key]
        }
      }
      if (prop === 'iv') return () => undefined
      return Reflect.get(target, prop, receiver)
    },
  })
}

export function invokeFlexibleComponentScript(
  code: string,
  eventPayload: Record<string, unknown>,
  dataArg: unknown,
  viewArg: unknown,
  rtArg: unknown = null,
): unknown {
  const trimmed = code.trim()
  if (!trimmed) return undefined

  const fnMatch = /^(?:async\s+)?function\s*\w*\s*\(([^)]*)\)|^\(([^)]*)\)\s*=>|^([A-Za-z_$][\w$]*)\s*=>/.exec(
    trimmed,
  )
  if (fnMatch) {
    const rawParams = (fnMatch[1] ?? fnMatch[2] ?? fnMatch[3] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const factory = new Function(`return (${trimmed})`)
    const callable = factory() as (...args: unknown[]) => unknown
    if (typeof callable === 'function') {
      if (rawParams[0] === 'rt') {
        return callable(rtArg, viewArg, dataArg, eventPayload)
      }
      return callable(eventPayload, dataArg, viewArg, rtArg)
    }
  }

  const fn = new Function('event', 'data', 'view', 'rt', trimmed)
  return fn(eventPayload, dataArg, viewArg, rtArg)
}

/**
 * 统一执行任意 2D 组件的「组件事件 / 事件处理」JS 回调。
 * - 自动合并读取 `eventHandlers.handleDrawingEvent`、`widgetConfig.handleEvent` 及各组件历史字段；
 * - 对同一事件对象自动幂等去重，防止属性钩子与 Store 钩子重复执行两次；
 * - 当 Studio 注册了全局运行时钩子时，自动注入完整的 `ScadaRuntime (rt)`、`view`、`dm` 与可写 `data` 代理。
 */
export function runNodeComponentEvent(
  node: Node2D,
  rawEvent: Record<string, unknown>,
  fallbackView?: Record<string, unknown>,
): void {
  if (!node || node.interactive === false) return
  if (rawEvent && (rawEvent as Record<symbol, unknown>)[HANDLED_EVENT_MARK]) return

  const code = resolveNodeComponentEventCode(node)
  if (!code.trim()) return

  const kind = String(rawEvent.kind ?? rawEvent.type ?? 'change')
  const normalizedEvent: Record<string, unknown> = {
    kind,
    type: String(rawEvent.type ?? kind),
    ...rawEvent,
  }
  Object.defineProperty(normalizedEvent, HANDLED_EVENT_MARK, {
    value: true,
    enumerable: false,
    configurable: true,
  })
  try {
    Object.defineProperty(rawEvent, HANDLED_EVENT_MARK, {
      value: true,
      enumerable: false,
      configurable: true,
    })
  } catch {
    // ignore frozen event objects
  }

  if (runtimeHook) {
    runtimeHook(node, normalizedEvent, code, fallbackView)
    return
  }

  try {
    const viewObj = fallbackView ?? {
      id: node.id,
      name: node.name,
      type: node.type,
      width: node.width,
      height: node.height,
    }
    invokeFlexibleComponentScript(code, normalizedEvent, createFallbackNodeProxy(node), viewObj, null)
  } catch (error) {
    console.warn(`[component-event:${node.type}] script failed:`, error)
  }
}
