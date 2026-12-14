import { getSettings, setSettings } from './settings'
import { getLibrary, importLibrary } from './library'

const MAX = 20 * 1024 * 1024

export function exportBackup() {
  const L = getLibrary()
  const o = {
    app: 'texter',
    version: 1,
    exported: new Date().toISOString(),
    settings: getSettings(),
    texts: L.texts,
    history: L.history,
    sessions: L.sessions,
    stats: L.stats
  }
  const blob = new Blob([JSON.stringify(o)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'texter-backup-' + new Date().toISOString().slice(0, 10) + '.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return blob.size
}

export async function importBackup(file) {
  if (file.size > MAX) throw new Error('Backup file is too large')
  let o = null
  try {
    o = JSON.parse(await file.text())
  } catch {
    throw new Error('This is not a valid backup file')
  }
  if (!o || typeof o !== 'object' || o.app !== 'texter') throw new Error('This is not a Texter backup')
  if (o.settings && typeof o.settings === 'object' && !Array.isArray(o.settings)) setSettings(o.settings)
  return importLibrary(o)
}
