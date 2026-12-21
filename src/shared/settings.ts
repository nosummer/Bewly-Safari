import { onStorageChange, storageLocal } from './browser'
import type { BewlySettings } from './types'

export const SETTINGS_STORAGE_KEY = 'bewly_safari_settings_v1'
export const SEARCH_HISTORY_KEY = 'bewly_safari_search_history_v1'

export interface WallpaperPreset {
  id: string
  name: string
  nameEn: string
  light: string
  dark: string
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'vision-aurora',
    name: '极光玻璃',
    nameEn: 'Vision Aurora',
    light: 'radial-gradient(120% 80% at 15% 10%, rgba(0, 174, 236, 0.22), transparent 55%), radial-gradient(90% 70% at 85% 20%, rgba(110, 198, 255, 0.20), transparent 55%), linear-gradient(180deg, #eef6fb 0%, #f5f7fa 60%, #f2f4f8 100%)',
    dark: 'radial-gradient(110% 80% at 18% 8%, rgba(0, 174, 236, 0.26), transparent 55%), radial-gradient(85% 75% at 86% 18%, rgba(88, 86, 214, 0.25), transparent 55%), linear-gradient(180deg, #0b111a 0%, #0f141d 60%, #11151d 100%)',
  },
  {
    id: 'sakura-mist',
    name: '樱雾粉黛',
    nameEn: 'Sakura Mist',
    light: 'radial-gradient(110% 75% at 20% 10%, rgba(251, 114, 153, 0.20), transparent 55%), radial-gradient(90% 70% at 80% 15%, rgba(255, 179, 198, 0.22), transparent 55%), linear-gradient(180deg, #fdf3f6 0%, #f8f6f9 65%, #f5f5f7 100%)',
    dark: 'radial-gradient(100% 75% at 20% 10%, rgba(251, 114, 153, 0.24), transparent 55%), radial-gradient(85% 70% at 82% 18%, rgba(162, 89, 255, 0.20), transparent 55%), linear-gradient(180deg, #161018 0%, #121218 65%, #111217 100%)',
  },
  {
    id: 'sonoma-dusk',
    name: '索诺玛暮色',
    nameEn: 'Sonoma Dusk',
    light: 'radial-gradient(120% 80% at 25% 5%, rgba(255, 159, 67, 0.18), transparent 55%), radial-gradient(95% 75% at 80% 15%, rgba(0, 161, 214, 0.18), transparent 55%), linear-gradient(180deg, #faf6f0 0%, #f5f6f8 65%, #f3f4f6 100%)',
    dark: 'radial-gradient(120% 80% at 25% 5%, rgba(255, 127, 80, 0.20), transparent 55%), radial-gradient(95% 75% at 80% 15%, rgba(0, 161, 214, 0.22), transparent 55%), linear-gradient(180deg, #141218 0%, #10131a 65%, #0e1116 100%)',
  },
  {
    id: 'midnight-minimal',
    name: '极简纯净',
    nameEn: 'Pure Minimal',
    light: 'linear-gradient(180deg, #f5f7fa 0%, #f2f3f5 100%)',
    dark: 'linear-gradient(180deg, #0d1015 0%, #11141b 100%)',
  },
]

export const ACCENT_PRESETS = [
  { name: 'Bewly 青', value: '#00a1d6' },
  { name: 'B站粉', value: '#fb7299' },
  { name: 'Safari 蓝', value: '#007aff' },
  { name: '薄荷绿', value: '#30b0c7' },
  { name: '星云紫', value: '#7c5cff' },
  { name: '琥珀橙', value: '#ff9500' },
]

export const DEFAULT_SETTINGS: BewlySettings = {
  enabled: true,
  language: 'zh-CN',
  theme: 'auto',
  accentColor: '#00a1d6',
  frostedGlass: true,
  openInNewTab: true,
  gridColumns: 0,
  cardLayout: 'grid',
  tabCardLayouts: {},

  enableVideoPreview: false,
  enableShortcuts: true,
  adaptSubpages: true,

  fontFamily: '',
  removeTitleBold: false,
  customCss: '',

  filterAds: true,
  filterVerticalVideos: false,
  blockedKeywords: [],
  blockedAuthors: [],

  showTopBar: true,
  autoHideTopBar: false,
  topBarSearchAlwaysVisible: true,
  momentsPopoverFilters: ['video-post', 'dynamic-video'],

  showDock: true,
  dockPosition: 'left',
  autoHideDock: false,

  useBewlyHome: true,
  defaultHomeTab: 'for-you',
  visibleHomeTabs: ['for-you', 'following', 'bangumi', 'trending', 'ranking', 'live', 'watch-later'],
  showSearchOnHome: false,
  showGreeting: true,

  wallpaperMode: 'preset',
  wallpaperPresetId: 'vision-aurora',
  wallpaperCustomUrl: '',
  wallpaperBlur: 8,
  wallpaperMaskOpacity: 24,
}

export async function loadSettings(): Promise<BewlySettings> {
  const data = await storageLocal.get(SETTINGS_STORAGE_KEY)
  const stored = data[SETTINGS_STORAGE_KEY]
  if (stored && typeof stored === 'object') {
    return { ...DEFAULT_SETTINGS, ...(stored as Partial<BewlySettings>) }
  }
  return { ...DEFAULT_SETTINGS }
}

export async function saveSettings(next: BewlySettings): Promise<void> {
  await storageLocal.set({ [SETTINGS_STORAGE_KEY]: next })
}

export function subscribeSettings(cb: (next: BewlySettings) => void): () => void {
  return onStorageChange((changes) => {
    const entry = changes[SETTINGS_STORAGE_KEY]
    if (entry?.newValue && typeof entry.newValue === 'object') {
      cb({ ...DEFAULT_SETTINGS, ...(entry.newValue as Partial<BewlySettings>) })
    }
  })
}

export async function loadSearchHistory(): Promise<string[]> {
  const data = await storageLocal.get(SEARCH_HISTORY_KEY)
  const arr = data[SEARCH_HISTORY_KEY]
  return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(0, 12) : []
}

export async function pushSearchHistory(term: string): Promise<string[]> {
  const clean = term.trim()
  if (!clean) return loadSearchHistory()
  const existing = await loadSearchHistory()
  const next = [clean, ...existing.filter((item) => item !== clean)].slice(0, 12)
  await storageLocal.set({ [SEARCH_HISTORY_KEY]: next })
  return next
}

export async function clearSearchHistory(): Promise<void> {
  await storageLocal.set({ [SEARCH_HISTORY_KEY]: [] })
}
