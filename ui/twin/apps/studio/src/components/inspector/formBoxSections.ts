import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getFormBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'form-box-config', title: L('容器(配置)', 'Container (Config)'), fields: [] },
    { id: 'form-box-grid', title: L('容器(网格)', 'Container (Grid)'), fields: [] },
    { id: 'form-box-scroll', title: L('容器(滚动)', 'Container (Scroll)'), fields: [] },
    { id: 'form-box-attach', title: L('容器(吸附节点)', 'Container (Attach Node)'), fields: [] },
    { id: 'form-box-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
