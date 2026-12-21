import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { getUserInfo } from '../../shared/bilibili-api'
import { extApi } from '../../shared/browser'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, subscribeSettings } from '../../shared/settings'
import type { ActivePageView, BewlySettings, UserInfo } from '../../shared/types'
import { BuiltInView } from './BuiltInView'
import { Dock } from './Dock'
import { HomeView } from './HomeView'
import { SettingsModal } from './SettingsModal'
import { TopBar } from './TopBar'

interface AppProps {
  hostElement: HTMLElement
  isHomePage: boolean
}

const EMPTY_USER: UserInfo = {
  isLogin: false,
  mid: 0,
  uname: '',
  face: '',
  level: 0,
  coins: 0,
  vipStatus: 0,
}

const CUSTOM_CSS_DOC_ID = 'bewly-safari-custom-css-doc'
const CUSTOM_CSS_SHADOW_ID = 'bewly-safari-custom-css-shadow'

export function App({ hostElement, isHomePage }: AppProps) {
  const [settings, setSettings] = useState<BewlySettings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)
  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  )
  const [user, setUser] = useState<UserInfo>(EMPTY_USER)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [topBarHidden, setTopBarHidden] = useState(false)
  const [activeView, setActiveView] = useState<ActivePageView>('home')
  const [refreshSignal, setRefreshSignal] = useState(0)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)

  const isDark = settings.theme === 'dark' || (settings.theme === 'auto' && systemDark)
  const homeActive = settings.enabled && isHomePage && settings.useBewlyHome

  useEffect(() => {
    loadSettings().then((loaded) => {
      setSettings(loaded)
      setReady(true)
    })
    return subscribeSettings((next) => setSettings(next))
  }, [])

  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!extApi?.runtime?.onMessage) return
    const listener = (msg: { type?: string }) => {
      if (msg?.type === 'OPEN_SETTINGS') {
        setSettingsOpen(true)
      }
    }
    extApi.runtime.onMessage.addListener(listener)
    return () => extApi?.runtime?.onMessage?.removeListener(listener)
  }, [])

  useEffect(() => {
    getUserInfo().then(setUser)
  }, [])

  // Sync theme, accent, frostedGlass, typography, subpage dark mode, and Custom CSS
  useEffect(() => {
    hostElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    hostElement.setAttribute('data-glass', settings.frostedGlass ? 'true' : 'false')
    hostElement.setAttribute('data-title-bold', settings.removeTitleBold ? 'false' : 'true')
    hostElement.style.setProperty('--bewly-accent', settings.accentColor)
    hostElement.style.setProperty(
      '--bewly-accent-soft',
      `color-mix(in srgb, ${settings.accentColor} 15%, transparent)`,
    )
    if (settings.fontFamily.trim()) {
      hostElement.style.setProperty('--bewly-font', settings.fontFamily.trim())
    } else {
      hostElement.style.removeProperty('--bewly-font')
    }

    const rootEl = document.documentElement
    rootEl.classList.toggle('bewly-safari-dark', settings.enabled && isDark)
    rootEl.classList.toggle('bewly-safari-subpage-dark', settings.enabled && isDark && settings.adaptSubpages)
    rootEl.classList.toggle('bewly-safari-home-active', homeActive)
    rootEl.classList.toggle('bewly-safari-topbar-active', settings.enabled && settings.showTopBar)

    // Inject Custom CSS into both document and Shadow DOM
    const cssText = settings.enabled ? settings.customCss || '' : ''
    let docStyle = document.getElementById(CUSTOM_CSS_DOC_ID) as HTMLStyleElement | null
    if (cssText.trim()) {
      if (!docStyle) {
        docStyle = document.createElement('style')
        docStyle.id = CUSTOM_CSS_DOC_ID
        ;(document.head || document.documentElement).appendChild(docStyle)
      }
      docStyle.textContent = cssText
    } else if (docStyle) {
      docStyle.remove()
    }

    const shadow = hostElement.shadowRoot
    if (shadow) {
      let shadowStyle = shadow.getElementById(CUSTOM_CSS_SHADOW_ID) as HTMLStyleElement | null
      if (cssText.trim()) {
        if (!shadowStyle) {
          shadowStyle = document.createElement('style')
          shadowStyle.id = CUSTOM_CSS_SHADOW_ID
          shadow.appendChild(shadowStyle)
        }
        shadowStyle.textContent = cssText
      } else if (shadowStyle) {
        shadowStyle.remove()
      }
    }
  }, [hostElement, homeActive, isDark, settings])

  // Global keyboard shortcuts: `/` or `⌘K` focus search, `R` refresh feed, `Esc` close modal / back home
  useEffect(() => {
    if (!settings.enabled || !settings.enableShortcuts) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = (e.composedPath()[0] as HTMLElement | undefined) ?? (e.target as HTMLElement | null)
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if (e.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false)
        } else if (activeView !== 'home') {
          setActiveView('home')
        }
        return
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const input = hostElement.shadowRoot?.querySelector('input[data-bewly-search="true"]') as HTMLInputElement | null
        input?.focus()
        input?.select()
        return
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === '/') {
        e.preventDefault()
        const input = hostElement.shadowRoot?.querySelector('input[data-bewly-search="true"]') as HTMLInputElement | null
        input?.focus()
      } else if (e.key.toLowerCase() === 'r' && homeActive && activeView === 'home' && !settingsOpen) {
        e.preventDefault()
        setRefreshSignal((n) => n + 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeView, homeActive, hostElement, settings.enableShortcuts, settings.enabled, settingsOpen])

  const updateSettings = useCallback((patch: Partial<BewlySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  const notify = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = window.setTimeout(() => {
      setToast('')
      toastTimerRef.current = null
    }, 2400)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const handleToggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark'
    updateSettings({ theme: nextTheme })
    notify(nextTheme === 'dark' ? '已切换为深色模式' : '已切换为浅色模式')
  }

  const handleBlockAuthor = useCallback(
    (author: string) => {
      const clean = author.trim()
      if (!clean) return
      setSettings((prev) => {
        if (prev.blockedAuthors.includes(clean)) return prev
        const next = { ...prev, blockedAuthors: [...prev.blockedAuthors, clean] }
        saveSettings(next)
        return next
      })
      notify(`已屏蔽 UP 主：${clean}`)
    },
    [notify],
  )

  if (!ready || !settings.enabled) return null

  return (
    <>
      {settings.showTopBar && (
        <TopBar
          settings={settings}
          user={user}
          isHome={homeActive}
          onHiddenChange={setTopBarHidden}
        />
      )}

      <Dock
        settings={settings}
        isDark={isDark}
        isHome={homeActive}
        activeView={activeView}
        user={user}
        onSelectView={setActiveView}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        onRefreshHome={() => setRefreshSignal((n) => n + 1)}
      />

      {homeActive && activeView === 'home' && (
        <HomeView
          settings={settings}
          isDark={isDark}
          user={user}
          topBarHidden={topBarHidden || !settings.showTopBar}
          refreshSignal={refreshSignal}
          onChangeTabLayout={(tabId, cardLayout) =>
            updateSettings({
              tabCardLayouts: { ...(settings.tabCardLayouts ?? {}), [tabId]: cardLayout },
            })
          }
          onBlockAuthor={handleBlockAuthor}
          onNotify={notify}
        />
      )}

      {homeActive && activeView !== 'home' && (
        <BuiltInView
          view={activeView}
          settings={settings}
          isDark={isDark}
          user={user}
          onBackHome={() => setActiveView('home')}
          onNotify={notify}
          onBlockAuthor={handleBlockAuthor}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          isDark={isDark}
          onUpdate={updateSettings}
          onReset={() => {
            saveSettings(DEFAULT_SETTINGS)
            setSettings(DEFAULT_SETTINGS)
            notify('已恢复默认设置')
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {toast && <div class="bewly-toast glass-strong">{toast}</div>}
    </>
  )
}
