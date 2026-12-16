import { IconCards, IconCheck, IconHandStop, IconHeart, IconHeartBroken, IconHeartFilled, IconListNumbers, IconRobot } from '@tabler/icons-react'
import { useAtalhos } from '../../plataforma/atalhos'
import { nomeNoPlacar } from '../../plataforma/nomes'
import { FimDeJogo } from '../../components/FimDeJogo'
import { BotaoRegras } from '../../components/BotaoRegras'
import { BotaoSom } from '../../components/BotaoSom'
import { RegrasETop } from './Regras'
import { ChuvaAdesivos } from '../../components/ChuvaAdesivos'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mascote } from '../../components/Mascote'
import { normalizarPalpite } from '../adivinhai/palpite'
import { jaDito, podemContestar } from './motor'
import { tocar, type Som } from './sons'
import type { Acao, Estado } from './types'

interface Aviso {
  id: number
  icone: ReactNode
  texto: string
  detalhe?: string
  tom: 'ok' | 'ruim' | 'info' | 'comando'
  ms: number
}

const quemDe = (e: Estado, eu: number) => (i: number) => (i === eu ? 'Você' : e.jogadores[i].nome)

function sonsDe(antes: Estado, depois: Estado, eu: number): Som[] {
  const lista: Som[] = []
  if (depois.seq === antes.seq) return lista
  for (const ev of depois.eventos) {
    if (ev.tipo === 'palpite') lista.push('palpite')
    else if (ev.tipo === 'contestou') {
      const bom = ev.contestador === eu ? ev.certa : ev.autor === eu ? !ev.certa : true
      lista.push('contesta', bom ? 'certo' : 'errado')
    }
    else if (ev.tipo === 'carta') lista.push('carta')
  }
  if (depois.fase === 'palpitar' && depois.vez === eu && (antes.vez !== eu || antes.fase !== 'palpitar')) lista.push('vez')
  if (depois.vencedor !== null && antes.vencedor === null) lista.push(depois.vencedor === eu ? 'vitoria' : 'derrota')
  return lista
}

function avisosDe(e: Estado, eu: number, proximoId: () => number): Aviso[] {
  const quem = quemDe(e, eu)
  const lista: Omit<Aviso, 'id'>[] = []
  for (const ev of e.eventos) {
    if (ev.tipo === 'passou') lista.push({ icone: <IconHandStop size={34} />, texto: `${quem(ev.jogador)} passou`, tom: 'info', ms: 1500 })
    else if (ev.tipo === 'contestou' && !ev.certa) {
      lista.push({ icone: <IconCheck size={34} />, texto: `“${ev.texto}” é top!`, detalhe: `${quem(ev.contestador)} errou a contestação e perde um coração`, tom: 'ruim', ms: 2600 })
    } else if (ev.tipo === 'eliminado') lista.push({ icone: <IconHeartBroken size={34} />, texto: `${quem(ev.jogador)} está fora!`, tom: 'ruim', ms: 2200 })
  }
  return lista.map((a) => ({ ...a, id: proximoId() }))
}

/** Frase do resultado da rodada. */
function textoResultado(e: Estado, eu: number): string {
  const r = e.resultado
  const quem = quemDe(e, eu)
  if (!r) return ''
  if (r.tipo === 'contestacao') {
    return `${quem(r.contestador)} contestou e acertou: “${r.texto}” não é top. ${quem(r.autor)} perde um coração e ${quem(r.contestador) === 'Você' ? 'você leva' : `${quem(r.contestador)} leva`} a carta.`
  }
  if (r.tipo === 'sobrou') return `Todo mundo passou. ${r.jogador === eu ? 'Você ficou e leva' : `${quem(r.jogador)} ficou e leva`} a carta.`
  return `Os 10 foram ditos! ${r.jogador === eu ? 'Você disse o último e leva' : `${quem(r.jogador)} disse o último e leva`} a carta.`
}

