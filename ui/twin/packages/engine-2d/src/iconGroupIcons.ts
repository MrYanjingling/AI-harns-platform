export const ICON_GROUP_STAR_PATH =
  'M8.9527 1.0594 L10.5551 4.2993 C10.7104 4.6121 11.0102 4.8290 11.3558 4.8787 L14.9396 5.3983 C15.3375 5.4561 15.6695 5.7356 15.7943 6.1178 C15.9190 6.5001 15.8157 6.9217 15.5285 7.2030 L12.9345 9.7277 C12.6845 9.9709 12.5702 10.3225 12.6296 10.6662 L13.2413 14.2271 C13.3091 14.6247 13.1447 15.0279 12.8182 15.2646 C12.4917 15.5013 12.0573 15.5322 11.7006 15.3442 L8.4949 13.6629 C8.1856 13.5006 7.8154 13.5006 7.5061 13.6629 L4.2994 15.3442 C3.9427 15.5322 3.5083 15.5013 3.1818 15.2646 C2.8553 15.0279 2.6909 14.6247 2.7587 14.2271 L3.3704 10.6662 C3.4294 10.3225 3.3152 9.9710 3.0655 9.7277 L0.4715 7.2059 C0.1843 6.9245 0.0810 6.5029 0.2057 6.1207 C0.3305 5.7385 0.6625 5.4589 1.0604 5.4012 L4.6442 4.8816 C4.9898 4.8319 5.2896 4.6149 5.4449 4.3022 L7.0473 1.0594 C7.2262 0.6976 7.5964 0.4678 8.0000 0.4678 C8.4036 0.4678 8.7738 0.6976 8.9527 1.0594 Z'

const cache = new Map<string, string>()

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function iconGroupStarDataUri(blendColor = ''): string {
  const color = blendColor.trim()
  const key = `star:${color}`
  const cached = cache.get(key)
  if (cached) return cached
  const fill = color
    ? color
    : '<linearGradient id="starGradient" x1="0.02466" y1="0.98752" x2="0.02466" y2="0.03927"><stop offset="0" stop-color="#ffba00"/><stop offset="1" stop-color="#fffac1"/></linearGradient>'
  const fillValue = color ? color : 'url(#starGradient)'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><defs>${fill}</defs><path d="${ICON_GROUP_STAR_PATH}" fill="${fillValue}" fill-rule="evenodd"/></svg>`
  const uri = svgDataUri(svg)
  cache.set(key, uri)
  return uri
}

export function iconGroupLoadingDataUri(): string {
  const key = 'loading'
  const cached = cache.get(key)
  if (cached) return cached
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6"/><path d="M32 8a24 24 0 0 1 24 24" fill="none" stroke="#5bb5f9" stroke-width="6" stroke-linecap="round"/></svg>'
  const uri = svgDataUri(svg)
  cache.set(key, uri)
  return uri
}

export function iconGroupEmptyDataUri(): string {
  const key = 'empty'
  const cached = cache.get(key)
  if (cached) return cached
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 135"><rect x="22" y="28" width="86" height="78" rx="8" fill="rgba(124,124,124,0.16)" stroke="#7c7c7c" stroke-width="4"/><path d="M44 56h42M44 70h30M44 84h20" stroke="#9a9a9a" stroke-width="4" stroke-linecap="round"/></svg>'
  const uri = svgDataUri(svg)
  cache.set(key, uri)
  return uri
}

function rankMedalDataUri(kind: 'gold' | 'silver' | 'copper'): string {
  const key = `rank:${kind}`
  const cached = cache.get(key)
  if (cached) return cached
  const color = kind === 'gold' ? '#f6c343' : kind === 'silver' ? '#c0c6d4' : '#c47a45'
  const dark = kind === 'gold' ? '#d99a16' : kind === 'silver' ? '#8f98aa' : '#9c552c'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${color}" stroke="${dark}" stroke-width="1"/><circle cx="12" cy="12" r="7.3" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.2"/><path d="M12 6.2l1.7 3.5 3.8.55-2.75 2.7.65 3.8L12 15.05l-3.4 1.7.65-3.8L6.5 10.25l3.8-.55L12 6.2z" fill="#fff" fill-opacity="0.9"/></svg>`
  const uri = svgDataUri(svg)
  cache.set(key, uri)
  return uri
}

export function iconGroupBuiltinImageDataUri(icon: string, blendColor = ''): string | null {
  const value = (icon ?? '').trim()
  if (value === 'drawing.gold') return rankMedalDataUri('gold')
  if (value === 'drawing.silver') return rankMedalDataUri('silver')
  if (value === 'drawing.copper') return rankMedalDataUri('copper')
  if (value === 'drawing.star' || value === 'star') return iconGroupStarDataUri(blendColor)
  if (value === 'drawing.loading' || value === 'loading') return iconGroupLoadingDataUri()
  if (value === 'drawing.emptyList' || value === 'emptyList') return iconGroupEmptyDataUri()
  return null
}

export function isIconGroupImageUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}
