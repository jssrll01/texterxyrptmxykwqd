import { useEffect, useState } from 'react'

export function useReady(ms = 280) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), ms)
    return () => clearTimeout(t)
  }, [ms])
  return ready
}

export function Sk({ w = '100%', h = 16, r }) {
  return <div className="sk" style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />
}

export function SkeletonPage() {
  return (
    <div className="page" role="status" aria-label="Loading">
      <Sk w="48%" h={30} />
      <div style={{ height: 12 }} />
      <Sk w="72%" h={14} />
      <div className="sk-stack">
        <Sk h={96} r={16} />
        <Sk h={96} r={16} />
        <Sk h={96} r={16} />
      </div>
    </div>
  )
}
