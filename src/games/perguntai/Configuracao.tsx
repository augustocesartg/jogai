import { IconChartPie, IconCheck, IconCrown } from '@tabler/icons-react'
import { useState } from 'react'
import { Ajustes, BotoesJogar, CampoNome, ComoJogar, type Passo } from '../../components/ConfigJogo'
import { Mascote } from '../../components/Mascote'
import { FRASE } from '../../plataforma/catalogo'
import { nomeParaJogar } from '../../plataforma/preferencias'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, lerPerguntasVistas, type ConfigPerguntai } from './progresso'
import { RegrasPerguntai } from './Regras'
import type { NivelBot } from './types'

const NIVEIS: { id: NivelBot; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'medio', nome: 'Médio' },
  { id: 'dificil', nome: 'Difícil' },
]

const DURACOES: { fichas: number; nome: string; dica: string }[] = [
  { fichas: 3, nome: 'Curta', dica: '3 fichas' },
  { fichas: 4, nome: 'Média', dica: '4 fichas' },
  { fichas: 6, nome: 'Completa', dica: '6 fichas' },
]

const PASSOS: Passo[] = [
  { Icone: IconChartPie, titulo: 'Gire a roleta', texto: 'Ela sorteia uma de 6 categorias, ou a Coroa.' },
  { Icone: IconCheck, titulo: 'Acertou? Jogue de novo', texto: 'Cada acerto avança uma casa na sua trilha até a Coroa.' },
  { Icone: IconCrown, titulo: 'Na Coroa, ganhe a ficha', texto: 'Acerte a categoria que escolher. Vence quem juntar as fichas primeiro.' },
]

interface Props {
  onJogar: (c: ConfigPerguntai) => void
  onOnline: (nome: string) => void
  onSair: () => void
  /** há uma partida salva: mostra "Continuar partida" */
  onContinuar?: () => void
  /** onde a partida salva parou */
  ondeParou?: string
}

export function Configuracao({ onJogar, onOnline, onSair, onContinuar, ondeParou }: Props) {
  useVoltar(onSair)
  const [novato] = useState(() => lerPerguntasVistas().length === 0)
  const [config, setConfig] = useState<ConfigPerguntai>(lerConfig)
  // grava a cada ajuste: sair sem jogar não perde a escolha
  const atualizar = (parcial: Partial<ConfigPerguntai>) => {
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
          <h1>Perguntaí</h1>
          <p className="sub">{FRASE.perguntai}</p>
        </div>
      </div>

      <Ajustes haSalva={!!onContinuar} resumo={`${config.bots} ${config.bots === 1 ? 'robô' : 'robôs'} · ${nivel} · ${config.fichas} fichas`}>
        <CampoNome />

        <div className="adv-campo">
          <span>Adversários (robôs)</span>
          <div className="adv-stepper">
            <button onClick={() => atualizar({ bots: Math.max(1, config.bots - 1) })} aria-label="Menos um robô" disabled={config.bots === 1}>−</button>
            <b>{config.bots}</b>
            <button onClick={() => atualizar({ bots: Math.min(5, config.bots + 1) })} aria-label="Mais um robô" disabled={config.bots === 5}>+</button>
          </div>
          <small>Robôs são jogadores do próprio app. Eles jogam sozinhos.</small>
          {config.bots >= 2 && <small>Com 3 ou mais jogadores, quem chega à Coroa pode desafiar alguém para um duelo.</small>}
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
          <small>Define a força dos robôs e o quão difíceis são as perguntas.</small>
        </div>

        <div className="adv-campo">
          <span>Duração</span>
          <div className="chips">
            {DURACOES.map((d) => (
              <button key={d.fichas} className={'chip' + (config.fichas === d.fichas ? ' ativo' : '')} aria-pressed={config.fichas === d.fichas} onClick={() => atualizar({ fichas: d.fichas })}>
                {d.nome} · {d.dica}
              </button>
            ))}
          </div>
        </div>
      </Ajustes>

      <ComoJogar passos={PASSOS} novato={novato && !onContinuar}>
        <RegrasPerguntai />
      </ComoJogar>

      <BotoesJogar onJogar={jogar} onContinuar={onContinuar} ondeParou={ondeParou} onOnline={online} />
    </main>
  )
}
