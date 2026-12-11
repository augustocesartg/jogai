import { IconBulb, IconCheck, IconClock, IconLayoutGrid, IconRefresh } from '@tabler/icons-react'
import { BotaoRegras } from '../../components/BotaoRegras'
import { RegrasCruzadas } from './Regras'
import { ChuvaAdesivos } from '../../components/ChuvaAdesivos'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Confirmar } from '../../components/Janela'
import { Mascote } from '../../components/Mascote'
import { apagarPartida, salvarPartida } from '../../plataforma/partidaSalva'
import { useVoltar } from '../../plataforma/voltar'
import { normalizar } from './normalizar'
import { registrarAcerto } from './progresso'
import type { Colocada, Direcao, Tabuleiro } from './types'

/** Cruzadinha em andamento guardada no aparelho. */
export interface CruzadinhaSalva {
  tabuleiro: Tabuleiro
  letras: Record<string, string>
  ajudas: number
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

  const travadas = useMemo(() => {
    const s = new Set<string>()
    resolvidas.forEach((p) => celulasDe(p).forEach(([l, c]) => s.add(chave(l, c))))
    return s
  }, [resolvidas])

  const ativa = palavraEm(sel.l, sel.c, sel.d)
  const celulasAtiva = new Set(ativa ? celulasDe(ativa).map(([l, c]) => chave(l, c)) : [])
  const venceu = resolvidas.size === palavras.length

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
    else if (Object.keys(letras).length > 0) salvarPartida<CruzadinhaSalva>('cruzadas', { tabuleiro, letras, ajudas, decorrido: Date.now() - inicio })
  }, [letras, ajudas, venceu, tabuleiro, inicio])

  const tentarNovo = () => (!venceu && Object.keys(letras).length > 0 ? setConfirmarNovo(true) : onNovo())
  useEffect(() => {
    // ao continuar uma grade salva, as palavras que já estavam certas não contam de novo
    const novas = anteriores.current === null ? 0 : resolvidas.size - anteriores.current
    anteriores.current = resolvidas.size
    if (novas <= 0) return
    for (let i = 0; i < novas; i++) registrarAcerto()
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
    inputRef.current?.focus()
  }

  function selecionarPalavra(p: Colocada) {
    const livre = celulasDe(p).find(([l, c]) => !letras[chave(l, c)]) ?? [p.linha, p.coluna]
    setSel({ l: livre[0], c: livre[1], d: p.direcao })
    setPronta(true)
    inputRef.current?.focus()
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

  function digitar(ch: string) {
    const atual = selRef.current
    const k = chave(atual.l, atual.c)
    if (!travadas.has(k)) setLetras((x) => ({ ...x, [k]: ch }))
    mover(1)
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
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') mover(1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') mover(-1)
  }

  function revelar() {
    const k = chave(sel.l, sel.c)
    const certa = mapa.get(k)?.letra
    if (certa && !travadas.has(k)) {
      if (letras[k] !== certa) setAjudas((a) => a + 1)
      setLetras((x) => ({ ...x, [k]: certa }))
    }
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
    <main className="jogo">
      <header className="barra">
        <button className="voltar" onClick={onConfig}>← Matérias</button>
        <span className="placar">
          {resolvidas.size}/{palavras.length}
          <Mascote pose={festa || venceu ? 'comemorando' : 'boas-vindas'} tamanho={44} className="mascote-mini" />
        </span>
        <BotaoRegras jogo="Palavras Cruzadas"><RegrasCruzadas /></BotaoRegras>
      </header>

      <div className="dica-ativa" aria-live="polite">
        {ativa ? (
          <>
            <strong>{ativa.numero}{ativa.direcao === 'H' ? '→' : '↓'}</strong> {ativa.palavra.dica}
            <small> ({ativa.palavra.chave.length} letras)</small>
            {!pronta && <small className="dica-tocar">Toque na grade para digitar</small>}
          </>
        ) : (
          'Toque em uma casa'
        )}
      </div>

      <div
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
          ].join(' ')
          return (
            <button
              key={k}
              className={cls}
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
        <div className="vitoria-fundo" role="dialog" aria-modal="true" aria-label="Resumo da partida">
          <ChuvaAdesivos Icone={IconLayoutGrid} onde="na cruzadinha" />
          <div className="vitoria-tela">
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
          </div>
        </div>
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
