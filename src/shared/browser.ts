// Safari-first WebExtension API shim (supports both `browser.*` Promise API and `chrome.*` callback/Promise API)

type StorageArea = {
  get: (keys: string | string[]) => Promise<Record<string, unknown>>
  set: (items: Record<string, unknown>) => Promise<void>
}

interface WebExtGlobal {
  storage?: {
    local?: chrome.storage.LocalStorageArea
    onChanged?: chrome.storage.StorageChangedEvent
  }
  runtime?: typeof chrome.runtime
  tabs?: typeof chrome.tabs
}

function getExtApi(): WebExtGlobal | null {
  const g = globalThis as unknown as { browser?: WebExtGlobal; chrome?: WebExtGlobal }
  if (g.browser?.storage || g.browser?.runtime) return g.browser
  if (g.chrome?.storage || g.chrome?.runtime) return g.chrome
  return null
}

export const extApi = getExtApi()

export const storageLocal: StorageArea = {
  async get(keys) {
    const api = getExtApi()
    if (api?.storage?.local) {
      return new Promise((resolve) => {
        try {
          const maybePromise = (api.storage!.local!.get as unknown as (
            k: string | string[],
            cb?: (res: Record<string, unknown>) => void,
          ) => Promise<Record<string, unknown>> | void)(keys, (res) => resolve(res ?? {}))
          if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
            ;(maybePromise as Promise<Record<string, unknown>>).then((res) => resolve(res ?? {})).catch(() => resolve({}))
          }
        } catch {
          resolve({})
        }
      })
    }
    const result: Record<string, unknown> = {}
    const list = Array.isArray(keys) ? keys : [keys]
    for (const key of list) {
      try {
        const raw = localStorage.getItem(`bewly_safari:${key}`)
        if (raw !== null) result[key] = JSON.parse(raw)
      } catch {
        // ignore
      }
    }
    return result
  },

  async set(items) {
    const api = getExtApi()
    if (api?.storage?.local) {
      return new Promise((resolve) => {
        try {
          const maybePromise = (api.storage!.local!.set as unknown as (
            i: Record<string, unknown>,
            cb?: () => void,
          ) => Promise<void> | void)(items, () => resolve())
          if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
            ;(maybePromise as Promise<void>).then(() => resolve()).catch(() => resolve())
          }
        } catch {
          resolve()
        }
      })
    }
    for (const [k, v] of Object.entries(items)) {
      try {
        localStorage.setItem(`bewly_safari:${k}`, JSON.stringify(v))
      } catch {
        // ignore
      }
    }
  },
}

export function onStorageChange(callback: (changes: Record<string, { oldValue?: unknown; newValue?: unknown }>) => void): () => void {
  const api = getExtApi()
  if (api?.storage?.onChanged) {
    const handler = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName === 'local') callback(changes)
    }
    api.storage.onChanged.addListener(handler)
    return () => api.storage?.onChanged?.removeListener(handler)
  }
  return () => {}
}

export async function sendRuntimeMessage<T = unknown>(message: unknown): Promise<T | null> {
  const api = getExtApi()
  if (!api?.runtime?.sendMessage) return null
  return new Promise((resolve) => {
    try {
      const maybePromise = (api.runtime!.sendMessage as unknown as (
        msg: unknown,
        cb?: (res: T) => void,
      ) => Promise<T> | void)(message, (res) => resolve(res ?? null))
      if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
        ;(maybePromise as Promise<T>).then((res) => resolve(res ?? null)).catch(() => resolve(null))
      }
    } catch {
      resolve(null)
    }
  })
}
