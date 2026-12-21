import { sendRuntimeMessage } from './browser'
import { getCachedWbiKeys, setWbiKeysFromNav, signWbiParams } from './wbi'
import type { HistoryItem, HotSearchItem, SearchSuggestion, UserInfo, VideoItem } from './types'

interface BiliResponse<T = unknown> {
  code: number
  message?: string
  data?: T
}

function normalizeUrl(url?: string): string {
  if (!url) return ''
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('http://')) return url.replace('http://', 'https://')
  return url
}

function getCsrfToken(): string {
  try {
    const match = document.cookie.match(/(?:^|;\s*)bili_jct=([^;]+)/)
    return match ? decodeURIComponent(match[1]) : ''
  } catch {
    return ''
  }
}

async function fetchJson<T = unknown>(
  url: string,
  options: { method?: 'GET' | 'POST'; body?: string; headers?: Record<string, string> } = {},
): Promise<T> {
  try {
    const res = await fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.headers,
      body: options.body,
    })
    if (res.ok) {
      return (await res.json()) as T
    }
  } catch {
    // Fallback to background worker proxy (handles Safari cross-subdomain CORS)
  }

  const proxied = await sendRuntimeMessage<{ ok: boolean; data?: T }>({
    type: 'API_FETCH',
    url,
    method: options.method ?? 'GET',
    body: options.body,
    headers: options.headers,
  })
  if (proxied?.ok && proxied.data !== undefined) {
    return proxied.data
  }
  throw new Error(`Failed to fetch ${url}`)
}

async function ensureWbiKeys(): Promise<{ imgKey: string; subKey: string } | null> {
  const cached = getCachedWbiKeys()
  if (cached) return cached
  try {
    const res = await fetchJson<BiliResponse<{ wbi_img?: { img_url?: string; sub_url?: string } }>>(
      'https://api.bilibili.com/x/web-interface/nav',
    )
    setWbiKeysFromNav(res.data?.wbi_img?.img_url, res.data?.wbi_img?.sub_url)
    return getCachedWbiKeys()
  } catch {
    return null
  }
}

export async function getUserInfo(): Promise<UserInfo> {
  try {
    const res = await fetchJson<BiliResponse<{
      isLogin: boolean
      mid: number
      uname: string
      face: string
      money: number
      level_info?: { current_level: number }
      vipStatus?: number
      wbi_img?: { img_url?: string; sub_url?: string }
    }>>('https://api.bilibili.com/x/web-interface/nav')

    setWbiKeysFromNav(res.data?.wbi_img?.img_url, res.data?.wbi_img?.sub_url)

    if (!res.data?.isLogin) {
      return { isLogin: false, mid: 0, uname: '', face: '', level: 0, coins: 0, vipStatus: 0 }
    }

    return {
      isLogin: true,
      mid: res.data.mid,
      uname: res.data.uname,
      face: normalizeUrl(res.data.face),
      level: res.data.level_info?.current_level ?? 0,
      coins: res.data.money ?? 0,
      vipStatus: res.data.vipStatus ?? 0,
    }
  } catch {
    return { isLogin: false, mid: 0, uname: '', face: '', level: 0, coins: 0, vipStatus: 0 }
  }
}

export async function getRecommendVideos(freshIdx = 1, ps = 16): Promise<VideoItem[]> {
  const keys = await ensureWbiKeys()
  let url = `https://api.bilibili.com/x/web-interface/index/top/rcmd?fresh_type=3&ps=${ps}&fresh_idx=${freshIdx}`

  if (keys) {
    const qs = signWbiParams(
      {
        fresh_type: 4,
        ps,
        fresh_idx: freshIdx,
        fresh_idx_1h: freshIdx,
        brush: freshIdx,
        web_location: 1430650,
      },
      keys.imgKey,
      keys.subKey,
    )
    url = `https://api.bilibili.com/x/web-interface/wbi/index/top/feed/rcmd?${qs}`
  }

  const res = await fetchJson<BiliResponse<{
    item?: Array<{
      id: number
      bvid: string
      title: string
      pic: string
      duration: number
      pubdate?: number
      uri?: string
      owner?: { mid: number; name: string; face: string }
      stat?: { view: number; danmaku: number }
      rcmd_reason?: { content?: string }
    }>
  }>>(url)

  const items = res.data?.item ?? []
  return items
    .filter((v) => v.bvid && v.title)
    .map((v) => ({
      id: `${v.bvid}-${v.id}`,
      aid: v.id,
      bvid: v.bvid,
      title: v.title,
      pic: normalizeUrl(v.pic),
      duration: v.duration ?? 0,
      author: v.owner?.name ?? 'UP主',
      authorMid: v.owner?.mid ?? 0,
      authorFace: normalizeUrl(v.owner?.face),
      views: v.stat?.view ?? 0,
      danmaku: v.stat?.danmaku ?? 0,
      pubdate: v.pubdate,
      rcmdReason: v.rcmd_reason?.content || undefined,
      url: `https://www.bilibili.com/video/${v.bvid}`,
    }))
}

