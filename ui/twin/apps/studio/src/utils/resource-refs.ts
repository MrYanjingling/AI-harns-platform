const RESOURCE_REF_KEYS = ['resourceAssetId', 'panelAssetId', 'assetId'] as const
const PANEL_ACTION_TYPES = new Set(['showPanel2d', 'panelControl'])

export function collectResourceAssetRefs(value: unknown, out = new Set<string>()): Set<string> {
  const seen = new Set<object>()
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    if (seen.has(node)) return
    seen.add(node)
    if (Array.isArray(node)) {
      for (const item of node) walk(item)
      return
    }
    const rec = node as Record<string, unknown>
    for (const key of RESOURCE_REF_KEYS) {
      const raw = rec[key]
      if (typeof raw === 'string' && raw.trim()) out.add(raw.trim())
    }
    const actionType = typeof rec.type === 'string' ? rec.type : ''
    if (PANEL_ACTION_TYPES.has(actionType) && rec.params && typeof rec.params === 'object') {
      const panel = (rec.params as Record<string, unknown>).panel
      if (typeof panel === 'string' && panel.trim()) out.add(panel.trim())
    }
    for (const child of Object.values(rec)) walk(child)
  }
  walk(value)
  return out
}
