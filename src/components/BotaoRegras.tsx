import { IconHelp } from '@tabler/icons-react'
import { useState, type ReactNode } from 'react'
import { Janela } from './Janela'

/** "?" no topo da partida: abre as regras numa janela, sem sair do jogo. */
export function BotaoRegras({ jogo, children }: { jogo: string; children: ReactNode }) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <button className="adv-som botao-regras" aria-label={`Como jogar ${jogo}`} aria-haspopup="dialog" onClick={() => setAberta(true)}>
        <IconHelp size={22} aria-hidden="true" />
      </button>
      {aberta && (
        <Janela titulo={`Como jogar ${jogo}`} onFechar={() => setAberta(false)}>
          <div className="adv-regras-janela">{children}</div>
        </Janela>
      )}
    </>
  )
}