export async function getPopularVideos(pn = 1, ps = 20): Promise<VideoItem[]> {
  const res = await fetchJson<BiliResponse<{
    list?: Array<{
      aid: number
      bvid: string
      title: string
      pic: string
      duration: number
      pubdate?: number
      owner?: { mid: number; name: string; face: string }
      stat?: { view: number; danmaku: number }
      rcmd_reason?: { content?: string }
    }>
  }>>(`https://api.bilibili.com/x/web-interface/popular?pn=${pn}&ps=${ps}`)

  return (res.data?.list ?? []).map((v) => ({
    id: `pop-${v.bvid}`,
    aid: v.aid,
    bvid: v.bvid,
    title: v.title,
    pic: normalizeUrl(v.pic),
    duration: v.duration ?? 0,
    author: v.owner?.name ?? 'UP主',
    authorMid: v.owner?.mid ?? 0,
    authorFace: normalizeUrl(v.owner?.face),
    views: v.stat?.view ?? 0,
    danmaku: v.stat?.danmaku ?? 0,
    pubdate: v.pubdate,
    rcmdReason: v.rcmd_reason?.content || undefined,
    url: `https://www.bilibili.com/video/${v.bvid}`,
  }))
}

export async function getRankingVideos(rid = 0): Promise<VideoItem[]> {
  const res = await fetchJson<BiliResponse<{
    list?: Array<{
      aid: number
      bvid: string
      title: string
      pic: string
      duration: number
      pubdate?: number
      owner?: { mid: number; name: string; face: string }
      stat?: { view: number; danmaku: number }
    }>
  }>>(`https://api.bilibili.com/x/web-interface/ranking/v2?rid=${rid}&type=all`)

  return (res.data?.list ?? []).slice(0, 32).map((v, idx) => ({
    id: `rank-${v.bvid}`,
    aid: v.aid,
    bvid: v.bvid,
    title: v.title,
    pic: normalizeUrl(v.pic),
    duration: v.duration ?? 0,
    author: v.owner?.name ?? 'UP主',
    authorMid: v.owner?.mid ?? 0,
    authorFace: normalizeUrl(v.owner?.face),
    views: v.stat?.view ?? 0,
    danmaku: v.stat?.danmaku ?? 0,
    pubdate: v.pubdate,
    rcmdReason: `No.${idx + 1}`,
    url: `https://www.bilibili.com/video/${v.bvid}`,
  }))
}

export async function getFollowingVideos(offset = ''): Promise<{ items: VideoItem[]; nextOffset: string; hasMore: boolean }> {
  const params = new URLSearchParams({ type: 'video', features: 'itemOpusStyle' })
  if (offset) params.set('offset', offset)

  const res = await fetchJson<BiliResponse<{
    has_more?: boolean
    offset?: string
    items?: Array<{
      id_str: string
      modules?: {
        module_author?: { mid: number; name: string; face: string; pub_ts?: number }
        module_dynamic?: {
          major?: {
            archive?: {
              aid: string
              bvid: string
              title: string
              cover: string
              duration_text?: string
              stat?: { play?: string; danmaku?: string }
            }
          }
        }
      }
    }>
  }>>(`https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all?${params.toString()}`)

  const parseDuration = (txt?: string): number => {
    if (!txt) return 0
    const parts = txt.split(':').map(Number)
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) return parts[0] * 60 + parts[1]
    return 0
  }

  const parseCount = (txt?: string): number => {
    if (!txt) return 0
    if (txt.includes('万')) return Math.round(parseFloat(txt) * 10000)
    return parseInt(txt, 10) || 0
  }

  const items: VideoItem[] = []
  for (const entry of res.data?.items ?? []) {
    const archive = entry.modules?.module_dynamic?.major?.archive
    const author = entry.modules?.module_author
    if (!archive?.bvid) continue
    items.push({
      id: `dyn-${entry.id_str}`,
      aid: Number(archive.aid) || 0,
      bvid: archive.bvid,
      title: archive.title,
      pic: normalizeUrl(archive.cover),
      duration: parseDuration(archive.duration_text),
      author: author?.name ?? 'UP主',
      authorMid: author?.mid ?? 0,
      authorFace: normalizeUrl(author?.face),
      views: parseCount(archive.stat?.play),
      danmaku: parseCount(archive.stat?.danmaku),
      pubdate: author?.pub_ts,
      url: `https://www.bilibili.com/video/${archive.bvid}`,
    })
  }

  return {
    items,
    nextOffset: res.data?.offset ?? '',
    hasMore: Boolean(res.data?.has_more),
  }
}

