import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useSolarStore } from './store/useSolarStore'

if (import.meta.env.DEV) {
  ;(window as unknown as { __helios?: unknown }).__helios = { store: useSolarStore }
}

createRoot(document.getElementById('root')!).render(<App />)
