import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { extApi } from '../shared/browser'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../shared/settings'
import type { BewlySettings, ThemeMode } from '../shared/types'

function PopupApp() {
  const [settings, setSettings] = useState<BewlySettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    loadSettings().then(setSettings)
  }, [])

  const update = (patch: Partial<BewlySettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  const openBilibili = () => {
    if (extApi?.tabs?.create) {
      extApi.tabs.create({ url: 'https://www.bilibili.com/' })
    } else {
      window.open('https://www.bilibili.com/', '_blank')
    }
  }

  const openSettingsOnActiveTab = async () => {
    if (!extApi?.tabs?.query || !extApi?.tabs?.sendMessage) {
      openBilibili()
      return
    }
    extApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs?.[0]
      if (tab?.id && tab.url?.includes('bilibili.com')) {
        extApi?.tabs?.sendMessage(tab.id, { type: 'OPEN_SETTINGS' })
        window.close()
      } else {
        openBilibili()
      }
    })
  }

  return (
    <div class="popup">
      <div class="header">
        <div class="brand">
          <div class="logo">B</div>
          <div>
            <div class="title">BewlyBewly Safari</div>
            <div class="subtitle">v1.0.0 · VisionOS 风格 B站扩展</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="row">
          <span>启用扩展</span>
          <button
            type="button"
            class={`switch ${settings.enabled ? 'on' : ''}`}
            onClick={() => update({ enabled: !settings.enabled })}
          />
        </div>

        <div class="row">
          <span>重构 B站首页</span>
          <button
            type="button"
            class={`switch ${settings.useBewlyHome ? 'on' : ''}`}
            onClick={() => update({ useBewlyHome: !settings.useBewlyHome })}
          />
        </div>

        <div class="row">
          <span>外观主题</span>
          <div class="seg">
            {([
              ['auto', '自动'],
              ['light', '浅色'],
              ['dark', '深色'],
            ] as Array<[ThemeMode, string]>).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                class={settings.theme === mode ? 'active' : ''}
                onClick={() => update({ theme: mode })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div class="actions">
        <button type="button" class="btn primary" onClick={openBilibili}>
          打开 Bilibili
        </button>
        <button type="button" class="btn" onClick={openSettingsOnActiveTab}>
          详细设置
        </button>
      </div>
    </div>
  )
}

render(<PopupApp />, document.getElementById('app')!)
