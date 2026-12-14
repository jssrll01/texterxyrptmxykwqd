import { useSyncExternalStore } from 'react'

const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
let state = { needRefresh: false, offlineReady: false, canInstall: false, installed: standalone() }
let deferred = null
let reg = null
let applying = false
const subs = new Set()
const set = (p) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}
const sub = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}
export const usePwa = () => useSyncExternalStore(sub, () => state)
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const dismissPwa = (k) => set({ [k]: false })

export async function promptInstall() {
  if (!deferred) return 'unavailable'
  deferred.prompt()
  const r = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }))
  deferred = null
  set({ canInstall: false })
  return r.outcome
}

export function applyUpdate() {
  applying = true
  if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' })
  else window.location.reload()
}

export function registerPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    set({ canInstall: true })
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    set({ canInstall: false, installed: true })
  })
  window.addEventListener('vite:preloadError', () => {
    try {
      if (sessionStorage.getItem('texter:reload')) return
      sessionStorage.setItem('texter:reload', '1')
    } catch (e) {
      return
    }
    window.location.reload()
  })
  setTimeout(() => {
    try {
      sessionStorage.removeItem('texter:reload')
    } catch (e) {
      applying = applying && true
    }
  }, 10000)
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  sw.addEventListener('controllerchange', () => {
    if (applying) window.location.reload()
  })
  const go = () =>
    sw.register('/sw.js').then((r) => {
      reg = r
      if (r.waiting && sw.controller) set({ needRefresh: true })
      r.addEventListener('updatefound', () => {
        const w = r.installing
        if (!w) return
        w.addEventListener('statechange', () => {
          if (w.state === 'installed') set(sw.controller ? { needRefresh: true } : { offlineReady: true })
        })
      })
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) r.update().catch(() => null)
      })
    }).catch(() => null)
  if (document.readyState === 'complete') go()
  else window.addEventListener('load', go)
}
