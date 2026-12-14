const P = 'texter:'
const mem = new Map()
const subs = new Set()
let st = { available: true, full: false, corrupt: [] }

const set = (p) => {
  st = { ...st, ...p }
  subs.forEach((f) => f(st))
}
export const subscribeStatus = (f) => {
  subs.add(f)
  f(st)
  return () => subs.delete(f)
}
const box = () => {
  try {
    return window.localStorage
  } catch (e) {
    return null
  }
}

export function read(key, fallback, check) {
  let raw = null
  try {
    raw = box().getItem(P + key)
  } catch (e) {
    set({ available: false })
    return mem.has(key) ? mem.get(key) : fallback
  }
  if (raw === null) return mem.has(key) ? mem.get(key) : fallback
  try {
    const v = JSON.parse(raw)
    if (check && !check(v)) throw new Error('invalid')
    return v
  } catch (e) {
    try {
      box().setItem(P + key + '.bad', raw.slice(0, 100000))
    } catch (e2) {
      st = { ...st }
    }
    set({ corrupt: [...st.corrupt, key] })
    return fallback
  }
}

export function write(key, value) {
  mem.set(key, value)
  try {
    box().setItem(P + key, JSON.stringify(value))
    if (st.full) set({ full: false })
    return { ok: true }
  } catch (e) {
    const full = !!e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)
    set(full ? { full: true } : { available: false })
    return { ok: false, reason: full ? 'full' : 'unavailable' }
  }
}

export function remove(key) {
  mem.delete(key)
  try {
    box().removeItem(P + key)
    return true
  } catch (e) {
    return false
  }
}

export function usage() {
  let n = 0
  try {
    const s = box()
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i)
      if (k && k.startsWith(P)) n += (k.length + (s.getItem(k) || '').length) * 2
    }
  } catch (e) {
    return 0
  }
  return n
}
