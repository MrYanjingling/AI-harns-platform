import type { Canvas2DEventAction, Canvas2DEventActionType, Node2D } from '@twin-studio/schema'
import type { ReactNode } from 'react'

export type CanonicalActionType = Exclude<Canvas2DEventActionType, 'nodeControl' | 'apiCall' | 'fireEvent'>

export function normalizeActionType(t: Canvas2DEventActionType): CanonicalActionType {
  if (t === 'nodeControl') return 'dataControl'
  if (t === 'apiCall') return 'queryControl'
  if (t === 'fireEvent') return 'notifierFire'
  return t
}

export type ActionGroup = '脚本与自定义' | '页面与设备' | '视图与控制' | '低代码与反馈'

export interface EventActionFormProps {
  action: Canvas2DEventAction
  nodes2d: Node2D[]
  sceneOptions: Array<{ id: string; name: string }>
  iconAssets: Array<{ id: string; name: string }>
  panelAssets: Array<{ id: string; name: string }>
  layerNames: string[]
  argsSignature?: string
  scriptHint?: string
  onUpdate: (patch: Partial<Canvas2DEventAction>) => void
  setParam: (key: string, value: unknown) => void
}

export interface EventActionDefinition {
  type: CanonicalActionType
  label: string
  group: ActionGroup
  tooltip: string
  /** 是否在动作选择器中置为禁用态（展示但不可选择） */
  disabled?: boolean
  /** 是否由外层在底部自动追加 CDP 二次确认（已在内部自行渲染或豁免的为 false） */
  hasBottomDbCheck: boolean
  /** 新建该动作时的默认可见性动作（可选） */
  defaultVisibleAction?: 'show' | 'hide' | 'toggle'
  /** 新建该动作时是否预填事件脚本提示 */
  prefillScriptHint?: boolean
  /** 1:1 表单渲染器 */
  renderForm: (props: EventActionFormProps) => ReactNode
}
