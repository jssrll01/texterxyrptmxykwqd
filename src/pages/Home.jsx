import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, ClipboardPaste, Trash2, FileText, BookOpen, Save, Upload } from 'lucide-react'
import { useReady, SkeletonPage } from '../ui/Skeleton'
import Dialog from '../ui/Dialog'
import { toast } from '../lib/toast'
import { useSettings } from '../lib/settings'
import { useSpeech, load, play, getText } from '../lib/speech'
import { useVoices, voiceNotice } from '../lib/voices'
import { loadDraft, saveDraft, MAX_CHARS, countWords, estimate, fmtTime } from '../lib/draft'
import { saveText } from '../lib/library'
import { parseFile } from '../lib/parsers'

const SAMPLE = 'Texter reads your text aloud. Choose a voice, adjust the speed, and listen while you do something else. Tap any sentence in the reader to jump to it.'

export default function Home() {
  const ready = useReady()
  const [s] = useSettings()
  const sp = useSpeech()
  const v = useVoices()
  const [txt, setTxt] = useState(loadDraft)
  const [ask, setAsk] = useState(false)
  const last = useRef(txt)
  const words = useMemo(() => countWords(txt), [txt])

  useEffect(() => {
    last.current = txt
    const t = setTimeout(() => saveDraft(txt), 400)
    return () => clearTimeout(t)
  }, [txt])
  useEffect(() => () => saveDraft(last.current), [])

  const edit = (t) => {
    if (t.length > MAX_CHARS) {
      toast.info('Text was trimmed to ' + MAX_CHARS.toLocaleString() + ' characters.')
      setTxt(t.slice(0, MAX_CHARS))
    } else setTxt(t)
  }
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (!t) return toast.info('Clipboard is empty')
      return edit(txt ? txt + '\n' + t : t)
    } catch {
      return toast.error('Clipboard access was blocked. Paste into the box instead.')
    }
  }
  const listen = () => {
    const t = txt.trim()
    if (!t) return toast.info('Type or paste some text first')
    const same = getText() === txt && sp.status !== 'idle' && sp.status !== 'ended'
    if (!same) load(txt, t.slice(0, 48).replace(/\s+/g, ' '))
    play()
    window.location.hash = '#/reader'
    return undefined
  }

  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const upl = async (e) => {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const r = await parseFile(f)
      if (!r.text) toast.error('No readable text found in this file')
      else {
        edit(r.text)
        toast.success('Loaded ' + f.name + (r.cut ? ' (trimmed)' : ''))
      }
    } catch (err) {
      toast.error(err && err.message ? err.message : 'Could not read this file')
    }
    setBusy(false)
  }
  const keep = () => {
    if (!txt.trim()) return toast.info('Type or paste some text first')
    saveText('', txt)
    return toast.success('Saved to Library')
  }
  if (!ready) return <SkeletonPage />
  const note = voiceNotice(v)
  return (
    <section className="page fade">
      <h1>Texter</h1>
      <p className="sub">Type or paste text, then press listen.</p>
      <div className="stack">
        {note && <div className="note">{note}</div>}
        {sp.total > 0 && (
          <a className="card cont" href="#/reader">
            <BookOpen size={22} />
            <span>
              <b>Continue reading</b>
              <small>{sp.title} · sentence {sp.index + 1} of {sp.total}</small>
            </span>
          </a>
        )}
        <div className="card">
          <textarea className="ta big" value={txt} onChange={(e) => edit(e.target.value)} placeholder="Type or paste your text here" aria-label="Text to read" />
          <div className="meta">
            <span>{words.toLocaleString()} words · {txt.length.toLocaleString()} characters</span>
            <span>{words ? '~' + fmtTime(estimate(words, s.speed)) : ''}</span>
          </div>
          <div className="ctl">
            <button className="btn" onClick={listen}><Play size={18} />Listen</button>
            <button className="btn ghost" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()}><Upload size={18} />{busy ? 'Reading' : 'Upload'}</button>
            <input ref={fileRef} type="file" accept=".txt,.md,.markdown,.pdf,.docx" hidden onChange={upl} />
            <button className="btn ghost" onClick={paste}><ClipboardPaste size={18} />Paste</button>
            <button className="btn ghost" onClick={keep}><Save size={18} />Save</button>
            <button className="btn ghost" onClick={() => edit(SAMPLE)}><FileText size={18} />Sample</button>
            <button className="btn ghost ic" aria-label="Clear text" disabled={!txt} onClick={() => setAsk(true)}><Trash2 size={18} /></button>
          </div>
        </div>
      </div>
      <Dialog open={ask} title="Clear text?" onClose={() => setAsk(false)} actions={<><button className="btn ghost" onClick={() => setAsk(false)}>Cancel</button><button className="btn" onClick={() => { setTxt(''); setAsk(false) }}>Clear</button></>}>
        This removes the text from the box. Saved texts are not affected.
      </Dialog>
    </section>
  )
}
