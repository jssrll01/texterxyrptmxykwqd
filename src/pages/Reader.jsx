import { Fragment, memo, useCallback, useEffect, useMemo, useState } from 'react'
import { Play, Pause, Square, SkipBack, SkipForward, RotateCcw, SlidersHorizontal, House, Save } from 'lucide-react'
import { useReady, SkeletonPage } from '../ui/Skeleton'
import Dialog from '../ui/Dialog'
import Slider from '../ui/Slider'
import Toggle from '../ui/Toggle'
import Wave from '../ui/Wave'
import { useSettings } from '../lib/settings'
import { useSpeech, getText, getState, toggle, stop, seek, play, replay, refresh } from '../lib/speech'
import { chunkText } from '../lib/chunker'
import { useVoices, voiceNotice } from '../lib/voices'
import { estimate, fmtTime } from '../lib/draft'
import { saveSession } from '../lib/library'
import { toast } from '../lib/toast'

const TG = [['highlightSentence', 'Highlight sentence'], ['highlightWord', 'Highlight word'], ['autoScroll', 'Auto-scroll'], ['visualizer', 'Sound wave'], ['keepAlive', 'Background keepalive']]

const Sentence = memo(function Sentence({ i, text, on, a, b, hs, hw }) {
  const w = on && hw && a >= 0 && b > a && b <= text.length
  return (
    <span data-i={i} className={'sn' + (on && hs ? ' on' : '')}>
      {w ? <>{text.slice(0, a)}<span className="wd">{text.slice(a, b)}</span>{text.slice(b)}</> : text}
    </span>
  )
})

export default function Reader() {
  const ready = useReady()
  const [s, set] = useSettings()
  const sp = useSpeech()
  const v = useVoices()
  const [tune, setTune] = useState(false)
  const text = getText()
  const chunks = useMemo(() => chunkText(text), [text])

  useEffect(() => {
    if (!ready || !s.autoScroll || sp.status !== 'playing') return
    const el = document.querySelector('[data-i="' + sp.index + '"]')
    if (!el) return
    const calm = s.motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
  }, [ready, sp.index, sp.status, s.autoScroll, s.motion])

  useEffect(() => {
    const k = (e) => {
      if (e.target !== document.body) return
      if (e.code === 'Space') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'ArrowRight') seek(getState().index + 1)
      else if (e.key === 'ArrowLeft') seek(getState().index - 1)
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [])

  const pick = useCallback((e) => {
    const el = e.target.closest ? e.target.closest('[data-i]') : null
    if (!el) return
    seek(Number(el.dataset.i))
    play()
  }, [])
  const tn = (p) => {
    set(p)
    refresh()
  }

  if (!ready) return <SkeletonPage />
  if (!sp.total) {
    return (
      <section className="page fade">
        <h1>Reader</h1>
        <div className="empty">
          <h2>Nothing to read yet</h2>
          <p>Add text on Home to start listening.</p>
          <a className="btn" href="#/home"><House size={18} />Go to Home</a>
        </div>
      </section>
    )
  }
  const on = sp.status === 'playing'
  const left = estimate(Math.max(0, text.length - sp.start) / 6, s.speed)
  let prev = 0
  return (
    <section className="page fade">
      <h1>Reader</h1>
      <p className="sub">{sp.title}</p>
      {voiceNotice(v) && <div className="note" style={{ marginTop: 16 }}>{voiceNotice(v)}</div>}
      {sp.error && <div className="note" style={{ marginTop: 16 }}>{sp.error}</div>}
      <div className="rd" onClick={pick}>
        {chunks.map((c, i) => {
          const gap = text.slice(prev, c.start)
          prev = c.end
          const hot = sp.status !== 'idle' && i === sp.index
          return (
            <Fragment key={i}>
              {gap}
              <Sentence i={i} text={c.text} on={hot} a={hot ? sp.wordStart - c.start : -1} b={hot ? sp.wordEnd - c.start : -1} hs={s.highlightSentence} hw={s.highlightWord} />
            </Fragment>
          )
        })}
      </div>
      <div className="dock">
        <div className="prog"><i style={{ transform: 'scaleX(' + (sp.index + 1) / sp.total + ')' }} /></div>
        <div className="dock-row">
          <span>{sp.index + 1} / {sp.total} · {sp.status === 'ended' ? 'Finished' : fmtTime(left) + ' left'}</span>
          {s.visualizer && <Wave on={on} />}
        </div>
        <div className="dock-ctl">
          <button className="ib" aria-label="Replay from start" onClick={replay}><RotateCcw size={20} /></button>
          <button className="ib" aria-label="Previous sentence" onClick={() => seek(sp.index - 1)}><SkipBack size={20} /></button>
          <button className="ib play" aria-label={on ? 'Pause' : sp.status === 'paused' ? 'Resume' : 'Play'} onClick={toggle}>{on ? <Pause size={24} /> : <Play size={24} />}</button>
          <button className="ib" aria-label="Next sentence" onClick={() => seek(sp.index + 1)}><SkipForward size={20} /></button>
          <button className="ib" aria-label="Stop" onClick={stop}><Square size={20} /></button>
          <button className="ib" aria-label="Playback settings" onClick={() => setTune(true)}><SlidersHorizontal size={20} /></button>
        </div>
      </div>
      <Dialog open={tune} title="Playback" onClose={() => setTune(false)} actions={<button className="btn" onClick={() => setTune(false)}>Done</button>}>
        <div className="stack" style={{ marginTop: 0 }}>
          <Slider label="Speed" value={s.speed} min={0.5} max={3} step={0.1} onChange={(x) => tn({ speed: x })} format={(x) => x.toFixed(1) + 'x'} />
          <Slider label="Pitch" value={s.pitch} min={0.5} max={2} step={0.1} onChange={(x) => tn({ pitch: x })} format={(x) => x.toFixed(1)} />
          <Slider label="Volume" value={s.volume} min={0} max={1} step={0.05} onChange={(x) => tn({ volume: x })} format={(x) => Math.round(x * 100) + '%'} />
          <Slider label="Pause between sentences" value={s.pauseMs} min={0} max={2000} step={100} onChange={(x) => set({ pauseMs: x })} format={(x) => x + ' ms'} />
          <button className="btn ghost" onClick={() => { saveSession(); toast.success('Session saved') }}><Save size={18} />Save session</button>
          {TG.map(([k, l]) => (
            <div className="row" key={k}><span>{l}</span><Toggle label={l} checked={s[k]} onChange={(x) => set({ [k]: x })} /></div>
          ))}
        </div>
      </Dialog>
    </section>
  )
}
