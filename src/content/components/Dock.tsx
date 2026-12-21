import { useEffect, useState } from 'preact/hooks'
import { t } from '../../shared/i18n'
import type { ActivePageView, BewlySettings, UserInfo } from '../../shared/types'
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
  activeView: ActivePageView
  user: UserInfo
  onSelectView: (view: ActivePageView) => void
  onToggleTheme: () => void
  onOpenSettings: () => void
  onRefreshHome?: () => void
}

export function Dock({
  settings,
  isDark,
  isHome,
  activeView,
  user,
  onSelectView,
  onToggleTheme,
  onOpenSettings,
  onRefreshHome,
}: DockProps) {
  const [showBackTop, setShowBackTop] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!settings.showDock) return null

  const lang = settings.language
  const target = settings.openInNewTab ? '_blank' : '_self'
  const favUrl = user.isLogin ? `https://space.bilibili.com/${user.mid}/favlist` : 'https://www.bilibili.com/account/favlist'

  const handleNavClick = (view: ActivePageView, e: MouseEvent) => {
    if (isHome) {
      e.preventDefault()
      onSelectView(view)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <>
      {settings.dockPosition === 'bottom' && <div class="bewly-bottom-dock-backdrop" aria-hidden="true" />}
      <div class={`bewly-dock-stack pos-${settings.dockPosition} ${settings.autoHideDock ? 'auto-hide' : ''}`}>
        <div class={`bewly-dock-inner pos-${settings.dockPosition}`}>
          <nav class={`bewly-dock liquid-glass pos-${settings.dockPosition}`} aria-label="Bewly 快捷导航栏">
            <a
              class={`bewly-dock-item ${isHome && activeView === 'home' ? 'active' : ''}`}
              href="https://www.bilibili.com/"
              aria-label={t(lang, 'home')}
              onClick={(e) => handleNavClick('home', e)}
            >
              <IconHome size={21} filled={isHome && activeView === 'home'} />
              <span class="bewly-dock-tooltip">{t(lang, 'home')}</span>
            </a>
            <a
              class={`bewly-dock-item ${isHome && activeView === 'search' ? 'active' : ''}`}
              href="https://search.bilibili.com/"
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'search')}
              onClick={(e) => handleNavClick('search', e)}
            >
              <IconSearch size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'search')}</span>
            </a>
            <a
              class={`bewly-dock-item ${isHome && activeView === 'anime' ? 'active' : ''}`}
              href="https://www.bilibili.com/anime/"
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'anime')}
              onClick={(e) => handleNavClick('anime', e)}
            >
              <IconTv size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'anime')}</span>
            </a>
            <a
              class={`bewly-dock-item ${isHome && activeView === 'favorites' ? 'active' : ''}`}
              href={favUrl}
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'favorites')}
              onClick={(e) => handleNavClick('favorites', e)}
            >
              <IconStar size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'favorites')}</span>
            </a>
            <a
              class={`bewly-dock-item ${isHome && activeView === 'history' ? 'active' : ''}`}
              href="https://www.bilibili.com/account/history"
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'history')}
              onClick={(e) => handleNavClick('history', e)}
            >
              <IconClock size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'history')}</span>
            </a>
            <a
              class={`bewly-dock-item ${isHome && activeView === 'watch-later' ? 'active' : ''}`}
              href="https://www.bilibili.com/watchlater/#/list"
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'watchLater')}
              onClick={(e) => handleNavClick('watch-later', e)}
            >
              <IconWatchLater size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'watchLater')}</span>
            </a>
            <a
              class="bewly-dock-item"
              href="https://t.bilibili.com/"
              target={target}
              rel="noopener noreferrer"
              aria-label={t(lang, 'moments')}
            >
              <IconMoments size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'moments')}</span>
            </a>

            <div class="bewly-dock-divider" />

            <button
              type="button"
              class="bewly-dock-item"
              aria-label={isDark ? t(lang, 'lightMode') : t(lang, 'darkMode')}
              onClick={onToggleTheme}
            >
              {isDark ? <IconSun size={20} /> : <IconMoonStars size={20} />}
              <span class="bewly-dock-tooltip">{isDark ? t(lang, 'lightMode') : t(lang, 'darkMode')}</span>
            </button>
            <button type="button" class="bewly-dock-item" aria-label={t(lang, 'settings')} onClick={onOpenSettings}>
              <IconSettings size={20} />
              <span class="bewly-dock-tooltip">{t(lang, 'settings')}</span>
            </button>
          </nav>

          {isHome && activeView === 'home' && onRefreshHome && (
            <button
              type="button"
              class="bewly-dock-fab liquid-glass"
              aria-label={t(lang, 'refresh')}
              onClick={onRefreshHome}
            >
              <IconRefresh size={19} />
              <span class="bewly-dock-tooltip">{t(lang, 'refresh')}</span>
            </button>
          )}

          {showBackTop && (
            <button
              type="button"
              class="bewly-dock-fab liquid-glass"
              aria-label={t(lang, 'backToTop')}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <IconArrowUp size={19} />
              <span class="bewly-dock-tooltip">{t(lang, 'backToTop')}</span>
            </button>
          )}
        </div>
      </div>
    </>
  )
}
