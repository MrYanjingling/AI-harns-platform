import { useState } from 'react'

import { DropdownOptionsDialog, DropdownOptionsTrigger } from '@/components/inspector/DropdownOptionsDialog'
import { buildSelectDropdownOptionTabs } from '@/components/inspector/SelectStyleTables'
import { resolveDropdownProperties } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const TOP_MENU_DROPDOWN_DEFAULTS = {
  'box.widthFollow': false,
  'box.nextArrowImage': '',
}

export function TopMenuDropdownOptionsFields({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const dd = resolveDropdownProperties(wc.dropdownProperties, TOP_MENU_DROPDOWN_DEFAULTS)
  const patchDropdown = (patch: Record<string, unknown>) =>
    onChange({
      widgetConfig: {
        ...wc,
        dropdownProperties: { ...dd, ...patch },
      },
    })
  const patchDropdownNested = (key: string, patch: Record<string, unknown>) =>
    onChange({
      widgetConfig: {
        ...wc,
        dropdownProperties: {
          ...dd,
          [key]: { ...(dd[key] && typeof dd[key] === 'object' ? dd[key] : {}), ...patch },
        },
      },
    })
  const tabs = buildSelectDropdownOptionTabs({
    dd,
    locale,
    patchDropdown,
    patchDropdownNested,
    variant: 'top-menu',
  })
  return (
    <>
      <DropdownOptionsTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <DropdownOptionsDialog
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        node={node}
        kind="select"
        tabs={tabs}
      />
    </>
  )
}
