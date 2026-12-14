import { useEffect, useSyncExternalStore } from 'react'

const api = () => (typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null)
export const isSupported = () => !!api()

let state = { supported: isSupported(), ready: false, voices: [] }
let started = false
const subs = new Set()
const set = (p) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}
const sub = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}

function pull() {
  const s = api()
  if (!s) return
  let list = []
  try {
    list = Array.from(s.getVoices() || [])
  } catch {
    list = []
  }
  if (list.length !== state.voices.length) set({ voices: list, ready: state.ready || list.length > 0 })
}

export function startVoices() {
  if (started) return
  started = true
  const s = api()
  if (!s) {
    set({ ready: true })
    return
  }
  pull()
  if (s.addEventListener) s.addEventListener('voiceschanged', pull)
  else s.onvoiceschanged = pull
  let n = 0
  const t = setInterval(() => {
    pull()
    n++
    if (state.voices.length || n > 16) {
      clearInterval(t)
      if (!state.ready) set({ ready: true })
    }
  }, 250)
}

export const getVoices = () => state

export function useVoices() {
  useEffect(() => {
    startVoices()
  }, [])
  return useSyncExternalStore(sub, getVoices)
}

export function pickVoice(list, uri, lang) {
  if (!list.length) return null
  const hit = uri && list.find((v) => v.voiceURI === uri)
  if (hit) return hit
  const l = (lang || '').toLowerCase()
  const pool = l ? list.filter((v) => v.lang.toLowerCase().startsWith(l)) : []
  const src = pool.length ? pool : list
  return src.find((v) => v.default) || src[0]
}

export function voiceNotice(v) {
  if (!v.supported) return 'Speech is not supported in this browser. Try Chrome, Edge, Safari or Firefox.'
  if (v.ready && !v.voices.length) return 'No voices were found on this device. Install a text-to-speech voice in your system settings, then reload.'
  return ''
}
