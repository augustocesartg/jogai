import { useState } from 'react'
import { ehIOS } from './ehIOS'

const CHAVE = 'jogai:dicaInstalar'

function deveMostrar(): boolean {
  try {
    if (localStorage.getItem(CHAVE) === 'fechada') return false
  } catch {
    return false
  }
  const instalado =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    matchMedia('(display-mode: standalone)').matches
  return !instalado && ehIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)
}

export function DicaInstalar() {
  const [visivel, setVisivel] = useState(deveMostrar)
  if (!visivel) return null

  function fechar() {
    try {
      localStorage.setItem(CHAVE, 'fechada')
    } catch {
      /* sem armazenamento: some só nesta visita */
    }
    setVisivel(false)
  }

  return (
    <aside className="dica-instalar" aria-label="Instalar o Jogaí">
      <span className="dica-instalar-icone" aria-hidden="true">📲</span>
      <p>
        <strong>Instale o Jogaí no iPhone</strong>
        Toque em <b>Compartilhar</b> <span aria-hidden="true">(⬆︎)</span> e depois em <b>Adicionar à Tela de Início</b>.
      </p>
      <button className="dica-instalar-fechar" onClick={fechar} aria-label="Fechar dica">
        ✕
      </button>
    </aside>
  )
}