export async function getWatchLaterList(): Promise<VideoItem[]> {
  const res = await fetchJson<BiliResponse<{
    list?: Array<{
      aid: number
      bvid: string
      title: string
      pic: string
      duration: number
      pubdate?: number
      owner?: { mid: number; name: string; face: string }
      stat?: { view: number; danmaku: number }
    }>
  }>>('https://api.bilibili.com/x/v2/history/toview/web')

  return (res.data?.list ?? []).map((v) => ({
    id: `wl-${v.bvid}`,
    aid: v.aid,
    bvid: v.bvid,
    title: v.title,
    pic: normalizeUrl(v.pic),
    duration: v.duration ?? 0,
    author: v.owner?.name ?? 'UP主',
    authorMid: v.owner?.mid ?? 0,
    authorFace: normalizeUrl(v.owner?.face),
    views: v.stat?.view ?? 0,
    danmaku: v.stat?.danmaku ?? 0,
    pubdate: v.pubdate,
    url: `https://www.bilibili.com/list/watchlater?bvid=${v.bvid}`,
    isWatchLater: true,
  }))
}

export async function toggleWatchLater(aid: number, add: boolean): Promise<boolean> {
  const csrf = getCsrfToken()
  if (!csrf || !aid) return false
  const endpoint = add
    ? 'https://api.bilibili.com/x/v2/history/toview/add'
    : 'https://api.bilibili.com/x/v2/history/toview/del'
  const body = new URLSearchParams({ aid: String(aid), csrf }).toString()
  const res = await fetchJson<BiliResponse>(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  return res.code === 0
}

export async function getHistoryList(): Promise<HistoryItem[]> {
  const res = await fetchJson<BiliResponse<{
    list?: Array<{
      title: string
      cover: string
      author_name: string
      progress: number
      duration: number
      view_at: number
      history?: { bvid?: string; business?: string }
    }>
  }>>('https://api.bilibili.com/x/web-interface/history/cursor?ps=15&type=archive')

  return (res.data?.list ?? [])
    .filter((item) => item.history?.bvid)
    .map((item) => ({
      title: item.title,
      cover: normalizeUrl(item.cover),
      bvid: item.history!.bvid!,
      author: item.author_name,
      progress: item.progress ?? 0,
      duration: item.duration ?? 0,
      viewAt: item.view_at ?? 0,
      url: `https://www.bilibili.com/video/${item.history!.bvid!}`,
    }))
}

export async function getSearchSuggestions(term: string): Promise<SearchSuggestion[]> {
  if (!term.trim()) return []
  try {
    const res = await fetchJson<{
      result?: { tag?: Array<{ value: string; name: string }> }
    }>(`https://s.search.bilibili.com/main/suggest?term=${encodeURIComponent(term)}&main_ver=v1`)
    return (res.result?.tag ?? []).slice(0, 8).map((item) => ({
      value: item.value,
      name: item.name.replace(/<[^>]+>/g, ''),
    }))
  } catch {
    return []
  }
}

export async function getHotSearches(): Promise<HotSearchItem[]> {
  try {
    const res = await fetchJson<BiliResponse<{
      trending?: { list?: Array<{ keyword: string; show_name: string; icon?: string }> }
    }>>('https://api.bilibili.com/x/web-interface/wbi/search/square?limit=10')
    return (res.data?.trending?.list ?? []).slice(0, 10).map((item) => ({
      keyword: item.keyword,
      showName: item.show_name,
      icon: normalizeUrl(item.icon),
    }))
  } catch {
    return []
  }
}

export function formatCount(num: number): string {
  if (!num || num < 0) return '0'
  if (num >= 100_000_000) return `${(num / 100_000_000).toFixed(1)}亿`
  if (num >= 10_000) return `${(num / 10_000).toFixed(1)}万`
  return String(num)
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '00:00'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return ''
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - timestamp)
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}天前`
  const date = new Date(timestamp * 1000)
  return `${date.getMonth() + 1}-${date.getDate()}`
}
