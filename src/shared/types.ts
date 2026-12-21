export type ThemeMode = 'auto' | 'light' | 'dark'
export type DockPosition = 'left' | 'right' | 'bottom'
export type HomeTabId = 'for-you' | 'following' | 'bangumi' | 'trending' | 'ranking' | 'live' | 'watch-later'
export type CardLayoutMode = 'grid' | 'compact' | 'list'
export type WallpaperMode = 'preset' | 'custom' | 'none'
export type MomentsFilterType = 'all' | 'dynamic' | 'dynamic-video' | 'video-post'

export interface BewlySettings {
  enabled: boolean
  language: 'zh-CN' | 'en'
  theme: ThemeMode
  accentColor: string
  frostedGlass: boolean
  openInNewTab: boolean
  gridColumns: number // 0 = auto responsive, or 4..6
  cardLayout: CardLayoutMode
  tabCardLayouts: Partial<Record<HomeTabId, CardLayoutMode>>

  // TopBar
  showTopBar: boolean
  autoHideTopBar: boolean
  topBarSearchAlwaysVisible: boolean
  momentsPopoverFilters: MomentsFilterType[]

  // Dock
  showDock: boolean
  dockPosition: DockPosition
  autoHideDock: boolean

  // Home
  useBewlyHome: boolean
  defaultHomeTab: HomeTabId
  visibleHomeTabs: HomeTabId[]
  showSearchOnHome: boolean
  showGreeting: boolean

  // Wallpaper
  wallpaperMode: WallpaperMode
  wallpaperPresetId: string
  wallpaperCustomUrl: string
  wallpaperBlur: number // 0..24 px
  wallpaperMaskOpacity: number // 0..80 %
}

export interface UserInfo {
  isLogin: boolean
  mid: number
  uname: string
  face: string
  level: number
  coins: number
  vipStatus: number
  following?: number
  follower?: number
  dynamicCount?: number
}

export interface VideoItem {
  id: string
  aid: number
  bvid: string
  title: string
  pic: string
  duration: number
  author: string
  authorMid: number
  authorFace: string
  views: number
  danmaku: number
  pubdate?: number
  rcmdReason?: string
  url: string
  isWatchLater?: boolean
}

export interface HistoryItem {
  title: string
  cover: string
  bvid: string
  author: string
  progress: number
  duration: number
  viewAt: number
  url: string
}

export interface MomentItem {
  id: string
  type: 'video-post' | 'dynamic-video' | 'dynamic' | 'article' | 'live'
  author: string
  authorFace: string
  title: string
  cover?: string
  pubTimeText: string
  url: string
}

export interface FavoriteItem {
  id: number
  bvid: string
  title: string
  cover: string
  author: string
  url: string
}

export interface UnreadMessages {
  reply: number
  at: number
  like: number
  sysMsg: number
  total: number
}

export interface SearchSuggestion {
  value: string
  name: string
}

export interface HotSearchItem {
  keyword: string
  showName: string
  icon?: string
}

export interface BackgroundRequest {
  type: 'API_FETCH' | 'GET_SETTINGS' | 'SET_SETTINGS' | 'OPEN_SETTINGS'
  url?: string
  method?: 'GET' | 'POST'
  body?: string
  headers?: Record<string, string>
  settings?: Partial<BewlySettings>
}