function reacaoDe(e: Estado, eu: number): { texto: string; alegre: boolean } | null {
  const r = e.resultado
  if (!r) return null
  if (r.tipo === 'contestacao' && r.contestador === eu) return { texto: 'Peguei no blefe!', alegre: true }
  if (r.tipo === 'contestacao' && r.autor === eu) return { texto: 'Fui pego…', alegre: false }
  if (r.tipo === 'sobrou' && r.jogador === eu) return { texto: 'Quem fica leva!', alegre: true }
  if (r.tipo === 'completou' && r.jogador === eu) return { texto: 'Fechei a lista!', alegre: true }
  return null
}

function Coracoes({ vidas, compacto }: { vidas: number; compacto?: boolean }) {
  if (vidas === 0) return <span className="et-fora">Tô fora</span>
  if (compacto) {
    return (
      <span className="et-coracoes" aria-label={`${vidas} ${vidas === 1 ? 'coração' : 'corações'}`}>
        <i className="tem" aria-hidden="true"><IconHeartFilled size={14} /></i> <b aria-hidden="true">{vidas}</b>
      </span>
    )
  }
  return (
    <span className="et-coracoes" aria-label={`${vidas} ${vidas === 1 ? 'coração' : 'corações'}`}>
      {Array.from({ length: 4 }, (_, i) => (
        <i key={i} className={i < vidas ? 'tem' : ''} aria-hidden="true">{i < vidas ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}</i>
      ))}
    </span>
  )
}

interface Props {
  estado: Estado
  /** índice do jogador que está nesta tela */
  eu: number
  /** duração da janela de contestação, em ms (para a barrinha de tempo) */
  janelaMs: number
  /** muda quando a janela de contestação recomeça (o app voltou para a tela) */
  chaveJanela?: number
  agir: (a: Acao) => void
  /** botão do fim da partida; null = quem decide é outra pessoa (mostra `esperaNova`) */
  onNova: (() => void) | null
  esperaNova?: string
  onSair: () => void
  rotuloSair?: string
  /** conteúdo a mais no fim da tela (na sala online, a lista de quem está conectado) */
  extra?: ReactNode
  /** na sala online: instante (relógio local) em que a próxima carta entra sozinha */
  proximaEm?: number | null
}

