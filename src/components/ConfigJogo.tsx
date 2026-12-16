import { IconAdjustmentsHorizontal, IconChevronDown, IconWorld } from '@tabler/icons-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { gravarNome, lerNome } from '../plataforma/preferencias'
import { Confirmar } from './Janela'

/** Ajustes da partida recolhidos: o resumo mostra o que vale; abrir revela os controles. */
export function Ajustes({ resumo, haSalva, children }: { resumo: string; haSalva?: boolean; children: ReactNode }) {
  return (
    <details className="ajustes">
      <summary>
        <span className="ajustes-resumo">
          {/* com uma partida salva, o resumo poderia parecer ser dela */}
          {haSalva && <small>Nova partida</small>}
          {resumo}
        </span>
        <span className="ajustes-abrir">
          <IconAdjustmentsHorizontal size={18} aria-hidden="true" /> Ajustar
        </span>
      </summary>
      <div className="ajustes-corpo">{children}</div>
    </details>
  )
}

export interface Passo {
  Icone: ComponentType<{ size?: number }>
  titulo: string
  texto: string
}

/** Na primeira vez, três passos à vista ensinam o jogo; depois, as regras ficam recolhidas. */
export function ComoJogar({ passos, novato, children }: { passos: Passo[]; novato: boolean; children: ReactNode }) {
  return (
    <>
      {novato && (
        <ol className="passos" aria-label="O jogo em três passos">
          {passos.map(({ Icone, titulo, texto }) => (
            <li key={titulo}>
              <span className="passo-icone" aria-hidden="true"><Icone size={24} /></span>
              <span>
                <strong>{titulo}</strong>
                <small>{texto}</small>
              </span>
            </li>
          ))}
        </ol>
      )}
      <details className="adv-regras">
        <summary>{novato ? 'Regras completas' : 'Como jogar'} <IconChevronDown size={18} aria-hidden="true" /></summary>
        {children}
      </details>
    </>
  )
}

/** "Seu nome": o mesmo em todos os jogos e no convite online (também fica em Configurações). */
export function CampoNome() {
  const [nome, setNome] = useState(lerNome)
  return (
    <label className="adv-campo">
      <span>Seu nome</span>
      <input
        value={nome}
        maxLength={16}
        placeholder="Você"
        autoComplete="nickname"
        onChange={(e) => {
          setNome(e.target.value)
          gravarNome(e.target.value)
        }}
      />
    </label>
  )
}

interface PropsBotoes {
  onJogar: () => void
  /** há uma partida salva: "Continuar" vira o botão principal e começar outra pede confirmação */
  onContinuar?: () => void
  onOnline?: () => void
  rotuloContinuar?: string
  /** onde a partida salva parou ("Carta 2 · 3 corações") */
  ondeParou?: string
  rotuloNova?: string
}

/** Botões de começar, presos no pé da tela no celular (perto do polegar). */
export function BotoesJogar({ onJogar, onContinuar, onOnline, ondeParou, rotuloContinuar = 'Continuar partida ▶', rotuloNova = 'Nova partida' }: PropsBotoes) {
  const [confirmar, setConfirmar] = useState(false)
  return (
    <div className={'rodape-jogar' + (onContinuar && onOnline ? ' com-salva' : '')}>
      {onContinuar && (
        <button className="primario adv-jogar" onClick={onContinuar}>
          {rotuloContinuar}
          {ondeParou && <small>{ondeParou}</small>}
        </button>
      )}
      <button
        className={(onContinuar ? 'secundario' : 'primario') + ' adv-jogar'}
        onClick={() => (onContinuar ? setConfirmar(true) : onJogar())}
      >
        {onContinuar ? rotuloNova : 'Jogar'}
      </button>
      {onOnline && (
        <button className="secundario" onClick={onOnline}>
          <IconWorld size={20} aria-hidden="true" /> {onContinuar ? 'Jogar online' : 'Jogar online com amigos'}
        </button>
      )}
      {confirmar && (
        <Confirmar
          titulo="Começar outra?"
          texto="A partida salva será descartada."
          sim="Começar outra"
          nao="Continuar a salva"
          onNao={() => setConfirmar(false)}
          onSim={() => {
            setConfirmar(false)
            onJogar()
          }}
        />
      )}
    </div>
  )
}
