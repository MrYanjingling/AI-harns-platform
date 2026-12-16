import type { Canvas2DEventAction, Canvas2DEventActionType } from '@twin-studio/schema'

import { actionControlAction } from './actions/action-control'
import { animControlAction } from './actions/anim-control'
import { audioControlAction } from './actions/audio-control'
import { businessControlAction } from './actions/business-control'
import { customEventAction } from './actions/custom-event'
import { dataControlAction } from './actions/data-control'
import { execScriptAction } from './actions/exec-script'
import { flowControlAction } from './actions/flow-control'
import { graphControlAction } from './actions/graph-control'
import { issuingControlAction } from './actions/issuing-control'
import { layerControlAction } from './actions/layer-control'
import { multiScreenEventFireAction } from './actions/multi-screen-event-fire'
import { notifierFireAction } from './actions/notifier-fire'
import { openDialogAction } from './actions/open-dialog'
import { openLinkAction } from './actions/open-link'
import { queryControlAction } from './actions/query-control'
import { seriesAnimControlAction } from './actions/series-anim-control'
import { showMessageAction } from './actions/show-message'
import { showPanel2dAction } from './actions/show-panel-2d'
import { switchPageAction } from './actions/switch-page'
import { switchPageDeviceAction } from './actions/switch-page-device'
import { updateDevicePointAction } from './actions/update-device-point'
import { updateProjectConfigAction } from './actions/update-project-config'
import { validateFormAction } from './actions/validate-form'
import { variableControlAction } from './actions/variable-control'
import { videoControlAction } from './actions/video-control'
import type { ActionGroup, CanonicalActionType, EventActionDefinition } from './types'

export { DbCheckFields, InlineCodeEditor } from './controls'
export type { ActionGroup, CanonicalActionType, EventActionDefinition, EventActionFormProps } from './types'

export const ACTION_GROUPS: ActionGroup[] = ['脚本与自定义', '页面与设备', '视图与控制', '低代码与反馈']

/**
 * 26 种 2D 画布事件动作注册表（每个动作类型独立文件，按 CDP 分组与顺序注册）
 * 新增动作类型只需在 actions/ 下新建单文件并在此注册即可。
 */
export const EVENT_ACTION_REGISTRY: EventActionDefinition[] = [
  // 脚本与自定义（2）
  customEventAction,
  execScriptAction,
  // 页面与设备（6）
  switchPageAction,
  openDialogAction,
  openLinkAction,
  updateProjectConfigAction,
  switchPageDeviceAction,
  updateDevicePointAction,
  // 视图与控制（11）
  dataControlAction,
  layerControlAction,
  videoControlAction,
  audioControlAction,
  animControlAction,
  seriesAnimControlAction,
  issuingControlAction,
  actionControlAction,
  graphControlAction,
  businessControlAction,
  flowControlAction,
  // 低代码与反馈（7）
  queryControlAction,
  variableControlAction,
  notifierFireAction,
  multiScreenEventFireAction,
  showMessageAction,
  validateFormAction,
  showPanel2dAction,
]

const ACTION_MAP = new Map<CanonicalActionType, EventActionDefinition>(
  EVENT_ACTION_REGISTRY.map((def) => [def.type, def]),
)

export function normalizeActionType(t: Canvas2DEventActionType): CanonicalActionType {
  if (t === 'nodeControl') return 'dataControl'
  if (t === 'apiCall') return 'queryControl'
  if (t === 'fireEvent') return 'notifierFire'
  return t
}

export function getActionDefinition(t: Canvas2DEventActionType): EventActionDefinition {
  const canonical = normalizeActionType(t)
  return ACTION_MAP.get(canonical) ?? customEventAction
}

export function makeAction(type: CanonicalActionType = 'customEvent', hint?: string): Canvas2DEventAction {
  const def = getActionDefinition(type)
  return {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    label: def.label,
    conditionType: 'none',
    dbCheck: false,
    visibleAction: def.defaultVisibleAction,
    script: def.prefillScriptHint ? (hint ?? '') : undefined,
    params: {},
  }
}
