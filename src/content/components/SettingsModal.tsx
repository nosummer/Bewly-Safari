import { useEffect, useRef, useState } from 'preact/hooks'
import { LANGUAGE_OPTIONS, t } from '../../shared/i18n'
import { ACCENT_PRESETS, DEFAULT_SETTINGS, WALLPAPER_PRESETS } from '../../shared/settings'
import type {
  BewlySettings,
  DockPosition,
  HomeTabId,
  LanguageCode,
  MomentsFilterType,
  ThemeMode,
  WallpaperMode,
} from '../../shared/types'
import { IconClose, IconImage, IconLayout, IconPalette, IconSettings, IconSparkles } from './Icons'

interface SettingsModalProps {
  settings: BewlySettings
  isDark: boolean
  onUpdate: (patch: Partial<BewlySettings>) => void
  onReset: () => void
  onClose: () => void
}

type SectionId = 'general' | 'appearance' | 'wallpaper' | 'layout' | 'filter' | 'advanced'

const FONT_PRESETS = [
  { label: '系统默认', value: '' },
  { label: '苹方 (PingFang)', value: '"PingFang SC", -apple-system, sans-serif' },
  { label: '思源黑体', value: '"Noto Sans SC", "Source Han Sans SC", sans-serif' },
  { label: '霞鹜文楷', value: '"LXGW WenKai", "Kaiti SC", serif' },
]

const ALL_TABS: Array<{ id: HomeTabId; label: string }> = [
  { id: 'for-you', label: '个性推荐' },
  { id: 'following', label: '正在关注' },
  { id: 'bangumi', label: '订阅剧集' },
  { id: 'trending', label: '热门视频' },
  { id: 'ranking', label: '排行' },
  { id: 'live', label: '直播' },
  { id: 'watch-later', label: '稍后再看' },
]

const MOMENTS_FILTER_OPTIONS: Array<{ id: MomentsFilterType; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'dynamic', label: '动态' },
  { id: 'dynamic-video', label: '动态视频' },
  { id: 'video-post', label: '视频投稿' },
]

function isMomentsFilterDisabled(id: MomentsFilterType, selected: MomentsFilterType[]): boolean {
  if (selected.includes(id)) return false
  if (selected.includes('all')) return id !== 'all'
  if (id === 'all' && selected.length > 0) return true
  if (id === 'dynamic-video' && selected.includes('dynamic')) return true
  if (id === 'dynamic' && selected.includes('dynamic-video')) return true
  return false
}

