import { IconHash, IconZoomQuestion, IconFlag } from '@tabler/icons-react'
import { useState } from 'react'
import { Ajustes, BotoesJogar, CampoNome, ComoJogar, type Passo } from '../../components/ConfigJogo'
import { Mascote } from '../../components/Mascote'
import { FRASE } from '../../plataforma/catalogo'
import { nomeParaJogar } from '../../plataforma/preferencias'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, lerCartasUsadas, type ConfigAdivinhai } from './progresso'
import { RegrasAdivinhai } from './Regras'
import type { NivelBot } from './types'

const NIVEIS: { id: NivelBot; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'medio', nome: 'Médio' },
  { id: 'dificil', nome: 'Difícil' },
]

const PASSOS: Passo[] = [
  { Icone: IconHash, titulo: 'Escolha um número', texto: 'De 1 a 20, às cegas: cada um esconde uma pista ou uma surpresa.' },
  { Icone: IconZoomQuestion, titulo: 'Chute ou passe', texto: 'Descubra quem, o quê, onde ou quando a carta esconde.' },
  { Icone: IconFlag, titulo: 'Chegue antes do Mediador', texto: 'Com menos pistas você anda mais casas. Ele anda quando ninguém acerta.' },
]

interface Props {
  onJogar: (c: ConfigAdivinhai) => void
  onOnline: (nome: string) => void
  onSair: () => void
  /** há uma partida salva: mostra "Continuar partida" */
  onContinuar?: () => void
  /** onde a partida salva parou */
  ondeParou?: string
}

export function Configuracao({ onJogar, onOnline, onSair, onContinuar, ondeParou }: Props) {
  useVoltar(onSair)
  const [novato] = useState(() => lerCartasUsadas().length === 0)
  const [config, setConfig] = useState<ConfigAdivinhai>(lerConfig)
  // grava a cada ajuste: sair sem jogar não perde a escolha
  const atualizar = (parcial: Partial<ConfigAdivinhai>) => {
    const nova = { ...config, ...parcial }
    gravarConfig(nova)
    setConfig(nova)
  }
  const nivel = NIVEIS.find((n) => n.id === config.nivel)?.nome ?? ''
  const resumo = (config.bots === 0 ? 'Só você e o Mediador' : `${config.bots} ${config.bots === 1 ? 'robô' : 'robôs'}`) + ` · ${nivel}`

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
        <Mascote pose="detetive" tamanho={120} />
        <div>
          <h1>Adivinhaí</h1>
          <p className="sub">{FRASE.adivinhai}</p>
        </div>
      </div>

      <Ajustes haSalva={!!onContinuar} resumo={resumo}>
        <CampoNome />

        <div className="adv-campo">
          <span>Adversários (robôs)</span>
          <div className="adv-stepper">
            <button onClick={() => atualizar({ bots: Math.max(0, config.bots - 1) })} aria-label="Menos um robô" disabled={config.bots === 0}>−</button>
            <b>{config.bots}</b>
            <button onClick={() => atualizar({ bots: Math.min(5, config.bots + 1) })} aria-label="Mais um robô" disabled={config.bots === 5}>+</button>
          </div>
          {config.bots === 0 ? <small>Sem robôs, é você contra o Mediador.</small> : <small>Robôs são jogadores do próprio app. Eles jogam sozinhos.</small>}
        </div>

        <div className="adv-campo">
          <span>Dificuldade</span>
          <div className="chips">
            {NIVEIS.map((n) => (
              <button
                key={n.id}
                className={'chip' + (config.nivel === n.id ? ' ativo' : '')}
                aria-pressed={config.nivel === n.id}
                onClick={() => atualizar({ nivel: n.id })}
              >
                {n.nome}
              </button>
            ))}
          </div>
          <small>Define a força dos robôs e o quão difíceis são as cartas sorteadas.</small>
        </div>
      </Ajustes>

      <ComoJogar passos={PASSOS} novato={novato && !onContinuar}>
        <RegrasAdivinhai />
      </ComoJogar>

      <BotoesJogar onJogar={jogar} onContinuar={onContinuar} ondeParou={ondeParou} onOnline={online} />
    </main>
  )
}
