import { useEffect, useRef, useState } from 'preact/hooks'
import { getHotSearches, getSearchSuggestions } from '../../shared/bilibili-api'
import { clearSearchHistory, loadSearchHistory, pushSearchHistory } from '../../shared/settings'
import type { HotSearchItem, SearchSuggestion } from '../../shared/types'
import { IconClose, IconSearch } from './Icons'

interface SearchBarProps {
  hero?: boolean
  openInNewTab: boolean
  placeholder?: string
}

export function SearchBar({ hero = false, openInNewTab, placeholder = '搜索 Bilibili 视频、UP主或番剧...' }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [hotList, setHotList] = useState<HotSearchItem[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    loadSearchHistory().then(setHistory)
  }, [])

  useEffect(() => {
    if (focused && hotList.length === 0) {
      getHotSearches().then(setHotList)
    }
  }, [focused, hotList.length])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !e.composedPath().includes(wrapRef.current)) {
        setFocused(false)
      }
    }
    document.addEventListener('pointerdown', onDocClick)
    return () => document.removeEventListener('pointerdown', onDocClick)
  }, [])

  useEffect(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    const trimmed = query.trim()
    if (!trimmed) {
      setSuggestions([])
      setActiveIndex(-1)
      return
    }
    timerRef.current = window.setTimeout(() => {
      getSearchSuggestions(trimmed).then((list) => {
        setSuggestions(list)
        setActiveIndex(-1)
      })
    }, 180)
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [query])

  const submitSearch = async (keyword: string) => {
    const clean = keyword.trim()
    if (!clean) return
    const nextHistory = await pushSearchHistory(clean)
    setHistory(nextHistory)
    setFocused(false)
    const targetUrl = `https://search.bilibili.com/all?keyword=${encodeURIComponent(clean)}`
    if (openInNewTab) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer')
    } else {
      window.location.href = targetUrl
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' && suggestions.length > 0) {
      e.preventDefault()
      setActiveIndex((idx) => (idx + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
      e.preventDefault()
      setActiveIndex((idx) => (idx <= 0 ? suggestions.length - 1 : idx - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        submitSearch(suggestions[activeIndex].value)
      } else {
        submitSearch(query)
      }
    } else if (e.key === 'Escape') {
      setFocused(false)
    }
  }

  const showDropdown = focused && (suggestions.length > 0 || history.length > 0 || hotList.length > 0)

  return (
    <div class="bewly-search-wrap" ref={wrapRef}>
      <div class={`bewly-search-box glass ${hero ? 'hero' : ''}`}>
        <IconSearch size={hero ? 19 : 17} />
        <input
          class="bewly-search-input"
          data-bewly-search="true"
          type="text"
          value={query}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button
            type="button"
            class="bewly-icon-btn"
            style={{ width: '28px', height: '28px' }}
            aria-label="清空搜索"
            onClick={() => setQuery('')}
          >
            <IconClose size={14} />
          </button>
        )}
      </div>

      {showDropdown && (
        <div class="bewly-search-dropdown glass-strong">
          {query.trim() && suggestions.length > 0 ? (
            <div>
              {suggestions.map((item, idx) => (
                <button
                  key={item.value}
                  type="button"
                  class={`bewly-suggest-item ${idx === activeIndex ? 'selected' : ''}`}
                  onClick={() => submitSearch(item.value)}
                >
                  <IconSearch size={14} />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              {history.length > 0 && (
                <div style={{ marginBottom: hotList.length > 0 ? '8px' : '0' }}>
                  <div class="bewly-search-section-title">
                    <span>搜索历史</span>
                    <button
                      type="button"
                      class="bewly-popover-link"
                      onClick={async () => {
                        await clearSearchHistory()
                        setHistory([])
                      }}
                    >
                      清空
                    </button>
                  </div>
                  <div class="bewly-chip-row">
                    {history.map((item) => (
                      <button key={item} type="button" class="bewly-chip" onClick={() => submitSearch(item)}>
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hotList.length > 0 && (
                <div>
                  <div class="bewly-search-section-title">
                    <span>B站热搜</span>
                  </div>
                  <div class="bewly-chip-row">
                    {hotList.map((item) => (
                      <button
                        key={item.keyword}
                        type="button"
                        class="bewly-chip"
                        onClick={() => submitSearch(item.keyword)}
                      >
                        {item.showName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
