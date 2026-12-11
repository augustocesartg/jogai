import { useState } from 'react'
import { Ajustes, BotoesJogar, CampoNome } from '../../components/ConfigJogo'
import { Mascote } from '../../components/Mascote'
import { FRASE } from '../../plataforma/catalogo'
import { nomeParaJogar } from '../../plataforma/preferencias'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, type ConfigETop } from './progresso'
import { RegrasETop } from './Regras'
import type { NivelBot } from './types'

const NIVEIS: { id: NivelBot; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'medio', nome: 'Médio' },
  { id: 'dificil', nome: 'Difícil' },
]

const DURACOES: { cartas: number; nome: string }[] = [
  { cartas: 3, nome: 'Curta · 3 cartas' },
  { cartas: 4, nome: 'Normal · 4 cartas' },
]

interface Props {
  onJogar: (c: ConfigETop) => void
  onSair: () => void
  /** há uma partida salva: mostra "Continuar partida" */
  onContinuar?: () => void
  onOnline: (nome: string) => void
}

export function Configuracao({ onJogar, onOnline, onSair, onContinuar }: Props) {
  useVoltar(onSair)
  const [config, setConfig] = useState<ConfigETop>(lerConfig)
  const atualizar = (parcial: Partial<ConfigETop>) => setConfig((c) => ({ ...c, ...parcial }))
  const nivel = NIVEIS.find((n) => n.id === config.nivel)?.nome ?? ''

  function jogar() {
    const final = { ...config, nome: nomeParaJogar() }
    gravarConfig(final)
    onJogar(final)
  }

  function online() {
    const nome = nomeParaJogar()
    gravarConfig({ ...config, nome })
    onOnline(nome)
  }

  return (
    <main className="config adv-config">
      <button className="voltar" onClick={onSair}>← Início</button>
      <div className="config-topo">
        <Mascote pose="boas-vindas" tamanho={120} />
        <div>
          <h1>É top</h1>
          <p className="sub">{FRASE.etop}</p>
        </div>
      </div>

      <Ajustes resumo={`${config.bots} ${config.bots === 1 ? 'bot' : 'bots'} · ${nivel} · ${config.cartas} cartas`}>
        <CampoNome />

        <div className="adv-campo">
          <span>Adversários (bots)</span>
          <div className="adv-stepper">
            <button onClick={() => atualizar({ bots: Math.max(1, config.bots - 1) })} aria-label="Menos um bot" disabled={config.bots === 1}>−</button>
            <b>{config.bots}</b>
            <button onClick={() => atualizar({ bots: Math.min(9, config.bots + 1) })} aria-label="Mais um bot" disabled={config.bots === 9}>+</button>
          </div>
        </div>

        <div className="adv-campo">
          <span>Dificuldade</span>
          <div className="chips">
            {NIVEIS.map((n) => (
              <button key={n.id} className={'chip' + (config.nivel === n.id ? ' ativo' : '')} aria-pressed={config.nivel === n.id} onClick={() => atualizar({ nivel: n.id })}>
                {n.nome}
              </button>
            ))}
          </div>
          <small>Quanto os bots sabem de cada lista e o quanto desconfiam dos seus palpites.</small>
        </div>

        <div className="adv-campo">
          <span>Duração</span>
          <div className="chips">
            {DURACOES.map((d) => (
              <button key={d.cartas} className={'chip' + (config.cartas === d.cartas ? ' ativo' : '')} aria-pressed={config.cartas === d.cartas} onClick={() => atualizar({ cartas: d.cartas })}>
                {d.nome}
              </button>
            ))}
          </div>
        </div>
      </Ajustes>

      <details className="adv-regras">
        <summary>Como jogar</summary>
        <RegrasETop />
      </details>

      <BotoesJogar onJogar={jogar} onContinuar={onContinuar} onOnline={online} />
    </main>
  )
}
