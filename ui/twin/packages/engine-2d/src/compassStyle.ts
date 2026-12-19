export function normalizeCompassAngle(value: unknown): number | undefined {
  let raw: unknown = value
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    raw = obj.value ?? obj.angle ?? obj.heading ?? obj.degrees ?? obj.azimuth
  }
  if (raw === null || raw === undefined || raw === '') return undefined
  const n = Number(raw)
  if (!Number.isFinite(n)) return undefined
  const mod = ((n % 360) + 360) % 360
  return Object.is(mod, -0) ? 0 : mod
}
