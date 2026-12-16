import { useEffect, useState, type InputHTMLAttributes } from 'react'

type DraftNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValueChange: (next: number) => void
}

/**
 * Numeric input that keeps a local draft while focused so users can clear the
 * field and type a new value. Clearing without entering anything restores the
 * previous value on blur.
 */
export function DraftNumberInput({
  value,
  onValueChange,
  min,
  max,
  step,
  className,
  onFocus,
  onBlur,
  onKeyDown,
  ...rest
}: DraftNumberInputProps) {
  const [draft, setDraft] = useState(() => String(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(String(value))
  }, [value, focused])

  const normalize = (raw: number) => {
    let next = raw
    const minNum = typeof min === 'number' ? min : min !== undefined ? Number(min) : undefined
    const maxNum = typeof max === 'number' ? max : max !== undefined ? Number(max) : undefined
    if (minNum !== undefined && Number.isFinite(minNum)) next = Math.max(minNum, next)
    if (maxNum !== undefined && Number.isFinite(maxNum)) next = Math.min(maxNum, next)
    return next
  }

  const commit = () => {
    const trimmed = draft.trim()
    if (trimmed === '') {
      setDraft(String(value))
      return
    }
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      setDraft(String(value))
      return
    }
    const next = normalize(parsed)
    setDraft(String(next))
    onValueChange(next)
  }

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      onFocus={(e) => {
        setFocused(true)
        onFocus?.(e)
      }}
      onChange={(e) => {
        const next = e.target.value
        setDraft(next)
        if (next.trim() === '') return
        const parsed = Number(next)
        if (Number.isFinite(parsed)) onValueChange(normalize(parsed))
      }}
      onBlur={(e) => {
        setFocused(false)
        commit()
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit()
          e.currentTarget.blur()
        } else if (e.key === 'Escape') {
          setDraft(String(value))
          e.currentTarget.blur()
        }
        onKeyDown?.(e)
      }}
      className={className}
    />
  )
}
