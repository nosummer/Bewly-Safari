import type { BewlySettings, UserInfo } from '../../shared/types'
import {
  IconClock,
  IconHome,
  IconMoments,
  IconMoonStars,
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
}

export function Dock({ settings, isDark, isHome, user, onToggleTheme, onOpenSettings }: DockProps) {
  if (!settings.showDock) return null

  const target = settings.openInNewTab ? '_blank' : '_self'
  const favUrl = user.isLogin ? `https://space.bilibili.com/${user.mid}/favlist` : 'https://www.bilibili.com/account/favlist'

  return (
    <nav
      class={`bewly-dock liquid-glass pos-${settings.dockPosition} ${settings.autoHideDock ? 'auto-hide' : ''}`}
      aria-label="Bewly 快捷导航栏"
    >
      <a class={`bewly-dock-item ${isHome ? 'active' : ''}`} href="https://www.bilibili.com/" aria-label="首页">
        <IconHome size={20} filled={isHome} />
        <span class="bewly-dock-tooltip">首页</span>
      </a>
      <a class="bewly-dock-item" href="https://search.bilibili.com/" target={target} rel="noopener noreferrer" aria-label="搜索">
        <IconSearch size={19} />
        <span class="bewly-dock-tooltip">搜索</span>
      </a>
      <a class="bewly-dock-item" href="https://www.bilibili.com/anime/" target={target} rel="noopener noreferrer" aria-label="番剧">
        <IconTv size={19} />
        <span class="bewly-dock-tooltip">番剧</span>
      </a>
      <a class="bewly-dock-item" href={favUrl} target={target} rel="noopener noreferrer" aria-label="收藏">
        <IconStar size={19} />
        <span class="bewly-dock-tooltip">收藏</span>
      </a>
      <a class="bewly-dock-item" href="https://www.bilibili.com/account/history" target={target} rel="noopener noreferrer" aria-label="历史">
        <IconClock size={19} />
        <span class="bewly-dock-tooltip">历史</span>
      </a>
      <a class="bewly-dock-item" href="https://www.bilibili.com/watchlater/#/list" target={target} rel="noopener noreferrer" aria-label="稍后再看">
        <IconWatchLater size={19} />
        <span class="bewly-dock-tooltip">稍后再看</span>
      </a>
      <a class="bewly-dock-item" href="https://t.bilibili.com/" target={target} rel="noopener noreferrer" aria-label="动态">
        <IconMoments size={19} />
        <span class="bewly-dock-tooltip">动态</span>
      </a>

      <div class="bewly-dock-divider" />

      <button type="button" class="bewly-dock-item" aria-label={isDark ? '浅色模式' : '深色模式'} onClick={onToggleTheme}>
        {isDark ? <IconSun size={19} /> : <IconMoonStars size={19} />}
        <span class="bewly-dock-tooltip">{isDark ? '浅色模式' : '深色模式'}</span>
      </button>
      <button type="button" class="bewly-dock-item" aria-label="设置" onClick={onOpenSettings}>
        <IconSettings size={19} />
        <span class="bewly-dock-tooltip">设置</span>
      </button>
    </nav>
  )
}
