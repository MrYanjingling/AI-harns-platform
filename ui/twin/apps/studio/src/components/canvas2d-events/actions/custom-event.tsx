import { DbCheckFields, InlineCodeEditor } from '../controls'
import type { EventActionDefinition } from '../types'

export const customEventAction: EventActionDefinition = {
  type: 'customEvent',
  label: '自定义事件',
  group: '脚本与自定义',
  tooltip: '触发用户自定义的交互逻辑',
  hasBottomDbCheck: false,
  prefillScriptHint: true,
  renderForm: ({ action, argsSignature, scriptHint, onUpdate }) => (
    <div className="space-y-3">
      <DbCheckFields action={action} onUpdate={onUpdate} />
      <InlineCodeEditor
        value={action.script ?? ''}
        onChange={(script) => onUpdate({ script })}
        headerLabel={`function${argsSignature || '(data, event, gv, dm)'}`}
        placeholder={scriptHint || '// 在此编写自定义事件逻辑\n'}
        rows={10}
      />
    </div>
  ),
}
