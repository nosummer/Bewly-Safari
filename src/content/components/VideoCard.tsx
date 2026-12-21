import { useState } from 'preact/hooks'
import { formatCount, formatDuration, formatRelativeTime, toggleWatchLater } from '../../shared/bilibili-api'
import type { VideoItem } from '../../shared/types'
import { IconPlay, IconWatchLater } from './Icons'

interface VideoCardProps {
  video: VideoItem
  openInNewTab: boolean
  onNotify: (msg: string) => void
}

export function VideoCard({ video, openInNewTab, onNotify }: VideoCardProps) {
  const [saved, setSaved] = useState(Boolean(video.isWatchLater))
  const [busy, setBusy] = useState(false)

  const target = openInNewTab ? '_blank' : '_self'

  const handleToggleWatchLater = async (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || !video.aid) return
    setBusy(true)
    const next = !saved
    try {
      const ok = await toggleWatchLater(video.aid, next)
      if (ok) {
        setSaved(next)
        onNotify(next ? '已添加到稍后再看' : '已从稍后再看移除')
      } else {
        onNotify('请先登录 Bilibili 账号后再操作')
      }
    } catch {
      onNotify('操作失败，请稍后重试')
    } finally {
      setBusy(false)
    }
  }

  const thumbUrl = video.pic ? `${video.pic}@672w_378h_1c_!web-home-common-cover.webp` : ''

  return (
    <article class="bewly-card">
      <a class="bewly-card-thumb-wrap" href={video.url} target={target} rel="noopener noreferrer">
        {thumbUrl && (
          <img
            class="bewly-card-thumb"
            src={thumbUrl}
            alt={video.title}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}
        {video.duration > 0 && <span class="bewly-card-duration">{formatDuration(video.duration)}</span>}
        <button
          type="button"
          class={`bewly-card-wl-btn ${saved ? 'saved' : ''}`}
          title={saved ? '移出稍后再看' : '稍后再看'}
          onClick={handleToggleWatchLater}
        >
          <IconWatchLater size={16} filled={saved} />
        </button>
      </a>

      <div class="bewly-card-body">
        <a class="bewly-card-title" href={video.url} target={target} rel="noopener noreferrer" title={video.title}>
          {video.title}
        </a>

        <div class="bewly-card-footer">
          <a
            class="bewly-card-author"
            href={video.authorMid ? `https://space.bilibili.com/${video.authorMid}` : '#'}
            target={target}
            rel="noopener noreferrer"
          >
            {video.authorFace && (
              <img src={`${video.authorFace}@48w_48h_1c.webp`} alt={video.author} loading="lazy" referrerPolicy="no-referrer" />
            )}
            <span>{video.author}</span>
          </a>
          {video.rcmdReason && <span class="bewly-badge">{video.rcmdReason}</span>}
        </div>

        <div class="bewly-card-stats">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <IconPlay size={11} />
            {formatCount(video.views)}
          </span>
          {video.pubdate ? <span>· {formatRelativeTime(video.pubdate)}</span> : null}
        </div>
      </div>
    </article>
  )
}
