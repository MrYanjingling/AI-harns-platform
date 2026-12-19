import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTimelineBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  const baseFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
    { kind: 'wBoolean', key: 'autoScrollToSelected', label: L('自动滚动到选中', 'Auto Scroll To Selected'), fallback: true },
    { kind: 'wBoolean', key: 'scrollToMiddle', label: L('滚动至中间', 'Scroll To Middle'), fallback: false },
    { kind: 'wRange', key: 'gap', label: L('节点间距', 'Node Gap'), min: 0, max: 1000, step: 1, fallback: 110, suffix: 'px' },
  ]

  const animationFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'autoSlide', label: L('自动切换', 'Automatic Switching'), fallback: false },
    { kind: 'wNumber', key: 'autoSlideTimeGap', label: L('切换时间', 'Switch Time'), min: 100, max: 60000, step: 50, fallback: 2000 },
    { kind: 'wNumber', key: 'slideTime', label: L('滑动时间', 'Slide Time'), min: 0, max: 60000, step: 10, fallback: 360 },
  ]

  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'getContent',
      label: L('获取内容', 'Get Content'),
      placeholder: 'function(info, data, view) { return info.data.displayName }',
    },
    {
      kind: 'wCode',
      key: 'timelineEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]

  return [
    { id: 'timeline-box-base', title: L('时间轴', 'Timeline'), fields: baseFields },
    { id: 'timeline-box-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'timeline-box-animation', title: L('组件(动画)', 'Component (Animation)'), fields: animationFields },
    { id: 'timeline-box-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
