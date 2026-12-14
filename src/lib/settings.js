import { useSyncExternalStore } from 'react'
import { read, write } from './storage'

export const DEFAULTS = {
  theme: 'light', accent: 'violet', motion: 'auto',
  readerFont: 'serif', fontSize: 18, lineHeight: 1.7,
  speed: 1, pitch: 1, volume: 1, pauseMs: 0,
  voiceURI: '', lang: '', favorites: [],
  highlightSentence: true, highlightWord: true, autoScroll: true, visualizer: true, keepAlive: true
}
const ENUM = {
  theme: ['light', 'dark', 'sepia'],
  accent: ['violet', 'blue', 'teal', 'rose', 'amber'],
  motion: ['auto', 'off'],
  readerFont: ['serif', 'sans']
}
const RANGE = {
  fontSize: [14, 32], lineHeight: [1.3, 2.2], speed: [0.5, 3],
  pitch: [0.5, 2], volume: [0, 1], pauseMs: [0, 2000]
}
const COLOR = { light: '#f7f5f2', dark: '#121214', sepia: '#f4ecd8' }

function clean(src) {
  const o = src && typeof src === 'object' ? src : {}
  const out = {}
  for (const k of Object.keys(DEFAULTS)) {
    const d = DEFAULTS[k]
    const v = o[k]
    if (ENUM[k]) out[k] = ENUM[k].includes(v) ? v : d
    else if (RANGE[k]) out[k] = typeof v === 'number' && isFinite(v) ? Math.min(RANGE[k][1], Math.max(RANGE[k][0], v)) : d
    else if (typeof d === 'boolean') out[k] = typeof v === 'boolean' ? v : d
    else if (typeof d === 'string') out[k] = typeof v === 'string' ? v.slice(0, 300) : d
    else out[k] = Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 200) : []
  }
  return out
}

let state = clean(read('settings', null, (v) => !!v && typeof v === 'object' && !Array.isArray(v)))
const subs = new Set()

export function applySettings(s = state) {
  const r = document.documentElement
  r.dataset.theme = s.theme
  r.dataset.accent = s.accent
  r.dataset.motion = s.motion === 'off' ? 'off' : 'on'
  r.style.setProperty('--reader-size', s.fontSize + 'px')
  r.style.setProperty('--reader-lh', String(s.lineHeight))
  r.style.setProperty('--reader-font', s.readerFont === 'sans' ? 'var(--font)' : 'var(--serif)')
  const m = document.querySelector('meta[name="theme-color"]')
  if (m) m.setAttribute('content', COLOR[s.theme])
}

export const getSettings = () => state
export const sub = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}

export function setSettings(patch) {
  state = clean({ ...state, ...patch })
  write('settings', state)
  applySettings(state)
  subs.forEach((f) => f())
}

export const resetSettings = () => setSettings({ ...DEFAULTS })

export function useSettings() {
  return [useSyncExternalStore(sub, getSettings), setSettings]
}
