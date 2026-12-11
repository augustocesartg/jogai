import { IconWorld } from '@tabler/icons-react'
import { useState } from 'react'
import { Mascote } from '../../components/Mascote'
import { useVoltar } from '../../plataforma/voltar'
import { gravarConfig, lerConfig, type ConfigAdivinhai } from './progresso'
import { CASAS, type NivelBot } from './types'

const NIVEIS: { id: NivelBot; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'medio', nome: 'Médio' },
  { id: 'dificil', nome: 'Difícil' },
]

interface Props {
  onJogar: (c: ConfigAdivinhai) => void
  onOnline: (nome: string) => void
  onSair: () => void
  /** há uma partida salva: mostra "Continuar partida" */
  onContinuar?: () => void
}

export function Configuracao({ onJogar, onOnline, onSair, onContinuar }: Props) {
  useVoltar(onSair)
  const [config, setConfig] = useState<ConfigAdivinhai>(lerConfig)
  const atualizar = (parcial: Partial<ConfigAdivinhai>) => setConfig((c) => ({ ...c, ...parcial }))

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
        <Mascote pose="detetive" tamanho={120} />
        <div>
          <h1>Adivinhaí</h1>
          <p className="sub">Quanto menos pistas, mais casas você avança</p>
        </div>
      </div>

      <details className="adv-regras">
        <summary>Como jogar</summary>
        <ul>
          <li>Cada rodada tem uma carta secreta: pessoa, lugar, coisa, ano ou mundo digital.</li>
          <li>Na sua vez, escolha um número de 1 a 20 para ouvir uma pista, e então dê um palpite ou passe.</li>
          <li>Quem acerta avança <b>20 − pistas usadas</b> casas. Menos pistas, mais casas!</li>
          <li>O <b>Mediador</b> também tem um peão e avança a cada pista que não leva ao acerto (1 casa; com 3 ou mais jogadores ele anda um pouco mais devagar, para ficar justo).</li>
          <li>Alguns números escondem comandos: perca a vez, avance 2, volte 1 ou escolha outro número.</li>
          <li>Quem chegar à casa {CASAS} primeiro vence, jogador ou Mediador.</li>
        </ul>
      </details>

      <label className="adv-campo">
        <span>Seu nome</span>
        <input
          value={config.nome}
          maxLength={16}
          placeholder="Você"
          onChange={(e) => atualizar({ nome: e.target.value })}
        />
      </label>

      <div className="adv-campo">
        <span>Adversários (bots)</span>
        <div className="adv-stepper">
          <button onClick={() => atualizar({ bots: Math.max(0, config.bots - 1) })} aria-label="Menos um bot" disabled={config.bots === 0}>−</button>
          <b>{config.bots}</b>
          <button onClick={() => atualizar({ bots: Math.min(5, config.bots + 1) })} aria-label="Mais um bot" disabled={config.bots === 5}>+</button>
        </div>
        {config.bots === 0 && <small>Sem bots, é você contra o Mediador.</small>}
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
        <small>Define a força dos bots e o quão difíceis são as cartas sorteadas.</small>
      </div>

      <div className="adv-ctas">
        {onContinuar && (
          <button className="primario adv-jogar" onClick={onContinuar}>Continuar partida ▶</button>
        )}
        <button className={(onContinuar ? 'secundario' : 'primario') + ' adv-jogar'} onClick={jogar}>
          {onContinuar ? 'Nova partida' : 'Jogar'}
        </button>
      </div>
      <button className="secundario" onClick={online}><IconWorld size={20} aria-hidden="true" /> Jogar online com amigos</button>

    </main>
  )
}
