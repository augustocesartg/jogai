import type { ReactNode } from 'react'
import { useDialogo } from './dialogo'

/** Resultado da partida por cima da tela. `onFechar` (Esc) mostra a partida terminada por baixo. */
export function FimDeJogo({ rotulo = 'Fim da partida', chuva, onFechar, children }: { rotulo?: string; chuva?: ReactNode; onFechar: () => void; children: ReactNode }) {
  const { caixa, aoTecla } = useDialogo(onFechar)
  return (
    <div className="vitoria-fundo">
      {chuva}
      <div ref={caixa} className="vitoria-tela" role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1} onKeyDown={aoTecla}>
        {children}
      </div>
    </div>
  )
}
