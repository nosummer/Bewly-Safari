import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import brandLogoUrl from '../../assets/brand-logo.png'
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
}

type PopoverType =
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

const EMPTY_UNREAD: UnreadMessages = { reply: 0, at: 0, like: 0, sysMsg: 0, total: 0 }

export function TopBar({ settings, user, isHome }: TopBarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [popover, setPopover] = useState<PopoverType>(null)
  const [momentsTab, setMomentsTab] = useState<MomentsTab>('video')
  const [momentItems, setMomentItems] = useState<MomentItem[]>([])
  const [favItems, setFavItems] = useState<FavoriteItem[]>([])
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([])
  const [watchLaterItems, setWatchLaterItems] = useState<VideoItem[]>([])
  const [unread, setUnread] = useState<UnreadMessages>(EMPTY_UNREAD)
  const [loadingPop, setLoadingPop] = useState(false)

  const closeTimerRef = useRef<number | null>(null)
  const lastScrollYRef = useRef(0)

  // Fetch unread message count once when logged in
  useEffect(() => {
    if (user.isLogin) {
      getUnreadMessages().then(setUnread)
    }
  }, [user.isLogin])

  // Scroll + auto-hide TopBar logic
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
    async (tab: MomentsTab) => {
      setLoadingPop(true)
      try {
        const items = await getMomentsPopoverItems(tab, settings.momentsPopoverFilters)
        setMomentItems(items)
      } finally {
        setLoadingPop(false)
      }
    },
    [settings.momentsPopoverFilters],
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
      loadMoments(momentsTab)
    } else if (next === 'favorites') {
      setLoadingPop(true)
      try {
        setFavItems(await getFavoritesList(user.mid))
      } finally {
        setLoadingPop(false)
      }
    } else if (next === 'history') {
      setLoadingPop(true)
      try {
        setHistoryItems(await getHistoryList())
      } finally {
        setLoadingPop(false)
      }
    } else if (next === 'watch-later') {
      setLoadingPop(true)
      try {
        setWatchLaterItems((await getWatchLaterList()).slice(0, 14))
      } finally {
        setLoadingPop(false)
      }
    }
  }

  const target = settings.openInNewTab ? '_blank' : '_self'
  const showCenterSearch = !isHome || scrolled || settings.topBarSearchAlwaysVisible
  const favUrl = user.isLogin ? `https://space.bilibili.com/${user.mid}/favlist` : 'https://www.bilibili.com/account/favlist'

  return (
    <header
      class={`bewly-topbar ${scrolled || !isHome ? 'scrolled' : ''} ${hidden ? 'is-hidden' : ''}`}
      onMouseEnter={cancelClose}
    >
      <a class="bewly-brand" href="https://www.bilibili.com/" title="返回 Bilibili 首页">
        <img class="bewly-brand-logo" src={brandLogoUrl} alt="Bewly Safari" />
        <span>Bewly Safari</span>
      </a>

      <div class="bewly-topbar-center">
        {showCenterSearch && <SearchBar openInNewTab={settings.openInNewTab} />}
      </div>

      <div class="bewly-topbar-actions" onMouseLeave={scheduleClose}>
        {/* 动态（风车） */}
        <div class="bewly-action-slot" onMouseEnter={() => openHoverPopover('moments')}>
          <a
            class={`bewly-icon-btn ${popover === 'moments' ? 'active' : ''}`}
            href="https://t.bilibili.com/"
            target={target}
            rel="noopener noreferrer"
            title="动态"
          >
            <IconMoments size={19} />
          </a>

          {popover === 'moments' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '372px' }} onMouseEnter={cancelClose}>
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
                        loadMoments(t)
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
                      <img
                        class="bewly-moment-avatar"
                        src={item.authorFace ? `${item.authorFace}@64w_64h_1c.webp` : brandLogoUrl}
                        alt={item.author}
                        referrerPolicy="no-referrer"
                      />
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
            title="收藏"
          >
            <IconStar size={19} />
          </a>

          {popover === 'favorites' && (
            <div class="bewly-popover liquid-glass-strong" onMouseEnter={cancelClose}>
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
                    <a key={item.id} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.cover}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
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
            title="历史记录"
          >
            <IconClock size={19} />
          </a>

          {popover === 'history' && (
            <div class="bewly-popover liquid-glass-strong" onMouseEnter={cancelClose}>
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
                    <a key={item.bvid + item.viewAt} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.cover}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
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
            title="稍后再看"
          >
            <IconWatchLater size={19} />
          </a>

          {popover === 'watch-later' && (
            <div class="bewly-popover liquid-glass-strong" onMouseEnter={cancelClose}>
              <div class="bewly-popover-header">
                <span>稍后再看</span>
                <a class="bewly-popover-link" href="https://www.bilibili.com/watchlater/#/list" target={target} rel="noopener noreferrer">
                  全部列表
                </a>
              </div>
              {loadingPop ? (
                <div class="bewly-popover-empty">加载中...</div>
              ) : watchLaterItems.length === 0 ? (
                <div class="bewly-popover-empty">{user.isLogin ? '稍后再看列表为空' : '登录后查看稍后再看'}</div>
              ) : (
                <div class="bewly-mini-list">
                  {watchLaterItems.map((item) => (
                    <a key={item.bvid} class="bewly-mini-item" href={item.url} target={target} rel="noopener noreferrer">
                      <img class="bewly-mini-thumb" src={`${item.pic}@200w_112h_1c.webp`} alt={item.title} referrerPolicy="no-referrer" />
                      <div class="bewly-mini-meta">
                        <div class="bewly-mini-title">{item.title}</div>
                        <div class="bewly-mini-sub">{item.author}</div>
                      </div>
                    </a>
                  ))}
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
            title="创作中心"
          >
            <IconLightbulb size={19} />
          </a>

          {popover === 'creator' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '210px' }} onMouseEnter={cancelClose}>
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
            title="投稿"
          >
            <IconUpload size={18} />
          </a>

          {popover === 'upload' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '200px' }} onMouseEnter={cancelClose}>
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
            title="消息"
          >
            <IconBell size={19} />
            {unread.total > 0 && (
              <span class="bewly-unread-badge">{unread.total > 99 ? '99+' : unread.total}</span>
            )}
          </a>

          {popover === 'notifications' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '220px' }} onMouseEnter={cancelClose}>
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
            title={user.isLogin ? user.uname : '登录 Bilibili'}
          >
            {user.isLogin && user.face ? (
              <img src={`${user.face}@72w_72h_1c.webp`} alt={user.uname} referrerPolicy="no-referrer" />
            ) : (
              <span>登</span>
            )}
          </a>

          {popover === 'profile' && (
            <div class="bewly-popover liquid-glass-strong" style={{ width: '260px' }} onMouseEnter={cancelClose}>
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
  )
}
