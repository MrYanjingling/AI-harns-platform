import { InlineCodeEditor } from '../controls'
import type { EventActionDefinition } from '../types'

export const execScriptAction: EventActionDefinition = {
  type: 'execScript',
  label: '执行脚本',
  group: '脚本与自定义',
  tooltip: '运行自定义代码段',
  hasBottomDbCheck: false,
  prefillScriptHint: true,
  renderForm: ({ action, scriptHint, onUpdate }) => (
    <InlineCodeEditor
      value={action.script ?? ''}
      onChange={(script) => onUpdate({ script })}
      headerLabel="低代码脚本 (execScript)"
      placeholder={scriptHint || '// 在此编写待执行的 JavaScript 代码段\n'}
      rows={12}
    />
  ),
}
