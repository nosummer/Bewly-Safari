import { useEffect, useState } from 'preact/hooks'
import type { BewlySettings, UserInfo } from '../../shared/types'
import {
  IconArrowUp,
  IconClock,
  IconHome,
  IconMoments,
  IconMoonStars,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconStar,
  IconSun,
  IconTv,
  IconWatchLater,
} from './Icons'

interface DockProps {
  settings: BewlySettings
  isDark: boolean
  isHome: boolean
  user: UserInfo
  onToggleTheme: () => void
  onOpenSettings: () => void
  onRefreshHome?: () => void
}

export function Dock({ settings, isDark, isHome, user, onToggleTheme, onOpenSettings, onRefreshHome }: DockProps) {
  const [showBackTop, setShowBackTop] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!settings.showDock) return null

  const target = settings.openInNewTab ? '_blank' : '_self'
  const favUrl = user.isLogin ? `https://space.bilibili.com/${user.mid}/favlist` : 'https://www.bilibili.com/account/favlist'

  return (
    <>
      {settings.dockPosition === 'bottom' && <div class="bewly-bottom-dock-backdrop" aria-hidden="true" />}
      <div class={`bewly-dock-stack pos-${settings.dockPosition} ${settings.autoHideDock ? 'auto-hide' : ''}`}>
        <div class={`bewly-dock-inner pos-${settings.dockPosition}`}>
        <nav class={`bewly-dock liquid-glass pos-${settings.dockPosition}`} aria-label="Bewly 快捷导航栏">
        <a class={`bewly-dock-item ${isHome ? 'active' : ''}`} href="https://www.bilibili.com/" aria-label="首页">
          <IconHome size={21} filled={isHome} />
          <span class="bewly-dock-tooltip">首页</span>
        </a>
        <a class="bewly-dock-item" href="https://search.bilibili.com/" target={target} rel="noopener noreferrer" aria-label="搜索">
          <IconSearch size={20} />
          <span class="bewly-dock-tooltip">搜索</span>
        </a>
        <a class="bewly-dock-item" href="https://www.bilibili.com/anime/" target={target} rel="noopener noreferrer" aria-label="番剧">
          <IconTv size={20} />
          <span class="bewly-dock-tooltip">番剧</span>
        </a>
        <a class="bewly-dock-item" href={favUrl} target={target} rel="noopener noreferrer" aria-label="收藏">
          <IconStar size={20} />
          <span class="bewly-dock-tooltip">收藏</span>
        </a>
        <a class="bewly-dock-item" href="https://www.bilibili.com/account/history" target={target} rel="noopener noreferrer" aria-label="历史">
          <IconClock size={20} />
          <span class="bewly-dock-tooltip">历史</span>
        </a>
        <a class="bewly-dock-item" href="https://www.bilibili.com/watchlater/#/list" target={target} rel="noopener noreferrer" aria-label="稍后再看">
          <IconWatchLater size={20} />
          <span class="bewly-dock-tooltip">稍后再看</span>
        </a>
        <a class="bewly-dock-item" href="https://t.bilibili.com/" target={target} rel="noopener noreferrer" aria-label="动态">
          <IconMoments size={20} />
          <span class="bewly-dock-tooltip">动态</span>
        </a>

        <div class="bewly-dock-divider" />

        <button type="button" class="bewly-dock-item" aria-label={isDark ? '浅色模式' : '深色模式'} onClick={onToggleTheme}>
          {isDark ? <IconSun size={20} /> : <IconMoonStars size={20} />}
          <span class="bewly-dock-tooltip">{isDark ? '浅色模式' : '深色模式'}</span>
        </button>
        <button type="button" class="bewly-dock-item" aria-label="设置" onClick={onOpenSettings}>
          <IconSettings size={20} />
          <span class="bewly-dock-tooltip">设置</span>
        </button>
      </nav>

      {/* 原版 Dock 下方独立圆形刷新按钮 & 回到顶部按钮 */}
      {isHome && onRefreshHome && (
        <button
          type="button"
          class="bewly-dock-fab liquid-glass"
          aria-label="换一换"
          onClick={onRefreshHome}
        >
          <IconRefresh size={19} />
          <span class="bewly-dock-tooltip">换一换</span>
        </button>
      )}

      {showBackTop && (
        <button
          type="button"
          class="bewly-dock-fab liquid-glass"
          aria-label="回到顶部"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <IconArrowUp size={19} />
          <span class="bewly-dock-tooltip">回到顶部</span>
        </button>
      )}
        </div>
      </div>
    </>
  )
}
