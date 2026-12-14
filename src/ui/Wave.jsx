const BARS = Array.from({ length: 24 }, (_, i) => ({
  d: ((i * 37) % 100) / 100,
  lo: 0.18 + ((i * 7) % 5) * 0.03,
  hi: 0.45 + Math.abs(Math.sin(i * 0.9)) * 0.55
}))

export default function Wave({ on }) {
  return (
    <div className={'wave' + (on ? ' on' : '')} aria-hidden="true">
      {BARS.map((b, i) => (
        <i key={i} style={{ '--d': -b.d + 's', '--lo': b.lo, '--hi': b.hi }} />
      ))}
    </div>
  )
}
