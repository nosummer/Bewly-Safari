import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import {
  getFavoritesList,
  getHistoryList,
  getMomentsPopoverItems,
  getUnreadMessages,
  getWatchLaterList,
} from '../../shared/bilibili-api'
import type {
  BewlySettings,
  FavoriteItem,
  HistoryItem,
  MomentItem,
  UnreadMessages,
  UserInfo,
  VideoItem,
} from '../../shared/types'
import {
  IconBell,
  IconBilibiliLogo,
  IconClock,
  IconLightbulb,
  IconMoments,
  IconStar,
  IconUpload,
  IconWatchLater,
} from './Icons'
import { SearchBar } from './SearchBar'

interface TopBarProps {
  settings: BewlySettings
  user: UserInfo
  isHome: boolean
  isHomePage: boolean
  onToggleBewlyHome: (useBewly: boolean) => void
  onHiddenChange?: (hidden: boolean) => void
}

type PopoverType =
  | 'channels'
  | 'moments'
  | 'favorites'
  | 'history'
  | 'watch-later'
  | 'creator'
  | 'upload'
  | 'notifications'
  | 'profile'
  | null

type MomentsTab = 'video' | 'live' | 'article'

interface ChannelEntry {
  name: string
  url: string
  emoji: string
  color: string
}

// 原版 BewlyBewly 左上角 4 列 B站入口弹窗
const CHANNEL_COLUMNS: ChannelEntry[][] = [
  [
    { name: '番剧', url: 'https://www.bilibili.com/anime/', emoji: '📺', color: '#f59e0b' },
    { name: '电影', url: 'https://www.bilibili.com/movie/', emoji: '🎬', color: '#ec4899' },
    { name: '中国动画', url: 'https://www.bilibili.com/guochuang/', emoji: '🏮', color: '#f43f5e' },
    { name: '电视剧', url: 'https://www.bilibili.com/tv/', emoji: '🛋️', color: '#fb923c' },
    { name: '综艺', url: 'https://www.bilibili.com/variety/', emoji: '🎤', color: '#f97316' },
    { name: '纪录片', url: 'https://www.bilibili.com/documentary/', emoji: '🐳', color: '#06b6d4' },
    { name: '动画', url: 'https://www.bilibili.com/v/douga/', emoji: '▶️', color: '#6366f1' },
    { name: '游戏', url: 'https://www.bilibili.com/v/game/', emoji: '🎮', color: '#22c55e' },
    { name: '鬼畜', url: 'https://www.bilibili.com/v/kichiku/', emoji: '🤪', color: '#f472b6' },
    { name: '音乐', url: 'https://www.bilibili.com/v/music/', emoji: '🎧', color: '#3b82f6' },
  ],
  [
    { name: '舞蹈', url: 'https://www.bilibili.com/v/dance/', emoji: '🪭', color: '#fb7185' },
    { name: '影视', url: 'https://www.bilibili.com/v/cinephile/', emoji: '🎞️', color: '#8b5cf6' },
    { name: '娱乐', url: 'https://www.bilibili.com/v/ent/', emoji: '🪄', color: '#eab308' },
    { name: '知识', url: 'https://www.bilibili.com/v/knowledge/', emoji: '💡', color: '#f59e0b' },
    { name: '科技', url: 'https://www.bilibili.com/v/tech/', emoji: '🛸', color: '#38bdf8' },
    { name: '资讯', url: 'https://www.bilibili.com/v/information/', emoji: '📰', color: '#60a5fa' },
    { name: '美食', url: 'https://www.bilibili.com/v/food/', emoji: '🍜', color: '#facc15' },
    { name: '生活', url: 'https://www.bilibili.com/v/life/', emoji: '🐥', color: '#fbbf24' },
    { name: '汽车', url: 'https://www.bilibili.com/v/car/', emoji: '🚗', color: '#22d3ee' },
    { name: '时尚', url: 'https://www.bilibili.com/v/fashion/', emoji: '👗', color: '#f472b6' },
  ],
  [
    { name: '运动', url: 'https://www.bilibili.com/v/sports/', emoji: '🏃', color: '#10b981' },
    { name: '动物圈', url: 'https://www.bilibili.com/v/animal/', emoji: '🐾', color: '#f472b6' },
    { name: 'VLOG', url: 'https://www.bilibili.com/v/life/daily/', emoji: '📹', color: '#818cf8' },
    { name: '搞笑', url: 'https://www.bilibili.com/v/life/funny/', emoji: '😆', color: '#facc15' },
    { name: '单机游戏', url: 'https://www.bilibili.com/v/game/stand_alone/', emoji: '🕹️', color: '#ef4444' },
    { name: '虚拟主播', url: 'https://www.bilibili.com/v/virtual/', emoji: '🩵', color: '#38bdf8' },
    { name: '公益', url: 'https://love.bilibili.com/', emoji: '💙', color: '#0ea5e9' },
    { name: '公开课', url: 'https://www.bilibili.com/mooc/', emoji: '🎓', color: '#6366f1' },
  ],
  [
    { name: '专栏', url: 'https://www.bilibili.com/read/home', emoji: '📄', color: '#38bdf8' },
    { name: '直播', url: 'https://live.bilibili.com/', emoji: '📡', color: '#06b6d4' },
    { name: '活动', url: 'https://www.bilibili.com/blackboard/x/act_list/', emoji: '🚩', color: '#f59e0b' },
    { name: '课堂', url: 'https://www.bilibili.com/cheese/', emoji: '📒', color: '#eab308' },
    { name: '社区中心', url: 'https://www.bilibili.com/blackboard/activity-5zjanseuOn.html', emoji: '💬', color: '#34d399' },
    { name: '新歌热榜', url: 'https://music.bilibili.com/', emoji: '🎵', color: '#60a5fa' },
    { name: '游戏中心', url: 'https://game.bilibili.com/', emoji: '🕹️', color: '#3b82f6' },
    { name: '漫展和周边', url: 'https://show.bilibili.com/', emoji: '🛍️', color: '#fbbf24' },
    { name: '漫画', url: 'https://manga.bilibili.com/', emoji: '🐱', color: '#f472b6' },
    { name: '游戏赛事', url: 'https://www.bilibili.com/v/game/match/', emoji: '🏆', color: '#a78bfa' },
  ],
]

