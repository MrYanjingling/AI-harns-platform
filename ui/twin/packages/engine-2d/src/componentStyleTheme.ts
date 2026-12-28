import type { Canvas2DConfig, Node2D } from '@twin-studio/schema'

type ComponentTemplateKey = 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'

const COMPONENT_STYLE_TO_TEMPLATE: Record<string, ComponentTemplateKey> = {
  深蓝: 'darkBlue',
  深绿: 'darkGreen',
  浅蓝: 'lightBlue',
  浅绿: 'lightGreen',
}

const DROPDOWN_TEMPLATE_TYPES = new Set<string>([
  'tpl-select',
  'tpl-multi-select',
  'date-picker',
  'color-picker',
  'cascader',
])

function resolveComponentTemplateKey(style: Canvas2DConfig['componentStyle'] | undefined): ComponentTemplateKey | undefined {
  if (!style) return undefined
  return COMPONENT_STYLE_TO_TEMPLATE[style]
}

function resolveNestedDropdownTemplate(wc: Record<string, unknown>, nodeType: string): unknown {
  const key =
    nodeType === 'date-picker'
      ? 'datePickerConfig'
      : nodeType === 'color-picker'
        ? 'colorPickerConfig'
        : ''
  if (!key) return undefined
  const nested = wc[key]
  if (!nested || typeof nested !== 'object' || Array.isArray(nested)) return undefined
  return (nested as Record<string, unknown>).dropdownTemplate
}

function applyTemplateStyleToNode(node: Node2D, templateKey: ComponentTemplateKey): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>

  if (node.type === 'button') {
    const current = wc.buttonThemeClass
    if (current === undefined || current === '' || current === 'use_self') {
      return { ...node, widgetConfig: { ...wc, buttonThemeClass: templateKey } }
    }
    return node
  }

  if (DROPDOWN_TEMPLATE_TYPES.has(node.type)) {
    const current = wc.dropdownTemplate ?? resolveNestedDropdownTemplate(wc, node.type)
    if (current === undefined || current === '' || current === 'darkBlue') {
      return { ...node, widgetConfig: { ...wc, dropdownTemplate: templateKey } }
    }
  }

  return node
}

/**
 * 将画布级配置（componentStyle / pixelPerfect）作为节点级默认值参与渲染。
 * 仅派生渲染节点，不写回持久化文档；节点显式配置优先。
 */
export function applyCanvas2DNodeDefaults(
  nodes: Node2D[],
  canvas2d?: Partial<Canvas2DConfig>,
): Node2D[] {
  const templateKey = resolveComponentTemplateKey(canvas2d?.componentStyle)
  const pixelPerfect = typeof canvas2d?.pixelPerfect === 'boolean' ? canvas2d.pixelPerfect : undefined
  if (!templateKey && pixelPerfect === undefined) return nodes

  let changed = false
  const nextNodes = nodes.map((node) => {
    let next = node
    if (pixelPerfect !== undefined && node.pixelPerfect === undefined) {
      next = { ...next, pixelPerfect }
      changed = true
    }
    if (templateKey) {
      const styled = applyTemplateStyleToNode(next, templateKey)
      if (styled !== next) {
        next = styled
        changed = true
      }
    }
    return next
  })
  return changed ? nextNodes : nodes
}
