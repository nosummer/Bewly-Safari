interface IconProps {
  size?: number
  filled?: boolean
}

// Note: Preact without preact/compat emits JSX props verbatim on SVG elements,
// so we MUST use standard SVG kebab-case attributes (`stroke-width`, `stroke-linecap`, `stroke-linejoin`)
// so Safari renders bold strokes instead of falling back to 1px!
const baseProps = (size: number, strokeWidth = 2.35) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': strokeWidth,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
})

// Bilibili 官方小电视标准矢量图标
export function IconBilibiliLogo({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z" />
    </svg>
  )
}

export function IconHome({ size = 21, filled = false }: IconProps) {
  if (filled) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.2 2.6a1.2 1.2 0 0 1 1.6 0l8.6 7.3c.5.4.2 1.1-.4 1.1H19v8.8a1.3 1.3 0 0 1-1.3 1.3h-4v-5.5a.7.7 0 0 0-.7-.7h-2a.7.7 0 0 0-.7.7V21h-4A1.3 1.3 0 0 1 5 19.8V11H3c-.6 0-.9-.7-.4-1.1l8.6-7.3Z" />
      </svg>
    )
  }
  return (
    <svg {...baseProps(size, 2.35)}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-6h3v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

export function IconSearch({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.4)}>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  )
}

export function IconTv({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <rect x="3" y="7" width="18" height="12.5" rx="3.2" />
      <path d="M8.5 3.6 12 7l3.5-3.4" />
    </svg>
  )
}

// 五角星：收藏
export function IconStar({ size = 21, filled = false }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)} fill={filled ? 'currentColor' : 'none'}>
      <path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z" />
    </svg>
  )
}

// 时钟：历史记录
export function IconClock({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.4 2.2" />
    </svg>
  )
}

// 圆形播放：稍后再看
export function IconWatchLater({ size = 21, filled = false }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <path d="M19.8 15.2A8.5 8.5 0 1 1 18.2 6.2" />
      <polygon
        points="10,8.2 16.4,12 10,15.8"
        fill={filled ? 'currentColor' : 'currentColor'}
        stroke="none"
      />
      <circle cx="19.5" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

// 四叶风车：动态
export function IconMoments({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.3)}>
      <path d="M12 12V4.5a3.2 3.2 0 0 1 4.2 3c0 2.2-1.8 4.5-4.2 4.5Z" />
      <path d="M12 12h7.5a3.2 3.2 0 0 1-3 4.2c-2.2 0-4.5-1.8-4.5-4.2Z" />
      <path d="M12 12v7.5a3.2 3.2 0 0 1-4.2-3c0-2.2 1.8-4.5 4.2-4.5Z" />
      <path d="M12 12H4.5a3.2 3.2 0 0 1 3-4.2c2.2 0 4.5 1.8 4.5 4.2Z" />
    </svg>
  )
}

// 灯泡（带闪电）：创作中心
export function IconLightbulb({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <path d="M9.5 18.5h5" />
      <path d="M10.5 21.2h3" />
      <path d="M8.5 14.8c-1.5-1.2-2.5-3-2.5-5A6 6 0 1 1 18 9.8c0 2-1 3.8-2.5 5-.6.5-1 1.3-1 2.2h-5c0-.9-.4-1.7-1-2.2Z" />
      <path d="M12.4 7.2 10.6 10.4h2.5l-1.5 3" stroke-width="2" />
    </svg>
  )
}

// 上传：投稿
export function IconUpload({ size = 20 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.45)}>
      <path d="M12 15V4.8" />
      <path d="m7.6 9.2 4.4-4.4 4.4 4.4" />
      <path d="M4.5 15.2v2.4A2.4 2.4 0 0 0 6.9 20h10.2a2.4 2.4 0 0 0 2.4-2.4v-2.4" />
    </svg>
  )
}

export function IconBell({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5" />
      <path d="M10 19.2a2 2 0 0 0 4 0" />
    </svg>
  )
}

export function IconSun({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M5.2 18.8l1.6-1.6M17.2 6.8l1.6-1.6" />
    </svg>
  )
}

export function IconMoonStars({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.35)}>
      <path d="M20 14.8A8.2 8.2 0 1 1 9.2 4a6.6 6.6 0 0 0 10.8 10.8Z" />
      <path d="M17.5 4.2v2.8M16.1 5.6h2.8" stroke-width="2.1" />
    </svg>
  )
}

export function IconSettings({ size = 21 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.25)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
    </svg>
  )
}

export function IconSparkles({ size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.2)}>
      <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </svg>
  )
}

export function IconRefresh({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.4)}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

export function IconArrowUp({ size = 19 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.4)}>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  )
}

export function IconGrid({ size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.2)}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.8" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8" />
    </svg>
  )
}

export function IconGridCompact({ size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.1)}>
      <rect x="3" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1" />
    </svg>
  )
}

export function IconList({ size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.3)}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconMoreVertical({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5.5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="18.5" r="1.8" />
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
    <svg {...baseProps(size, 2.4)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

export function IconPalette({ size = 17 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.2)}>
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
    <svg {...baseProps(size, 2.2)}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m21 16-5-5-4.5 4.5-2.5-2.5L3 19" />
    </svg>
  )
}

export function IconLayout({ size = 17 }: IconProps) {
  return (
    <svg {...baseProps(size, 2.2)}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9 4v16" />
    </svg>
  )
}
