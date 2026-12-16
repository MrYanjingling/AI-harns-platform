import type { WidgetDefinition } from '../types'

export const animConfettiWidget: WidgetDefinition = {
  type: 'anim-confetti',
  label: '纸屑特效',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><rect x="5" y="6" width="4" height="2.5" rx="0.6" transform="rotate(-25 7 7)" fill="#f472b6" /><rect x="17" y="5" width="4" height="2.5" rx="0.6" transform="rotate(30 19 6)" fill="#38bdf8" /><rect x="11" y="13" width="4.5" height="2.5" rx="0.6" transform="rotate(18 13 14)" fill="#fbbf24" /><circle cx="21" cy="15" r="1.8" fill="#34d399" /><rect x="6" y="19" width="4" height="2.5" rx="0.6" transform="rotate(-15 8 20)" fill="#a78bfa" /><circle cx="16" cy="22" r="1.6" fill="#fb7185" /></svg>
  ),
}
