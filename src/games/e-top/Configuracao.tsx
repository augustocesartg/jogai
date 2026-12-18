import { IconMessageCircle, IconHandStop, IconCards } from '@tabler/icons-react'
import { useState } from 'react'
import { Ajustes, BotoesJogar, CampoNome, ComoJogar, type Passo } from '../../components/ConfigJogo'
import { Mascote } from '../../components/Mascote'
import { FRASE } from '../../plataforma/catalogo'
import { nomeParaJogar } from '../../plataforma/preferencias'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, lerVistas, type ConfigETop } from './progresso'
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

const PASSOS: Passo[] = [
  { Icone: IconMessageCircle, titulo: 'Palpite ou blefe', texto: 'Diga algo que esteja no Top 10 do tema. Ou invente com firmeza.' },
  { Icone: IconHandStop, titulo: 'Desconfiou? “Não é top!”', texto: 'Se a pessoa blefou, ela perde um coração. Se não, quem perde é você.' },
  { Icone: IconCards, titulo: 'Junte as cartas', texto: 'Quem pega o blefe ou sobra por último leva a carta da rodada.' },
]

interface Props {
  onJogar: (c: ConfigETop) => void
  onSair: () => void
  /** há uma partida salva: mostra "Continuar partida" */
  onContinuar?: () => void
  /** onde a partida salva parou */
  ondeParou?: string
  onOnline: (nome: string) => void
}

export function Configuracao({ onJogar, onOnline, onSair, onContinuar, ondeParou }: Props) {
  useVoltar(onSair)
  const [novato] = useState(() => lerVistas().length === 0)
  const [config, setConfig] = useState<ConfigETop>(lerConfig)
  // grava a cada ajuste: sair sem jogar não perde a escolha
  const atualizar = (parcial: Partial<ConfigETop>) => {
    const nova = { ...config, ...parcial }
    gravarConfig(nova)
    setConfig(nova)
  }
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

      <Ajustes haSalva={!!onContinuar} resumo={`${config.bots} ${config.bots === 1 ? 'robô' : 'robôs'} · ${nivel} · ${config.cartas} cartas`}>
        <CampoNome />

        <div className="adv-campo">
          <span>Adversários (robôs)</span>
          <div className="adv-stepper">
            <button onClick={() => atualizar({ bots: Math.max(1, config.bots - 1) })} aria-label="Menos um robô" disabled={config.bots === 1}>−</button>
            <b>{config.bots}</b>
            <button onClick={() => atualizar({ bots: Math.min(9, config.bots + 1) })} aria-label="Mais um robô" disabled={config.bots === 9}>+</button>
          </div>
          <small>Robôs são jogadores do próprio app. Eles jogam sozinhos.</small>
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
          <small>Quanto os robôs sabem de cada lista e o quanto desconfiam dos seus palpites.</small>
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

      <ComoJogar passos={PASSOS} novato={novato && !onContinuar}>
        <RegrasETop />
      </ComoJogar>

      <BotoesJogar onJogar={jogar} onContinuar={onContinuar} ondeParou={ondeParou} onOnline={online} />
    </main>
  )
}
