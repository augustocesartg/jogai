import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import './adesivos.css'
import './tema-escuro.css'
import './plataforma/tema'
import { vigiarAtualizacoes } from './plataforma/atualizacao'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Cloudflare Web Analytics (visitas, países, aparelhos): só liga quando o token está em .env.production
const tokenAnalytics = import.meta.env.VITE_CF_BEACON
if (tokenAnalytics && import.meta.env.PROD) {
  const s = document.createElement('script')
  s.defer = true
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  s.dataset.cfBeacon = JSON.stringify({ token: tokenAnalytics, spa: false })
  document.head.appendChild(s)
}

if (import.meta.env.PROD) vigiarAtualizacoes()

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* sem service worker o site segue funcionando online */
    })
  })
}
