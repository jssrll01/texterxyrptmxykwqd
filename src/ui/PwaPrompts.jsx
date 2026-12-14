import { useEffect } from 'react'
import { RefreshCw, Download, X } from 'lucide-react'
import { usePwa, applyUpdate, dismissPwa, promptInstall, isIos } from '../lib/pwa'
import { toast } from '../lib/toast'

export function UpdateBanner() {
  const p = usePwa()
  useEffect(() => {
    if (p.offlineReady) {
      toast.success('Ready to use offline')
      dismissPwa('offlineReady')
    }
  }, [p.offlineReady])
  if (!p.needRefresh) return null
  return (
    <div className="upd" role="alert">
      <RefreshCw size={18} />
      <span>A new version is ready.</span>
      <button className="btn sm" onClick={applyUpdate}>Update</button>
      <button aria-label="Later" onClick={() => dismissPwa('needRefresh')}>
        <X size={16} />
      </button>
    </div>
  )
}

export function InstallButton() {
  const p = usePwa()
  if (p.installed) return <p className="sub">Texter is installed.</p>
  if (p.canInstall) {
    return (
      <button className="btn" onClick={() => promptInstall()}>
        <Download size={18} />
        Install app
      </button>
    )
  }
  return <p className="sub">{isIos() ? 'To install, tap Share, then Add to Home Screen.' : 'To install, use your browser menu and choose Install app or Add to Home screen.'}</p>
}
