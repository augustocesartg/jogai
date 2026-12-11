import { IconAlarm, IconCards, IconConfetti, IconDice, IconEyeOff, IconPlayerPause, IconPlayerTrackNext, IconPlayerTrackPrev, IconRepeat, IconRobot, IconVolume, IconVolumeOff, IconX, IconZoomQuestion } from '@tabler/icons-react'
import { IconScale } from '@tabler/icons-react'
import { BotaoRegras } from '../../components/BotaoRegras'
import { RegrasAdivinhai } from './Regras'
import { IconeCategoria } from '../../components/IconesCategoria'
import { ChuvaAdesivos } from '../../components/ChuvaAdesivos'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mascote } from '../../components/Mascote'
import { TEXTO_COMANDO } from './motor'
import { definirSom, somLigado, tocar, type Som } from './sons'
import { Tabuleiro, type Peao } from './Tabuleiro'
import { CATEGORIAS, CASAS, TOTAL_ITENS, type Acao } from './types'
import type { Visao } from './visao'

interface Aviso {
  id: number
  icone: ReactNode
  texto: string
  detalhe?: string
  tom: 'ok' | 'ruim' | 'comando' | 'info'
  ms: number
}

/** Sons correspondentes à transição de estado (eventos, pista revelada e fim de partida). */
function sonsDe(antes: Visao, depois: Visao, eu: number): Som[] {
  const lista: Som[] = []
  if (depois.seq === antes.seq) {
    if (antes.rodada.fase === 'escolher' && depois.rodada.fase === 'palpitar') lista.push('pista')
  } else {
    for (const ev of depois.eventos) {
      if (ev.tipo === 'comando') lista.push(ev.comando)
      else if (ev.tipo === 'erro') lista.push(ev.passou ? 'passou' : 'erro')
      else if (ev.tipo === 'acerto') lista.push('acerto')
      else if (ev.tipo === 'esgotou') lista.push('esgotou')
      else lista.push('rodada')
    }
  }
  if (depois.vencedor !== null && antes.vencedor === null) lista.push(depois.vencedor === eu ? 'vitoria' : 'derrota')
  return lista
}

/** Transforma os eventos da última ação em avisos que saltam na tela. */
function avisosDe(e: Visao, eu: number, mediadorAndou: boolean, proximoId: () => number): Aviso[] {
  const quem = (i: number) => (i === eu ? 'Você' : e.jogadores[i].nome)
  const med = mediadorAndou ? 'Mediador +1' : undefined
  const lista: Omit<Aviso, 'id'>[] = e.eventos.map((ev) => {
    if (ev.tipo === 'comando') {
      const n = quem(ev.jogador)
      if (ev.comando === 'perca') return { icone: <IconPlayerPause size={34} />, texto: `${n} perde a vez!`, detalhe: med, tom: 'ruim', ms: 1800 }
      if (ev.comando === 'avance2') return { icone: <IconPlayerTrackNext size={34} />, texto: `${n} avança 2 casas!`, detalhe: med, tom: 'ok', ms: 1800 }
      if (ev.comando === 'volte1') return { icone: <IconPlayerTrackPrev size={34} />, texto: `${n} volta 1 casa!`, detalhe: med, tom: 'ruim', ms: 1800 }
      return { icone: <IconRepeat size={34} />, texto: `${n} escolhe outro número!`, detalhe: med, tom: 'comando', ms: 1800 }
    }
    if (ev.tipo === 'acerto') return { icone: <IconConfetti size={34} />, texto: `${quem(ev.jogador)} acertou!`, detalhe: `+${ev.casas} casas`, tom: 'ok', ms: 2300 }
    if (ev.tipo === 'erro') {
      return { icone: ev.passou ? <IconEyeOff size={34} /> : <IconX size={34} />, texto: `${quem(ev.jogador)} ${ev.passou ? 'passou' : 'errou'}`, detalhe: med, tom: 'ruim', ms: 1500 }
    }
    if (ev.tipo === 'esgotou') return { icone: <IconAlarm size={34} />, texto: 'As 20 pistas acabaram!', detalhe: 'Ninguém acertou', tom: 'ruim', ms: 2100 }
    const cat = CATEGORIAS.find((c) => c.id === e.rodada.categoria)!
    return { icone: <IconCards size={34} />, texto: `Rodada ${ev.numero}`, detalhe: cat.nome, tom: 'info', ms: 1700 }
  })
  return lista.map((a) => ({ ...a, id: proximoId() }))
}

const COR_MEDIADOR = '#374151'

