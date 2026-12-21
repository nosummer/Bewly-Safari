interface IconProps {
  size?: number
  filled?: boolean
}

const baseProps = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.65,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
})

// 官方 Bilibili 小电视图标（图一：天线、圆角屏幕、斜眼、猫嘴、小脚）
export function IconBilibiliLogo({ size = 28 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      {/* 天线 */}
      <path d="M9.6 4.6 12.7 7.8M18.4 4.6 15.3 7.8" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      {/* 电视外框 */}
      <rect x="3.4" y="7.6" width="21.2" height="14.6" rx="4.2" stroke="currentColor" strokeWidth="2.5" />
      {/* 斜眼 */}
      <path d="M8.6 13.6 11.4 12.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M19.4 13.6 16.6 12.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      {/* 猫嘴 ω */}
      <path d="M12.2 16.9c.5.7 1.3.7 1.8 0 .5.7 1.3.7 1.8 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      {/* 底部两只小脚 */}
      <path d="M8.8 22.4v1.4M19.2 22.4v1.4" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function IconHome({ size = 20, filled = false }: IconProps) {
  if (filled) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.2 2.6a1.2 1.2 0 0 1 1.6 0l8.6 7.3c.5.4.2 1.1-.4 1.1H19v8.8a1.3 1.3 0 0 1-1.3 1.3h-4v-5.5a.7.7 0 0 0-.7-.7h-2a.7.7 0 0 0-.7.7V21h-4A1.3 1.3 0 0 1 5 19.8V11H3c-.6 0-.9-.7-.4-1.1l8.6-7.3Z" />
      </svg>
    )
  }
  return (
    <svg {...baseProps(size)}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-6h3v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

export function IconSearch({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m20 20-4-4" />
    </svg>
  )
}

export function IconTv({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <rect x="3" y="7" width="18" height="12.5" rx="3.5" />
      <path d="M8.5 3.8 12 7l3.5-3.2" />
    </svg>
  )
}

// 五角星：收藏
export function IconStar({ size = 19, filled = false }: IconProps) {
  return (
    <svg {...baseProps(size)} fill={filled ? 'currentColor' : 'none'}>
      <path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z" />
    </svg>
  )
}

// 时钟：历史记录
export function IconClock({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.4 2" />
    </svg>
  )
}

// 圆形播放：稍后再看
export function IconWatchLater({ size = 19, filled = false }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M19.8 15.2A8.5 8.5 0 1 1 18.2 6.2" />
      <polygon
        points="10,8.2 16.5,12 10,15.8"
        fill={filled ? 'currentColor' : 'currentColor'}
        stroke="none"
      />
      <circle cx="19.5" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

// 四叶风车：动态
export function IconMoments({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M12 12V4.5a3.2 3.2 0 0 1 4.2 3c0 2.2-1.8 4.5-4.2 4.5Z" />
      <path d="M12 12h7.5a3.2 3.2 0 0 1-3 4.2c-2.2 0-4.5-1.8-4.5-4.2Z" />
      <path d="M12 12v7.5a3.2 3.2 0 0 1-4.2-3c0-2.2 1.8-4.5 4.2-4.5Z" />
      <path d="M12 12H4.5a3.2 3.2 0 0 1 3-4.2c2.2 0 4.5 1.8 4.5 4.2Z" />
    </svg>
  )
}

// 灯泡：创作中心
export function IconLightbulb({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M8.5 14.8c-1.5-1.2-2.5-3-2.5-5A6 6 0 1 1 18 9.8c0 2-1 3.8-2.5 5-.6.5-1 1.3-1 2.2h-5c0-.9-.4-1.7-1-2.2Z" />
    </svg>
  )
}

// 上传：投稿
export function IconUpload({ size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M12 15V5" />
      <path d="m7.8 9.2 4.2-4.2 4.2 4.2" />
      <path d="M4.5 15.5v2.2A2.3 2.3 0 0 0 6.8 20h10.4a2.3 2.3 0 0 0 2.3-2.3v-2.2" />
    </svg>
  )
}

export function IconBell({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  )
}

export function IconSun({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M5.2 18.8l1.6-1.6M17.2 6.8l1.6-1.6" />
    </svg>
  )
}

export function IconMoonStars({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M20 14.8A8.2 8.2 0 1 1 9.2 4a6.6 6.6 0 0 0 10.8 10.8Z" />
      <path d="M17.5 4.5v2.6M16.2 5.8h2.6" strokeWidth={2.2} />
    </svg>
  )
}

export function IconSettings({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
    </svg>
  )
}

export function IconSparkles({ size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </svg>
  )
}

export function IconRefresh({ size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

export function IconPlay({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="6,4 20,12 6,20" />
    </svg>
  )
}

export function IconClose({ size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

export function IconPalette({ size = 17 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="11" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="14.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconImage({ size = 17 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m21 16-5-5-4.5 4.5-2.5-2.5L3 19" />
    </svg>
  )
}

export function IconLayout({ size = 17 }: IconProps) {
  return (
    <svg {...baseProps(size)}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9 4v16" />
    </svg>
  )
}
