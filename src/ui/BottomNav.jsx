import { House, BookOpen, Library, Mic, Settings } from 'lucide-react'

export const TABS = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'reader', label: 'Reader', Icon: BookOpen },
  { id: 'library', label: 'Library', Icon: Library },
  { id: 'voices', label: 'Voices', Icon: Mic },
  { id: 'settings', label: 'Settings', Icon: Settings }
]

export default function BottomNav({ route }) {
  const idx = Math.max(0, TABS.findIndex((t) => t.id === route))
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-in">
        <div className="nav-pill" style={{ transform: 'translateX(' + idx * 100 + '%)' }} aria-hidden="true">
          <i />
        </div>
        {TABS.map(({ id, label, Icon }) => (
          <a key={id} href={'#/' + id} aria-current={id === route ? 'page' : undefined}>
            <Icon size={22} strokeWidth={1.9} />
            <span>{label}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}
