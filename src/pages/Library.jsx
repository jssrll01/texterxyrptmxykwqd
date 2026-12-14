import { useMemo, useState } from 'react'
import { Search, Play, Pencil, Trash2, FilePenLine, BookmarkPlus } from 'lucide-react'
import { useReady, SkeletonPage } from '../ui/Skeleton'
import Dialog from '../ui/Dialog'
import { toast } from '../lib/toast'
import { useLibrary, listen, renameText, removeItem, clearList, saveText } from '../lib/library'
import { saveDraft } from '../lib/draft'

const TABS = [['texts', 'Saved'], ['history', 'History'], ['sessions', 'Sessions']]
const EMPTY = {
  texts: 'No saved texts yet. Use Save on Home.',
  history: 'Texts you listen to appear here.',
  sessions: 'Use Save session in the Reader to keep your place.'
}
const when = (t) => {
  try {
    return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return ''
  }
}

export default function Library() {
  const ready = useReady()
  const lib = useLibrary()
  const [tab, setTab] = useState('texts')
  const [q, setQ] = useState('')
  const [ren, setRen] = useState(null)
  const [name, setName] = useState('')
  const [clr, setClr] = useState(false)
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return lib[tab].filter((x) => !k || (x.title + ' ' + x.text.slice(0, 2000)).toLowerCase().includes(k))
  }, [lib, tab, q])

  const edit = (x) => {
    saveDraft(x.text)
    window.location.hash = '#/home'
  }
  const doRename = () => {
    renameText(ren.id, name)
    setRen(null)
  }
  if (!ready) return <SkeletonPage />
  const label = TABS.find((t) => t[0] === tab)[1]
  return (
    <section className="page fade">
      <h1>Library</h1>
      <p className="sub">Saved texts, history and sessions.</p>
      <div className="seg" role="tablist" aria-label="Library sections">
        {TABS.map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>
      <div className="vtop" style={{ marginTop: 16 }}>
        <div className="srch">
          <Search size={18} />
          <input className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search library" />
        </div>
      </div>
      <div className="lhead">
        <span className="vsum" style={{ margin: 0 }}>{rows.length} of {lib[tab].length}</span>
        {lib[tab].length > 0 && <button className="btn ghost sm" onClick={() => setClr(true)}><Trash2 size={16} />Clear all</button>}
      </div>
      {lib[tab].length === 0 && <div className="empty"><p>{EMPTY[tab]}</p></div>}
      <div className="vlist">
        {rows.map((x) => (
          <div key={x.id} className="card vc">
            <div className="vi">
              <b>{x.title}</b>
              <small>{x.words.toLocaleString()} words · {when(x.at)}{tab === 'sessions' && typeof x.pct === 'number' ? ' · ' + x.pct + '%' : ''}</small>
            </div>
            <button className="ib sm" aria-label={(tab === 'sessions' ? 'Resume ' : 'Listen to ') + x.title} onClick={() => listen(x, tab === 'sessions' ? x.pos : 0)}><Play size={18} /></button>
            {tab === 'texts' && <button className="ib sm" aria-label={'Rename ' + x.title} onClick={() => { setRen(x); setName(x.title) }}><Pencil size={18} /></button>}
            {tab !== 'history' && <button className="ib sm" aria-label={'Edit ' + x.title} onClick={() => edit(x)}><FilePenLine size={18} /></button>}
            {tab === 'history' && <button className="ib sm" aria-label={'Save ' + x.title} onClick={() => { saveText(x.title, x.text); toast.success('Saved to Library') }}><BookmarkPlus size={18} /></button>}
            <button className="ib sm" aria-label={'Delete ' + x.title} onClick={() => { removeItem(tab, x.id); toast.info('Deleted') }}><Trash2 size={18} /></button>
          </div>
        ))}
      </div>
      <Dialog open={!!ren} title="Rename text" onClose={() => setRen(null)} actions={<><button className="btn ghost" onClick={() => setRen(null)}>Cancel</button><button className="btn" onClick={doRename}>Save</button></>}>
        <input className="inp" style={{ paddingLeft: 14 }} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} aria-label="Title" />
      </Dialog>
      <Dialog open={clr} title={'Clear ' + label.toLowerCase() + '?'} onClose={() => setClr(false)} actions={<><button className="btn ghost" onClick={() => setClr(false)}>Cancel</button><button className="btn" onClick={() => { clearList(tab); setClr(false) }}>Clear</button></>}>
        This removes every item in this list. It cannot be undone.
      </Dialog>
    </section>
  )
}
