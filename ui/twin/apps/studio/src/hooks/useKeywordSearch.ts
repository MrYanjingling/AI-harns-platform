import { useCallback, useState } from 'react'

export interface UseKeywordSearchOptions {
  initialKeyword?: string
  onSearch?: (keyword: string) => void
}

/**
 * Shared keyword search state rules:
 * - trim input before applying
 * - empty keyword is allowed and still triggers onSearch
 * - clicking search/Enter always invokes onSearch even when the keyword is unchanged
 * - reset clears the input and triggers onSearch('')
 */
export function useKeywordSearch(options: UseKeywordSearchOptions = {}) {
  const { initialKeyword = '', onSearch } = options
  const [keywordInput, setKeywordInput] = useState(initialKeyword)
  const [keyword, setKeyword] = useState(initialKeyword.trim())

  const search = useCallback(() => {
    const next = keywordInput.trim()
    setKeyword(next)
    onSearch?.(next)
    return next
  }, [keywordInput, onSearch])

  const reset = useCallback(() => {
    setKeywordInput('')
    setKeyword('')
    onSearch?.('')
  }, [onSearch])

  return { keywordInput, setKeywordInput, keyword, setKeyword, search, reset }
}
