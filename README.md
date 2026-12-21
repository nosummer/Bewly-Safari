# BewlyBewly Safari

专为 **Safari** 打造的轻量级 Bilibili 界面美化与效率增强扩展，参考 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly) 核心功能，结合 Apple VisionOS / macOS 设计语言从零构建。

## 核心功能

- **现代化首页重构**：使用 Shadow DOM 样式隔离，完整替换 Bilibili 首页，支持「为你推荐（含纯 TS WBI 签名）」「关注动态」「综合热门」「全站排行」「稍后再看」多分区切换、无限滚动加载与一键换一换。
- **毛玻璃顶栏（TopBar）**：居中搜索框（实时联想、搜索历史、B站热搜）、悬浮弹窗快捷预览「观看历史」「稍后再看」与个人资料。
- **macOS 风格悬浮 Dock**：支持左侧 / 右侧 / 底部停靠与自动隐藏，提供首页、搜索、动态、收藏夹、历史、稍后再看、深浅色一键切换及设置入口。
- **视频卡片交互**：悬停一键加入/移出「稍后再看」，支持自定义网格列数（自动 / 3 / 4 / 5 列）与新标签页打开。
- **外观、深色模式与壁纸系统**：
  - 跟随系统 / 浅色 / 深色模式，支持 6 种强调色与 VisionOS 毛玻璃开关
  - 内置 4 套渐变壁纸（极光玻璃、樱雾粉黛、索诺玛暮色、极简纯净），支持自定义 HTTPS 壁纸链接、模糊度与遮罩浓度调节
- **Safari 工具栏弹窗（Popup）**：快速启停扩展、切换首页重构、切换外观主题或直达设置面板。

## 本地开发与构建

```bash
pnpm install
pnpm build
```

构建产物会生成在 `dist/` 目录中（完整的 Manifest V3 Web Extension 包，也可直接在 Chrome / Edge 中通过「加载已解压的扩展程序」预览调试）。

## 打包为 Safari 扩展（两种方式）

### 方式一：本地使用 Xcode 打包

1. 从 Mac App Store 安装 **Xcode**，并切换到完整版开发者目录：
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   ```
2. 一键生成 Safari Xcode 工程：
   ```bash
   pnpm safari:convert
   ```
3. 打开生成的 `safari-xcode/BewlyBewly Safari/BewlyBewly Safari.xcodeproj`，点击 **Run（⌘R）** 编译运行宿主 App。

### 方式二：免安装 Xcode，使用 GitHub Actions 云端自动打包

本仓库已内置 [.github/workflows/build-safari.yml](.github/workflows/build-safari.yml)：
1. 将本项目推送到 GitHub 仓库。
2. 在 GitHub 仓库的 **Actions** 页面运行 **Build Safari Extension (.app)** 工作流。
3. 下载产物 `BewlyBewly-Safari-macOS.zip`，解压后将 `BewlyBewly Safari.app` 拖入「应用程序」文件夹并运行一次。

## 在 Safari 中启用扩展

1. 打开 **Safari 浏览器 → 设置 → 高级**，勾选 **「显示网页开发者功能」**。
2. 在顶部菜单栏点击 **开发 → 允许未经签名的扩展**（若使用未签名构建，每次重启 Safari 需勾选一次；若本地 Xcode 使用个人 Apple ID 签名则无需此步骤）。
3. 打开 **Safari → 设置 → 扩展**，勾选启用 **BewlyBewly Safari**，并允许其访问 `bilibili.com`。
