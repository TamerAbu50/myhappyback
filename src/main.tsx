import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/app.css'
import App from './App'
import { seedIfEmpty } from './db/seed'
import { startAutoBackup } from './lib/sync'
import { startUpdates } from './lib/update'

// Speicher als dauerhaft markieren, damit iOS/Browser ihn nicht automatisch räumt.
navigator.storage?.persist?.()
startUpdates()

seedIfEmpty().finally(() => {
  startAutoBackup()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
