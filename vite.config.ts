import { defineConfig, build } from 'vite'
import { resolve } from 'node:path'
import { cpSync, mkdirSync, existsSync } from 'node:fs'

const root = __dirname
const distDir = resolve(root, 'dist')

function copyExtensionAssets() {
  return {
    name: 'copy-extension-assets',
    closeBundle() {
      mkdirSync(distDir, { recursive: true })
      cpSync(resolve(root, 'extension/manifest.json'), resolve(distDir, 'manifest.json'))
      const iconsSrc = resolve(root, 'extension/icons')
      if (existsSync(iconsSrc)) {
        cpSync(iconsSrc, resolve(distDir, 'icons'), { recursive: true })
      }
    },
  }
}

// Build popup via main config, and build content + background as self-contained IIFE scripts
// so Safari Web Extension loads them reliably without cross-chunk ESM import issues.
function buildExtensionScripts() {
  return {
    name: 'build-extension-scripts',
    async closeBundle() {
      const entries = [
        { name: 'content', entry: resolve(root, 'src/content/index.ts') },
        { name: 'background', entry: resolve(root, 'src/background/index.ts') },
      ]

      for (const item of entries) {
        await build({
          configFile: false,
          esbuild: {
            jsx: 'automatic',
            jsxImportSource: 'preact',
          },
          build: {
            outDir: distDir,
            emptyOutDir: false,
            sourcemap: false,
            minify: 'esbuild',
            lib: {
              entry: item.entry,
              name: `BewlySafari_${item.name}`,
              formats: ['iife'],
              fileName: () => `${item.name}.js`,
            },
            rollupOptions: {
              output: {
                extend: true,
              },
            },
          },
        })
      }
    },
  }
}

export default defineConfig({
  base: './',
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'preact',
  },
  build: {
    outDir: distDir,
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        popup: resolve(root, 'src/popup/index.html'),
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
  plugins: [copyExtensionAssets(), buildExtensionScripts()],
})