const FRASES_ACERTO = ['Mandou bem!', 'Na mosca!', 'Que faro!', 'Essa foi rápida!', 'Detetive de primeira!']
const FRASES_OUTRO = ['Essa passou perto…', 'Na próxima é sua!', 'Quase deu!', 'Fica de olho na próxima carta.']
/** Frase do mascote que muda a cada rodada, sem sortear na renderização. */
const frase = (lista: string[], rodada: number) => lista[rodada % lista.length]

interface Props {
  visao: Visao
  /** índice do jogador que está nesta tela */
  eu: number
  /** instante em que a jogada automática acontece (só no online) */
  fimEm?: number | null
  agir: (a: Acao) => void
  /** botão do fim da partida; null = quem decide é outra pessoa (mostra `esperaNova`) */
  onNova: (() => void) | null
  esperaNova?: string
  onSair: () => void
  rotuloSair?: string
  /** rodapé extra (ex.: aviso de conexão) */
  extra?: React.ReactNode
}

export function TelaPartida({ visao: estado, eu, fimEm, agir, onNova, esperaNova, onSair, rotuloSair = '← Sair', extra }: Props) {
  const [resumoFechado, setResumoFechado] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [festa, setFesta] = useState(false)
  const [som, setSom] = useState(somLigado)
  const contadorAviso = useRef(0)
  const anterior = useRef(estado)

  // sons, avisos e vibração a cada mudança de estado, venha ela de um bot local ou do servidor
  useEffect(() => {
    const antes = anterior.current
    anterior.current = estado
    if (antes === estado) return
    const sons = sonsDe(antes, estado, eu)
    if (sons.length > 0) tocar(sons)
    if (estado.seq === antes.seq) return
    if (estado.eventos.some((ev) => ev.tipo === 'acerto' && ev.jogador === eu)) {
      // oxlint-disable-next-line react/set-state-in-effect -- reação a um evento externo (jogada), não dá para derivar na renderização
      setFesta(true)
      setTimeout(() => setFesta(false), 2400)
    }
    const novos = avisosDe(estado, eu, estado.mediador > antes.mediador, () => ++contadorAviso.current)
    setAvisos((atual) => [...atual, ...novos].slice(-3))
    for (const n of novos) setTimeout(() => setAvisos((atual) => atual.filter((x) => x.id !== n.id)), n.ms)
    const meu = estado.eventos.some((ev) => 'jogador' in ev && ev.jogador === eu && (ev.tipo === 'acerto' || ev.tipo === 'comando'))
    if (meu && typeof navigator.vibrate === 'function') navigator.vibrate(70)
  }, [estado, eu])

  const r = estado.rodada
  const jogador = estado.jogadores[r.vez]
  const minhaVez = r.vez === eu && estado.vencedor === null

  const categoria = CATEGORIAS.find((c) => c.id === r.categoria)!
  const peoes: Peao[] = [
    ...estado.jogadores.map((j) => ({ id: j.id, rotulo: j.nome[0].toUpperCase(), cor: j.cor, pos: j.pos, nome: j.nome })),
    { id: 'mediador', rotulo: 'M', cor: COR_MEDIADOR, pos: estado.mediador, nome: 'Mediador' },
  ]

  const pistaAtual = r.atual !== null ? r.itens[r.atual - 1] : null
  const nomeVencedor =
    estado.vencedor === null ? '' : estado.vencedor === 'mediador' ? 'O Mediador' : estado.jogadores[estado.vencedor].nome
  const euVenci = estado.vencedor === eu

  return (
    <main className="jogo adv-jogo">
      <header className="barra">
        <button className="voltar" onClick={onSair}>{rotuloSair}</button>
        <span className="adv-rodada titulo-vez">
          <Mascote className="mascote-mini" pose={festa ? 'comemorando' : 'detetive'} tamanho={30} />
          Rodada {estado.rodadaNum}
        </span>
        <span className="barra-acoes">
        <BotaoRegras jogo="Adivinhaí"><RegrasAdivinhai /></BotaoRegras>
        <button
          className="adv-som"
          aria-label={som ? 'Desligar o som' : 'Ligar o som'}
          aria-pressed={som}
          onClick={() => {
            definirSom(!som)
            setSom(!som)
          }}
        >
          {som ? <IconVolume size={22} aria-hidden="true" /> : <IconVolumeOff size={22} aria-hidden="true" />}
        </button>
        </span>
      </header>

      <Tabuleiro peoes={peoes} legenda={<span className="adv-categoria"><IconeCategoria id={categoria.id} size={16} /> {categoria.nome}</span>} />

      <div className="adv-avisos" role="status" aria-live="assertive">
        {avisos.map((a) => (
          <div key={a.id} className={`adv-aviso tom-${a.tom}`} style={{ animationDuration: `${a.ms}ms` }}>
            <span className="adv-aviso-icone" aria-hidden="true">{a.icone}</span>
            <span>
              <strong>{a.texto}</strong>
              {a.detalhe && <small>{a.detalhe}</small>}
            </span>
          </div>
        ))}
      </div>

      <ul className="adv-placar" aria-label="Placar">
        {estado.jogadores.map((j, i) => (
          <li key={`${j.id}:${j.pos}`} className={(r.vez === i && r.fase !== 'fim' ? 'vez' : '') + (j.pos > 0 ? ' pulso' : '')}>
            <span className="adv-ponto" style={{ background: j.cor }} />
            {j.nome}{j.bot && <> <IconRobot className="bot" size={16} aria-label="bot" /></>}{i === eu && eu > 0 && j.nome !== 'Você' ? ' (você)' : ''} <b>{Math.min(j.pos, CASAS)}</b>
          </li>
        ))}
        <li key={`mediador:${estado.mediador}`} className={'adv-mediador' + (estado.mediador > 0 ? ' pulso' : '')}>
          <IconScale size={14} aria-hidden="true" />
          Mediador <b>{Math.min(estado.mediador, CASAS)}</b>
        </li>
      </ul>
      {estado.rodadaNum === 1 && estado.vencedor === null && (
        <p className="adv-explica">O Mediador é a carta: anda 1 casa a cada pista que não leva ao acerto.</p>
      )}

      {fimEm != null && estado.vencedor === null && !jogador.bot && <Contagem key={fimEm} fimEm={fimEm} fase={r.fase} />}

      <section className="adv-painel" aria-live="polite">
        {r.fase === 'escolher' && (
          <>
            <h2>{minhaVez ? 'Sua vez! Escolha um número' : `${jogador.nome} está escolhendo…`}</h2>
            <div className="adv-numeros">
              {Array.from({ length: TOTAL_ITENS }, (_, i) => i + 1).map((n) => {
                const usado = r.usados.includes(n)
                return (
                  <button
                    key={n}
                    className={usado ? 'usado' : ''}
                    disabled={usado || !minhaVez}
                    onClick={() => agir({ tipo: 'escolher', numero: n })}
                  >
                    {n}
                  </button>
                )
              })}
            </div>
          </>
        )}

        {r.fase === 'palpitar' && pistaAtual?.tipo === 'pista' && (
          <>
            <h2>Pista {r.atual}</h2>
            <p className="adv-pista" key={`pista-${estado.rodadaNum}-${r.atual}`}>{pistaAtual.texto}</p>
            {minhaVez ? (
              <FormPalpite
                key={`palpite-${estado.rodadaNum}-${r.usados.length}`}
                numerico={r.categoria === 'ano'}
                onPalpite={(texto) => agir({ tipo: 'palpitar', texto })}
                onPassar={() => agir({ tipo: 'passar' })}
              />
            ) : (
              <p className="adv-espera">{jogador.nome} está pensando…</p>
            )}
          </>
        )}

        {r.fase === 'fim' && (
          <>
            <p className="adv-resposta-rotulo">A resposta era</p>
            <p className="adv-resposta">{r.resposta}</p>
            {r.resultado?.tipo === 'acerto' && (
              <p className="adv-resultado ok">
                {estado.jogadores[r.resultado.jogador].nome} acertou e avança {r.resultado.casas} casas!
              </p>
            )}
            {r.resultado?.tipo === 'esgotou' && (
              <p className="adv-resultado">As 20 pistas acabaram e ninguém acertou. O Mediador agradece!</p>
            )}
            {r.resultado?.tipo === 'acerto' && r.resultado.jogador === eu && (
              <div className="reacao">
                <Mascote pose="comemorando" tamanho={56} />
                <p className="balao">{frase(FRASES_ACERTO, estado.rodadaNum)}</p>
              </div>
            )}
            {r.resultado?.tipo === 'acerto' && r.resultado.jogador !== eu && (
              <div className="reacao">
                <Mascote pose="detetive" tamanho={56} />
                <p className="balao">{frase(FRASES_OUTRO, estado.rodadaNum)}</p>
              </div>
            )}
            {estado.vencedor === null && (
              <button className="primario" onClick={() => agir({ tipo: 'proxima' })}>Próxima rodada</button>
            )}
          </>
        )}
      </section>

      {r.usados.length > (r.fase === 'palpitar' ? 1 : 0) && r.fase !== 'fim' && (
        <section className="adv-reveladas">
          <h3>Pistas reveladas</h3>
          <ol>
            {[...r.usados].reverse().map((n) => {
              const item = r.itens[n - 1]
              // a pista da vez já está em destaque no painel acima
              if (!item || (r.fase === 'palpitar' && n === r.atual)) return null
              return (
                <li key={n} className={item.tipo === 'comando' ? 'comando' : ''}>
                  <b>{n}</b>{' '}
                  {item.tipo === 'pista' ? item.texto : <><IconDice size={16} aria-hidden="true" /> {TEXTO_COMANDO[item.comando]}</>}
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <section className="adv-historico">
        <h3>Últimas jogadas</h3>
        <ul>
          {[...estado.historico].reverse().slice(0, 5).map((h, i) => (
            <li key={`${estado.historico.length - i}`}>{h}</li>
          ))}
          {estado.historico.length === 0 && <li>A partida começou. Boa sorte!</li>}
        </ul>
      </section>

      {estado.vencedor !== null && resumoFechado && (
        <div className="adv-fimbarra">
          <strong>{euVenci ? 'Você venceu!' : `${nomeVencedor} venceu!`}</strong>
          {onNova ? (
            <button className="primario" onClick={onNova}>Jogar de novo</button>
          ) : (
            <span className="adv-espera">{esperaNova}</span>
          )}
        </div>
      )}

      {estado.vencedor !== null && !resumoFechado && (
        <div className="vitoria-fundo" role="dialog" aria-modal="true" aria-label="Fim da partida">
          {euVenci && <ChuvaAdesivos Icone={IconZoomQuestion} onde="no Adivinhaí" />}
          <div className="vitoria-tela">
            <Mascote pose={euVenci ? 'comemorando' : 'detetive'} tamanho={150} />
            <h2>{euVenci ? 'Você venceu!' : `${nomeVencedor} venceu!`}</h2>
            <p>{euVenci ? 'Mandou bem nas pistas.' : estado.vencedor === 'mediador' ? 'Dessa vez o Mediador levou.' : 'Boa partida!'}</p>
            <ul className="adv-final">
              {[
                ...estado.jogadores.map((j) => ({ nome: j.nome, pos: j.pos, cor: j.cor })),
                { nome: 'Mediador', pos: estado.mediador, cor: COR_MEDIADOR },
              ]
                .sort((a, b) => b.pos - a.pos)
                .map((p) => (
                  <li key={p.nome}>
                    <span className="adv-ponto" style={{ background: p.cor }} />
                    {p.nome} <b>{Math.min(p.pos, CASAS)}</b>
                  </li>
                ))}
            </ul>
            {onNova ? (
              <button className="primario" onClick={onNova}>Jogar de novo</button>
            ) : (
              <p className="adv-espera">{esperaNova}</p>
            )}
            <button className="secundario" onClick={() => setResumoFechado(true)}>Ver tabuleiro</button>
            <button className="voltar" onClick={onSair}>Sair</button>
          </div>
        </div>
      )}
      {extra}
    </main>
  )
}

function FormPalpite({
  numerico,
  onPalpite,
  onPassar,
}: {
  numerico: boolean
  onPalpite: (texto: string) => void
  onPassar: () => void
}) {
  const [texto, setTexto] = useState('')
  return (
    <form
      className="adv-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (texto.trim()) onPalpite(texto)
      }}
    >
      <input
        autoFocus
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={numerico ? 'Qual é o ano?' : 'Qual é o seu palpite?'}
        inputMode={numerico ? 'numeric' : 'text'}
        autoComplete="off"
        autoCapitalize="sentences"
        aria-label="Seu palpite"
      />
      <div className="adv-form-botoes">
        <button type="submit" className="primario" disabled={!texto.trim()}>Chutar</button>
        <button type="button" className="secundario" onClick={onPassar}>Passar</button>
      </div>
    </form>
  )
}

function Contagem({ fimEm, fase }: { fimEm: number; fase: string }) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.ceil((fimEm - agora) / 1000))
  return (
    <p className={'adv-contagem' + (s <= 8 ? ' urgente' : '')} role="timer">
      {fase === 'fim' ? `Próxima rodada em ${s}s` : `⏳ ${s}s`}
    </p>
  )
}
