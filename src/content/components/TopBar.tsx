import { useEffect, useRef, useState } from 'preact/hooks'
import { getHistoryList, getWatchLaterList } from '../../shared/bilibili-api'
import type { BewlySettings, HistoryItem, UserInfo, VideoItem } from '../../shared/types'
import { IconBell, IconBookmark, IconClock, IconDynamic, IconSettings, IconTv } from './Icons'
import { SearchBar } from './SearchBar'

interface TopBarProps {
  settings: BewlySettings
  user: UserInfo
  isHome: boolean
  onOpenSettings: () => void
}

type PopoverType = 'history' | 'watch-later' | 'profile' | null

export function TopBar({ settings, user, isHome, onOpenSettings }: TopBarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [popover, setPopover] = useState<PopoverType>(null)
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([])
  const [watchLaterItems, setWatchLaterItems] = useState<VideoItem[]>([])
  const [loadingPop, setLoadingPop] = useState(false)
  const actionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (actionsRef.current && !e.composedPath().includes(actionsRef.current)) {
        setPopover(null)
      }
    }
    document.addEventListener('pointerdown', onDocDown)
    return () => document.removeEventListener('pointerdown', onDocDown)
  }, [])

  const openPopover = async (next: PopoverType) => {
    if (popover === next) {
      setPopover(null)
      return
    }
    setPopover(next)
    if (next === 'history') {
      setLoadingPop(true)
      try {
        setHistoryItems(await getHistoryList())
      } finally {
        setLoadingPop(false)
      }
    } else if (next === 'watch-later') {
      setLoadingPop(true)
      try {
        setWatchLaterItems((await getWatchLaterList()).slice(0, 12))
      } finally {
        setLoadingPop(false)
      }
    }
  }

  const target = settings.openInNewTab ? '_blank' : '_self'
  const showCenterSearch = !isHome || scrolled || settings.topBarSearchAlwaysVisible

  return (
    <header class={`bewly-topbar ${scrolled || !isHome ? 'scrolled' : ''}`}>
      <a class="bewly-brand" href="https://www.bilibili.com/" title="返回 Bilibili 首页">
        <span class="bewly-brand-badge">
          <IconTv size={16} />
        </span>
        <span>Bewly Safari</span>
      </a>

      <div class="bewly-topbar-center">
        {showCenterSearch && <SearchBar openInNewTab={settings.openInNewTab} />}
      </div>

      <div class="bewly-topbar-actions" ref={actionsRef}>
        <a
          class="bewly-icon-btn"
          href="https://t.bilibili.com/"
          target={target}
          rel="noopener noreferrer"
          title="动态"
        >
          <IconDynamic size={19} />
        </a>

        <button
          type="button"
          class={`bewly-icon-btn ${popover === 'watch-later' ? 'active' : ''}`}
          title="稍后再看"
          onClick={() => openPopover('watch-later')}
        >
          <IconBookmark size={18} />
        </button>

        <button
          type="button"
          class={`bewly-icon-btn ${popover === 'history' ? 'active' : ''}`}
          title="历史记录"
          onClick={() => openPopover('history')}
        >
          <IconClock size={19} />
        </button>

        <a
          class="bewly-icon-btn"
          href="https://message.bilibili.com/"
          target={target}
          rel="noopener noreferrer"
          title="消息中心"
        >
          <IconBell size={19} />
        </a>

        <button type="button" class="bewly-icon-btn" title="Bewly 设置" onClick={onOpenSettings}>
          <IconSettings size={19} />
        </button>

        <button
          type="button"
          class="bewly-avatar-btn"
          title={user.isLogin ? user.uname : '登录 Bilibili'}
          onClick={() => openPopover('profile')}
        >
          {user.isLogin && user.face ? (
            <img src={`${user.face}@72w_72h_1c.webp`} alt={user.uname} referrerPolicy="no-referrer" />
          ) : (
            <span>登</span>
          )}
        </button>

        {popover === 'history' && (
          <div class="bewly-popover glass-strong">
            <div class="bewly-popover-header">
              <span>观看历史</span>
              <a class="bewly-popover-link" href="https://www.bilibili.com/account/history" target={target} rel="noopener noreferrer">
                查看全部
              </a>
            </div>
            {loadingPop ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'var(--bewly-text-3)' }}>加载中...</div>
            ) : historyItems.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'var(--bewly-text-3)' }}>
                {user.isLogin ? '暂无历史记录' : '登录后同步观看历史'}
              </div>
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

        {popover === 'watch-later' && (
          <div class="bewly-popover glass-strong">
            <div class="bewly-popover-header">
              <span>稍后再看</span>
              <a class="bewly-popover-link" href="https://www.bilibili.com/watchlater/#/list" target={target} rel="noopener noreferrer">
                全部列表
              </a>
            </div>
            {loadingPop ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'var(--bewly-text-3)' }}>加载中...</div>
            ) : watchLaterItems.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'var(--bewly-text-3)' }}>
                {user.isLogin ? '稍后再看列表为空' : '登录后查看稍后再看'}
              </div>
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

        {popover === 'profile' && (
          <div class="bewly-popover glass-strong" style={{ width: '260px' }}>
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
                  <a class="bewly-suggest-item" href={`https://space.bilibili.com/${user.mid}/favlist`} target={target} rel="noopener noreferrer">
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
    </header>
  )
}
