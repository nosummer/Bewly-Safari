import { h, render } from 'preact'
import { App } from './components/App'
import globalInjectCss from './styles/global-inject.css?inline'
import tokensCss from './styles/tokens.css?inline'

const HOST_ID = 'bewly-safari-root'
const STYLE_ID = 'bewly-safari-global-style'

function isBilibiliHomePage(): boolean {
  const { hostname, pathname } = window.location
  return hostname === 'www.bilibili.com' && (pathname === '/' || pathname === '/index.html')
}

function injectGlobalStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = globalInjectCss
  ;(document.head || document.documentElement).appendChild(style)
}

function mountBewlySafari(): void {
  if (document.getElementById(HOST_ID)) return

  injectGlobalStyles()

  const host = document.createElement('div')
  host.id = HOST_ID
  host.style.position = 'relative'
  host.style.zIndex = '2147483000'
  document.body.appendChild(host)

  const shadow = host.attachShadow({ mode: 'open' })
  const styleEl = document.createElement('style')
  styleEl.textContent = tokensCss
  shadow.appendChild(styleEl)

  const container = document.createElement('div')
  shadow.appendChild(container)

  render(h(App, { hostElement: host, isHomePage: isBilibiliHomePage() }), container)
}

// Run immediately if body is ready, otherwise wait for DOMContentLoaded (safe for run_at: document_start)
if (document.body) {
  mountBewlySafari()
} else {
  injectGlobalStyles()
  document.addEventListener('DOMContentLoaded', mountBewlySafari, { once: true })
}
