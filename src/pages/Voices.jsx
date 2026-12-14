import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Star, Play, Square, Check } from 'lucide-react'
import { useReady, SkeletonPage } from '../ui/Skeleton'
import Select from '../ui/Select'
import Toggle from '../ui/Toggle'
import { useSettings } from '../lib/settings'
import { useVoices, voiceNotice, pickVoice } from '../lib/voices'
import { getState, pause, refresh } from '../lib/speech'

const HELLO = 'Hello. This is a preview of this voice.'
let dn = null

function langName(code) {
  const c = code.replace('_', '-')
  try {
    dn = dn || new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' })
    const n = dn.of(c)
    return n && n !== c ? n + ' (' + c + ')' : c
  } catch {
    return c
  }
}

export default function Voices() {
  const ready = useReady()
  const [s, set] = useSettings()
  const v = useVoices()
  const [q, setQ] = useState('')
  const [lang, setLang] = useState('all')
  const [favOnly, setFavOnly] = useState(false)
  const [busy, setBusy] = useState('')
  const live = useRef(false)
  const tok = useRef(0)

  useEffect(
    () => () => {
      if (live.current && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    },
    []
  )

  const opts = useMemo(() => {
    const codes = [...new Set(v.voices.map((x) => x.lang))].sort()
    return [{ value: 'all', label: 'All languages' }, ...codes.map((c) => ({ value: c, label: langName(c) }))]
  }, [v.voices])

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    const fav = new Set(s.favorites)
    return v.voices
      .filter((x) => (lang === 'all' || x.lang === lang) && (!favOnly || fav.has(x.voiceURI)) && (!k || (x.name + ' ' + x.lang).toLowerCase().includes(k)))
      .sort((a, b) => (fav.has(b.voiceURI) ? 1 : 0) - (fav.has(a.voiceURI) ? 1 : 0) || a.name.localeCompare(b.name))
  }, [v.voices, q, lang, favOnly, s.favorites])

  const cur = pickVoice(v.voices, s.voiceURI, s.lang)

  const preview = (x) => {
    const api = window.speechSynthesis
    tok.current++
    const id = tok.current
    if (busy === x.voiceURI) {
      api.cancel()
      live.current = false
      setBusy('')
      return
    }
    if (getState().status === 'playing') pause()
    api.cancel()
    const u = new SpeechSynthesisUtterance(HELLO)
    u.voice = x
    u.lang = x.lang
    u.rate = s.speed
    u.pitch = s.pitch
    u.volume = s.volume
    const done = () => {
      if (id !== tok.current) return
      live.current = false
      setBusy('')
    }
    u.onend = done
    u.onerror = done
    live.current = true
    setBusy(x.voiceURI)
    setTimeout(() => {
      if (id === tok.current) api.speak(u)
    }, 60)
  }
  const use = (x) => {
    set({ voiceURI: x.voiceURI, lang: x.lang })
    refresh()
  }
  const fav = (x) => set({ favorites: s.favorites.includes(x.voiceURI) ? s.favorites.filter((u) => u !== x.voiceURI) : [...s.favorites, x.voiceURI] })

  if (!ready) return <SkeletonPage />
  const note = voiceNotice(v)
  return (
    <section className="page fade">
      <h1>Voices</h1>
      <p className="sub">{cur ? 'Active: ' + cur.name : 'Choose and preview voices.'}</p>
      {note && <div className="note" style={{ marginTop: 16 }}>{note}</div>}
      {v.voices.length > 0 && (
        <>
          <div className="vtop">
            <div className="srch">
              <Search size={18} />
              <input className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search voices" aria-label="Search voices" />
            </div>
            <Select label="Language" value={lang} options={opts} onChange={setLang} />
            <div className="row solo"><span>Favorites only</span><Toggle label="Favorites only" checked={favOnly} onChange={setFavOnly} /></div>
          </div>
          <p className="vsum">{list.length} of {v.voices.length} voices</p>
          <div className="vlist">
            {list.map((x, i) => {
              const on = !!cur && cur.voiceURI === x.voiceURI && cur.name === x.name
              const f = s.favorites.includes(x.voiceURI)
              const p = busy === x.voiceURI
              return (
                <div key={x.voiceURI + i} className={'card vc' + (on ? ' sel' : '')}>
                  <div className="vi">
                    <b>{x.name}</b>
                    <small>{langName(x.lang)}{x.localService ? '' : ' · online'}</small>
                  </div>
                  <button className={'ib sm' + (f ? ' fav' : '')} aria-label={(f ? 'Remove favorite ' : 'Favorite ') + x.name} aria-pressed={f} onClick={() => fav(x)}>
                    <Star size={20} fill={f ? 'currentColor' : 'none'} />
                  </button>
                  <button className="ib sm" aria-label={(p ? 'Stop preview of ' : 'Preview ') + x.name} onClick={() => preview(x)}>
                    {p ? <Square size={18} /> : <Play size={18} />}
                  </button>
                  <button className={'btn sm' + (on ? '' : ' ghost')} aria-pressed={on} onClick={() => use(x)}>
                    {on && <Check size={16} />}
                    {on ? 'Active' : 'Use'}
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
