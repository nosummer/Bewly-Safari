import { useCallback, useEffect, useState } from 'preact/hooks'
import {
  getBangumiVideos,
  getFavoritesList,
  getHistoryList,
  getWatchLaterList,
  searchVideos,
} from '../../shared/bilibili-api'
import { t } from '../../shared/i18n'
import { WALLPAPER_PRESETS } from '../../shared/settings'
import type { ActivePageView, BewlySettings, UserInfo, VideoItem } from '../../shared/types'
import { IconSearch } from './Icons'
import { VideoCard } from './VideoCard'

interface BuiltInViewProps {
  view: Exclude<ActivePageView, 'home'>
  settings: BewlySettings
  isDark: boolean
  user: UserInfo
  onBackHome: () => void
  onNotify: (msg: string) => void
  onBlockAuthor: (author: string) => void
}

type SearchOrder = 'totalrank' | 'click' | 'pubdate' | 'dm'

export function BuiltInView({
  view,
  settings,
  isDark,
  user,
  onBackHome,
  onNotify,
  onBlockAuthor,
}: BuiltInViewProps) {
  const [items, setItems] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [page, setPage] = useState(1)
  const [favMediaId, setFavMediaId] = useState(0)
  const [historyCursor, setHistoryCursor] = useState<{ max: number; viewAt: number } | null>(null)
  const [filterText, setFilterText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [searchOrder, setSearchOrder] = useState<SearchOrder>('totalrank')

  const loadData = useCallback(
    async (reset: boolean, nextPage = 1, cursorVal?: { max: number; viewAt: number } | null, mediaIdVal = 0) => {
      if (view === 'search' && !submittedQuery.trim()) {
        setItems([])
        setHasMore(false)
        return
      }
      if (reset) setLoading(true)
      else setLoadingMore(true)

      try {
        let fetched: VideoItem[] = []
        let more = false

        if (view === 'search') {
          const res = await searchVideos(submittedQuery, nextPage, searchOrder)
          fetched = res.items
          more = res.hasMore
        } else if (view === 'anime') {
          fetched = await getBangumiVideos()
          more = false
        } else if (view === 'watch-later') {
          fetched = await getWatchLaterList()
          more = false
        } else if (view === 'favorites') {
          const res = await getFavoritesList(user.mid, nextPage, reset ? 0 : mediaIdVal)
          setFavMediaId(res.mediaId)
          fetched = res.items.map((f) => ({
            id: `fav-${f.bvid}`,
            aid: f.id,
            bvid: f.bvid,
            title: f.title,
            pic: f.cover,
            duration: 0,
            author: f.author,
            authorMid: 0,
            authorFace: '',
            views: 0,
            danmaku: 0,
            url: f.url,
          }))
          more = res.hasMore
        } else if (view === 'history') {
          const res = await getHistoryList(reset ? undefined : cursorVal ?? undefined)
          setHistoryCursor(res.nextCursor)
          fetched = res.items.map((h) => ({
            id: `his-${h.bvid}-${h.viewAt}`,
            aid: 0,
            bvid: h.bvid,
            title: h.title,
            pic: h.cover,
            duration: h.duration,
            author: h.author,
            authorMid: 0,
            authorFace: '',
            views: 0,
            danmaku: 0,
            pubdate: h.viewAt,
            url: h.url,
          }))
          more = res.hasMore
        }

        setHasMore(more)
        setItems((prev) => {
          if (reset) return fetched
          const seen = new Set(prev.map((x) => x.id))
          return [...prev, ...fetched.filter((x) => !seen.has(x.id))]
        })
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [searchOrder, submittedQuery, user.mid, view],
  )

  useEffect(() => {
    setPage(1)
    setFilterText('')
    setHistoryCursor(null)
    setFavMediaId(0)
    loadData(true, 1)
  }, [view, submittedQuery, searchOrder, loadData])

  const preset = WALLPAPER_PRESETS.find((p) => p.id === settings.wallpaperPresetId) ?? WALLPAPER_PRESETS[0]
  const wallpaperStyle: Record<string, string> = {}
  if (settings.wallpaperMode === 'custom' && settings.wallpaperCustomUrl.trim()) {
    wallpaperStyle.backgroundImage = `url("${settings.wallpaperCustomUrl.trim()}")`
    wallpaperStyle.filter = settings.wallpaperBlur > 0 ? `blur(${settings.wallpaperBlur}px)` : 'none'
    wallpaperStyle.transform = settings.wallpaperBlur > 0 ? 'scale(1.04)' : 'none'
  } else if (settings.wallpaperMode === 'preset') {
    wallpaperStyle.backgroundImage = isDark ? preset.dark : preset.light
  }

  const titleMap: Record<Exclude<ActivePageView, 'home'>, string> = {
    search: t(settings.language, 'search'),
    anime: t(settings.language, 'anime'),
    favorites: t(settings.language, 'favorites'),
    history: t(settings.language, 'history'),
    'watch-later': t(settings.language, 'watchLater'),
  }

  const filteredItems = filterText.trim()
    ? items.filter((item) => {
        const q = filterText.trim().toLowerCase()
        return item.title.toLowerCase().includes(q) || item.author.toLowerCase().includes(q)
      })
    : items

  const gridColClass =
    settings.gridColumns >= 4 && settings.gridColumns <= 6 ? `cols-${settings.gridColumns}` : ''

  return (
    <main class="bewly-home-root no-hero">
      <div class="bewly-wallpaper-layer" style={wallpaperStyle} />
      <div class="bewly-home-inner">
        <div class="bewly-builtin-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 class="bewly-builtin-title">{titleMap[view]}</h1>
            <button type="button" class="bewly-chip" onClick={onBackHome}>
              ← {t(settings.language, 'home')}
            </button>
          </div>

          {view === 'search' ? (
            <div class="bewly-builtin-controls">
              <div class="bewly-search-box liquid-glass" style={{ width: '320px', height: '40px' }}>
                <IconSearch size={17} />
                <input
                  class="bewly-search-input"
                  type="text"
                  value={searchQuery}
                  placeholder={t(settings.language, 'searchPlaceholder')}
                  onInput={(e) => setSearchQuery((e.currentTarget as HTMLInputElement).value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSubmittedQuery(searchQuery)
                  }}
                />
              </div>
              <div class="bewly-segmented">
                {([
                  ['totalrank', '综合'],
                  ['click', '最多播放'],
                  ['pubdate', '最新'],
                  ['dm', '最多弹幕'],
                ] as Array<[SearchOrder, string]>).map(([ord, label]) => (
                  <button
                    key={ord}
                    type="button"
                    class={searchOrder === ord ? 'active' : ''}
                    onClick={() => setSearchOrder(ord)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <input
              type="text"
              class="bewly-text-input"
              placeholder={`在${titleMap[view]}中筛选标题或 UP 主...`}
              value={filterText}
              onInput={(e) => setFilterText((e.currentTarget as HTMLInputElement).value)}
            />
          )}
        </div>

        {loading ? (
          <div class={`bewly-video-grid ${gridColClass}`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} class="bewly-card" style={{ paddingBottom: '14px' }}>
                <div class="bewly-skeleton" style={{ aspectRatio: '16 / 10', borderRadius: 0 }} />
                <div style={{ padding: '12px 14px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div class="bewly-skeleton" style={{ height: '16px', width: '88%' }} />
                  <div class="bewly-skeleton" style={{ height: '12px', width: '52%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div class="bewly-center-status">
            <div>
              {view === 'search'
                ? submittedQuery
                  ? '没有找到匹配的视频'
                  : '输入关键词后按回车开始站内搜索'
                : user.isLogin || view === 'anime'
                  ? '暂无内容'
                  : '请先登录 Bilibili 账号'}
            </div>
          </div>
        ) : (
          <>
            <div class={`bewly-video-grid ${gridColClass}`}>
              {filteredItems.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  enablePreview={settings.enableVideoPreview}
                  language={settings.language}
                  openInNewTab={settings.openInNewTab}
                  onNotify={onNotify}
                  onBlockAuthor={onBlockAuthor}
                />
              ))}
            </div>

            {hasMore && (
              <div class="bewly-center-status" style={{ padding: '32px 0' }}>
                <button
                  type="button"
                  class="bewly-refresh-btn liquid-glass"
                  disabled={loadingMore}
                  onClick={() => {
                    const next = page + 1
                    setPage(next)
                    loadData(false, next, historyCursor, favMediaId)
                  }}
                >
                  {loadingMore ? t(settings.language, 'loadingMore') : t(settings.language, 'loadMore')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
