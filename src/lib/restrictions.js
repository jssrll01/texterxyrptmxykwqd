function blocked(e) {
  const k = String(e.key || '').toLowerCase()
  const c = e.ctrlKey || e.metaKey
  if (e.key === 'F12') return true
  if (c && e.shiftKey && k.length === 1 && 'ijc'.includes(k)) return true
  if (c && e.altKey && k.length === 1 && 'ijc'.includes(k)) return true
  if (c && k === 'u') return true
  if (c && (k === '+' || k === '=' || k === '-' || k === '0')) return true
  return false
}

function editable(t) {
  const el = t && t.nodeType === 3 ? t.parentElement : t
  return !!(el && el.closest && el.closest('input,textarea,[contenteditable="true"]'))
}

export function installRestrictions() {
  const stop = (e) => e.preventDefault()
  const onKey = (e) => {
    if (blocked(e)) {
      e.preventDefault()
      e.stopPropagation()
    }
  }
  const onSel = (e) => {
    if (!editable(e.target)) e.preventDefault()
  }
  const onWheel = (e) => {
    if (e.ctrlKey) e.preventDefault()
  }
  const onTouch = (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault()
  }
  const np = { passive: false }
  const list = [
    ['contextmenu', stop, false],
    ['keydown', onKey, true],
    ['selectstart', onSel, false],
    ['dragstart', stop, false],
    ['gesturestart', stop, false],
    ['gesturechange', stop, false],
    ['gestureend', stop, false],
    ['wheel', onWheel, np],
    ['touchmove', onTouch, np]
  ]
  list.forEach(([t, f, o]) => document.addEventListener(t, f, o))
  return () => list.forEach(([t, f, o]) => document.removeEventListener(t, f, o))
}
