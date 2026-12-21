# Bewly Safari

专为 **Safari** 打造的轻量级 Bilibili 界面美化与效率增强扩展，参考 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly) 核心设计，深度融合 **Apple Liquid Glass / VisionOS / macOS** 设计语言从零构建。

## 核心功能

- **现代化首页重构**：
  - Shadow DOM 样式隔离，全宽自适应布局（左右对称保留 Dock 安全距），支持 **个性推荐（纯 TS WBI 签名）、正在关注、订阅剧集、热门视频、排行、直播、稍后再看** 多分区切换与无限滚动。
  - **独立视图绑定**：每个分区可在右上角独立绑定 **标准网格 / 双排列表 / 单列列表**，并支持设置 4 / 5 / 6 列或自动响应式网格。
  - **分区自定义排序**：在设置中自由开启/关闭并上下排序，排在第一位的分区自动作为首页默认显示。
  - **悬浮吸顶分区栏**：下滑时自动固定在顶栏下方，开启自动隐藏顶栏时无缝上移置顶。
- **液态玻璃顶栏（TopBar）**：
  - 左上角官方 Bilibili 小电视 Logo + `Bewly Safari`，悬停弹出原版 **4 列 38 项全站分区入口**。
  - 视口绝对居中搜索栏（实时搜索联想、本地搜索历史、B站热搜）。
  - 右上角完整原版图标栏：**动态（风车）、收藏（五角星）、历史（时钟）、稍后再看（圆圈播放）、创作中心（闪电灯泡） | 投稿、消息（未读角标）、头像**，全部支持悬停弹窗 + 滚动触底自动加载更多 + 纯渐变毛玻璃吸顶标题栏 + 防滚动穿透。
  - **动态弹窗精细筛选**：默认仅显示「视频投稿 + 动态视频」，可在设置中多选「全部 / 动态 / 动态视频 / 视频投稿」（含互斥逻辑）。
  - 支持 **自动隐藏顶栏**。
- **macOS 风格悬浮 Dock**：
  - 支持左 / 右 / 底停靠（停靠底部时自动叠加全宽渐变毛玻璃底栏）与自动隐藏（边缘防抖热区，绝不反复横跳）。
  - 悬停即时高对比度文字提示，附带独立圆形 **刷新** 与 **回到顶部** 按钮。
- **视频卡片交互**：
  - 悬停主题色外发光 + 一键「稍后再看」+ `⋮` 快捷菜单（稍后再看、访问 UP 主空间、复制链接、不感兴趣隐藏）。
- **外观、深色模式与壁纸系统**：
  - 浅色 / 深色 / 跟随系统、6 种强调色、VisionOS 液态玻璃质感开关、4 套内置渐变壁纸、自定义 HTTPS 壁纸（含模糊与遮罩浓度调节）。
  - 支持设置 **JSON 导入 / 导出**。

## 本地开发与构建

```bash
pnpm install
pnpm build
```

## 打包与在 Safari 中启用

### 方式一：GitHub Actions 云端自动打包（免安装 Xcode）

本仓库内置 [.github/workflows/build-safari.yml](.github/workflows/build-safari.yml)，推送至 `main` 或在 Actions 页面手动运行 **Build Safari Extension (.app)** 即可下载带 Ad-hoc 沙盒签名的 `Bewly-Safari-macOS.zip`。

### 方式二：本地 Xcode 打包

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
pnpm safari:convert
```

### 在 Safari 中启用

1. 将解压出的 `Bewly Safari.app` 放入 `/Applications` 并右键 **打开** 一次。
2. 打开 **Safari → 设置 → 高级**，勾选 **「显示网页开发者功能」**。
3. 在顶部菜单栏勾选 **开发 → 允许未经签名的扩展**。
4. 打开 **Safari → 设置 → 扩展**，勾选启用 **Bewly Safari** 并授权访问 `bilibili.com`。
