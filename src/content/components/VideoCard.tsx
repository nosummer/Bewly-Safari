import { useEffect, useRef, useState } from 'preact/hooks'
import { formatCount, formatDuration, formatRelativeTime, toggleWatchLater } from '../../shared/bilibili-api'
import type { CardLayoutMode, VideoItem } from '../../shared/types'
import { IconMoreVertical, IconPlay, IconWatchLater } from './Icons'

interface VideoCardProps {
  video: VideoItem
  openInNewTab: boolean
  layout?: CardLayoutMode
  onNotify: (msg: string) => void
  onDismiss?: (id: string) => void
}

export function VideoCard({ video, openInNewTab, layout = 'grid', onNotify, onDismiss }: VideoCardProps) {
  const [saved, setSaved] = useState(Boolean(video.isWatchLater))
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const target = openInNewTab ? '_blank' : '_self'

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !e.composedPath().includes(menuRef.current)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menuOpen])

  const handleToggleWatchLater = async (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || !video.aid) {
      if (!video.aid) onNotify('该内容暂不支持稍后再看')
      return
    }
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

  const copyLink = async () => {
    setMenuOpen(false)
    try {
      await navigator.clipboard.writeText(video.url)
      onNotify('已复制视频链接')
    } catch {
      onNotify('复制失败')
    }
  }

  const thumbUrl = video.pic
    ? video.bvid.startsWith('live-')
      ? video.pic
      : `${video.pic}@672w_378h_1c.webp`
    : ''

  return (
    <article class={`bewly-card layout-${layout}`}>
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
        {video.aid > 0 && (
          <button
            type="button"
            class={`bewly-card-wl-btn ${saved ? 'saved' : ''}`}
            title={saved ? '移出稍后再看' : '稍后再看'}
            onClick={handleToggleWatchLater}
          >
            <IconWatchLater size={17} filled={saved} />
          </button>
        )}
      </a>

      <div class="bewly-card-body">
        <div class="bewly-card-title-row">
          <a class="bewly-card-title" href={video.url} target={target} rel="noopener noreferrer" title={video.title}>
            {video.title}
          </a>

          <div class="bewly-card-menu-wrap" ref={menuRef}>
            <button
              type="button"
              class="bewly-card-more-btn"
              aria-label="更多操作"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setMenuOpen((v) => !v)
              }}
            >
              <IconMoreVertical size={15} />
            </button>

            {menuOpen && (
              <div class="bewly-card-menu liquid-glass-strong">
                {video.aid > 0 && (
                  <button
                    type="button"
                    class="bewly-suggest-item"
                    onClick={(e) => {
                      setMenuOpen(false)
                      handleToggleWatchLater(e)
                    }}
                  >
                    {saved ? '移出稍后再看' : '加入稍后再看'}
                  </button>
                )}
                {video.authorMid > 0 && (
                  <a
                    class="bewly-suggest-item"
                    href={`https://space.bilibili.com/${video.authorMid}`}
                    target={target}
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                  >
                    访问 UP 主空间
                  </a>
                )}
                <button type="button" class="bewly-suggest-item" onClick={copyLink}>
                  复制链接
                </button>
                {onDismiss && (
                  <button
                    type="button"
                    class="bewly-suggest-item"
                    onClick={() => {
                      setMenuOpen(false)
                      onDismiss(video.id)
                      onNotify('已隐藏该内容')
                    }}
                  >
                    不感兴趣
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div class="bewly-card-footer">
          <a
            class="bewly-card-author"
            href={video.authorMid ? `https://space.bilibili.com/${video.authorMid}` : video.url}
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
