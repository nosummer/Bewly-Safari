import { sendRuntimeMessage } from './browser'
import { getCachedWbiKeys, setWbiKeysFromNav, signWbiParams } from './wbi'
import type {
  FavoriteItem,
  HistoryItem,
  HotSearchItem,
  MomentItem,
  MomentsFilterType,
  SearchSuggestion,
  UnreadMessages,
  UserInfo,
  VideoItem,
} from './types'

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
      goto?: string
      business_info?: unknown
      dimension?: { width?: number; height?: number }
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
      isAd: v.goto === 'ad' || Boolean(v.business_info),
      isVertical: Boolean(v.dimension && v.dimension.height && v.dimension.width && v.dimension.height > v.dimension.width),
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

export async function getHistoryList(cursor?: { max: number; viewAt: number }): Promise<{
  items: HistoryItem[]
  nextCursor: { max: number; viewAt: number } | null
  hasMore: boolean
}> {
  const params = new URLSearchParams({ ps: '18', type: 'archive' })
  if (cursor && cursor.max > 0) {
    params.set('max', String(cursor.max))
    params.set('view_at', String(cursor.viewAt))
  }
  const res = await fetchJson<BiliResponse<{
    cursor?: { max: number; view_at: number; ps: number }
    list?: Array<{
      title: string
      cover: string
      author_name: string
      progress: number
      duration: number
      view_at: number
      history?: { bvid?: string; business?: string }
    }>
  }>>(`https://api.bilibili.com/x/web-interface/history/cursor?${params.toString()}`)

  const list = res.data?.list ?? []
  const items = list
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

  const nextMax = res.data?.cursor?.max ?? 0
  const nextViewAt = res.data?.cursor?.view_at ?? 0
  return {
    items,
    nextCursor: nextMax > 0 ? { max: nextMax, viewAt: nextViewAt } : null,
    hasMore: list.length > 0 && nextMax > 0,
  }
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

export async function getMomentsPopoverItems(
  tab: 'video' | 'live' | 'article',
  filters: MomentsFilterType[],
  offset = '',
): Promise<{ items: MomentItem[]; nextOffset: string; hasMore: boolean }> {
  if (tab === 'live') {
    try {
      const res = await fetchJson<BiliResponse<{
        live_users?: {
          items?: Array<{
            mid: number
            uname: string
            face: string
            title: string
            room_id: number
            jump_url?: string
          }>
        }
      }>>('https://api.bilibili.com/x/polymer/web-dynamic/v1/portal')
      const items: MomentItem[] = (res.data?.live_users?.items ?? []).map((u) => ({
        id: `live-${u.room_id}`,
        type: 'live',
        author: u.uname,
        authorFace: normalizeUrl(u.face),
        title: u.title || `${u.uname} 正在直播`,
        pubTimeText: '直播中',
        url: u.jump_url ? normalizeUrl(u.jump_url) : `https://live.bilibili.com/${u.room_id}`,
      }))
      return { items, nextOffset: '', hasMore: false }
    } catch {
      return { items: [], nextOffset: '', hasMore: false }
    }
  }

  const onlyVideoPost =
    tab === 'video' &&
    filters.length === 1 &&
    filters[0] === 'video-post'

  const queryType = tab === 'article' ? 'article' : onlyVideoPost ? 'video' : 'all'
  const params = new URLSearchParams({ type: queryType, features: 'itemOpusStyle' })
  if (offset) params.set('offset', offset)

  const res = await fetchJson<BiliResponse<{
    has_more?: boolean
    offset?: string
    items?: Array<{
      id_str: string
      type: string
      modules?: {
        module_author?: { name: string; face: string; pub_time?: string; pub_ts?: number }
        module_dynamic?: {
          desc?: { text?: string }
          major?: {
            type?: string
            archive?: { bvid: string; title: string; cover: string; jump_url?: string }
            article?: { id: number; title: string; covers?: string[]; jump_url?: string }
            opus?: { title?: string; summary?: { text?: string }; pics?: Array<{ url: string }>; jump_url?: string }
            draw?: { items?: Array<{ src: string }> }
          }
        }
      }
      orig?: {
        type?: string
        modules?: {
          module_dynamic?: {
            major?: {
              archive?: { bvid: string; title: string; cover: string; jump_url?: string }
            }
          }
        }
      }
    }>
  }>>(`https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all?${params.toString()}`)

  const result: MomentItem[] = []
  for (const item of res.data?.items ?? []) {
    const author = item.modules?.module_author
    const dyn = item.modules?.module_dynamic
    const major = dyn?.major
    const origArchive = item.orig?.modules?.module_dynamic?.major?.archive

    if (tab === 'article') {
      const art = major?.article
      const opus = major?.opus
      const title = art?.title || opus?.title || opus?.summary?.text || dyn?.desc?.text || '专栏文章'
      const cover = art?.covers?.[0] || opus?.pics?.[0]?.url
      const url = art?.jump_url
        ? normalizeUrl(art.jump_url)
        : opus?.jump_url
          ? normalizeUrl(opus.jump_url)
          : `https://t.bilibili.com/${item.id_str}`
      result.push({
        id: item.id_str,
        type: 'article',
        author: author?.name ?? 'UP主',
        authorFace: normalizeUrl(author?.face),
        title,
        cover: normalizeUrl(cover),
        pubTimeText: author?.pub_time || formatRelativeTime(author?.pub_ts),
        url,
      })
      continue
    }

    let kind: 'video-post' | 'dynamic-video' | 'dynamic' = 'dynamic'
    if (item.type === 'DYNAMIC_TYPE_AV') {
      kind = 'video-post'
    } else if (
      (item.type === 'DYNAMIC_TYPE_FORWARD' && item.orig?.type === 'DYNAMIC_TYPE_AV') ||
      Boolean(major?.archive) ||
      Boolean(origArchive)
    ) {
      kind = 'dynamic-video'
    }

    const allowAll = filters.includes('all')
    const allow =
      allowAll ||
      (kind === 'video-post' && filters.includes('video-post')) ||
      (kind === 'dynamic-video' && (filters.includes('dynamic-video') || filters.includes('dynamic'))) ||
      (kind === 'dynamic' && filters.includes('dynamic'))

    if (!allow) continue

    const archive = major?.archive || origArchive
    const title =
      archive?.title ||
      major?.opus?.title ||
      dyn?.desc?.text ||
      major?.opus?.summary?.text ||
      '发布了新动态'
    const cover =
      archive?.cover ||
      major?.opus?.pics?.[0]?.url ||
      major?.draw?.items?.[0]?.src
    const url = archive?.bvid
      ? `https://www.bilibili.com/video/${archive.bvid}`
      : `https://t.bilibili.com/${item.id_str}`

    result.push({
      id: item.id_str,
      type: kind,
      author: author?.name ?? 'UP主',
      authorFace: normalizeUrl(author?.face),
      title,
      cover: normalizeUrl(cover),
      pubTimeText: author?.pub_time || formatRelativeTime(author?.pub_ts),
      url,
    })
  }

  return {
    items: result,
    nextOffset: res.data?.offset ?? '',
    hasMore: Boolean(res.data?.has_more),
  }
}

export async function getFavoritesList(
  mid: number,
  pn = 1,
  mediaId?: number,
): Promise<{ items: FavoriteItem[]; mediaId: number; hasMore: boolean }> {
  if (!mid) return { items: [], mediaId: 0, hasMore: false }
  try {
    let targetMediaId = mediaId ?? 0
    if (!targetMediaId) {
      const folders = await fetchJson<BiliResponse<{
        list?: Array<{ id: number; title: string }>
      }>>(`https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=${mid}`)
      targetMediaId = folders.data?.list?.[0]?.id ?? 0
    }
    if (!targetMediaId) return { items: [], mediaId: 0, hasMore: false }

    const res = await fetchJson<BiliResponse<{
      has_more?: boolean
      medias?: Array<{
        id: number
        bvid: string
        title: string
        cover: string
        upper?: { name: string }
      }>
    }>>(`https://api.bilibili.com/x/v3/fav/resource/list?media_id=${targetMediaId}&pn=${pn}&ps=15&platform=web`)

    const items = (res.data?.medias ?? [])
      .filter((m) => m.bvid)
      .map((m) => ({
        id: m.id,
        bvid: m.bvid,
        title: m.title,
        cover: normalizeUrl(m.cover),
        author: m.upper?.name ?? 'UP主',
        url: `https://www.bilibili.com/video/${m.bvid}`,
      }))

    return {
      items,
      mediaId: targetMediaId,
      hasMore: Boolean(res.data?.has_more),
    }
  } catch {
    return { items: [], mediaId: 0, hasMore: false }
  }
}

export async function getUnreadMessages(): Promise<UnreadMessages> {
  try {
    const res = await fetchJson<BiliResponse<{
      at?: number
      like?: number
      reply?: number
      sys_msg?: number
    }>>('https://api.bilibili.com/x/msgfeed/unread')
    const reply = res.data?.reply ?? 0
    const at = res.data?.at ?? 0
    const like = res.data?.like ?? 0
    const sysMsg = res.data?.sys_msg ?? 0
    return { reply, at, like, sysMsg, total: reply + at + like + sysMsg }
  } catch {
    return { reply: 0, at: 0, like: 0, sysMsg: 0, total: 0 }
  }
}

export async function getBangumiVideos(): Promise<VideoItem[]> {
  try {
    const res = await fetchJson<{
      code: number
      result?: {
        list?: Array<{
          season_id: number
          title: string
          cover: string
          new_ep?: { index_show?: string; cover?: string }
          stat?: { view?: number; danmaku?: number }
          url?: string
          badge?: string
        }>
      }
    }>('https://api.bilibili.com/pgc/web/rank/list?day=3&season_type=1')

    return (res.result?.list ?? []).slice(0, 30).map((b, idx) => ({
      id: `bgm-${b.season_id}`,
      aid: 0,
      bvid: `ss${b.season_id}`,
      title: b.title,
      pic: normalizeUrl(b.new_ep?.cover || b.cover),
      duration: 0,
      author: b.new_ep?.index_show || '热门番剧',
      authorMid: 0,
      authorFace: '',
      views: b.stat?.view ?? 0,
      danmaku: b.stat?.danmaku ?? 0,
      rcmdReason: b.badge || `Top ${idx + 1}`,
      url: b.url ? normalizeUrl(b.url) : `https://www.bilibili.com/bangumi/play/ss${b.season_id}`,
    }))
  } catch {
    return []
  }
}

export async function getLiveVideos(page = 1): Promise<VideoItem[]> {
  const results: VideoItem[] = []
  const seen = new Set<string>()

  const pushRoom = (room: {
    roomid: number
    uid?: number
    title: string
    uname: string
    face?: string
    cover?: string
    online?: number
    areaName?: string
  }) => {
    const key = `live-${room.roomid}`
    if (!room.roomid || seen.has(key)) return
    seen.add(key)
    results.push({
      id: `live-room-${room.roomid}`,
      aid: 0,
      bvid: key,
      title: room.title || `${room.uname} 正在直播`,
      pic: normalizeUrl(room.cover),
      duration: 0,
      author: room.uname || '主播',
      authorMid: room.uid ?? 0,
      authorFace: normalizeUrl(room.face),
      views: room.online ?? 0,
      danmaku: 0,
      rcmdReason: room.areaName || '直播中',
      url: `https://live.bilibili.com/${room.roomid}`,
    })
  }

  // Page 1: Followed live streamers + Live Index (all categories, ~60+ rooms) + MoreRecList
  if (page === 1) {
    const [followingRes, indexRes, recRes] = await Promise.allSettled([
      fetchJson<BiliResponse<{
        list?: Array<{
          roomid: number
          uid: number
          title: string
          uname: string
          face: string
          room_cover?: string
          live_status?: number
          area_name_v2?: string
          text_small?: string
        }>
      }>>('https://api.live.bilibili.com/xlive/web-ucenter/user/following?page=1&page_size=29'),
      fetchJson<BiliResponse<{
        room_list?: Array<{
          module_info?: { title?: string }
          list?: Array<{
            roomid: number
            uid: number
            title: string
            uname: string
            face: string
            cover?: string
            system_cover?: string
            online: number
            area_v2_name?: string
          }>
        }>
      }>>('https://api.live.bilibili.com/xlive/web-interface/v1/index/getList?platform=web'),
      fetchJson<BiliResponse<{
        recommend_room_list?: Array<{
          roomid: number
          uid: number
          title: string
          uname: string
          face: string
          cover?: string
          keyframe?: string
          online: number
          area_v2_name?: string
        }>
      }>>('https://api.live.bilibili.com/xlive/web-interface/v1/webMain/getMoreRecList?platform=web'),
    ])

    // 1. Followed streamers who are currently live
    if (followingRes.status === 'fulfilled') {
      for (const r of followingRes.value.data?.list ?? []) {
        if (r.live_status !== 1) continue
        pushRoom({
          roomid: r.roomid,
          uid: r.uid,
          title: r.title,
          uname: r.uname,
          face: r.face,
          cover: r.room_cover || r.face,
          online: parseInt(r.text_small ?? '0', 10) || 0,
          areaName: r.area_name_v2 ? `关注 · ${r.area_name_v2}` : '正在关注',
        })
      }
    }

    // 2. Recommended live rooms
    if (recRes.status === 'fulfilled') {
      for (const r of recRes.value.data?.recommend_room_list ?? []) {
        pushRoom({
          roomid: r.roomid,
          uid: r.uid,
          title: r.title,
          uname: r.uname,
          face: r.face,
          cover: r.cover || r.keyframe,
          online: r.online,
          areaName: r.area_v2_name,
        })
      }
    }

    // 3. All major category modules from live homepage index
    if (indexRes.status === 'fulfilled') {
      for (const mod of indexRes.value.data?.room_list ?? []) {
        for (const r of mod.list ?? []) {
          pushRoom({
            roomid: r.roomid,
            uid: r.uid,
            title: r.title,
            uname: r.uname,
            face: r.face,
            cover: r.cover || r.system_cover,
            online: r.online,
            areaName: r.area_v2_name || mod.module_info?.title,
          })
        }
      }
    }
  }

  // WBI-signed getListByArea for pagination (page 1 supplement & pages 2+)
  try {
    const keys = await ensureWbiKeys()
    const baseParams: Record<string, string | number> = {
      platform: 'web',
      parent_area_id: 0,
      area_id: 0,
      sort_type: 'online',
      page,
    }
    const qs = keys
      ? signWbiParams(baseParams, keys.imgKey, keys.subKey)
      : new URLSearchParams(Object.entries(baseParams).map(([k, v]) => [k, String(v)])).toString()

    const areaRes = await fetchJson<BiliResponse<{
      list?: Array<{
        roomid: number
        uid: number
        title: string
        uname: string
        face: string
        cover?: string
        user_cover?: string
        system_cover?: string
        online: number
        area_name?: string
      }>
    }>>(`https://api.live.bilibili.com/xlive/web-interface/v1/second/getListByArea?${qs}`)

    for (const r of areaRes.data?.list ?? []) {
      pushRoom({
        roomid: r.roomid,
        uid: r.uid,
        title: r.title,
        uname: r.uname,
        face: r.face,
        cover: r.cover || r.user_cover || r.system_cover,
        online: r.online,
        areaName: r.area_name,
      })
    }
  } catch {
    // ignore if area endpoint fails
  }

  return results
}

const previewUrlCache = new Map<string, string | null>()

export async function getVideoPreviewUrl(bvid: string): Promise<string | null> {
  if (!bvid || !bvid.startsWith('BV')) return null
  if (previewUrlCache.has(bvid)) return previewUrlCache.get(bvid) ?? null

  try {
    const viewRes = await fetchJson<BiliResponse<{ cid?: number }>>(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
    )
    const cid = viewRes.data?.cid
    if (!cid) {
      previewUrlCache.set(bvid, null)
      return null
    }

    const playRes = await fetchJson<BiliResponse<{ durl?: Array<{ url?: string }> }>>(
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(bvid)}&cid=${cid}&qn=16&fnval=1&platform=html5&high_quality=0`,
    )
    const url = normalizeUrl(playRes.data?.durl?.[0]?.url) || null
    previewUrlCache.set(bvid, url)
    return url
  } catch {
    previewUrlCache.set(bvid, null)
    return null
  }
}

export async function dislikeVideo(aid: number): Promise<boolean> {
  const csrf = getCsrfToken()
  if (!csrf || !aid) return false
  try {
    const body = new URLSearchParams({
      id: String(aid),
      goto: 'av',
      reason_id: '1',
      csrf,
    }).toString()
    const res = await fetchJson<BiliResponse>('https://api.bilibili.com/x/feed/dislike', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    return res.code === 0
  } catch {
    return false
  }
}

export async function searchVideos(
  keyword: string,
  page = 1,
  order: 'totalrank' | 'click' | 'pubdate' | 'dm' = 'totalrank',
): Promise<{ items: VideoItem[]; hasMore: boolean }> {
  const clean = keyword.trim()
  if (!clean) return { items: [], hasMore: false }
  const keys = await ensureWbiKeys()
  let url = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(clean)}&page=${page}&order=${order}`
  if (keys) {
    const qs = signWbiParams(
      { search_type: 'video', keyword: clean, page, order },
      keys.imgKey,
      keys.subKey,
    )
    url = `https://api.bilibili.com/x/web-interface/wbi/search/type?${qs}`
  }

  const res = await fetchJson<BiliResponse<{
    numPages?: number
    result?: Array<{
      aid: number
      bvid: string
      title: string
      pic: string
      duration: string
      author: string
      mid: number
      upic?: string
      play: number
      video_review: number
      pubdate?: number
    }>
  }>>(url)

  const parseDur = (txt?: string): number => {
    if (!txt) return 0
    const parts = txt.split(':').map(Number)
    if (parts.length === 2) return (parts[0] || 0) * 60 + (parts[1] || 0)
    if (parts.length === 3) return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0)
    return 0
  }

  const items: VideoItem[] = (res.data?.result ?? [])
    .filter((v) => v.bvid)
    .map((v) => ({
      id: `search-${v.bvid}-${page}`,
      aid: v.aid,
      bvid: v.bvid,
      title: v.title.replace(/<[^>]+>/g, ''),
      pic: normalizeUrl(v.pic),
      duration: parseDur(v.duration),
      author: v.author || 'UP主',
      authorMid: v.mid ?? 0,
      authorFace: normalizeUrl(v.upic),
      views: v.play ?? 0,
      danmaku: v.video_review ?? 0,
      pubdate: v.pubdate,
      url: `https://www.bilibili.com/video/${v.bvid}`,
    }))

  return {
    items,
    hasMore: page < (res.data?.numPages ?? 1) && items.length > 0,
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
