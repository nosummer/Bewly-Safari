import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(__dirname, '../extension/icons')
mkdirSync(outDir, { recursive: true })

// Minimal CRC32 table for PNG chunk encoding
const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
  }
  crcTable[n] = c >>> 0
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0 // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4)
  }

  const compressed = deflateSync(raw, { level: 9 })
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(v)))
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r
  const qy = Math.abs(py) - by + r
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4)
  const aa = 1.5 / size

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coordinates [-1, 1]
      const u = ((x + 0.5) / size) * 2 - 1
      const v = ((y + 0.5) / size) * 2 - 1

      // Apple squircle-like rounded box
      const dOuter = sdRoundedBox(u, v, 0.88, 0.88, 0.38)
      const outerAlpha = 1 - smoothstep(-aa, aa, dOuter)

      if (outerAlpha <= 0) continue

      // Teal-cyan to Bilibili-blue-teal gradient (BewlyBewly signature #00a1d6 -> #00c4b4)
      const t = Math.max(0, Math.min(1, (u + v + 2) / 4))
      let r = 0 + t * 18
      let g = 186 - t * 32
      let b = 214 + t * 24

      // Subtle top glass specular highlight
      const topGlow = Math.max(0, 1 - (v + 1) * 1.1) * 0.24
      r += 255 * topGlow
      g += 255 * topGlow
      b += 255 * topGlow

      // Stylized TV / Play screen silhouette inside (Bilibili + Safari minimal aesthetic)
      const dScreen = sdRoundedBox(u, v - 0.06, 0.52, 0.36, 0.14)
      const screenFill = 1 - smoothstep(-aa, aa, dScreen)

      // Two cute antennae at top
      const a1x = u + 0.18
      const a1y = v + 0.44
      const ant1 = Math.abs(a1x * 0.8 + a1y * 0.6) < 0.045 && a1y > -0.18 && a1y < 0.12
      const a2x = u - 0.18
      const a2y = v + 0.44
      const ant2 = Math.abs(a2x * 0.8 - a2y * 0.6) < 0.045 && a2y > -0.18 && a2y < 0.12

      // Eyes / play sparkle inside screen
      const eyeL = Math.hypot((u + 0.19) * 1.1, (v - 0.04) * 1.0) - 0.085
      const eyeR = Math.hypot((u - 0.19) * 1.1, (v - 0.04) * 1.0) - 0.085
      const eyes = Math.max(1 - smoothstep(-aa, aa, eyeL), 1 - smoothstep(-aa, aa, eyeR))

      // Compose foreground white glass TV
      let fg = Math.max(screenFill, ant1 || ant2 ? 1 : 0)
      if (fg > 0) {
        const bgR = r
        const bgG = g
        const bgB = b
        r = bgR * (1 - fg * 0.94) + 255 * (fg * 0.94)
        g = bgG * (1 - fg * 0.94) + 255 * (fg * 0.94)
        b = bgB * (1 - fg * 0.94) + 255 * (fg * 0.94)
      }

      // Carve eyes back to vibrant teal
      if (eyes > 0 && screenFill > 0.5) {
        r = r * (1 - eyes) + 0 * eyes
        g = g * (1 - eyes) + 158 * eyes
        b = b * (1 - eyes) + 196 * eyes
      }

      const idx = (y * size + x) * 4
      rgba[idx] = clamp(r)
      rgba[idx + 1] = clamp(g)
      rgba[idx + 2] = clamp(b)
      rgba[idx + 3] = clamp(outerAlpha * 255)
    }
  }

  return encodePNG(size, size, rgba)
}

for (const size of [16, 32, 48, 128, 256, 512]) {
  const png = renderIcon(size)
  writeFileSync(resolve(outDir, `icon-${size}.png`), png)
}

console.log('Generated Safari extension icons in extension/icons/')
