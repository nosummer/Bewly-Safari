import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import {
  getBangumiVideos,
  getFollowingVideos,
  getLiveVideos,
  getPopularVideos,
  getRankingVideos,
  getRecommendVideos,
  getWatchLaterList,
} from '../../shared/bilibili-api'
import { getTabLabel, t } from '../../shared/i18n'
import { WALLPAPER_PRESETS } from '../../shared/settings'
import type { BewlySettings, CardLayoutMode, HomeTabId, UserInfo, VideoItem } from '../../shared/types'
import { IconGrid, IconGridCompact, IconList } from './Icons'
import { SearchBar } from './SearchBar'
import { VideoCard } from './VideoCard'

interface HomeViewProps {
  settings: BewlySettings
  isDark: boolean
  user: UserInfo
  topBarHidden: boolean
  refreshSignal: number
  onChangeTabLayout: (tabId: HomeTabId, layout: CardLayoutMode) => void
  onBlockAuthor: (author: string) => void
  onNotify: (msg: string) => void
}

function getGreeting(uname?: string): string {
  const hour = new Date().getHours()
  let prefix = '你好'
  if (hour < 6) prefix = '夜深了'
  else if (hour < 11) prefix = '早上好'
  else if (hour < 14) prefix = '中午好'
  else if (hour < 18) prefix = '下午好'
  else prefix = '晚上好'
  return uname ? `${prefix}，${uname}` : `${prefix}，探索 Bilibili`
}

