// Pure TypeScript MD5 + Bilibili WBI request signing (zero external dependencies, Safari-safe)

const MIXIN_KEY_ENC_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
]

function md5(input: string): string {
  const utf8 = unescape(encodeURIComponent(input))
  const len = utf8.length
  const words: number[] = []
  for (let i = 0; i < len; i++) {
    words[i >> 2] = (words[i >> 2] ?? 0) | (utf8.charCodeAt(i) << ((i % 4) * 8))
  }
  words[len >> 2] = (words[len >> 2] ?? 0) | (0x80 << ((len % 4) * 8))
  const bitLen = len * 8
  const wordCount = (((len + 8) >> 6) + 1) * 16
  while (words.length < wordCount) words.push(0)
  words[wordCount - 2] = bitLen & 0xffffffff
  words[wordCount - 1] = Math.floor(bitLen / 0x100000000)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]

  const k: number[] = []
  for (let i = 0; i < 64; i++) {
    k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0
  }

  for (let offset = 0; offset < wordCount; offset += 16) {
    let A = a0
    let B = b0
    let C = c0
    let D = d0

    for (let i = 0; i < 64; i++) {
      let F = 0
      let g = 0
      if (i < 16) {
        F = (B & C) | (~B & D)
        g = i
      } else if (i < 32) {
        F = (D & B) | (~D & C)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        F = B ^ C ^ D
        g = (3 * i + 5) % 16
      } else {
        F = C ^ (B | ~D)
        g = (7 * i) % 16
      }

      F = (F + A + k[i] + (words[offset + g] ?? 0)) >>> 0
      A = D
      D = C
      C = B
      const shift = s[i]
      B = (B + (((F << shift) | (F >>> (32 - shift))) >>> 0)) >>> 0
    }

    a0 = (a0 + A) >>> 0
    b0 = (b0 + B) >>> 0
    c0 = (c0 + C) >>> 0
    d0 = (d0 + D) >>> 0
  }

  const toHex = (n: number) => {
    let hex = ''
    for (let i = 0; i < 4; i++) {
      hex += ((n >>> (i * 8)) & 0xff).toString(16).padStart(2, '0')
    }
    return hex
  }

  return toHex(a0) + toHex(b0) + toHex(c0) + toHex(d0)
}

function getMixinKey(orig: string): string {
  return MIXIN_KEY_ENC_TAB.map((i) => orig[i] ?? '').join('').slice(0, 32)
}

let cachedWbiKeys: { imgKey: string; subKey: string; fetchedAt: number } | null = null

export function setWbiKeysFromNav(imgUrl?: string, subUrl?: string): void {
  if (!imgUrl || !subUrl) return
  const imgKey = imgUrl.slice(imgUrl.lastIndexOf('/') + 1, imgUrl.lastIndexOf('.'))
  const subKey = subUrl.slice(subUrl.lastIndexOf('/') + 1, subUrl.lastIndexOf('.'))
  if (imgKey && subKey) {
    cachedWbiKeys = { imgKey, subKey, fetchedAt: Date.now() }
  }
}

export function getCachedWbiKeys(): { imgKey: string; subKey: string } | null {
  if (!cachedWbiKeys) return null
  // Refresh keys every 6 hours
  if (Date.now() - cachedWbiKeys.fetchedAt > 6 * 3600 * 1000) return null
  return { imgKey: cachedWbiKeys.imgKey, subKey: cachedWbiKeys.subKey }
}

export function signWbiParams(
  params: Record<string, string | number>,
  imgKey: string,
  subKey: string,
): string {
  const mixinKey = getMixinKey(imgKey + subKey)
  const wts = Math.round(Date.now() / 1000)
  const allParams: Record<string, string | number> = { ...params, wts }
  const chrFilter = /[!'()*]/g

  const query = Object.keys(allParams)
    .sort()
    .map((key) => {
      const value = String(allParams[key]).replace(chrFilter, '')
      return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
    })
    .join('&')

  const wRid = md5(query + mixinKey)
  return `${query}&w_rid=${wRid}`
}
