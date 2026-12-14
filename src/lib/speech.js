import { useSyncExternalStore } from 'react'
import { chunkText } from './chunker'
import { getSettings } from './settings'
import { startVoices, pickVoice, isSupported, getVoices } from './voices'
import { startKeepAlive, stopKeepAlive, setMedia, setMediaState } from './keepalive'

const BLANK = { status: 'idle', index: 0, total: 0, start: 0, end: 0, wordStart: -1, wordEnd: -1, error: '', title: '' }
let state = BLANK
let chunks = []
let text = ''
let gen = 0
let timer = 0
let rt = 0
let cur = null
const subs = new Set()
const ends = new Set()

const set = (p) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}
const safe = (f) => {
  try {
    f()
  } catch {
    return
  }
}
const synth = () => (isSupported() ? window.speechSynthesis : null)
const at = (i) => (chunks[i] ? { start: chunks[i].start, end: chunks[i].end } : { start: 0, end: 0 })
const wordLen = (t, i) => {
  const m = /^[^\s.,;:!?]+/.exec(t.slice(i, i + 40))
  return m ? m[0].length : 1
}

function quiet() {
  gen++
  clearTimeout(timer)
  const s = synth()
  if (s) safe(() => s.cancel())
}

function fail(code) {
  const c = code || 'unknown'
  const m = c === 'not-allowed' ? 'The browser blocked audio. Tap play to continue.' : /unavailable|synthesis-failed/.test(c) ? 'This voice is unavailable. Choose another voice.' : 'Speech stopped (' + c + ').'
  quiet()
  set({ status: 'paused', error: m })
  setMediaState('paused')
}

function finish() {
  set({ status: 'ended', wordStart: -1, wordEnd: -1 })
  stopKeepAlive()
  setMediaState('none')
  ends.forEach((f) => f(state.title, text.length))
}

function next() {
  const i = state.index + 1
  if (i >= chunks.length) return finish()
  set({ index: i, ...at(i) })
  const ms = getSettings().pauseMs
  if (ms <= 0) return say()
  const my = gen
  timer = setTimeout(() => {
    if (my === gen && state.status === 'playing') say()
  }, ms)
}

function say() {
  const s = synth()
  if (!s) return set({ status: 'idle', error: 'Speech is not supported in this browser.' })
  if (state.index >= chunks.length) return finish()
  quiet()
  const my = gen
  const i = state.index
  const c = chunks[i]
  const cfg = getSettings()
  const u = new SpeechSynthesisUtterance(c.text)
  const v = pickVoice(getVoices().voices, cfg.voiceURI, cfg.lang)
  if (v) {
    u.voice = v
    u.lang = v.lang
  } else if (cfg.lang) u.lang = cfg.lang
  u.rate = cfg.speed
  u.pitch = cfg.pitch
  u.volume = cfg.volume
  u.onboundary = (e) => {
    if (my !== gen || (e.name && e.name !== 'word')) return
    const a = c.start + e.charIndex
    set({ wordStart: a, wordEnd: a + (e.charLength || wordLen(c.text, e.charIndex)) })
  }
  u.onend = () => {
    if (my === gen) next()
  }
  u.onerror = (e) => {
    if (my === gen && e.error !== 'interrupted' && e.error !== 'canceled') fail(e.error)
  }
  cur = u
  set({ status: 'playing', ...at(i), wordStart: -1, wordEnd: -1, error: '' })
  setMediaState('playing')
  setTimeout(() => {
    if (my !== gen) return
    safe(() => s.resume())
    safe(() => s.speak(cur))
  }, 60)
}

export function load(t, title = '', from = 0) {
  quiet()
  stopKeepAlive()
  text = typeof t === 'string' ? t : ''
  chunks = chunkText(text)
  let i = from > 0 ? chunks.findIndex((c) => c.end > from) : 0
  if (i < 0) i = 0
  set({ ...BLANK, total: chunks.length, index: i, ...at(i), title: title || text.slice(0, 40).trim() })
  setMedia(state.title, { play, pause, stop, previoustrack: () => seek(state.index - 1), nexttrack: () => seek(state.index + 1) })
}

export function play() {
  if (!chunks.length || state.status === 'playing') return
  if (state.status === 'ended') set({ index: 0, ...at(0) })
  if (getSettings().keepAlive) startKeepAlive()
  say()
}

export function pause() {
  if (state.status !== 'playing') return
  quiet()
  set({ status: 'paused' })
  setMediaState('paused')
}

export function stop() {
  quiet()
  stopKeepAlive()
  set({ status: 'idle', index: 0, ...at(0), wordStart: -1, wordEnd: -1, error: '' })
  setMediaState('none')
}

export function seek(i) {
  if (!chunks.length) return
  const k = Math.min(chunks.length - 1, Math.max(0, i))
  set({ index: k, ...at(k), wordStart: -1, wordEnd: -1, status: state.status === 'ended' ? 'idle' : state.status })
  if (state.status === 'playing') say()
}

export function replay() {
  seek(0)
  play()
}

export function refresh() {
  clearTimeout(rt)
  rt = setTimeout(() => {
    if (state.status === 'playing') say()
  }, 250)
}

export const resume = play
export const toggle = () => (state.status === 'playing' ? pause() : play())
export const getState = () => state
export const getText = () => text
export const subscribeSpeech = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}
export const onFinish = (f) => {
  ends.add(f)
  return () => ends.delete(f)
}
export const useSpeech = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    getState
  )

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const s = synth()
    if (!document.hidden && s && state.status === 'playing' && !s.speaking && !s.pending) say()
  })
  window.addEventListener('pagehide', () => {
    const s = synth()
    if (s) safe(() => s.cancel())
  })
}
startVoices()