export function TelaPartida({ estado: e, eu, janelaMs, chaveJanela = 0, agir, onNova, esperaNova, onSair, rotuloSair = '← Sair', extra, proximaEm }: Props) {
  const [resumoFechado, setResumoFechado] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const contadorAviso = useRef(0)
  const anterior = useRef(e)

  useEffect(() => {
    const antes = anterior.current
    anterior.current = e
    if (antes === e || e.seq === antes.seq) return
    const sons = sonsDe(antes, e, eu)
    if (sons.length > 0) tocar(sons)
    const novos = avisosDe(e, eu, () => ++contadorAviso.current)
    // oxlint-disable-next-line react/set-state-in-effect -- reação a um evento externo (jogada), não dá para derivar na renderização
    setAvisos((atual) => [...atual, ...novos].slice(-3))
    for (const n of novos) setTimeout(() => setAvisos((atual) => atual.filter((x) => x.id !== n.id)), n.ms)
    if (e.eventos.some((x) => x.tipo === 'carta' && x.jogador === eu) && typeof navigator.vibrate === 'function') navigator.vibrate(70)
  }, [e, eu])

  const quem = quemDe(e, eu)
  const minhaVez = e.fase === 'palpitar' && e.vez === eu && e.vencedor === null
  const ultimo = e.ditos[e.ditos.length - 1]
  const possoContestar = podemContestar(e).includes(eu)
  const souAtivo = e.ativos.includes(eu)
  const estouFora = e.jogadores[eu].vidas === 0
  const fimDaRodada = e.fase === 'fimRodada' || e.fase === 'fim'
  // teclado: espaço ou N grita "Não é top!"
  const contestar = e.fase === 'contestar' && possoContestar ? () => agir({ tipo: 'contestar', jogador: eu }) : undefined
  useAtalhos({ ' ': contestar, n: contestar })
  const reacao = fimDaRodada ? reacaoDe(e, eu) : null
  const ditosIndices = new Set(e.ditos.map((d) => d.indice))
  // palpites fora do Top 10 que ninguém contestou (o contestado aparece no resultado)
  const blefes = e.ditos.filter((d, k) => d.indice === null && !(e.resultado?.tipo === 'contestacao' && k === e.ditos.length - 1))
  const venci = e.vencedor === eu

  return (
    <main className="jogo et-jogo">
      <header className="barra">
        <button className="voltar" onClick={onSair}>{rotuloSair}</button>
        <span className="adv-rodada titulo-vez">
          <Mascote className="mascote-mini" pose="detetive" tamanho={30} />
          {e.vencedor !== null ? 'Fim de jogo' : minhaVez ? 'Sua vez!' : fimDaRodada ? `Carta ${e.rodada}` : `Vez de ${quem(e.vez)}`}
        </span>
        <span className="barra-acoes">
        <BotaoRegras jogo="É top"><RegrasETop /></BotaoRegras>
        <BotaoSom />
        </span>
      </header>

      <section className="et-carta" aria-label="Carta da rodada">
        <small>Carta {e.rodada} · Top 10</small>
        <h2>{e.carta.tema}</h2>
        <small>{e.ditos.length === 0 ? 'Ninguém palpitou ainda' : `${e.ditos.length} ${e.ditos.length === 1 ? 'palpite' : 'palpites'} nesta rodada`}</small>
      </section>

      <ul className={'et-placar' + (e.jogadores.length > 5 ? ' compacto' : '')} aria-label="Placar">
        {e.jogadores.map((j, i) => {
          const naRodada = e.ativos.includes(i)
          const status = j.vidas === 0 ? '' : !naRodada && !fimDaRodada ? 'fora da rodada' : ''
          return (
            <li
              key={j.id}
              className={(e.vez === i && e.fase === 'palpitar' ? 'vez ' : '') + (i === eu ? 'eu ' : '') + (status || j.vidas === 0 ? 'apagado' : '')}
            >
              <span className="pg-nome">
                {nomeNoPlacar(j.nome, i === eu)}
                {j.bot && <> <IconRobot className="bot" size={16} aria-label="bot" /></>}
                {status && <small> · {status}</small>}
              </span>
              <Coracoes vidas={j.vidas} compacto={e.jogadores.length > 5} />
              <span className="et-cartas" aria-label={`${j.cartas.length} de ${e.cartasParaVencer} cartas`}>
                <IconCards size={16} aria-hidden="true" /> {j.cartas.length}/{e.cartasParaVencer}
              </span>
            </li>
          )
        })}
      </ul>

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

      {e.ditos.length > 0 && !fimDaRodada && (
        <section className="et-ditos" aria-label="Palpites desta rodada">
          {e.ditos.map((d, i) => (
            <span key={i} className={'et-dito' + (d.confirmado ? ' confirmado' : '')} title={`${quem(d.jogador)} disse`}>
              {d.texto}
              {d.confirmado && <b aria-label="confirmado"> ✓</b>}
            </span>
          ))}
        </section>
      )}

      <section className="pg-painel et-painel" aria-live="polite">
        {e.fase === 'contestar' && ultimo && (
          <div className="et-contestar" key={`${e.seq}-${chaveJanela}`}>
            <p>
              <strong>{ultimo.jogador === eu ? 'Você disse' : `${quem(ultimo.jogador)} disse`}:</strong> “{ultimo.texto}” é top!
            </p>
            <div className="et-barra" aria-hidden="true">
              <i style={{ animationDuration: `${janelaMs}ms` }} />
            </div>
            {possoContestar && <p className="sr-only">Você tem {Math.round(janelaMs / 1000)} segundos para contestar.</p>}
            {possoContestar ? (
              <button className="et-nao" onClick={() => agir({ tipo: 'contestar', jogador: eu })}>Não é top!</button>
            ) : (
              <p className="adv-espera">{ultimo.jogador === eu ? 'Alguém vai contestar?' : 'Esperando alguém contestar…'}</p>
            )}
          </div>
        )}

        {e.fase === 'palpitar' &&
          (minhaVez ? (
            <FormPalpite key={`${e.rodada}-${e.ditos.length}`} estado={e} onPalpite={(texto) => agir({ tipo: 'palpitar', jogador: eu, texto })} onPassar={() => agir({ tipo: 'passar', jogador: eu })} />
          ) : (
            <p className="adv-espera">
              {quem(e.vez)} está pensando…
              {!souAtivo && !estouFora && <small className="et-obs">Você está fora desta rodada: espere a próxima carta.</small>}
            </p>
          ))}

        {fimDaRodada && (
          <>
            <p className="adv-resultado ok">{textoResultado(e, eu)}</p>
            {reacao && (
              <div className="reacao">
                <Mascote pose={reacao.alegre ? 'comemorando' : 'detetive'} tamanho={56} />
                <p className="balao">{reacao.texto}</p>
              </div>
            )}
            <h3 className="et-lista-titulo">O Top 10 era</h3>
            <ol className="et-lista">
              {e.carta.itens.map((it, k) => (
                <li key={k} className={ditosIndices.has(k) ? 'dito' : ''}>
                  {it.nome}
                  {ditosIndices.has(k) && <span aria-label="foi dito"> ✓</span>}
                </li>
              ))}
            </ol>
            {blefes.length > 0 && (
              <p className="et-blefes">
                <strong>Passaram batido:</strong>{' '}
                {blefes.map((d, k) => (
                  <span key={k}>
                    {k > 0 && ', '}“{d.texto}” ({quem(d.jogador)})
                  </span>
                ))}
              </p>
            )}
            <small className="et-fonte">Fonte: {e.carta.fonte}</small>
            {e.fase === 'fimRodada' &&
              (estouFora ? (
                <p className="adv-espera">Você está fora. A partida segue sozinha…</p>
              ) : (
                <BotaoProxima proximaEm={proximaEm ?? null} onClick={() => agir({ tipo: 'proxima' })} />
              ))}
          </>
        )}
      </section>

      {estouFora && e.vencedor === null && <p className="et-obs">Sem corações, você está fora. Dá para assistir até o fim ou sair.</p>}

      <section className="adv-historico">
        <h3>Últimas jogadas</h3>
        <ul>
          {[...e.historico].reverse().slice(0, 5).map((h, i) => (
            <li key={`${e.historico.length - i}`}>{h}</li>
          ))}
          {e.historico.length === 0 && <li>A partida começou. Boa sorte!</li>}
        </ul>
      </section>

      {e.vencedor !== null && !resumoFechado && (
        <FimDeJogo onFechar={() => setResumoFechado(true)} chuva={venci && <ChuvaAdesivos Icone={IconListNumbers} onde="no É top" />}>
          <Mascote pose={venci ? 'comemorando' : 'detetive'} tamanho={150} />
          <h2>{venci ? 'Você venceu!' : `${e.jogadores[e.vencedor].nome} venceu!`}</h2>
          <p>{venci ? 'Sabe tudo de Top 10.' : 'Boa partida!'}</p>
          <ul className="adv-final">
            {e.jogadores
              .map((j, i) => ({ nome: nomeNoPlacar(j.nome, i === eu), cartas: j.cartas.length, vidas: j.vidas }))
              .sort((a, b) => b.cartas - a.cartas || b.vidas - a.vidas)
              .map((j) => (
                <li key={j.nome}>
                  {j.nome} <b><IconCards size={16} aria-label="Cartas" /> {j.cartas}</b>
                </li>
              ))}
          </ul>
          {onNova ? <button className="primario" onClick={onNova}>Jogar de novo</button> : <p className="adv-espera">{esperaNova}</p>}
          <button className="secundario" onClick={() => setResumoFechado(true)}>Ver a última carta</button>
          <button className="voltar" onClick={onSair}>Sair</button>
        </FimDeJogo>
      )}

      {e.vencedor !== null && resumoFechado && (
        <div className="adv-fimbarra">
          <strong>{venci ? 'Você venceu!' : `${e.jogadores[e.vencedor].nome} venceu!`}</strong>
          {onNova ? <button className="primario" onClick={onNova}>Jogar de novo</button> : <span className="adv-espera">{esperaNova}</span>}
        </div>
      )}
      {extra}
    </main>
  )
}

