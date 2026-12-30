function legacyCopyText(value: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false
  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '0'
  textarea.style.width = '1px'
  textarea.style.height = '1px'
  textarea.style.padding = '0'
  textarea.style.border = '0'
  textarea.style.outline = 'none'
  textarea.style.boxShadow = 'none'
  textarea.style.background = 'transparent'
  textarea.style.opacity = '0'
  textarea.style.pointerEvents = 'none'
  document.body.appendChild(textarea)
  const selection = document.getSelection()
  const previousRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null
  try {
    textarea.focus({ preventScroll: true })
  } catch {
    textarea.focus()
  }
  textarea.select()
  textarea.setSelectionRange(0, value.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(textarea)
  if (selection) {
    selection.removeAllRanges()
    if (previousRange) selection.addRange(previousRange)
  }
  return ok
}

export async function copyText(value: string): Promise<boolean> {
  const text = String(value ?? '')
  // Clipboard API is only available in secure contexts (HTTPS or localhost).
  // On plain HTTP + LAN IP, calling it first can consume the user gesture and make
  // the legacy fallback fail, so use execCommand synchronously in that case.
  const canUseClipboardApi =
    typeof window !== 'undefined' &&
    window.isSecureContext === true &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard?.writeText)
  if (canUseClipboardApi) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      /* fall back for denied clipboard permissions */
    }
  }
  return legacyCopyText(text)
}