export function HomeView({
  settings,
  isDark,
  user,
  topBarHidden,
  refreshSignal,
  onChangeTabLayout,
  onBlockAuthor,
  onNotify,
}: HomeViewProps) {
  const visibleTabs = settings.visibleHomeTabs.length > 0 ? settings.visibleHomeTabs : (['for-you', 'trending'] as HomeTabId[])
  const [activeTab, setActiveTab] = useState<HomeTabId>(visibleTabs[0])
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [dynOffset, setDynOffset] = useState('')
  const [hasMore, setHasMore] = useState(true)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const fetchTab = useCallback(
    async (tab: HomeTabId, reset: boolean, nextPage: number, nextOffset: string) => {
      if (reset) {
        setLoading(true)
        setError('')
      } else {
        setLoadingMore(true)
      }

      try {
        let fetched: VideoItem[] = []
        let more = true
        let updatedOffset = nextOffset

        if (tab === 'for-you') {
          fetched = await getRecommendVideos(nextPage, 16)
          more = fetched.length > 0
        } else if (tab === 'trending') {
          fetched = await getPopularVideos(nextPage, 20)
          more = fetched.length > 0
        } else if (tab === 'ranking') {
          fetched = await getRankingVideos(0)
          more = false
        } else if (tab === 'bangumi') {
          fetched = await getBangumiVideos()
          more = false
        } else if (tab === 'live') {
          fetched = await getLiveVideos(nextPage)
          more = fetched.length > 0
        } else if (tab === 'following') {
          const res = await getFollowingVideos(reset ? '' : nextOffset)
          fetched = res.items
          updatedOffset = res.nextOffset
          more = res.hasMore
        } else if (tab === 'watch-later') {
          fetched = await getWatchLaterList()
          more = false
        }

        setDynOffset(updatedOffset)
        setHasMore(more)
        setVideos((prev) => {
          if (reset) return fetched
          const existing = new Set(prev.map((v) => v.bvid))
          return [...prev, ...fetched.filter((v) => !existing.has(v.bvid))]
        })
      } catch {
        setError('加载视频流失败，请检查网络或稍后刷新重试')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0])
    }
  }, [activeTab, visibleTabs])

  useEffect(() => {
    setPage(1)
    setDynOffset('')
    fetchTab(activeTab, true, 1, '')
  }, [activeTab, fetchTab])

  const handleRefresh = useCallback(() => {
    setPage((prev) => {
      const next = prev + 1
      setDynOffset('')
      fetchTab(activeTab, true, activeTab === 'for-you' ? next : 1, '')
      return next
    })
  }, [activeTab, fetchTab])

  // Trigger refresh when Dock's floating refresh button is clicked
  useEffect(() => {
    if (refreshSignal > 0) {
      handleRefresh()
    }
  }, [refreshSignal, handleRefresh])

  // Infinite scroll observer
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore || loading || loadingMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          const next = page + 1
          setPage(next)
          fetchTab(activeTab, false, next, dynOffset)
        }
      },
      { rootMargin: '320px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [activeTab, dynOffset, fetchTab, hasMore, loading, loadingMore, page])

  // Resolve wallpaper style
  const preset = WALLPAPER_PRESETS.find((p) => p.id === settings.wallpaperPresetId) ?? WALLPAPER_PRESETS[0]
  const wallpaperStyle: Record<string, string> = {}
  if (settings.wallpaperMode === 'custom' && settings.wallpaperCustomUrl.trim()) {
    wallpaperStyle.backgroundImage = `url("${settings.wallpaperCustomUrl.trim()}")`
    wallpaperStyle.filter = settings.wallpaperBlur > 0 ? `blur(${settings.wallpaperBlur}px)` : 'none'
    wallpaperStyle.transform = settings.wallpaperBlur > 0 ? 'scale(1.04)' : 'none'
  } else if (settings.wallpaperMode === 'preset') {
    wallpaperStyle.backgroundImage = isDark ? preset.dark : preset.light
  }

  const hasHero = settings.showGreeting || settings.showSearchOnHome
  const maskAlpha = settings.wallpaperMode === 'custom' ? settings.wallpaperMaskOpacity / 100 : 0
  const layout = settings.tabCardLayouts?.[activeTab] ?? 'grid'
  const gridColClass =
    layout === 'list'
      ? 'layout-list'
      : layout === 'compact'
        ? 'layout-compact'
        : settings.gridColumns >= 4 && settings.gridColumns <= 6
          ? `cols-${settings.gridColumns}`
          : ''

  const blockedKw = (settings.blockedKeywords ?? []).map((k) => k.trim().toLowerCase()).filter(Boolean)
  const blockedUp = (settings.blockedAuthors ?? []).map((a) => a.trim().toLowerCase()).filter(Boolean)

  const visibleVideos = videos.filter((v) => {
    if (dismissedIds.has(v.id)) return false
    if (settings.filterAds && v.isAd) return false
    if (settings.filterVerticalVideos && v.isVertical) return false
    const titleLower = v.title.toLowerCase()
    const authorLower = v.author.toLowerCase()
    if (blockedKw.some((kw) => titleLower.includes(kw))) return false
    if (blockedUp.some((up) => authorLower === up || authorLower.includes(up))) return false
    return true
  })

  return (
    <main class={`bewly-home-root ${hasHero ? '' : 'no-hero'}`}>
      <div class="bewly-wallpaper-layer" style={wallpaperStyle} />
      {maskAlpha > 0 && (
        <div
          class="bewly-wallpaper-mask"
          style={{ background: isDark ? `rgba(10, 14, 20, ${maskAlpha})` : `rgba(255, 255, 255, ${maskAlpha})` }}
        />
      )}

      <div class="bewly-home-inner">
        {(settings.showGreeting || settings.showSearchOnHome) && (
          <section class="bewly-hero">
            {settings.showGreeting && <h1 class="bewly-greeting">{getGreeting(user.isLogin ? user.uname : undefined)}</h1>}
            {settings.showSearchOnHome && (
              <div class="bewly-hero-search">
                <SearchBar
                  hero
                  openInNewTab={settings.openInNewTab}
                  placeholder={t(settings.language, 'searchPlaceholder')}
                />
              </div>
            )}
          </section>
        )}

        <div class={`bewly-tabs-row ${topBarHidden ? 'topbar-hidden' : ''}`}>
          <div class="bewly-tabs liquid-glass" role="tablist">
            {visibleTabs.map((tabId) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                class={`bewly-tab-btn ${activeTab === tabId ? 'active' : ''}`}
                onClick={() => setActiveTab(tabId)}
              >
                {getTabLabel(settings.language, tabId)}
              </button>
            ))}
          </div>

          <div class="bewly-tabs-tools">
            <div class="bewly-layout-switcher liquid-glass" role="group" aria-label="视图切换">
              <button
                type="button"
                class={layout === 'grid' ? 'active' : ''}
                title="标准网格（绑定当前分区）"
                onClick={() => onChangeTabLayout(activeTab, 'grid')}
              >
                <IconGrid size={16} />
              </button>
              <button
                type="button"
                class={layout === 'compact' ? 'active' : ''}
                title="双排列表（绑定当前分区）"
                onClick={() => onChangeTabLayout(activeTab, 'compact')}
              >
                <IconGridCompact size={16} />
              </button>
              <button
                type="button"
                class={layout === 'list' ? 'active' : ''}
                title="单列列表（绑定当前分区）"
                onClick={() => onChangeTabLayout(activeTab, 'list')}
              >
                <IconList size={16} />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div class={`bewly-video-grid ${gridColClass}`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} class="bewly-card" style={{ paddingBottom: '14px' }}>
                <div class="bewly-skeleton" style={{ aspectRatio: '16 / 10', borderRadius: 0 }} />
                <div style={{ padding: '12px 14px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div class="bewly-skeleton" style={{ height: '16px', width: '92%' }} />
                  <div class="bewly-skeleton" style={{ height: '16px', width: '65%' }} />
                  <div class="bewly-skeleton" style={{ height: '12px', width: '48%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div class="bewly-center-status">
            <div>{error}</div>
            <button type="button" class="bewly-primary-btn" onClick={handleRefresh}>
              {t(settings.language, 'reload')}
            </button>
          </div>
        ) : visibleVideos.length === 0 ? (
          <div class="bewly-center-status">
            <div>
              {activeTab === 'following' || activeTab === 'watch-later'
                ? '暂无内容，请确认已登录 Bilibili 账号'
                : '暂无推荐视频'}
            </div>
            <button type="button" class="bewly-primary-btn" onClick={handleRefresh}>
              刷新看看
            </button>
          </div>
        ) : (
          <>
            <div class={`bewly-video-grid ${gridColClass}`}>
              {visibleVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  layout={layout}
                  enablePreview={settings.enableVideoPreview}
                  language={settings.language}
                  openInNewTab={settings.openInNewTab}
                  onNotify={onNotify}
                  onDismiss={(id) => setDismissedIds((prev) => new Set(prev).add(id))}
                  onBlockAuthor={onBlockAuthor}
                />
              ))}
            </div>

            <div ref={sentinelRef} class="bewly-center-status" style={{ padding: '32px 0' }}>
              {loadingMore ? (
                <span>{t(settings.language, 'loadingMore')}</span>
              ) : hasMore ? (
                <button
                  type="button"
                  class="bewly-refresh-btn liquid-glass"
                  onClick={() => {
                    const next = page + 1
                    setPage(next)
                    fetchTab(activeTab, false, next, dynOffset)
                  }}
                >
                  {t(settings.language, 'loadMore')}
                </button>
              ) : (
                <span>{t(settings.language, 'noMore')}</span>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
