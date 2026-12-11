import { IconWorld } from '@tabler/icons-react'
import { useState } from 'react'
import { Mascote } from '../../components/Mascote'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, type ConfigETop } from './progresso'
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

  function jogar() {
    const final = { ...config, nome: config.nome.trim() || 'Você' }
    gravarConfig(final)
    onJogar(final)
  }

  function online() {
    const nome = config.nome.trim() || 'Você'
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
          <p className="sub">Diga o que está no Top 10. Blefe, conteste e não perca os corações</p>
        </div>
      </div>

      <details className="adv-regras">
        <summary>Como jogar</summary>
        <ul>
          <li>Cada rodada tem uma carta com um tema, como “Maiores países do mundo em território”. Só a carta sabe as 10 respostas.</li>
          <li>Na sua vez, diga algo que está no Top 10 (sem repetir) ou passe. Quem passa sai da rodada, mas não perde nada.</li>
          <li>Depois de cada palpite, qualquer um ainda na rodada pode gritar <b>Não é top!</b></li>
          <li>Contestou e acertou? Quem palpitou perde um coração e você ganha a carta. Contestou e errou? Você perde um coração e sai da rodada.</li>
          <li>Se todo mundo passar, quem sobrar leva a carta. Quem diz o décimo item sem ser contestado também leva.</li>
          <li>Sem corações, você está fora. Vence quem juntar as cartas primeiro ou quem for o último com corações.</li>
        </ul>
      </details>

      <label className="adv-campo">
        <span>Seu nome</span>
        <input value={config.nome} maxLength={16} placeholder="Você" onChange={(e) => atualizar({ nome: e.target.value })} />
      </label>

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

      <div className="adv-ctas">
        {onContinuar && <button className="primario adv-jogar" onClick={onContinuar}>Continuar partida ▶</button>}
        <button className={(onContinuar ? 'secundario' : 'primario') + ' adv-jogar'} onClick={jogar}>
          {onContinuar ? 'Nova partida' : 'Jogar'}
        </button>
        <button className="secundario" onClick={online}><IconWorld size={20} aria-hidden="true" /> Jogar online com amigos</button>
      </div>
    </main>
  )
}
