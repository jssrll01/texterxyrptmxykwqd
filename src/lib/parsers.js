const MAX = 300000
const LIMIT = 25 * 1024 * 1024

const bad = (m) => {
  const e = new Error(m)
  e.known = true
  return e
}
const ext = (n) => {
  const m = /\.([a-z0-9]+)$/i.exec(n || '')
  return m ? m[1].toLowerCase() : ''
}
const read = (f, how) =>
  new Promise((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(r.result)
    r.onerror = () => no(bad('Could not read this file'))
    r[how](f)
  })

export function stripMd(t) {
  return t
    .replace(/```[^\n]*\n?/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/(^|\W)_(.+?)_(?=\W|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*---+\s*$/gm, '')
}

async function pdf(buf) {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const w = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  lib.GlobalWorkerOptions.workerSrc = w.default
  const doc = await lib.getDocument({ data: new Uint8Array(buf) }).promise
  let out = ''
  for (let i = 1; i <= doc.numPages && out.length < MAX; i++) {
    const page = await doc.getPage(i)
    const c = await page.getTextContent()
    let line = ''
    for (const it of c.items) {
      if (typeof it.str !== 'string') continue
      line += it.str + (it.hasEOL ? '\n' : ' ')
    }
    out += line.replace(/[ \t]+\n/g, '\n').replace(/ {2,}/g, ' ').trim() + '\n\n'
  }
  if (doc.destroy) doc.destroy()
  return out
}

async function docx(buf) {
  const m = await import('mammoth/mammoth.browser.js')
  const lib = m.default || m
  const r = await lib.extractRawText({ arrayBuffer: buf })
  return r.value || ''
}

export async function parseFile(f) {
  if (f.size > LIMIT) throw bad('File is larger than 25 MB')
  const e = ext(f.name)
  let t = ''
  try {
    if (e === 'txt' || e === '') t = await read(f, 'readAsText')
    else if (e === 'md' || e === 'markdown') t = stripMd(await read(f, 'readAsText'))
    else if (e === 'pdf') t = await pdf(await read(f, 'readAsArrayBuffer'))
    else if (e === 'docx') t = await docx(await read(f, 'readAsArrayBuffer'))
    else throw bad('Unsupported file type. Use TXT, MD, PDF or DOCX.')
  } catch (err) {
    if (err && err.known) throw err
    if (err && err.name === 'PasswordException') throw bad('This PDF is password protected')
    throw bad('Could not read ' + f.name)
  }
  t = String(t).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  return { text: t.slice(0, MAX), cut: t.length > MAX }
}
