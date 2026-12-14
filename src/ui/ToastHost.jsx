import { useEffect, useState } from 'react'
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { subscribe, dismiss } from '../lib/toast'

const ICONS = { success: CircleCheck, error: TriangleAlert, info: Info }

export default function ToastHost() {
  const [list, setList] = useState([])
  useEffect(() => subscribe(setList), [])
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => {
        const Icon = ICONS[t.type] || Info
        return (
          <div key={t.id} className={'toast ' + t.type}>
            <Icon size={18} />
            <span>{t.message}</span>
            <button aria-label="Dismiss" onClick={() => dismiss(t.id)}>
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
