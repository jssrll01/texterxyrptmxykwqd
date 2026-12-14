import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/literata'
import './styles/tokens.css'
import './styles/base.css'
import './styles/ui.css'
import { registerPwa } from './lib/pwa'
import { startTracking } from './lib/library'
import ErrorBoundary from './ui/ErrorBoundary'
import App from './App'
import { installRestrictions } from './lib/restrictions'
import { applySettings } from './lib/settings'
import { subscribeStatus } from './lib/storage'
import { toast } from './lib/toast'

applySettings()
let seen = ''
subscribeStatus((s) => {
  const k = [s.available, s.full, s.corrupt.join()].join('|')
  if (k === seen) return
  seen = k
  if (!s.available) toast.error('Storage is unavailable. Changes will not be kept after you close the app.')
  else if (s.full) toast.error('Storage is full. Delete saved texts in Library to keep saving.')
  else if (s.corrupt.length) toast.info('Some saved data was damaged and was reset. A copy was kept.')
})
installRestrictions()
registerPwa()
startTracking()

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
