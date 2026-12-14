let audio = null

function silence() {
  const n = 8000
  const b = new Uint8Array(44 + n).fill(128)
  const d = new DataView(b.buffer)
  const tag = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0) })
  tag(0, 'RIFF')
  d.setUint32(4, 36 + n, true)
  tag(8, 'WAVEfmt ')
  d.setUint32(16, 16, true)
  d.setUint16(20, 1, true)
  d.setUint16(22, 1, true)
  d.setUint32(24, 8000, true)
  d.setUint32(28, 8000, true)
  d.setUint16(32, 1, true)
  d.setUint16(34, 8, true)
  tag(36, 'data')
  d.setUint32(40, n, true)
  let s = ''
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i])
  return 'data:audio/wav;base64,' + btoa(s)
}

export function startKeepAlive() {
  try {
    if (!audio) {
      audio = new Audio(silence())
      audio.loop = true
    }
    const p = audio.play()
    if (p && p.catch) p.catch(() => null)
  } catch {
    audio = null
  }
}

export function stopKeepAlive() {
  try {
    if (audio) audio.pause()
  } catch {
    audio = null
  }
}

const ms = () => ('mediaSession' in navigator ? navigator.mediaSession : null)

export function setMedia(title, actions) {
  const m = ms()
  if (!m) return
  try {
    m.metadata = new MediaMetadata({ title: title || 'Texter', artist: 'Texter', artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] })
  } catch {
    return
  }
  Object.keys(actions).forEach((k) => {
    try {
      m.setActionHandler(k, actions[k])
    } catch {
      return
    }
  })
}

export function setMediaState(s) {
  const m = ms()
  if (m) m.playbackState = s
}
