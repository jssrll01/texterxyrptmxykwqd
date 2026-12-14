let items = []
let seq = 0
const subs = new Set()
const emit = () => subs.forEach((f) => f(items))

export function subscribe(f) {
  subs.add(f)
  f(items)
  return () => {
    subs.delete(f)
  }
}

export function dismiss(id) {
  items = items.filter((t) => t.id !== id)
  emit()
}

export function toast(message, type = 'info', ms = 3200) {
  const id = ++seq
  items = [...items.slice(-2), { id, message, type }]
  emit()
  if (ms > 0) setTimeout(() => dismiss(id), ms)
  return id
}
toast.success = (m) => toast(m, 'success')
toast.error = (m) => toast(m, 'error', 5000)
toast.info = (m) => toast(m, 'info')
