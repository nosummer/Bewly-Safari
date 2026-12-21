import { extApi } from '../shared/browser'
import { loadSettings, saveSettings } from '../shared/settings'
import type { BackgroundRequest } from '../shared/types'

// Safari MV3 background service worker: handles cross-subdomain API fetches and settings sync
if (extApi?.runtime?.onMessage) {
  extApi.runtime.onMessage.addListener((message: BackgroundRequest, _sender, sendResponse) => {
    if (!message || typeof message !== 'object') return false

    if (message.type === 'API_FETCH' && message.url) {
      ;(async () => {
        try {
          const response = await fetch(message.url!, {
            method: message.method ?? 'GET',
            credentials: 'include',
            headers: message.headers,
            body: message.body,
          })
          const data = await response.json()
          sendResponse({ ok: response.ok, status: response.status, data })
        } catch (err) {
          sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Network error' })
        }
      })()
      return true // keep message channel open for async response
    }

    if (message.type === 'GET_SETTINGS') {
      loadSettings()
        .then((settings) => sendResponse({ ok: true, settings }))
        .catch(() => sendResponse({ ok: false }))
      return true
    }

    if (message.type === 'SET_SETTINGS' && message.settings) {
      loadSettings()
        .then(async (current) => {
          const next = { ...current, ...message.settings }
          await saveSettings(next)
          sendResponse({ ok: true, settings: next })
        })
        .catch(() => sendResponse({ ok: false }))
      return true
    }

    return false
  })
}
