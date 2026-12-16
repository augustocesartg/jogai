import { IconBulb, IconCheck, IconClock, IconLayoutGrid, IconRefresh } from '@tabler/icons-react'
import { BotaoRegras } from '../../components/BotaoRegras'
import { BotaoSom } from '../../components/BotaoSom'
import { FimDeJogo } from '../../components/FimDeJogo'
import { RegrasCruzadas } from './Regras'
import { ChuvaAdesivos } from '../../components/ChuvaAdesivos'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Confirmar } from '../../components/Janela'
import { Mascote } from '../../components/Mascote'
import { apagarPartida, salvarPartida } from '../../plataforma/partidaSalva'
import { useVoltar } from '../../plataforma/voltar'
import { aoDigitar } from './digitacao'
import { normalizar } from './normalizar'
import { registrarAcerto } from './progresso'
import { tocar } from './sons'
import type { Colocada, Direcao, Tabuleiro } from './types'

/** Cruzadinha em andamento guardada no aparelho. */
export interface CruzadinhaSalva {
  tabuleiro: Tabuleiro
  letras: Record<string, string>
  ajudas: number
  /** casas reveladas pela ajuda (partidas salvas antigas não têm) */
  reveladas?: string[]
  /** tempo jogado até salvar, em ms */
  decorrido: number
}

interface Props {
  tabuleiro: Tabuleiro
  retomar?: CruzadinhaSalva
  onNovo: () => void
  onConfig: () => void
}

const SENTINELA = '·'

