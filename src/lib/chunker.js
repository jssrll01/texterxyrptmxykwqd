const END = /[.!?。！？…]/
const TAIL = /["'”’)\]]/
const ABBR = /(?:^|\s)(?:mr|mrs|ms|dr|prof|vs|e\.g|i\.e)$/i

function put(out, t, s, e) {
  while (s < e && /\s/.test(t[s])) s++
  while (e > s && /\s/.test(t[e - 1])) e--
  if (e > s) out.push({ text: t.slice(s, e), start: s, end: e })
}

function add(out, t, s, e, max) {
  while (e - s > max) {
    const w = t.slice(s, s + max)
    let c = Math.max(w.lastIndexOf(', '), w.lastIndexOf('; '), w.lastIndexOf(': '))
    if (c < max * 0.4) c = w.lastIndexOf(' ')
    if (c < max * 0.4) c = max - 1
    put(out, t, s, s + c + 1)
    s += c + 1
  }
  put(out, t, s, e)
}

export function chunkText(t, max = 200) {
  const out = []
  if (typeof t !== 'string') return out
  const n = t.length
  let s = 0
  for (let i = 0; i < n; i++) {
    const c = t[i]
    if (c === '\n') {
      add(out, t, s, i, max)
      s = i + 1
    } else if (END.test(c)) {
      if (c === '.' && ABBR.test(t.slice(Math.max(0, i - 6), i))) continue
      let j = i + 1
      while (j < n && (END.test(t[j]) || TAIL.test(t[j]))) j++
      if (j >= n || /\s/.test(t[j]) || /[。！？]/.test(c)) {
        add(out, t, s, j, max)
        s = j
        i = j - 1
      }
    }
  }
  add(out, t, s, n, max)
  return out
}
