import { useState, useSyncExternalStore } from 'react'
import { avisoAtual, instalar, ouvirAviso } from './avisoInstalar'
import { ehAndroid, ehIOS } from './ehIOS'

const CHAVE = 'jogai:dicaInstalar'

function fechadaAntes(): boolean {
  try {
    return localStorage.getItem(CHAVE) === 'fechada'
  } catch {
    return true
  }
}

function instalado(): boolean {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    matchMedia('(display-mode: standalone)').matches
  )
}

export function DicaInstalar() {
  const [fechada, setFechada] = useState(() => fechadaAntes() || instalado())
  const aviso = useSyncExternalStore(ouvirAviso, avisoAtual)
  if (fechada) return null

  const { userAgent, platform, maxTouchPoints } = navigator
  // Android: só quando o navegador libera a instalação (Firefox não libera, aí não aparece)
  const android = aviso !== null && ehAndroid(userAgent)
  const iphone = !android && ehIOS(userAgent, platform, maxTouchPoints)
  if (!android && !iphone) return null

  function fechar() {
    try {
      localStorage.setItem(CHAVE, 'fechada')
    } catch {
      /* sem armazenamento: some só nesta visita */
    }
    setFechada(true)
  }

  return (
    <aside className="dica-instalar" aria-label="Instalar o Jogaí">
      <span className="dica-instalar-icone" aria-hidden="true">📲</span>
      {android ? (
        <p>
          <strong>Instale o Jogaí</strong>
          Fica na tela inicial e abre como um app, até sem internet.
          <button className="dica-instalar-botao" onClick={() => void instalar()}>
            Instalar
          </button>
        </p>
      ) : (
        <p>
          <strong>Instale o Jogaí no iPhone</strong>
          Toque em <b>Compartilhar</b> <span aria-hidden="true">(⬆︎)</span> e depois em <b>Adicionar à Tela de Início</b>.
        </p>
      )}
      <button className="dica-instalar-fechar" onClick={fechar} aria-label="Fechar dica">
        ✕
      </button>
    </aside>
  )
}
