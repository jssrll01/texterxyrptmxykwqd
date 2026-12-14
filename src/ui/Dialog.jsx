import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

const FOCUS = 'button:not([disabled]), input, textarea, [tabindex="0"]'

export default function Dialog({ open, title, onClose, children, actions }) {
  const box = useRef(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    if (!open) return undefined
    const prev = document.activeElement
    const first = box.current && box.current.querySelector(FOCUS)
    if (first) first.focus()
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close.current()
      } else if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll(FOCUS)
        if (!f.length) return
        const a = f[0]
        const z = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          z.focus()
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      if (prev && prev.focus) prev.focus()
    }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className="dlg-back" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dlg" role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <div className="dlg-head">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="dlg-body">{children}</div>
        {actions && <div className="dlg-act">{actions}</div>}
      </div>
    </div>,
    document.body
  )
}
