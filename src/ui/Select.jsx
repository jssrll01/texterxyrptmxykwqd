import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export default function Select({ value, options, onChange, label }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [up, setUp] = useState(false)
  const root = useRef(null)
  const cur = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const show = () => {
    const r = root.current.getBoundingClientRect()
    setUp(window.innerHeight - r.bottom < 260 && r.top > 260)
    setHi(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const pick = (o) => {
    onChange(o.value)
    setOpen(false)
  }
  const key = (e) => {
    const k = e.key
    if (!open) {
      if (k === 'Enter' || k === ' ' || k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault()
        show()
      }
      return
    }
    if (k === 'Escape') setOpen(false)
    else if (k === 'ArrowDown') setHi((h) => Math.min(options.length - 1, h + 1))
    else if (k === 'ArrowUp') setHi((h) => Math.max(0, h - 1))
    else if ((k === 'Enter' || k === ' ') && options[hi]) pick(options[hi])
    else return
    e.preventDefault()
  }
  const click = (e) => {
    if (e.detail === 0) return
    if (open) setOpen(false)
    else show()
  }
  return (
    <div className="sel" ref={root}>
      <button type="button" className="sel-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={click} onKeyDown={key}>
        <span>{cur ? cur.label : 'Select'}</span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <ul className={'sel-list' + (up ? ' up' : '')} role="listbox">
          {options.map((o, i) => (
            <li key={o.value} role="option" aria-selected={o.value === value} className={i === hi ? 'hi' : ''} onPointerDown={(e) => { e.preventDefault(); pick(o) }} onMouseEnter={() => setHi(i)}>
              <span>{o.label}</span>
              {o.value === value && <Check size={16} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
