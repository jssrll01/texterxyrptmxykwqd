import { useSyncExternalStore } from 'react'
import { read, write } from './storage'
import { countWords } from './draft'
import { getState, getText, load, play, onFinish, subscribeSpeech } from './speech'

const LIM = { texts: 200, history: 30, sessions: 50 }
const CAP = 300000
const item = (x) => !!x && typeof x === 'object' && typeof x.id === 'string' && typeof x.text === 'string'
const rows = (k) => read(k, [], Array.isArray).filter(item).slice(0, LIM[k])
const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0)

function loadStats() {
  const o = read('stats', {}, (v) => !!v && typeof v === 'object')
  return { finished: num(o.finished), listens: num(o.listens), chars: num(o.chars), seconds: num(o.seconds) }
}

let data = { texts: rows('texts'), history: rows('history'), sessions: rows('sessions'), stats: loadStats() }
const subs = new Set()
const sub = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}
export const getLibrary = () => data
export const useLibrary = () => useSyncExternalStore(sub, getLibrary)

function put(k, v) {
  data = { ...data, [k]: v }
  write(k, v)
  subs.forEach((f) => f())
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const nameOf = (title, text) => String(title || text.trim().slice(0, 48).replace(/\s+/g, ' ') || 'Untitled').slice(0, 120)

export function saveText(title, text) {
  const t = text.slice(0, CAP)
  if (!t.trim()) return ''
  const old = data.texts.find((x) => x.text === t)
  const id = old ? old.id : uid()
  const row = { id, title: nameOf(title || (old && old.title), t), text: t, at: Date.now(), words: countWords(t) }
  put('texts', [row, ...data.texts.filter((x) => x.id !== id)].slice(0, LIM.texts))
  return id
}

export const renameText = (id, title) =>
  put('texts', data.texts.map((x) => (x.id === id ? { ...x, title: title.trim().slice(0, 120) || x.title } : x)))

export const removeItem = (k, id) => put(k, data[k].filter((x) => x.id !== id))
export const clearList = (k) => put(k, [])

export const resetStats = () => put('stats', { finished: 0, listens: 0, chars: 0, seconds: 0 })

function clip(a) {
  if (!Array.isArray(a)) return []
  return a.filter(item).map((x) => {
    const t = x.text.slice(0, CAP)
    const r = { id: x.id.slice(0, 40), title: nameOf(x.title, t), text: t, at: num(x.at) || Date.now(), words: countWords(t) }
    if (typeof x.pos === 'number') {
      r.pos = num(x.pos)
      r.pct = Math.min(100, num(x.pct))
    }
    return r
  })
}

export function importLibrary(o) {
  let n = 0
  for (const k of ['texts', 'history', 'sessions']) {
    const ids = new Set(data[k].map((x) => x.id))
    const add = clip(o[k]).filter((x) => !ids.has(x.id))
    n += add.length
    put(k, [...data[k], ...add].sort((p, q) => q.at - p.at).slice(0, LIM[k]))
  }
  return n
}

export function saveSession() {
  const s = getState()
  const t = getText()
  if (!s.total || !t) return ''
  const id = uid()
  const row = { id, title: nameOf(s.title, t), text: t.slice(0, CAP), at: Date.now(), words: countWords(t), pos: s.start, pct: Math.round(((s.index + 1) / s.total) * 100) }
  put('sessions', [row, ...data.sessions].slice(0, LIM.sessions))
  return id
}

export function listen(row, from = 0) {
  load(row.text, row.title, from)
  play()
  window.location.hash = '#/reader'
}

function addHistory(title, text) {
  const t = text.slice(0, 20000)
  const row = { id: uid(), title: nameOf(title, t), text: t, at: Date.now(), words: countWords(t) }
  put('history', [row, ...data.history.filter((x) => x.text !== t)].slice(0, LIM.history))
}

let t0 = 0
let key = ''
let timer = 0
let started = false

function tick() {
  if (!t0) return
  const d = (Date.now() - t0) / 1000
  t0 = 0
  put('stats', { ...data.stats, seconds: data.stats.seconds + d })
}

export function startTracking() {
  if (started) return
  started = true
  const r = read('resume', null, (v) => !!v && typeof v.text === 'string')
  const p = read('resume.pos', { pos: 0 }, (v) => !!v && typeof v.pos === 'number')
  if (r && r.text && !getState().total) {
    load(r.text, typeof r.title === 'string' ? r.title : '', p.pos)
    key = r.text.length + ':' + r.text.slice(0, 40)
  }
  onFinish((title, n) => put('stats', { ...data.stats, finished: data.stats.finished + 1, chars: data.stats.chars + n }))
  subscribeSpeech(() => {
    const s = getState()
    const on = s.status === 'playing'
    if (on && !t0) t0 = Date.now()
    if (!on) tick()
    if (on) {
      const t = getText()
      const k = t.length + ':' + t.slice(0, 40)
      if (k !== key) {
        key = k
        addHistory(s.title, t)
        write('resume', { title: s.title, text: t.slice(0, CAP) })
        put('stats', { ...data.stats, listens: data.stats.listens + 1 })
      }
    }
    if (s.total && key) {
      clearTimeout(timer)
      timer = setTimeout(() => write('resume.pos', { pos: s.status === 'ended' ? 0 : s.start }), 800)
    }
  })
  window.addEventListener('pagehide', tick)
}