const EMPTY_UNREAD: UnreadMessages = { reply: 0, at: 0, like: 0, sysMsg: 0, total: 0 }

export function TopBar({ settings, user, isHome, isHomePage, onToggleBewlyHome, onHiddenChange }: TopBarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [popover, setPopover] = useState<PopoverType>(null)

  // Moments state + pagination
  const [momentsTab, setMomentsTab] = useState<MomentsTab>('video')
  const [momentItems, setMomentItems] = useState<MomentItem[]>([])
  const [momentOffset, setMomentOffset] = useState('')
  const [momentHasMore, setMomentHasMore] = useState(false)

  // Favorites state + pagination
  const [favItems, setFavItems] = useState<FavoriteItem[]>([])
  const [favPage, setFavPage] = useState(1)
  const [favMediaId, setFavMediaId] = useState(0)
  const [favHasMore, setFavHasMore] = useState(false)

  // History state + pagination
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([])
  const [historyCursor, setHistoryCursor] = useState<{ max: number; viewAt: number } | null>(null)
  const [historyHasMore, setHistoryHasMore] = useState(false)

  // Watch Later state + progressive slice
  const [watchLaterAll, setWatchLaterAll] = useState<VideoItem[]>([])
  const [watchLaterVisible, setWatchLaterVisible] = useState(15)

  const [unread, setUnread] = useState<UnreadMessages>(EMPTY_UNREAD)
  const [loadingPop, setLoadingPop] = useState(false)
  const [loadingMorePop, setLoadingMorePop] = useState(false)

  const closeTimerRef = useRef<number | null>(null)
  const lastScrollYRef = useRef(0)

  useEffect(() => {
    onHiddenChange?.(hidden)
  }, [hidden, onHiddenChange])

  useEffect(() => {
    if (user.isLogin) {
      getUnreadMessages().then(setUnread)
    }
  }, [user.isLogin])

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)

      if (settings.autoHideTopBar) {
        if (y > 90 && y > lastScrollYRef.current + 6 && !popover) {
          setHidden(true)
        } else if (y < lastScrollYRef.current - 6 || y <= 40) {
          setHidden(false)
        }
      } else {
        setHidden(false)
      }
      lastScrollYRef.current = y
    }

    const onMouseMove = (e: MouseEvent) => {
      if (settings.autoHideTopBar && e.clientY <= 28) {
        setHidden(false)
      }
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('mousemove', onMouseMove)
    }
  }, [popover, settings.autoHideTopBar])

  const loadMoments = useCallback(
    async (tab: MomentsTab, reset: boolean, offsetVal = '') => {
      if (reset) setLoadingPop(true)
      else setLoadingMorePop(true)
      try {
        const res = await getMomentsPopoverItems(tab, settings.momentsPopoverFilters, reset ? '' : offsetVal)
        setMomentOffset(res.nextOffset)
        setMomentHasMore(res.hasMore)
        setMomentItems((prev) => {
          if (reset) return res.items
          const seen = new Set(prev.map((x) => x.id))
          return [...prev, ...res.items.filter((x) => !seen.has(x.id))]
        })
      } finally {
        setLoadingPop(false)
        setLoadingMorePop(false)
      }
    },
    [settings.momentsPopoverFilters],
  )

  const loadFavorites = useCallback(
    async (reset: boolean, nextPage = 1, mediaIdVal = 0) => {
      if (reset) setLoadingPop(true)
      else setLoadingMorePop(true)
      try {
        const res = await getFavoritesList(user.mid, reset ? 1 : nextPage, reset ? 0 : mediaIdVal)
        setFavMediaId(res.mediaId)
        setFavPage(reset ? 1 : nextPage)
        setFavHasMore(res.hasMore)
        setFavItems((prev) => {
          if (reset) return res.items
          const seen = new Set(prev.map((x) => x.bvid))
          return [...prev, ...res.items.filter((x) => !seen.has(x.bvid))]
        })
      } finally {
        setLoadingPop(false)
        setLoadingMorePop(false)
      }
    },
    [user.mid],
  )

  const loadHistory = useCallback(
    async (reset: boolean, cursorVal?: { max: number; viewAt: number } | null) => {
      if (reset) setLoadingPop(true)
      else setLoadingMorePop(true)
      try {
        const res = await getHistoryList(reset ? undefined : cursorVal ?? undefined)
        setHistoryCursor(res.nextCursor)
        setHistoryHasMore(res.hasMore)
        setHistoryItems((prev) => {
          if (reset) return res.items
          const seen = new Set(prev.map((x) => `${x.bvid}-${x.viewAt}`))
          return [...prev, ...res.items.filter((x) => !seen.has(`${x.bvid}-${x.viewAt}`))]
        })
      } finally {
        setLoadingPop(false)
        setLoadingMorePop(false)
      }
    },
    [],
  )

  const cancelClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const scheduleClose = () => {
    cancelClose()
    closeTimerRef.current = window.setTimeout(() => {
      setPopover(null)
    }, 160)
  }

  const openHoverPopover = async (next: PopoverType) => {
    cancelClose()
    if (popover === next) return
    setPopover(next)

    if (next === 'moments') {
      loadMoments(momentsTab, true)
    } else if (next === 'favorites') {
      loadFavorites(true)
    } else if (next === 'history') {
      loadHistory(true)
    } else if (next === 'watch-later') {
      setLoadingPop(true)
      setWatchLaterVisible(15)
      try {
        setWatchLaterAll(await getWatchLaterList())
      } finally {
        setLoadingPop(false)
      }
    }
  }

  const handlePopoverScroll = (type: 'moments' | 'favorites' | 'history' | 'watch-later', e: Event) => {
    const el = e.currentTarget as HTMLElement
    if (!el || loadingPop || loadingMorePop) return
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 72) return

    if (type === 'moments' && momentHasMore && momentOffset) {
      loadMoments(momentsTab, false, momentOffset)
    } else if (type === 'favorites' && favHasMore) {
      loadFavorites(false, favPage + 1, favMediaId)
    } else if (type === 'history' && historyHasMore && historyCursor) {
      loadHistory(false, historyCursor)
    } else if (type === 'watch-later' && watchLaterVisible < watchLaterAll.length) {
      setWatchLaterVisible((n) => n + 15)
    }
  }

  const trapPopoverWheel = (e: WheelEvent) => {
    const el = e.currentTarget as HTMLElement
    if (!el) return
    e.stopPropagation()
    const canScroll = el.scrollHeight > el.clientHeight + 1
    if (!canScroll) {
      e.preventDefault()
      return
    }
    const atTop = el.scrollTop <= 0 && e.deltaY < 0
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0
    if (atTop || atBottom) {
      e.preventDefault()
    }
  }

  const target = settings.openInNewTab ? '_blank' : '_self'
  const showCenterSearch = !isHome || scrolled || settings.topBarSearchAlwaysVisible
  const favUrl = user.isLogin ? `https://space.bilibili.com/${user.mid}/favlist` : 'https://www.bilibili.com/account/favlist'

  return (
    <>
      <div
        class={`bewly-topbar-backdrop ${scrolled || !isHome ? 'scrolled' : ''} ${hidden ? 'is-hidden' : ''}`}
        aria-hidden="true"
      />
      <header
        class={`bewly-topbar ${scrolled || !isHome ? 'scrolled' : ''} ${hidden ? 'is-hidden' : ''}`}
        onMouseEnter={cancelClose}
      >
      {/* 左上角官方 Bilibili 小电视图标 + Bewly Safari / BiliBili 一键切换 + 悬停 4 列入口弹窗 */}
      <div class="bewly-brand-slot" onMouseEnter={() => openHoverPopover('channels')} onMouseLeave={scheduleClose}>
        <a
          class={`bewly-bili-logo-btn ${popover === 'channels' ? 'active' : ''}`}
          href="https://www.bilibili.com/"
          aria-label="返回 Bilibili 首页"
        >
          <IconBilibiliLogo size={25} />
        </a>

        {isHomePage ? (
          <div class="bewly-mode-switcher liquid-glass" role="group" aria-label="切换首页模式">
            <button
              type="button"
              class={settings.useBewlyHome ? 'active' : ''}
              onClick={() => onToggleBewlyHome(true)}
            >
              Bewly Safari
            </button>
            <button
              type="button"
              class={!settings.useBewlyHome ? 'active' : ''}
              onClick={() => onToggleBewlyHome(false)}
            >
              BiliBili
            </button>
          </div>
        ) : (
          <a class="bewly-brand-name" href="https://www.bilibili.com/" style={{ marginLeft: '8px' }}>
            Bewly Safari
          </a>
        )}

        {popover === 'channels' && (
          <div class="bewly-channels-popover liquid-glass-strong" onMouseEnter={cancelClose} onWheel={trapPopoverWheel}>
            {CHANNEL_COLUMNS.map((col, colIdx) => (
              <div key={colIdx} class="bewly-channel-col">
                {col.map((entry) => (
                  <a
                    key={entry.name}
                    class="bewly-channel-item"
                    href={entry.url}
                    target={target}
                    rel="noopener noreferrer"
                  >
                    <span
                      class="bewly-channel-icon"
                      style={{ backgroundColor: `color-mix(in srgb, ${entry.color} 18%, transparent)` }}
                    >
                      {entry.emoji}
                    </span>
                    <span>{entry.name}</span>
                  </a>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 视口绝对居中搜索栏 */}
      <div class="bewly-topbar-center">
        {showCenterSearch && <SearchBar openInNewTab={settings.openInNewTab} />}
      </div>

      {/* 右上角原版图标栏（悬停弹窗 + 滚动自动加载更多） */}
      <div class="bewly-topbar-actions" onMouseLeave={scheduleClose}>
        {/* 动态（风车） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('moments')}>
          <a
            class={`bewly-icon-btn ${popover === 'moments' ? 'active' : ''}`}
            href="https://t.bilibili.com/"
            target={target}
            rel="noopener noreferrer"
            aria-label="动态"
          >
            <IconMoments size={21} />
          </a>

          {popover === 'moments' && (
            <div
              class="bewly-popover liquid-glass-strong"
              style={{ width: '372px' }}
              onMouseEnter={cancelClose}
              onWheel={trapPopoverWheel}
              onScroll={(e) => handlePopoverScroll('moments', e)}
            >
              <div class="bewly-popover-header">
                <div class="bewly-popover-tabs">
                  {([
                    ['video', '视频'],
                    ['live', '直播'],
                    ['article', '专栏'],
                  ] as Array<[MomentsTab, string]>).map(([t, label]) => (
                    <button
                      key={t}
                      type="button"
                      class={`bewly-popover-tab ${momentsTab === t ? 'active' : ''}`}
                      onClick={() => {
                        setMomentsTab(t)
                        loadMoments(t, true)
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <a class="bewly-popover-link" href="https://t.bilibili.com/" target={target} rel="noopener noreferrer">
                  查看更多
                </a>
              </div>

              {loadingPop ? (
                <div class="bewly-popover-empty">加载中...</div>
              ) : momentItems.length === 0 ? (
                <div class="bewly-popover-empty">
                  {user.isLogin ? '当前筛选下暂无动态内容' : '登录后同步关注动态'}
                </div>
              ) : (
                <div class="bewly-mini-list">
                  {momentItems.map((item) => (
                    <a key={item.id} class="bewly-moment-item" href={item.url} target={target} rel="noopener noreferrer">
                      {item.authorFace && (
                        <img
                          class="bewly-moment-avatar"
                          src={`${item.authorFace}@64w_64h_1c.webp`}
                          alt={item.author}
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div class="bewly-mini-meta">
                        <div class="bewly-moment-author">{item.author}</div>
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.pubTimeText}</div>
                      </div>
                      {item.cover && (
                        <img
                          class="bewly-mini-thumb"
                          src={`${item.cover}@180w_104h_1c.webp`}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </a>
                  ))}
                  {loadingMorePop && <div class="bewly-popover-more">正在加载更多...</div>}
                  {!loadingMorePop && !momentHasMore && <div class="bewly-popover-more">没有更多了</div>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 收藏（五角星） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('favorites')}>
          <a
            class={`bewly-icon-btn ${popover === 'favorites' ? 'active' : ''}`}
            href={favUrl}
            target={target}
            rel="noopener noreferrer"
            aria-label="收藏"
          >
            <IconStar size={21} />
          </a>

          {popover === 'favorites' && (
            <div
              class="bewly-popover liquid-glass-strong"
              onMouseEnter={cancelClose}
              onWheel={trapPopoverWheel}
              onScroll={(e) => handlePopoverScroll('favorites', e)}
            >
              <div class="bewly-popover-header">
                <span>默认收藏夹</span>
                <a class="bewly-popover-link" href={favUrl} target={target} rel="noopener noreferrer">
                  查看全部
                </a>
              </div>
              {loadingPop ? (
                <div class="bewly-popover-empty">加载中...</div>
              ) : favItems.length === 0 ? (
                <div class="bewly-popover-empty">{user.isLogin ? '暂无收藏内容' : '登录后查看收藏'}</div>
              ) : (
                <div class="bewly-mini-list">
                  {favItems.map((item) => (
                    <a key={item.bvid} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.cover}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
                  {loadingMorePop && <div class="bewly-popover-more">正在加载更多...</div>}
                  {!loadingMorePop && !favHasMore && <div class="bewly-popover-more">没有更多了</div>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 历史（时钟） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('history')}>
          <a
            class={`bewly-icon-btn ${popover === 'history' ? 'active' : ''}`}
            href="https://www.bilibili.com/account/history"
            target={target}
            rel="noopener noreferrer"
            aria-label="历史记录"
          >
            <IconClock size={21} />
          </a>

          {popover === 'history' && (
            <div
              class="bewly-popover liquid-glass-strong"
              onMouseEnter={cancelClose}
              onWheel={trapPopoverWheel}
              onScroll={(e) => handlePopoverScroll('history', e)}
            >
              <div class="bewly-popover-header">
                <span>观看历史</span>
                <a class="bewly-popover-link" href="https://www.bilibili.com/account/history" target={target} rel="noopener noreferrer">
                  查看全部
                </a>
              </div>
              {loadingPop ? (
                <div class="bewly-popover-empty">加载中...</div>
              ) : historyItems.length === 0 ? (
                <div class="bewly-popover-empty">{user.isLogin ? '暂无历史记录' : '登录后同步观看历史'}</div>
              ) : (
                <div class="bewly-mini-list">
                  {historyItems.map((item) => (
                    <a key={`${item.bvid}-${item.viewAt}`} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.cover}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
                  {loadingMorePop && <div class="bewly-popover-more">正在加载更多...</div>}
                  {!loadingMorePop && !historyHasMore && <div class="bewly-popover-more">没有更多了</div>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 稍后再看（圆形播放） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('watch-later')}>
          <a
            class={`bewly-icon-btn ${popover === 'watch-later' ? 'active' : ''}`}
            href="https://www.bilibili.com/watchlater/#/list"
            target={target}
            rel="noopener noreferrer"
            aria-label="稍后再看"
          >
            <IconWatchLater size={21} />
          </a>

          {popover === 'watch-later' && (
            <div
              class="bewly-popover liquid-glass-strong"
              onMouseEnter={cancelClose}
              onWheel={trapPopoverWheel}
              onScroll={(e) => handlePopoverScroll('watch-later', e)}
            >
              <div class="bewly-popover-header">
                <span>稍后再看</span>
                <a class="bewly-popover-link" href="https://www.bilibili.com/watchlater/#/list" target={target} rel="noopener noreferrer">
                  全部列表
                </a>
              </div>
              {loadingPop ? (
                <div class="bewly-popover-empty">加载中...</div>
              ) : watchLaterAll.length === 0 ? (
                <div class="bewly-popover-empty">{user.isLogin ? '稍后再看列表为空' : '登录后查看稍后再看'}</div>
              ) : (
                <div class="bewly-mini-list">
                  {watchLaterAll.slice(0, watchLaterVisible).map((item) => (
                    <a key={item.bvid} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.pic}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
                  {watchLaterVisible >= watchLaterAll.length && <div class="bewly-popover-more">共 {watchLaterAll.length} 个视频</div>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 创作中心（灯泡） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('creator')}>
          <a
            class={`bewly-icon-btn ${popover === 'creator' ? 'active' : ''}`}
            href="https://member.bilibili.com/platform/home"
            target={target}
            rel="noopener noreferrer"
            aria-label="创作中心"
          >
            <IconLightbulb size={21} />
          </a>

          {popover === 'creator' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '210px' }} onMouseEnter={cancelClose} onWheel={trapPopoverWheel}>
              <div class="bewly-popover-header">
                <span>创作中心</span>
              </div>
              <div class="bewly-mini-list">
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/home" target={target} rel="noopener noreferrer">
                  创作首页
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/upload-manager/article" target={target} rel="noopener noreferrer">
                  稿件管理
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/data-up/index" target={target} rel="noopener noreferrer">
                  数据中心
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/allowance/upower" target={target} rel="noopener noreferrer">
                  收益管理
                </a>
              </div>
            </div>
          )}
        </div>

        <div class="bewly-topbar-sep" />

        {/* 投稿（主题色圆底上传按钮） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('upload')}>
          <a
            class="bewly-icon-btn bewly-upload-btn"
            href="https://member.bilibili.com/platform/upload/video/frame"
            target={target}
            rel="noopener noreferrer"
            aria-label="投稿"
          >
            <IconUpload size={20} />
          </a>

          {popover === 'upload' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '200px' }} onMouseEnter={cancelClose} onWheel={trapPopoverWheel}>
              <div class="bewly-popover-header">
                <span>快速投稿</span>
              </div>
              <div class="bewly-mini-list">
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/upload/video/frame" target={target} rel="noopener noreferrer">
                  视频投稿
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/upload/text/apply" target={target} rel="noopener noreferrer">
                  专栏投稿
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/upload/audio/frame" target={target} rel="noopener noreferrer">
                  音频投稿
                </a>
                <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/upload/sticker" target={target} rel="noopener noreferrer">
                  贴纸投稿
                </a>
              </div>
            </div>
          )}
        </div>

        {/* 消息中心（铃铛 + 未读角标） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('notifications')}>
          <a
            class={`bewly-icon-btn ${popover === 'notifications' ? 'active' : ''}`}
            href="https://message.bilibili.com/"
            target={target}
            rel="noopener noreferrer"
            aria-label="消息"
          >
            <IconBell size={21} />
            {unread.total > 0 && (
              <span class="bewly-unread-badge">{unread.total > 99 ? '99+' : unread.total}</span>
            )}
          </a>

          {popover === 'notifications' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '220px' }} onMouseEnter={cancelClose} onWheel={trapPopoverWheel}>
              <div class="bewly-popover-header">
                <span>消息中心</span>
              </div>
              <div class="bewly-mini-list">
                <a class="bewly-suggest-item bewly-msg-row" href="https://message.bilibili.com/#/reply" target={target} rel="noopener noreferrer">
                  <span>回复我的</span>
                  {unread.reply > 0 && <span class="bewly-badge">{unread.reply}</span>}
                </a>
                <a class="bewly-suggest-item bewly-msg-row" href="https://message.bilibili.com/#/at" target={target} rel="noopener noreferrer">
                  <span>@我的</span>
                  {unread.at > 0 && <span class="bewly-badge">{unread.at}</span>}
                </a>
                <a class="bewly-suggest-item bewly-msg-row" href="https://message.bilibili.com/#/love" target={target} rel="noopener noreferrer">
                  <span>收到的赞</span>
                  {unread.like > 0 && <span class="bewly-badge">{unread.like}</span>}
                </a>
                <a class="bewly-suggest-item bewly-msg-row" href="https://message.bilibili.com/#/system" target={target} rel="noopener noreferrer">
                  <span>系统通知</span>
                  {unread.sysMsg > 0 && <span class="bewly-badge">{unread.sysMsg}</span>}
                </a>
                <a class="bewly-suggest-item bewly-msg-row" href="https://message.bilibili.com/#/whisper" target={target} rel="noopener noreferrer">
                  <span>我的消息</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* 用户头像 */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('profile')}>
          <a
            class="bewly-avatar-btn"
            href={user.isLogin ? `https://space.bilibili.com/${user.mid}` : 'https://passport.bilibili.com/login'}
            target={target}
            rel="noopener noreferrer"
            aria-label={user.isLogin ? user.uname : '登录 Bilibili'}
          >
            {user.isLogin && user.face ? (
              <img src={`${user.face}@72w_72h_1c.webp`} alt={user.uname} referrerPolicy="no-referrer" />
            ) : (
              <span>登</span>
            )}
          </a>

          {popover === 'profile' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '260px', paddingTop: '14px' }} onMouseEnter={cancelClose} onWheel={trapPopoverWheel}>
              {user.isLogin ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={`${user.face}@96w_96h_1c.webp`}
                      alt={user.uname}
                      referrerPolicy="no-referrer"
                      style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14.5px' }}>{user.uname}</div>
                      <div style={{ fontSize: '12px', color: 'var(--bewly-text-3)' }}>
                        LV.{user.level} · 硬币 {user.coins}
                      </div>
                    </div>
                  </div>
                  <div class="bewly-mini-list">
                    <a class="bewly-suggest-item" href={`https://space.bilibili.com/${user.mid}`} target={target} rel="noopener noreferrer">
                      个人空间
                    </a>
                    <a class="bewly-suggest-item" href={favUrl} target={target} rel="noopener noreferrer">
                      我的收藏
                    </a>
                    <a class="bewly-suggest-item" href="https://member.bilibili.com/platform/home" target={target} rel="noopener noreferrer">
                      创作中心
                    </a>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', padding: '12px 4px' }}>
                  <div style={{ fontSize: '13.5px', color: 'var(--bewly-text-2)' }}>登录解锁个性化推荐与同步</div>
                  <a class="bewly-primary-btn" href="https://passport.bilibili.com/login" target="_blank" rel="noopener noreferrer">
                    前往登录
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </header>
    </>
  )
}
