import { useRef } from 'react'

export default function Slider({ value, min = 0, max = 100, step = 1, onChange, label, format }) {
  const box = useRef(null)
  const clamp = (v) => Math.min(max, Math.max(min, v))
  const snap = (v) => clamp(Number((Math.round((v - min) / step) * step + min).toFixed(4)))
  const pct = max > min ? (clamp(value) - min) / (max - min) : 0
  const at = (x) => {
    const r = box.current.getBoundingClientRect()
    return snap(min + ((x - r.left) / r.width) * (max - min))
  }
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    onChange(at(e.clientX))
  }
  const move = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(at(e.clientX))
  }
  const key = (e) => {
    const big = (max - min) / 10
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }
    let v = null
    if (e.key === 'Home') v = min
    else if (e.key === 'End') v = max
    else if (d[e.key] !== undefined) v = snap(value + d[e.key])
    if (v === null) return
    e.preventDefault()
    onChange(v)
  }
  const text = format ? format(value) : String(value)
  return (
    <div className="sl">
      <div className="sl-top">
        <span>{label}</span>
        <b>{text}</b>
      </div>
      <div className="sl-track" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text} onPointerDown={down} onPointerMove={move} onKeyDown={key} style={{ '--p': pct }}>
        <div className="sl-in" ref={box}>
          <div className="sl-rail">
            <div className="sl-fill" />
          </div>
          <div className="sl-thumb" />
        </div>
      </div>
    </div>
  )
}
