import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, Trash2 } from 'lucide-react'
import { useReady, SkeletonPage } from '../ui/Skeleton'
import Toggle from '../ui/Toggle'
import Slider from '../ui/Slider'
import Select from '../ui/Select'
import Dialog from '../ui/Dialog'
import { InstallButton } from '../ui/PwaPrompts'
import { toast } from '../lib/toast'
import { useSettings, resetSettings } from '../lib/settings'
import { useLibrary, clearList, resetStats } from '../lib/library'
import { exportBackup, importBackup } from '../lib/backup'
import { remove, usage } from '../lib/storage'
import { fmtTime } from '../lib/draft'

const opt = (a) => a.map(([value, label]) => ({ value, label }))
const THEMES = opt([['light', 'Light'], ['dark', 'Dark'], ['sepia', 'Sepia']])
const ACCENTS = opt([['violet', 'Violet'], ['blue', 'Blue'], ['teal', 'Teal'], ['rose', 'Rose'], ['amber', 'Amber']])
const FONTS = opt([['serif', 'Serif (Literata)'], ['sans', 'Sans (Inter)']])
const MOTION = opt([['auto', 'Follow system'], ['off', 'Reduce motion']])
const TG = [['highlightSentence', 'Highlight sentence'], ['highlightWord', 'Highlight word'], ['autoScroll', 'Auto-scroll'], ['visualizer', 'Sound wave'], ['keepAlive', 'Background keepalive']]
const x = (v) => v.toFixed(1)

export default function Settings() {
  const ready = useReady()
  const [s, set] = useSettings()
  const lib = useLibrary()
  const [ask, setAsk] = useState('')
  const file = useRef(null)

  const exp = () => {
    try {
      const n = exportBackup()
      toast.success('Backup saved (' + Math.max(1, Math.round(n / 1024)) + ' KB)')
    } catch {
      toast.error('Could not create the backup')
    }
  }
  const imp = async (e) => {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      const n = await importBackup(f)
      toast.success('Backup restored (' + n + ' new items)')
    } catch (err) {
      toast.error(err && err.message ? err.message : 'Import failed')
    }
  }
  const yes = () => {
    if (ask === 'reset') {
      resetSettings()
      toast.success('Settings reset')
    }
    if (ask === 'wipe') {
      ;['texts', 'history', 'sessions'].forEach((k) => clearList(k))
      resetStats()
      ;['draft', 'resume', 'resume.pos'].forEach((k) => remove(k))
      toast.success('All data deleted')
    }
    setAsk('')
  }

  if (!ready) return <SkeletonPage />
  const st = lib.stats
  const items = [
    ['Time listened', fmtTime(st.seconds / 60)],
    ['Texts finished', st.finished],
    ['Listens started', st.listens],
    ['Characters read', st.chars.toLocaleString()],
    ['Saved texts', lib.texts.length],
    ['Sessions', lib.sessions.length]
  ]
  return (
    <section className="page fade">
      <h1>Settings</h1>
      <p className="sub">Playback, theme and accessibility.</p>
      <div className="stack">
        <div className="card">
          <h2>Appearance</h2>
          <div className="fld"><span>Theme</span><Select label="Theme" value={s.theme} options={THEMES} onChange={(v) => set({ theme: v })} /></div>
          <div className="fld"><span>Accent color</span><Select label="Accent color" value={s.accent} options={ACCENTS} onChange={(v) => set({ accent: v })} /></div>
          <div className="fld"><span>Motion</span><Select label="Motion" value={s.motion} options={MOTION} onChange={(v) => set({ motion: v })} /></div>
        </div>
        <div className="card">
          <h2>Reading view</h2>
          <div className="fld"><span>Font</span><Select label="Reader font" value={s.readerFont} options={FONTS} onChange={(v) => set({ readerFont: v })} /></div>
          <div className="stack">
            <Slider label="Font size" value={s.fontSize} min={14} max={32} step={1} onChange={(v) => set({ fontSize: v })} format={(v) => v + ' px'} />
            <Slider label="Line height" value={s.lineHeight} min={1.3} max={2.2} step={0.1} onChange={(v) => set({ lineHeight: v })} format={x} />
          </div>
        </div>
        <div className="card">
          <h2>Playback</h2>
          <div className="stack">
            <Slider label="Speed" value={s.speed} min={0.5} max={3} step={0.1} onChange={(v) => set({ speed: v })} format={(v) => x(v) + 'x'} />
            <Slider label="Pitch" value={s.pitch} min={0.5} max={2} step={0.1} onChange={(v) => set({ pitch: v })} format={x} />
            <Slider label="Volume" value={s.volume} min={0} max={1} step={0.05} onChange={(v) => set({ volume: v })} format={(v) => Math.round(v * 100) + '%'} />
            <Slider label="Pause between sentences" value={s.pauseMs} min={0} max={2000} step={100} onChange={(v) => set({ pauseMs: v })} format={(v) => v + ' ms'} />
            {TG.map(([k, l]) => (
              <div className="row solo" key={k}><span>{l}</span><Toggle label={l} checked={s[k]} onChange={(v) => set({ [k]: v })} /></div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>Statistics</h2>
          <div className="stats">
            {items.map(([l, v]) => (
              <div className="stat" key={l}><b>{v}</b><small>{l}</small></div>
            ))}
          </div>
          <p className="sub" style={{ marginTop: 12 }}>Storage used: {Math.round(usage() / 1024)} KB</p>
        </div>
        <div className="card">
          <h2>Backup</h2>
          <p className="sub">Export saved texts, history, sessions and settings to a file, or restore from one. Imports are merged and never overwrite what you have.</p>
          <div className="ctl">
            <button className="btn" onClick={exp}><Download size={18} />Export</button>
            <button className="btn ghost" onClick={() => file.current && file.current.click()}><Upload size={18} />Import</button>
            <input ref={file} type="file" accept=".json,application/json" hidden onChange={imp} />
          </div>
        </div>
        <div className="card">
          <h2>Background listening</h2>
          <p className="sub">Speech usually continues in a background tab on desktop Chrome and Edge. Locking the screen often stops it, especially on iPhone and many Android phones. Background keepalive helps on some devices but is never guaranteed. Reopen the app and press play to continue from the current sentence.</p>
        </div>
        <div className="card">
          <h2>App</h2>
          <InstallButton />
          <div className="ctl">
            <button className="btn ghost" onClick={() => setAsk('reset')}><RotateCcw size={18} />Reset settings</button>
            <button className="btn ghost" onClick={() => setAsk('wipe')}><Trash2 size={18} />Delete all data</button>
          </div>
        </div>
      </div>
      <Dialog open={!!ask} title={ask === 'wipe' ? 'Delete all data?' : 'Reset settings?'} onClose={() => setAsk('')} actions={<><button className="btn ghost" onClick={() => setAsk('')}>Cancel</button><button className="btn" onClick={yes}>Confirm</button></>}>
        {ask === 'wipe' ? 'This deletes saved texts, history, sessions, statistics and your draft. Export a backup first if you want to keep them.' : 'This restores every setting to its default. Your texts are not affected.'}
      </Dialog>
    </section>
  )
}
