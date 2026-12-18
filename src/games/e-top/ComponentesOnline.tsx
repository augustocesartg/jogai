import { useEffect, useState } from 'react'
import type { PropsLobby, PropsPartidaOnline } from '../../plataforma/jogo'
import { MIN_JOGADORES } from '../../plataforma/online/protocolo'
import { gravarVistas, lerVistas } from './progresso'
import { MAX_BOTS, MS_JANELA } from './servidor'
import { TelaPartida } from './TelaPartida'
import type { Acao, NivelBot } from './types'
import type { Visao } from './visao'

const NIVEIS: { id: NivelBot; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'medio', nome: 'Médio' },
  { id: 'dificil', nome: 'Difícil' },
]
const DURACOES = [
  { cartas: 3, nome: 'Rápida · 3 cartas' },
  { cartas: 4, nome: 'Normal · 4 cartas' },
]

/** Opções do anfitrião na sala de espera: bots, duração e botão de começar. */
export function Lobby({ humanos, onIniciar }: PropsLobby) {
  const [bots, setBots] = useState(0)
  const [nivel, setNivel] = useState<NivelBot>('medio')
  const [cartas, setCartas] = useState(4)
  const podeIniciar = humanos + bots >= MIN_JOGADORES

  return (
    <>
      <div className="adv-campo">
        <span>Completar com robôs</span>
        <div className="adv-stepper">
          <button onClick={() => setBots(Math.max(0, bots - 1))} aria-label="Menos um robô" disabled={bots === 0}>−</button>
          <b>{bots}</b>
          <button onClick={() => setBots(Math.min(MAX_BOTS, bots + 1))} aria-label="Mais um robô" disabled={bots >= MAX_BOTS}>+</button>
        </div>
      </div>
      {bots > 0 && (
        <div className="adv-campo">
          <span>Nível dos robôs</span>
          <div className="chips">
            {NIVEIS.map((n) => (
              <button key={n.id} className={'chip' + (nivel === n.id ? ' ativo' : '')} aria-pressed={nivel === n.id} onClick={() => setNivel(n.id)}>
                {n.nome}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="adv-campo">
        <span>Cartas para vencer</span>
        <div className="chips">
          {DURACOES.map((d) => (
            <button key={d.cartas} className={'chip' + (cartas === d.cartas ? ' ativo' : '')} aria-pressed={cartas === d.cartas} onClick={() => setCartas(d.cartas)}>
              {d.nome}
            </button>
          ))}
        </div>
      </div>
      <button className="primario adv-jogar" disabled={!podeIniciar} onClick={() => onIniciar({ bots, nivel, cartas })}>
        Começar partida
      </button>
      {!podeIniciar && <small>Precisa de pelo menos {MIN_JOGADORES} jogadores (você pode completar com robôs).</small>}
    </>
  )
}

export function PartidaOnline({ visao, eu, presentes, fimEm, agir, onNova, esperaNova, onSair, rotuloSair, extra }: PropsPartidaOnline) {
  const v = visao as Visao
  // a carta da rodada entra na memória do aparelho, junto com as do modo solo
  const cartaId = v.carta.id
  useEffect(() => {
    gravarVistas([...lerVistas().filter((id) => id !== cartaId), cartaId])
  }, [cartaId])
  return (
    <TelaPartida
      estado={v}
      eu={eu}
      presentes={presentes}
      janelaMs={MS_JANELA}
      agir={(a: Acao) => agir(a)}
      onNova={onNova}
      esperaNova={esperaNova}
      onSair={onSair}
      rotuloSair={rotuloSair}
      extra={extra}
      proximaEm={v.fase === 'fimRodada' ? fimEm : null}
    />
  )
}
