import { IconFlag } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { CASAS } from './types'

export interface Peao {
  id: string
  rotulo: string
  cor: string
  pos: number
  nome: string
}

function PeaoMarca({ p }: { p: Peao }) {
  return (
    <span className={'adv-peao' + (p.id === 'mediador' ? ' mediador' : '')} style={{ background: p.cor }} title={`${p.nome}: casa ${p.pos}`}>
      {p.rotulo}
    </span>
  )
}

/** `legenda` fica na linha do início, à direita (ex.: a categoria da rodada) */
export function Tabuleiro({ peoes, legenda }: { peoes: Peao[]; legenda?: ReactNode }) {
  const porCasa = (n: number) => peoes.filter((p) => Math.min(p.pos, CASAS) === n)

  return (
    <div className="adv-tab">
      <div className="adv-inicio">
        {/* a posição de cada um já é lida no rótulo das casas */}
        <span className="adv-inicio-peoes" aria-hidden="true">
          <span>Início</span>
          {porCasa(0).map((p) => (
            <PeaoMarca key={p.id} p={p} />
          ))}
        </span>
        {legenda && <span className="adv-legenda">{legenda}</span>}
      </div>
      <div className="adv-casas" role="img" aria-label={peoes.map((p) => `${p.nome} na casa ${p.pos}`).join(', ')}>
        {Array.from({ length: CASAS }, (_, i) => i + 1).map((n) => (
          <div key={n} className={'adv-casa' + (n === CASAS ? ' meta' : '') + (n % 5 === 0 ? ' marco' : '')}>
            <span className="adv-num">{n === CASAS ? <IconFlag size={18} aria-label="chegada" /> : n}</span>
            <div className="adv-peoes">
              {porCasa(n).map((p) => (
                <PeaoMarca key={p.id} p={p} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
