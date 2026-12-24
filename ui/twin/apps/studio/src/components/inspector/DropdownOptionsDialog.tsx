import type { ReactNode } from 'react'

import { DropdownLivePreview } from '@/components/inspector/DropdownLivePreview'
import {
  InspectorSubLayer,
  InspectorSubLayerTrigger,
} from '@/components/inspector/InspectorSubLayer'
import type { Node2D } from '@twin-studio/schema'

export type DropdownOptionsTabId = 'container' | 'basic' | 'control' | 'selection' | 'style' | 'functions'

export type DropdownOptionsTab = {
  id: DropdownOptionsTabId
  label: string
  content: ReactNode
}

export const DropdownOptionsTrigger = InspectorSubLayerTrigger

export function DropdownOptionsDialog({
  open,
  onClose,
  locale = 'zh-CN',
  node,
  kind,
  tabs,
}: {
  open: boolean
  onClose: () => void
  locale?: string
  node: Node2D
  kind: 'select' | 'template' | 'multi' | 'side-menu'
  tabs: DropdownOptionsTab[]
}) {
  return (
    <InspectorSubLayer
      open={open}
      onClose={onClose}
      locale={locale}
      sections={tabs.map((tab) => ({ id: tab.id, label: tab.label, content: tab.content }))}
      preview={<DropdownLivePreview node={node} locale={locale} kind={kind} />}
    />
  )
}
