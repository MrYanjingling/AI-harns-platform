import { useEffect, useState, type ChangeEvent, type InputHTMLAttributes } from 'react'

type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  value?: number | string
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void
}

function formatValue(value: number | string | undefined): string {
  if (value === undefined || value === null) return ''
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  return value
}

/**
 * Numeric input that allows the field to be cleared while editing without
 * immediately coercing the empty string to 0. The previous value is restored
 * when the field loses focus without a valid replacement.
 */
export function NumberInput({ value, onChange, onFocus, onBlur, ...rest }: NumberInputProps) {
  const controlled = value !== undefined
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState(() => formatValue(value))

  useEffect(() => {
    if (!focused && controlled) setDraft(formatValue(value))
  }, [value, focused, controlled])

  return (
    <input
      {...rest}
      type="number"
      {...(controlled ? { value: focused ? draft : formatValue(value) } : {})}
      onFocus={(e) => {
        setFocused(true)
        setDraft(formatValue(value))
        onFocus?.(e)
      }}
      onChange={(e) => {
        const next = e.target.value
        setDraft(next)
        if (next.trim() === '') return
        onChange?.(e)
      }}
      onBlur={(e) => {
        setFocused(false)
        if (controlled) setDraft(formatValue(value))
        onBlur?.(e)
      }}
    />
  )
}
