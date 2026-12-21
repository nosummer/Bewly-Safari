#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
OUT_DIR="$ROOT_DIR/safari-xcode"

if [ ! -f "$DIST_DIR/manifest.json" ]; then
  echo "Building Web Extension first..."
  (cd "$ROOT_DIR" && pnpm build)
fi

if ! xcodebuild -version >/dev/null 2>&1; then
  echo "错误：未检测到完整版 Xcode（当前仅安装了 Command Line Tools）。"
  echo "请从 App Store 安装 Xcode，然后执行："
  echo "  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer"
  echo "或者直接推送本仓库到 GitHub，使用内置的 GitHub Actions 工作流自动云端打包 .app。"
  exit 1
fi

rm -rf "$OUT_DIR"
xcrun safari-web-extension-converter "$DIST_DIR" \
  --project-location "$OUT_DIR" \
  --app-name "BewlyBewly Safari" \
  --bundle-identifier "com.bewlybewly.safari" \
  --swift \
  --macos-only \
  --force \
  --no-open

echo "Safari Xcode 工程已生成：$OUT_DIR/BewlyBewly Safari/BewlyBewly Safari.xcodeproj"
