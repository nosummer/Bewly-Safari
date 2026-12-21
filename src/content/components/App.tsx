import { useCallback, useEffect, useState } from 'preact/hooks'
import { getUserInfo } from '../../shared/bilibili-api'
import { extApi } from '../../shared/browser'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, subscribeSettings } from '../../shared/settings'
import type { BewlySettings, UserInfo } from '../../shared/types'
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

export function App({ hostElement, isHomePage }: AppProps) {
  const [settings, setSettings] = useState<BewlySettings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)
  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  )
  const [user, setUser] = useState<UserInfo>(EMPTY_USER)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [topBarHidden, setTopBarHidden] = useState(false)
  const [refreshSignal, setRefreshSignal] = useState(0)
  const [toast, setToast] = useState('')

  const isDark = settings.theme === 'dark' || (settings.theme === 'auto' && systemDark)
  const homeActive = settings.enabled && isHomePage && settings.useBewlyHome

  // Load settings & subscribe to cross-tab / popup changes
  useEffect(() => {
    loadSettings().then((loaded) => {
      setSettings(loaded)
      setReady(true)
    })
    return subscribeSettings((next) => setSettings(next))
  }, [])

  // System color scheme listener
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Listen for "OPEN_SETTINGS" message from Safari toolbar popup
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

  // Fetch Bilibili user info once
  useEffect(() => {
    getUserInfo().then(setUser)
  }, [])

  // Sync theme, accent, frostedGlass, and document classes
  useEffect(() => {
    hostElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    hostElement.setAttribute('data-glass', settings.frostedGlass ? 'true' : 'false')
    hostElement.style.setProperty('--bewly-accent', settings.accentColor)
    hostElement.style.setProperty(
      '--bewly-accent-soft',
      `color-mix(in srgb, ${settings.accentColor} 15%, transparent)`,
    )

    const rootEl = document.documentElement
    rootEl.classList.toggle('bewly-safari-dark', settings.enabled && isDark)
    rootEl.classList.toggle('bewly-safari-home-active', homeActive)
    rootEl.classList.toggle('bewly-safari-topbar-active', settings.enabled && settings.showTopBar)
  }, [hostElement, homeActive, isDark, settings])

  const updateSettings = useCallback((patch: Partial<BewlySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((current) => (current === msg ? '' : current))
    }, 2400)
  }, [])

  const handleToggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark'
    updateSettings({ theme: nextTheme })
    notify(nextTheme === 'dark' ? '已切换为深色模式' : '已切换为浅色模式')
  }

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
        user={user}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        onRefreshHome={() => setRefreshSignal((n) => n + 1)}
      />

      {homeActive && (
        <HomeView
          settings={settings}
          isDark={isDark}
          user={user}
          topBarHidden={topBarHidden || !settings.showTopBar}
          refreshSignal={refreshSignal}
          onChangeTabLayout={(tabId, cardLayout) =>
            updateSettings({
              cardLayout,
              tabCardLayouts: { ...(settings.tabCardLayouts ?? {}), [tabId]: cardLayout },
            })
          }
          onNotify={notify}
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