function formatarTempo(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
const chave = (l: number, c: number) => `${l},${c}`

function celulasDe(p: Colocada): [number, number][] {
  return Array.from({ length: p.palavra.chave.length }, (_, i) => [
    p.linha + (p.direcao === 'V' ? i : 0),
    p.coluna + (p.direcao === 'H' ? i : 0),
  ])
}

export function Jogo({ tabuleiro, retomar, onNovo, onConfig }: Props) {
  const { tamanho, palavras } = tabuleiro
  const [letras, setLetras] = useState<Record<string, string>>(() => retomar?.letras ?? {})
  const [sel, setSelState] = useState<{ l: number; c: number; d: Direcao }>(() => {
    const p = palavras[0]
    return { l: p.linha, c: p.coluna, d: p.direcao }
  })
  // espelho síncrono: vários eventos de digitação podem chegar antes do re-render
  const selRef = useRef(sel)
  const setSel = (n: { l: number; c: number; d: Direcao }) => {
    selRef.current = n
    setSelState(n)
  }
  const inputRef = useRef<HTMLInputElement>(null)
  const gradeRef = useRef<HTMLDivElement>(null)
  const dicaRef = useRef<HTMLDivElement>(null)
  // no computador a grade já abre pronta para digitar; no celular o teclado só sobe quando a pessoa toca
  const [pronta, setPronta] = useState(() => matchMedia('(pointer: fine)').matches)
  useEffect(() => {
    if (pronta) inputRef.current?.focus({ preventScroll: true })
  }, [pronta])

  const palavraEm = (l: number, c: number, d: Direcao) =>
    palavras.find((p) => p.direcao === d && celulasDe(p).some(([a, b]) => a === l && b === c))

  const mapa = useMemo(() => {
    const m = new Map<string, { letra: string; numero?: number }>()
    for (const p of palavras) {
      celulasDe(p).forEach(([l, c], i) => {
        const atual = m.get(chave(l, c))
        m.set(chave(l, c), {
          letra: p.palavra.chave[i],
          numero: i === 0 ? p.numero : atual?.numero,
        })
      })
    }
    return m
  }, [palavras])

  const resolvidas = useMemo(() => {
    const s = new Set<Colocada>()
    for (const p of palavras) {
      if (celulasDe(p).every(([l, c], i) => letras[chave(l, c)] === p.palavra.chave[i])) s.add(p)
    }
    return s
  }, [palavras, letras])

  const [reveladas, setReveladas] = useState<string[]>(() => retomar?.reveladas ?? [])
  const travadas = useMemo(() => {
    const s = new Set<string>(reveladas)
    resolvidas.forEach((p) => celulasDe(p).forEach(([l, c]) => s.add(chave(l, c))))
    return s
  }, [resolvidas, reveladas])

  const ativa = palavraEm(sel.l, sel.c, sel.d)
  const celulasAtiva = new Set(ativa ? celulasDe(ativa).map(([l, c]) => chave(l, c)) : [])
  const venceu = resolvidas.size === palavras.length
  // toda preenchida e ainda não resolvida: a pessoa precisa saber que há letra errada
  const temErro = ativa !== undefined && !resolvidas.has(ativa) && celulasDe(ativa).every(([l, c]) => letras[chave(l, c)])

  const [festa, setFesta] = useState(false)
  const [inicio] = useState(() => Date.now() - (retomar?.decorrido ?? 0))
  const [fim, setFim] = useState<number | null>(null)
  const [ajudas, setAjudas] = useState(() => retomar?.ajudas ?? 0)
  const [resumoFechado, setResumoFechado] = useState(false)
  const anteriores = useRef<number | null>(null)
  const [confirmarNovo, setConfirmarNovo] = useState(false)
  useVoltar(onConfig)

  // a grade fica salva a cada letra; completa, sai do aparelho
  useEffect(() => {
    if (venceu) apagarPartida('cruzadas')
    else if (Object.keys(letras).length > 0) salvarPartida<CruzadinhaSalva>('cruzadas', { tabuleiro, letras, ajudas, reveladas, decorrido: Date.now() - inicio })
  }, [letras, ajudas, reveladas, venceu, tabuleiro, inicio])

  const tentarNovo = () => (!venceu && Object.keys(letras).length > 0 ? setConfirmarNovo(true) : onNovo())
  useEffect(() => {
    // ao continuar uma grade salva, as palavras que já estavam certas não contam de novo
    const novas = anteriores.current === null ? 0 : resolvidas.size - anteriores.current
    anteriores.current = resolvidas.size
    if (novas <= 0) return
    for (let i = 0; i < novas; i++) registrarAcerto()
    tocar(resolvidas.size === palavras.length ? 'vitoria' : 'palavra')
    // palavra completa: a dica pula para a próxima que falta, na ordem da lista
    const atual = selRef.current
    const daVez = palavras.find((p) => p.direcao === atual.d && celulasDe(p).some(([a, b]) => a === atual.l && b === atual.c))
    if (daVez && resolvidas.has(daVez)) {
      const ordem = [...palavras].sort((a, b) => (a.direcao === b.direcao ? a.numero - b.numero : a.direcao === 'H' ? -1 : 1))
      const i = ordem.indexOf(daVez)
      const prox = [...ordem.slice(i + 1), ...ordem.slice(0, i)].find((p) => !resolvidas.has(p))
      if (prox) {
        selRef.current = { l: prox.linha, c: prox.coluna, d: prox.direcao }
        setSelState(selRef.current)
      }
    }
    // congela o tempo no instante em que a última palavra é resolvida
    // oxlint-disable-next-line react/set-state-in-effect -- o instante da vitória só existe como evento
    if (resolvidas.size === palavras.length) setFim((t) => t ?? Date.now())
    setFesta(true)
    const t = setTimeout(() => setFesta(false), 1800)
    return () => clearTimeout(t)
  }, [resolvidas, palavras])

  function selecionar(l: number, c: number) {
    if (!mapa.has(chave(l, c))) return
    let d = sel.d
    if (sel.l === l && sel.c === c) {
      const outra: Direcao = d === 'H' ? 'V' : 'H'
      if (palavraEm(l, c, outra)) d = outra
    } else if (!palavraEm(l, c, d)) {
      d = d === 'H' ? 'V' : 'H'
    }
    setSel({ l, c, d })
    setPronta(true)
    inputRef.current?.focus({ preventScroll: true })
  }

  // pela lista de dicas ou pelo avanço automático, o cursor sempre começa na primeira letra
  function selecionarPalavra(p: Colocada) {
    setSel({ l: p.linha, c: p.coluna, d: p.direcao })
    setPronta(true)
    inputRef.current?.focus({ preventScroll: true })
    mostrarGrade()
  }

  /** traz a grade para logo abaixo da dica, que fica presa no topo */
  function mostrarGrade() {
    const grade = gradeRef.current
    if (!grade) return
    const topo = grade.getBoundingClientRect().top - (dicaRef.current?.offsetHeight ?? 0) - 16
    if (topo >= 0) return
    window.scrollBy({ top: topo, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  function mover(delta: number) {
    const atual = selRef.current
    const p = palavraEm(atual.l, atual.c, atual.d)
    if (!p) return
    const cels = celulasDe(p)
    const i = cels.findIndex(([l, c]) => l === atual.l && c === atual.c)
    const prox = cels[Math.max(0, Math.min(cels.length - 1, i + delta))]
    setSel({ l: prox[0], c: prox[1], d: atual.d })
  }

  /** põe o cursor na direção da seta, pulando os blocos pretos; seta cruzada primeiro vira a direção da palavra */
  function andar(dl: number, dc: number) {
    const atual = selRef.current
    const eixo: Direcao = dl !== 0 ? 'V' : 'H'
    if (atual.d !== eixo && palavraEm(atual.l, atual.c, eixo)) return setSel({ ...atual, d: eixo })
    let l = atual.l + dl
    let c = atual.c + dc
    while (l >= 0 && c >= 0 && l < tamanho && c < tamanho) {
      if (mapa.has(chave(l, c))) return setSel({ l, c, d: palavraEm(l, c, eixo) ? eixo : eixo === 'H' ? 'V' : 'H' })
      l += dl
      c += dc
    }
  }

  function digitar(ch: string) {
    const atual = selRef.current
    const p = palavraEm(atual.l, atual.c, atual.d)
    if (!p) return
    const cels = celulasDe(p)
    const casas = cels.map(([l, c]) => ({ letra: letras[chave(l, c)], travada: travadas.has(chave(l, c)) }))
    const { escrever, cursor } = aoDigitar(casas, cels.findIndex(([l, c]) => l === atual.l && c === atual.c), ch)
    if (escrever !== null) {
      const k = chave(...cels[escrever])
      setLetras((x) => ({ ...x, [k]: ch }))
    }
    setSel({ l: cels[cursor][0], c: cels[cursor][1], d: atual.d })
  }

  function apagar() {
    const atual = selRef.current
    const k = chave(atual.l, atual.c)
    if (letras[k] && !travadas.has(k)) {
      setLetras((x) => {
        const { [k]: _, ...resto } = x
        return resto
      })
    } else {
      mover(-1)
    }
  }

  function aoMudar(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    if (v === '') return apagar()
    for (const ch of normalizar(v.replace(SENTINELA, ''))) digitar(ch)
  }

  function aoTecla(e: React.KeyboardEvent) {
    if (e.key === 'Backspace') {
      e.preventDefault()
      apagar()
      return
    }
    const passo = ({ ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] } as Record<string, [number, number]>)[e.key]
    if (!passo) return
    e.preventDefault()
    andar(...passo)
  }

  function revelar() {
    const atual = selRef.current
    const p = palavraEm(atual.l, atual.c, atual.d)
    if (!p) return
    const cels = celulasDe(p)
    const livres = cels.filter(([l, c]) => !travadas.has(chave(l, c)))
    // a casa do cursor; se ela já está certa, a próxima da palavra que falta
    const i = cels.findIndex(([l, c]) => l === atual.l && c === atual.c)
    const alvo = livres.find((x) => cels.indexOf(x) >= i) ?? livres[0]
    if (!alvo) return
    const k = chave(...alvo)
    setAjudas((a) => a + 1)
    setReveladas((r) => [...r, k])
    setLetras((x) => ({ ...x, [k]: mapa.get(k)!.letra }))
    const prox = livres.find((x) => cels.indexOf(x) > cels.indexOf(alvo)) ?? alvo
    setSel({ l: prox[0], c: prox[1], d: atual.d })
    if (pronta) inputRef.current?.focus({ preventScroll: true })
  }

  // leitor de tela: em que palavras a casa está, qual letra de cada uma e o que já foi digitado
  function rotuloCasa(l: number, c: number) {
    const partes = (['H', 'V'] as Direcao[]).flatMap((d) => {
      const p = palavraEm(l, c, d)
      if (!p) return []
      const i = celulasDe(p).findIndex(([a, b]) => a === l && b === c)
      return [`${p.numero} ${d === 'H' ? 'horizontal' : 'vertical'}, letra ${i + 1} de ${p.palavra.chave.length}`]
    })
    const k = chave(l, c)
    const conteudo = letras[k] ? `${letras[k]}${travadas.has(k) ? ', certa' : ''}` : 'vazia'
    return `${partes.join('; ')}: ${conteudo}`
  }

  const lista = (d: Direcao) =>
    palavras.filter((p) => p.direcao === d).sort((a, b) => a.numero - b.numero)

  return (
    <main className="jogo cruzadinha">
      <header className="barra">
        <button className="voltar" onClick={onConfig}>← Matérias</button>
        <span className="placar">
          {resolvidas.size}/{palavras.length}
          <Mascote pose={festa || venceu ? 'comemorando' : 'boas-vindas'} tamanho={44} className="mascote-mini" />
        </span>
        <span className="barra-acoes">
          <BotaoRegras jogo="Palavras Cruzadas"><RegrasCruzadas /></BotaoRegras>
          <BotaoSom />
        </span>
      </header>

      <div ref={dicaRef} className="dica-ativa" aria-live="polite">
        {ativa ? (
          <>
            <strong>{ativa.numero}{ativa.direcao === 'H' ? '→' : '↓'}</strong> {ativa.palavra.dica}
            <small> ({ativa.palavra.chave.length} letras)</small>
            {temErro && <small className="dica-erro">Está completa, mas tem letra errada.</small>}
            {!pronta && <small className="dica-tocar">Toque na grade para digitar</small>}
          </>
        ) : (
          'Toque em uma casa'
        )}
      </div>

      <div
        ref={gradeRef}
        className="grade"
        style={{ gridTemplateColumns: `repeat(${tamanho}, 1fr)` }}
        role="group"
        aria-label={`Grade da cruzadinha, ${tamanho} por ${tamanho}`}
      >
        {Array.from({ length: tamanho * tamanho }, (_, i) => {
          const l = Math.floor(i / tamanho)
          const c = i % tamanho
          const k = chave(l, c)
          const info = mapa.get(k)
          if (!info) return <div key={k} className="vazia" />
          const cls = [
            'casa',
            celulasAtiva.has(k) ? 'na-palavra' : '',
            sel.l === l && sel.c === c ? 'foco' : '',
            travadas.has(k) ? 'certa' : '',
            temErro && celulasAtiva.has(k) && !travadas.has(k) ? 'com-erro' : '',
          ].join(' ')
          return (
            <button
              key={k}
              className={cls}
              // uma parada só no Tab; dentro da grade quem anda são as setas
              tabIndex={sel.l === l && sel.c === c ? 0 : -1}
              onClick={() => selecionar(l, c)}
              aria-current={sel.l === l && sel.c === c ? 'true' : undefined}
              aria-label={rotuloCasa(l, c)}
            >
              {info.numero && <span className="num">{info.numero}</span>}
              <span className="letra">{letras[k] ?? ''}</span>
            </button>
          )
        })}
      </div>

      <input
        ref={inputRef}
        className="entrada-oculta"
        value={SENTINELA}
        onChange={aoMudar}
        onKeyDown={aoTecla}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Digite a letra"
      />

      <div className="acoes">
        <button onClick={revelar}><IconBulb size={20} aria-hidden="true" /> Revelar letra</button>
        <button onClick={tentarNovo}><IconRefresh size={20} aria-hidden="true" /> Novo jogo</button>
      </div>

      {venceu && !resumoFechado && (
        <FimDeJogo rotulo="Resumo da partida" onFechar={() => setResumoFechado(true)} chuva={<ChuvaAdesivos Icone={IconLayoutGrid} onde="na cruzadinha" />}>
          <Mascote pose="comemorando" tamanho={150} />
          <h2>Parabéns!</h2>
          <p>Você completou a cruzadinha.</p>
          <dl className="resumo">
            <div>
              <dt><IconClock size={18} aria-hidden="true" /> Tempo</dt>
              <dd>{formatarTempo((fim ?? inicio) - inicio)}</dd>
            </div>
            <div>
              <dt><IconCheck size={18} aria-hidden="true" /> Acertos</dt>
              <dd>{resolvidas.size}/{palavras.length}</dd>
            </div>
            <div>
              <dt><IconBulb size={18} aria-hidden="true" /> Ajudas</dt>
              <dd>{ajudas}</dd>
            </div>
          </dl>
          <button className="primario" onClick={onNovo}>Jogar de novo</button>
          <button className="secundario" onClick={() => setResumoFechado(true)}>Ver cruzadinha</button>
          <button className="voltar" onClick={onConfig}>Mudar matérias</button>
        </FimDeJogo>
      )}

      {confirmarNovo && (
        <Confirmar
          titulo="Começar outra cruzadinha?"
          texto="As letras que você já colocou nesta grade vão se perder."
          nao="Continuar esta"
          sim="Começar outra"
          onNao={() => setConfirmarNovo(false)}
          onSim={() => {
            apagarPartida('cruzadas')
            onNovo()
          }}
        />
      )}

      <section className="dicas">
        {(['H', 'V'] as Direcao[]).map((d) => (
          <div key={d}>
            <h2>{d === 'H' ? 'Horizontais →' : 'Verticais ↓'}</h2>
            <ol>
              {lista(d).map((p) => (
                <li key={p.palavra.id + d} className={resolvidas.has(p) ? 'ok' : ''}>
                  <button onClick={() => selecionarPalavra(p)}>
                    <b>{p.numero}</b> {resolvidas.has(p) ? `✓ ${p.palavra.resposta}` : p.palavra.dica}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </main>
  )
}
