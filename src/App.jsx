import { Suspense, lazy, useEffect, useState } from 'react'
import BottomNav, { TABS } from './ui/BottomNav'
import ToastHost from './ui/ToastHost'
import { UpdateBanner } from './ui/PwaPrompts'
import { SkeletonPage } from './ui/Skeleton'

const pages = {
  home: lazy(() => import('./pages/Home')),
  reader: lazy(() => import('./pages/Reader')),
  library: lazy(() => import('./pages/Library')),
  voices: lazy(() => import('./pages/Voices')),
  settings: lazy(() => import('./pages/Settings'))
}

const idxOf = (id) => TABS.findIndex((t) => t.id === id)

function readRoute() {
  const id = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  return idxOf(id) >= 0 ? id : 'home'
}

export default function App() {
  const [nav, setNav] = useState(() => ({ route: readRoute(), dir: 'r' }))

  useEffect(() => {
    const on = () =>
      setNav((p) => {
        const r = readRoute()
        if (r === p.route) return p
        return { route: r, dir: idxOf(r) < idxOf(p.route) ? 'l' : 'r' }
      })
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    const el = document.getElementById('stage')
    if (el) el.scrollTop = 0
  }, [nav.route])

  const Page = pages[nav.route]
  return (
    <div className="app">
      <main id="stage" className="stage">
        <div key={nav.route} className={'pw ' + nav.dir}>
          <Suspense fallback={<SkeletonPage />}>
            <Page />
          </Suspense>
        </div>
      </main>
      <BottomNav route={nav.route} />
      <ToastHost />
      <UpdateBanner />
    </div>
  )
}
