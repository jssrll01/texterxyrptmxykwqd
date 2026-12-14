import fs from 'node:fs'
import zlib from 'node:zlib'

const R = 14
const LINES = [[115, 190, 215], [115, 256, 215], [115, 322, 175]]
const BARS = [[265, 40], [309, 84], [353, 112], [397, 60]]
const A = [251, 146, 60]
const M = [244, 63, 94]
const B = [159, 18, 57]
const GLOW = 0.22

function segD(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const x = ax + t * dx - px, y = ay + t * dy - py
  return Math.sqrt(x * x + y * y)
}
function inShape(x, y) {
  for (const [a, b, c] of LINES) if (segD(x, y, a, b, c, b) <= R) return true
  for (const [cx, h] of BARS) if (segD(x, y, cx, 256 - h, cx, 256 + h) <= R) return true
  return false
}
function inRound(x, y, r) {
  const q = Math.abs(x - 256) - (256 - r), w = Math.abs(y - 256) - (256 - r)
  const ox = Math.max(q, 0), oy = Math.max(w, 0)
  return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(q, w), 0) <= r
}
function bg(x, y) {
  let t = (x + y) / 1024
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const lo = t < 0.5
  const u = lo ? t * 2 : (t - 0.5) * 2
  const c = [0, 1, 2].map((i) => (lo ? A[i] + (M[i] - A[i]) * u : M[i] + (B[i] - M[i]) * u))
  const g = Math.max(0, 1 - Math.hypot(x - 150, y - 110) / 380) * GLOW
  return c.map((v) => v + (255 - v) * g)
}
function render(size, o) {
  const buf = Buffer.alloc(size * size * 4)
  const N = 3, k = 512 / size
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let cov = 0, ins = 0
    for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) {
      const x = (i + (sx + 0.5) / N) * k, y = (j + (sy + 0.5) / N) * k
      if (o.round && !inRound(x, y, 112)) continue
      cov++
      if (inShape(256 + (x - 256) / o.scale, 256 + (y - 256) / o.scale)) ins++
    }
    const p = (j * size + i) * 4
    if (!cov) continue
    const c = bg((i + 0.5) * k, (j + 0.5) * k)
    for (let n = 0; n < 3; n++) buf[p + n] = Math.round((c[n] * (cov - ins) + 255 * ins) / cov)
    buf[p + 3] = Math.round((255 * cov) / (N * N))
  }
  return buf
}
const T = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let m = 0; m < 8; m++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  T[n] = c >>> 0
}
function crc(b) {
  let c = 0xffffffff
  for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(t, d) {
  const l = Buffer.alloc(4); l.writeUInt32BE(d.length)
  const td = Buffer.concat([Buffer.from(t), d])
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
  return Buffer.concat([l, td, c])
}
function png(size, buf) {
  const row = size * 4 + 1
  const raw = Buffer.alloc(row * size)
  for (let y = 0; y < size; y++) buf.copy(raw, y * row + 1, y * size * 4, (y + 1) * size * 4)
  const h = Buffer.alloc(13)
  h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}
function svg(o) {
  const rect = o.round ? '<rect width="512" height="512" rx="112" fill="url(#g)"/>' : '<rect width="512" height="512" fill="url(#g)"/>'
  const ln = (a, b, c, d) => '<line x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d + '"/>'
  const sh = LINES.map(([a, b, c]) => ln(a, b, c, b)).join('') + BARS.map(([x, h]) => ln(x, 256 - h, x, 256 + h)).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="0.5" stop-color="#f43f5e"/><stop offset="1" stop-color="#9f1239"/></linearGradient><radialGradient id="h" cx="0.3" cy="0.22" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' + rect + rect.replace('url(#g)', 'url(#h)') + '<g transform="translate(256 256) scale(' + o.scale + ') translate(-256 -256)" stroke="#fff" stroke-width="28" stroke-linecap="round" fill="none">' + sh + '</g></svg>\n'
}
const out = (f, d) => { fs.writeFileSync('public/' + f, d); console.log('wrote', f) }
const std = { round: true, scale: 1 }
out('icon.svg', svg(std))
out('favicon.svg', svg(std))
out('favicon-32.png', png(32, render(32, std)))
out('icons/icon-192.png', png(192, render(192, std)))
out('icons/icon-512.png', png(512, render(512, std)))
out('icons/maskable-512.png', png(512, render(512, { round: false, scale: 0.78 })))
out('apple-touch-icon.png', png(180, render(180, { round: false, scale: 0.86 })))