/** Sugestões a partir de 3 letras: respostas e pegadinhas da carta que começam (em alguma palavra) com o que foi digitado. */
function sugestoesDe(e: Estado, texto: string): string[] {
  const t = normalizarPalpite(texto)
  if (t.length < 3) return []
  const todas = [...e.carta.itens.map((i) => i.nome), ...e.carta.pegadinhas]
  return todas
    .filter((s) => !jaDito(e, s))
    .filter((s) => {
      const n = normalizarPalpite(s)
      return n.startsWith(t) || n.split(' ').some((p) => p.startsWith(t))
    })
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .slice(0, 5)
}

function FormPalpite({ estado, onPalpite, onPassar }: { estado: Estado; onPalpite: (texto: string) => void; onPassar: () => void }) {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const sugestoes = sugestoesDe(estado, texto).filter((s) => normalizarPalpite(s) !== normalizarPalpite(texto))
  return (
    <form
      className="adv-form et-form"
      onSubmit={(ev) => {
        ev.preventDefault()
        if (!texto.trim()) return setErro('Escreva um palpite ou passe a vez.')
        if (jaDito(estado, texto)) return setErro('Já disseram isso nesta rodada. Tente outro.')
        onPalpite(texto)
      }}
    >
      <input
        autoFocus
        value={texto}
        onChange={(ev) => {
          setTexto(ev.target.value)
          setErro('')
        }}
        placeholder="Algo que está no Top 10"
        autoComplete="off"
        autoCapitalize="sentences"
        aria-label="Seu palpite"
        aria-describedby="et-ajuda"
        enterKeyHint="send"
      />
      {sugestoes.length > 0 && (
        <div className="et-sugestoes" aria-label="Sugestões">
          {sugestoes.map((s) => (
            <button key={s} type="button" onClick={() => setTexto(s)}>{s}</button>
          ))}
        </div>
      )}
      {erro && <p className="desafio-aviso" role="alert">{erro}</p>}
      <div className="adv-form-botoes">
        <button type="submit" className="primario">É top!</button>
        <button type="button" className="secundario" onClick={onPassar}>Passar</button>
      </div>
      <small id="et-ajuda" className="desafio-ajuda">Passar tira você desta rodada, mas não perde coração. As sugestões trazem respostas certas e pegadinhas.</small>
    </form>
  )
}

/** "Próxima carta"; na sala online mostra quanto falta para ela entrar sozinha */
function BotaoProxima({ proximaEm, onClick }: { proximaEm: number | null; onClick: () => void }) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (proximaEm === null) return
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [proximaEm])
  const resta = proximaEm === null ? 0 : Math.max(0, proximaEm - agora)
  return (
    <button className="primario et-proxima" onClick={onClick}>
      Próxima carta
      {proximaEm !== null && (
        <>
          {' · '}
          {Math.ceil(resta / 1000)}s
          <BarraProxima key={proximaEm} ate={proximaEm} />
        </>
      )}
    </button>
  )
}

function BarraProxima({ ate }: { ate: number }) {
  const [ms] = useState(() => Math.max(0, ate - Date.now()))
  return <span className="et-proxima-barra" style={{ animationDuration: `${ms}ms` }} aria-hidden="true" />
}