export function SettingsModal({ settings, isDark, onUpdate, onReset, onClose }: SettingsModalProps) {
  const [section, setSection] = useState<SectionId>('general')
  const [kwInput, setKwInput] = useState('')
  const [authorInput, setAuthorInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lang = settings.language

  // Lock background page scroll while modal is open
  useEffect(() => {
    document.documentElement.classList.add('bewly-safari-modal-open')
    return () => {
      document.documentElement.classList.remove('bewly-safari-modal-open')
    }
  }, [])

  const trapModalWheel = (e: WheelEvent) => {
    const el = e.currentTarget as HTMLElement
    e.stopPropagation()
    if (!el || el.scrollHeight <= el.clientHeight + 1) {
      e.preventDefault()
      return
    }
    const atTop = el.scrollTop <= 0 && e.deltaY < 0
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0
    if (atTop || atBottom) {
      e.preventDefault()
    }
  }

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bewly-safari-settings.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importSettings = async (file?: File) => {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Partial<BewlySettings>
      if (parsed && typeof parsed === 'object') {
        onUpdate(parsed)
      }
    } catch {
      // ignore invalid JSON
    }
  }

  const toggleHomeTab = (id: HomeTabId) => {
    const exists = settings.visibleHomeTabs.includes(id)
    if (exists && settings.visibleHomeTabs.length <= 1) return
    const next = exists
      ? settings.visibleHomeTabs.filter((t) => t !== id)
      : [...settings.visibleHomeTabs, id]
    onUpdate({ visibleHomeTabs: next, defaultHomeTab: next[0] })
  }

  const moveHomeTab = (id: HomeTabId, dir: -1 | 1) => {
    const curr = [...settings.visibleHomeTabs]
    const idx = curr.indexOf(id)
    if (idx < 0) return
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= curr.length) return
    ;[curr[idx], curr[targetIdx]] = [curr[targetIdx], curr[idx]]
    onUpdate({ visibleHomeTabs: curr, defaultHomeTab: curr[0] })
  }

  const orderedTabs = [
    ...settings.visibleHomeTabs
      .map((id) => ALL_TABS.find((t) => t.id === id))
      .filter((t): t is { id: HomeTabId; label: string } => Boolean(t)),
    ...ALL_TABS.filter((t) => !settings.visibleHomeTabs.includes(t.id)),
  ]

  return (
    <div
      class="bewly-modal-scrim"
      role="dialog"
      aria-modal="true"
      aria-label="Bewly Safari 设置"
      onWheel={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div class="bewly-modal glass-strong">
        <aside class="bewly-modal-sidebar" onWheel={trapModalWheel}>
          <div class="bewly-modal-title">
            <IconSparkles size={18} />
            <span>{t(lang, 'settingsTitle')}</span>
          </div>

          <button type="button" class={`bewly-nav-btn ${section === 'general' ? 'active' : ''}`} onClick={() => setSection('general')}>
            <IconSettings size={16} />
            <span>{t(lang, 'sec_general')}</span>
          </button>
          <button type="button" class={`bewly-nav-btn ${section === 'appearance' ? 'active' : ''}`} onClick={() => setSection('appearance')}>
            <IconPalette size={16} />
            <span>{t(lang, 'sec_appearance')}</span>
          </button>
          <button type="button" class={`bewly-nav-btn ${section === 'wallpaper' ? 'active' : ''}`} onClick={() => setSection('wallpaper')}>
            <IconImage size={16} />
            <span>{t(lang, 'sec_wallpaper')}</span>
          </button>
          <button type="button" class={`bewly-nav-btn ${section === 'layout' ? 'active' : ''}`} onClick={() => setSection('layout')}>
            <IconLayout size={16} />
            <span>{t(lang, 'sec_layout')}</span>
          </button>
          <button type="button" class={`bewly-nav-btn ${section === 'filter' ? 'active' : ''}`} onClick={() => setSection('filter')}>
            <IconClose size={16} />
            <span>{t(lang, 'sec_filter')}</span>
          </button>
          <button type="button" class={`bewly-nav-btn ${section === 'advanced' ? 'active' : ''}`} onClick={() => setSection('advanced')}>
            <IconSparkles size={16} />
            <span>{t(lang, 'sec_advanced')}</span>
          </button>
        </aside>

        <div class="bewly-modal-right">
          <div class="bewly-modal-head">
            <h2>
              {section === 'general' && '通用设置'}
              {section === 'appearance' && '外观与排版'}
              {section === 'wallpaper' && '壁纸与背景'}
              {section === 'layout' && '顶栏、Dock 与首页标签'}
              {section === 'filter' && '内容过滤与屏蔽'}
              {section === 'advanced' && '自定义 CSS 与快捷键'}
            </h2>
            <button type="button" class="bewly-icon-btn" aria-label="关闭设置" onClick={onClose}>
              <IconClose size={18} />
            </button>
          </div>

          <section class="bewly-modal-content" onWheel={trapModalWheel}>

          {section === 'general' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>界面语言</strong>
                  <span>即时切换界面显示语言</span>
                </div>
                <div class="bewly-segmented">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      class={settings.language === opt.code ? 'active' : ''}
                      onClick={() => onUpdate({ language: opt.code as LanguageCode })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>启用 Bewly 首页重构</strong>
                  <span>在 Bilibili 首页使用现代化卡片流、搜索栏与壁纸</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.useBewlyHome ? 'on' : ''}`}
                  onClick={() => onUpdate({ useBewlyHome: !settings.useBewlyHome })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>视频卡片悬停自动预览</strong>
                  <span>鼠标停留在封面上 0.5 秒后静音播放视频预览</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.enableVideoPreview ? 'on' : ''}`}
                  onClick={() => onUpdate({ enableVideoPreview: !settings.enableVideoPreview })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>在新标签页打开视频</strong>
                  <span>点击视频卡片与搜索结果时保留当前首页</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.openInNewTab ? 'on' : ''}`}
                  onClick={() => onUpdate({ openInNewTab: !settings.openInNewTab })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>显示首页问候语</strong>
                  <span>根据当前时间与登录状态展示顶部欢迎标语</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.showGreeting ? 'on' : ''}`}
                  onClick={() => onUpdate({ showGreeting: !settings.showGreeting })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>显示首页居中搜索框</strong>
                  <span>在首页顶部区域展示大尺寸毛玻璃搜索框</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.showSearchOnHome ? 'on' : ''}`}
                  onClick={() => onUpdate({ showSearchOnHome: !settings.showSearchOnHome })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>导入 / 导出配置</strong>
                  <span>将当前外观与布局配置导出为 JSON 备份或恢复</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" class="bewly-chip" style={{ fontWeight: 600 }} onClick={exportSettings}>
                    导出 JSON
                  </button>
                  <button
                    type="button"
                    class="bewly-chip"
                    style={{ fontWeight: 600 }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    导入 JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    style={{ display: 'none' }}
                    onChange={(e) => importSettings((e.currentTarget as HTMLInputElement).files?.[0])}
                  />
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>恢复默认配置</strong>
                  <span>重置所有外观、壁纸与布局偏好</span>
                </div>
                <button
                  type="button"
                  class="bewly-chip"
                  style={{ fontWeight: 600 }}
                  onClick={() => {
                    onReset()
                  }}
                >
                  恢复默认
                </button>
              </div>
            </div>
          )}

          {section === 'appearance' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>外观模式</strong>
                  <span>跟随 macOS 系统深色/浅色，或手动固定</span>
                </div>
                <div class="bewly-segmented">
                  {([
                    ['auto', '自动'],
                    ['light', '浅色'],
                    ['dark', '深色'],
                  ] as Array<[ThemeMode, string]>).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      class={settings.theme === mode ? 'active' : ''}
                      onClick={() => onUpdate({ theme: mode })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>主题强调色</strong>
                  <span>应用于按钮、高亮标签与交互焦点</span>
                </div>
                <div class="bewly-swatches">
                  {ACCENT_PRESETS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      class={`bewly-swatch ${settings.accentColor === item.value ? 'active' : ''}`}
                      style={{ backgroundColor: item.value }}
                      title={item.name}
                      onClick={() => onUpdate({ accentColor: item.value })}
                    />
                  ))}
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>VisionOS 毛玻璃质感</strong>
                  <span>开启实时背景模糊；关闭可提升低配设备流畅度</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.frostedGlass ? 'on' : ''}`}
                  onClick={() => onUpdate({ frostedGlass: !settings.frostedGlass })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>子页面深色模式适配</strong>
                  <span>为视频播放页、评论区、搜索页与动态页提供统一深色外观</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.adaptSubpages ? 'on' : ''}`}
                  onClick={() => onUpdate({ adaptSubpages: !settings.adaptSubpages })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>取消视频标题加粗</strong>
                  <span>让首页视频标题字重更轻盈柔和</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.removeTitleBold ? 'on' : ''}`}
                  onClick={() => onUpdate({ removeTitleBold: !settings.removeTitleBold })}
                />
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="bewly-setting-label">
                  <strong>全局字体</strong>
                  <span>选择预设字体或输入本地已安装的字体名称</span>
                </div>
                <div class="bewly-chip-row" style={{ padding: 0 }}>
                  {FONT_PRESETS.map((fp) => (
                    <button
                      key={fp.label}
                      type="button"
                      class="bewly-chip"
                      style={
                        settings.fontFamily === fp.value
                          ? { background: 'var(--bewly-accent)', color: '#fff', fontWeight: 600 }
                          : undefined
                      }
                      onClick={() => onUpdate({ fontFamily: fp.value })}
                    >
                      {fp.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  class="bewly-text-input"
                  style={{ width: '100%' }}
                  placeholder='自定义 CSS font-family，例如 "PingFang SC", sans-serif'
                  value={settings.fontFamily}
                  onInput={(e) => onUpdate({ fontFamily: (e.currentTarget as HTMLInputElement).value })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>视频网格列数</strong>
                  <span>自动适配窗口宽度，或固定 4~6 列</span>
                </div>
                <div class="bewly-segmented">
                  {[
                    [0, '自动'],
                    [4, '4列'],
                    [5, '5列'],
                    [6, '6列'],
                  ].map(([cols, label]) => (
                    <button
                      key={cols}
                      type="button"
                      class={settings.gridColumns === cols ? 'active' : ''}
                      onClick={() => onUpdate({ gridColumns: cols as number })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'wallpaper' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>壁纸模式</strong>
                  <span>选择内置渐变壁纸、自定义图片链接或纯色背景</span>
                </div>
                <div class="bewly-segmented">
                  {([
                    ['preset', '预设'],
                    ['custom', '自定义'],
                    ['none', '纯色'],
                  ] as Array<[WallpaperMode, string]>).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      class={settings.wallpaperMode === mode ? 'active' : ''}
                      onClick={() => onUpdate({ wallpaperMode: mode })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {settings.wallpaperMode === 'preset' && (
                <div class="bewly-wp-grid">
                  {WALLPAPER_PRESETS.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      class={`bewly-wp-card ${settings.wallpaperPresetId === wp.id ? 'active' : ''}`}
                      style={{ backgroundImage: isDark ? wp.dark : wp.light }}
                      onClick={() => onUpdate({ wallpaperPresetId: wp.id })}
                    >
                      <span>{wp.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {settings.wallpaperMode === 'custom' && (
                <>
                  <div class="bewly-setting-row">
                    <div class="bewly-setting-label">
                      <strong>图片 URL</strong>
                      <span>支持 HTTPS 图片直链（如 Unsplash / 个人图床）</span>
                    </div>
                    <input
                      type="url"
                      class="bewly-text-input"
                      placeholder="https://images.unsplash.com/..."
                      value={settings.wallpaperCustomUrl}
                      onInput={(e) => onUpdate({ wallpaperCustomUrl: (e.currentTarget as HTMLInputElement).value })}
                    />
                  </div>

                  <div class="bewly-setting-row">
                    <div class="bewly-setting-label">
                      <strong>背景模糊强度</strong>
                      <span>当前：{settings.wallpaperBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="24"
                      value={settings.wallpaperBlur}
                      onInput={(e) => onUpdate({ wallpaperBlur: Number((e.currentTarget as HTMLInputElement).value) })}
                    />
                  </div>

                  <div class="bewly-setting-row">
                    <div class="bewly-setting-label">
                      <strong>背景遮罩浓度</strong>
                      <span>提升文字对比度（当前：{settings.wallpaperMaskOpacity}%）</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="80"
                      value={settings.wallpaperMaskOpacity}
                      onInput={(e) => onUpdate({ wallpaperMaskOpacity: Number((e.currentTarget as HTMLInputElement).value) })}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {section === 'layout' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>显示顶部导航栏</strong>
                  <span>替换 B站原有顶栏，提供快捷动态、收藏、历史、稍后再看与搜索</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.showTopBar ? 'on' : ''}`}
                  onClick={() => onUpdate({ showTopBar: !settings.showTopBar })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>自动隐藏顶栏</strong>
                  <span>向下滚动时平滑收起顶栏，向上滚动或鼠标移至顶部边缘时显示</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.autoHideTopBar ? 'on' : ''}`}
                  onClick={() => onUpdate({ autoHideTopBar: !settings.autoHideTopBar })}
                />
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <div class="bewly-setting-label">
                  <strong>首页动态弹窗显示内容</strong>
                  <span>默认显示「视频投稿」+「动态视频」；存在包含关系时冲突项不可同时勾选</span>
                </div>
                <div class="bewly-chip-row" style={{ padding: 0 }}>
                  {MOMENTS_FILTER_OPTIONS.map((opt) => {
                    const active = settings.momentsPopoverFilters.includes(opt.id)
                    const disabled = isMomentsFilterDisabled(opt.id, settings.momentsPopoverFilters)
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        class="bewly-chip"
                        disabled={disabled}
                        style={
                          active
                            ? { background: 'var(--bewly-accent)', color: '#fff', fontWeight: 600 }
                            : undefined
                        }
                        onClick={() => {
                          if (disabled) return
                          const curr = settings.momentsPopoverFilters
                          if (active) {
                            if (curr.length <= 1) return
                            onUpdate({ momentsPopoverFilters: curr.filter((x) => x !== opt.id) })
                          } else {
                            onUpdate({ momentsPopoverFilters: [...curr, opt.id] })
                          }
                        }}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>显示悬浮 Dock 栏</strong>
                  <span>macOS 风格侧边/底部快捷入口</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.showDock ? 'on' : ''}`}
                  onClick={() => onUpdate({ showDock: !settings.showDock })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>Dock 停靠位置</strong>
                  <span>选择最顺手的停靠方向</span>
                </div>
                <div class="bewly-segmented">
                  {([
                    ['left', '左侧'],
                    ['right', '右侧'],
                    ['bottom', '底部'],
                  ] as Array<[DockPosition, string]>).map(([pos, label]) => (
                    <button
                      key={pos}
                      type="button"
                      class={settings.dockPosition === pos ? 'active' : ''}
                      onClick={() => onUpdate({ dockPosition: pos })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>自动隐藏 Dock</strong>
                  <span>平时收起边缘，鼠标悬停时平滑展开</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.autoHideDock ? 'on' : ''}`}
                  onClick={() => onUpdate({ autoHideDock: !settings.autoHideDock })}
                />
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="bewly-setting-label">
                  <strong>首页显示的分区标签（可排序）</strong>
                  <span>至少保留 1 个标签；排在第一位的分区将作为首页默认显示，且每个分区可在首页右上角独立绑定专属排列方式（标准网格 / 双排列表 / 单列列表）</span>
                </div>
                <div class="bewly-tab-sort-list">
                  {orderedTabs.map((tab) => {
                    const visibleIdx = settings.visibleHomeTabs.indexOf(tab.id)
                    const active = visibleIdx >= 0
                    const tabLayout = settings.tabCardLayouts?.[tab.id]
                    const layoutLabel =
                      tabLayout === 'list' ? '单列' : tabLayout === 'compact' ? '双排' : tabLayout === 'grid' ? '标准' : ''
                    return (
                      <div key={tab.id} class={`bewly-tab-sort-item ${active ? '' : 'inactive'}`}>
                        <div class="bewly-tab-sort-left">
                          <span class="bewly-tab-sort-name">{tab.label}</span>
                          {visibleIdx === 0 && <span class="bewly-badge">默认首页</span>}
                          {active && layoutLabel && <span class="bewly-tab-layout-tag">{layoutLabel}</span>}
                        </div>
                        <div class="bewly-tab-sort-actions">
                          {active && (
                            <>
                              <button
                                type="button"
                                class="bewly-sort-btn"
                                disabled={visibleIdx === 0}
                                title="上移"
                                onClick={() => moveHomeTab(tab.id, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                class="bewly-sort-btn"
                                disabled={visibleIdx === settings.visibleHomeTabs.length - 1}
                                title="下移"
                                onClick={() => moveHomeTab(tab.id, 1)}
                              >
                                ↓
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            class={`bewly-switch ${active ? 'on' : ''}`}
                            onClick={() => toggleHomeTab(tab.id)}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {section === 'filter' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>过滤广告与推广卡片</strong>
                  <span>自动隐藏推荐流中的商业推广与广告视频</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.filterAds ? 'on' : ''}`}
                  onClick={() => onUpdate({ filterAds: !settings.filterAds })}
                />
              </div>

              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>过滤竖屏短视频</strong>
                  <span>隐藏高度大于宽度的竖屏短视频卡片</span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.filterVerticalVideos ? 'on' : ''}`}
                  onClick={() => onUpdate({ filterVerticalVideos: !settings.filterVerticalVideos })}
                />
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="bewly-setting-label">
                  <strong>标题关键词屏蔽</strong>
                  <span>包含以下关键词的视频将不会出现在首页推荐流中</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    class="bewly-text-input"
                    style={{ flex: 1 }}
                    placeholder="输入关键词后按回车添加"
                    value={kwInput}
                    onInput={(e) => setKwInput((e.currentTarget as HTMLInputElement).value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && kwInput.trim()) {
                        const kw = kwInput.trim()
                        if (!settings.blockedKeywords.includes(kw)) {
                          onUpdate({ blockedKeywords: [...settings.blockedKeywords, kw] })
                        }
                        setKwInput('')
                      }
                    }}
                  />
                  <button
                    type="button"
                    class="bewly-chip"
                    onClick={() => {
                      const kw = kwInput.trim()
                      if (kw && !settings.blockedKeywords.includes(kw)) {
                        onUpdate({ blockedKeywords: [...settings.blockedKeywords, kw] })
                      }
                      setKwInput('')
                    }}
                  >
                    添加
                  </button>
                </div>
                {settings.blockedKeywords.length > 0 && (
                  <div class="bewly-chip-row" style={{ padding: 0, marginTop: '6px' }}>
                    {settings.blockedKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        class="bewly-chip"
                        title="点击移除"
                        onClick={() => onUpdate({ blockedKeywords: settings.blockedKeywords.filter((x) => x !== kw) })}
                      >
                        {kw} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="bewly-setting-label">
                  <strong>屏蔽 UP 主列表</strong>
                  <span>可在视频卡片「⋮」菜单一键屏蔽，点击标签可解除屏蔽</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    class="bewly-text-input"
                    style={{ flex: 1 }}
                    placeholder="输入 UP 主名称后按回车添加"
                    value={authorInput}
                    onInput={(e) => setAuthorInput((e.currentTarget as HTMLInputElement).value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && authorInput.trim()) {
                        const up = authorInput.trim()
                        if (!settings.blockedAuthors.includes(up)) {
                          onUpdate({ blockedAuthors: [...settings.blockedAuthors, up] })
                        }
                        setAuthorInput('')
                      }
                    }}
                  />
                  <button
                    type="button"
                    class="bewly-chip"
                    onClick={() => {
                      const up = authorInput.trim()
                      if (up && !settings.blockedAuthors.includes(up)) {
                        onUpdate({ blockedAuthors: [...settings.blockedAuthors, up] })
                      }
                      setAuthorInput('')
                    }}
                  >
                    添加
                  </button>
                </div>
                {settings.blockedAuthors.length > 0 && (
                  <div class="bewly-chip-row" style={{ padding: 0, marginTop: '6px' }}>
                    {settings.blockedAuthors.map((up) => (
                      <button
                        key={up}
                        type="button"
                        class="bewly-chip"
                        title="点击解除屏蔽"
                        onClick={() => onUpdate({ blockedAuthors: settings.blockedAuthors.filter((x) => x !== up) })}
                      >
                        {up} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'advanced' && (
            <div class="bewly-setting-group">
              <div class="bewly-setting-row">
                <div class="bewly-setting-label">
                  <strong>启用全局快捷键</strong>
                  <span>
                    <kbd class="bewly-kbd">/</kbd> 或 <kbd class="bewly-kbd">⌘K</kbd> 聚焦搜索 ·{' '}
                    <kbd class="bewly-kbd">R</kbd> 刷新推荐 · <kbd class="bewly-kbd">Esc</kbd> 关闭弹窗/回首页
                  </span>
                </div>
                <button
                  type="button"
                  class={`bewly-switch ${settings.enableShortcuts ? 'on' : ''}`}
                  onClick={() => onUpdate({ enableShortcuts: !settings.enableShortcuts })}
                />
              </div>

              <div class="bewly-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div class="bewly-setting-label">
                  <strong>自定义 CSS 注入</strong>
                  <span>实时注入到 Bewly 界面与 B 站页面，方便个性化微调</span>
                </div>
                <textarea
                  class="bewly-textarea"
                  rows={7}
                  placeholder="/* 例如：.bewly-card { border-radius: 22px; } */"
                  value={settings.customCss}
                  onInput={(e) => onUpdate({ customCss: (e.currentTarget as HTMLTextAreaElement).value })}
                />
              </div>
            </div>
          )}

            <div style={{ marginTop: 'auto', fontSize: '12px', color: 'var(--bewly-text-3)', display: 'flex', justifyContent: 'space-between' }}>
              <span>Bewly Safari v1.0.0 · 轻量级 Safari 专属版</span>
              <span>默认配置已实时同步</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export { DEFAULT_SETTINGS }
