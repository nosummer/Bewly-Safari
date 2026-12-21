import { useEffect, useRef, useState } from 'preact/hooks'
import {
  dislikeVideo,
  formatCount,
  formatDuration,
  formatRelativeTime,
  getVideoPreviewUrl,
  toggleWatchLater,
} from '../../shared/bilibili-api'
import { t } from '../../shared/i18n'
import type { CardLayoutMode, LanguageCode, VideoItem } from '../../shared/types'
import { IconMoreVertical, IconPlay, IconWatchLater } from './Icons'

interface VideoCardProps {
  video: VideoItem
  openInNewTab: boolean
  layout?: CardLayoutMode
  enablePreview?: boolean
  language?: LanguageCode
  onNotify: (msg: string) => void
  onDismiss?: (id: string) => void
  onBlockAuthor?: (author: string) => void
}

export function VideoCard({
  video,
  openInNewTab,
  layout = 'grid',
  enablePreview = true,
  language = 'zh-CN',
  onNotify,
  onDismiss,
  onBlockAuthor,
}: VideoCardProps) {
  const [saved, setSaved] = useState(Boolean(video.isWatchLater))
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewVisible, setPreviewVisible] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const hoverTimerRef = useRef<number | null>(null)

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

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    }
  }, [])

  const onThumbEnter = () => {
    if (!enablePreview || !video.bvid.startsWith('BV')) return
    hoverTimerRef.current = window.setTimeout(async () => {
      const url = await getVideoPreviewUrl(video.bvid)
      if (url) {
        setPreviewUrl(url)
        setPreviewVisible(true)
      }
    }, 550)
  }

  const onThumbLeave = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setPreviewVisible(false)
    setPreviewUrl(null)
  }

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

  const handleNotInterested = async () => {
    setMenuOpen(false)
    onDismiss?.(video.id)
    if (video.aid > 0) {
      const synced = await dislikeVideo(video.aid)
      onNotify(synced ? '已反馈不感兴趣，将减少此类推荐' : '已隐藏该内容')
    } else {
      onNotify('已隐藏该内容')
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
      <a
        class="bewly-card-thumb-wrap"
        href={video.url}
        target={target}
        rel="noopener noreferrer"
        onMouseEnter={onThumbEnter}
        onMouseLeave={onThumbLeave}
      >
        {thumbUrl && (
          <img
            class="bewly-card-thumb"
            src={thumbUrl}
            alt={video.title}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}
        {previewVisible && previewUrl && (
          <video
            class="bewly-card-preview-video"
            src={previewUrl}
            muted
            autoPlay
            loop
            playsInline
            preload="metadata"
            onError={() => setPreviewVisible(false)}
          />
        )}
        {video.duration > 0 && <span class="bewly-card-duration">{formatDuration(video.duration)}</span>}
        {video.aid > 0 && (
          <button
            type="button"
            class={`bewly-card-wl-btn ${saved ? 'saved' : ''}`}
            title={saved ? t(language, 'removeWatchLater') : t(language, 'addWatchLater')}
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
                    {saved ? t(language, 'removeWatchLater') : t(language, 'addWatchLater')}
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
                    {t(language, 'visitSpace')}
                  </a>
                )}
                <button type="button" class="bewly-suggest-item" onClick={copyLink}>
                  {t(language, 'copyLink')}
                </button>
                {onDismiss && (
                  <button type="button" class="bewly-suggest-item" onClick={handleNotInterested}>
                    {t(language, 'notInterested')}
                  </button>
                )}
                {onBlockAuthor && video.author && (
                  <button
                    type="button"
                    class="bewly-suggest-item"
                    onClick={() => {
                      setMenuOpen(false)
                      onBlockAuthor(video.author)
                    }}
                  >
                    {t(language, 'blockAuthor')}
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
