import { driverModelLabel, driverTypeLabel } from '@/lib/constants'

/** 协议与型号:技术名称按原样展示,不做翻译。 */
export function ProtocolLabel({ type, model }: { type: string; model: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-fg">{driverTypeLabel(type) || '—'}</p>
      <p className="truncate text-xs text-muted" title={model}>
        {driverModelLabel(model) || '—'}
      </p>
    </div>
  )
}
