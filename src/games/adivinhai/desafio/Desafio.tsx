import { IconZoomQuestion } from '@tabler/icons-react'
import { IconeCategoria } from '../../../components/IconesCategoria'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ChuvaAdesivos } from '../../../components/ChuvaAdesivos'
import { Confirmar } from '../../../components/Janela'
import { Mascote } from '../../../components/Mascote'
import { linkChatGPT } from '../../../curiosidades/ia'
import { useTopo } from '../../../plataforma/topo'
import { useVoltar } from '../../../plataforma/voltar'
import { chaveDoDia } from '../../../curiosidades/dia'
import { registrar } from '../../../plataforma/metricas'
import { CARTAS } from '../cartas'
import { CATEGORIAS } from '../types'
import {
  MAX_PISTAS,
  cartaDoDia,
  desistir,
  msAteAmanha,
  novoDesafio,
  numeroDoDesafio,
  palpitar,
  pistasDoDia,
  quadradinhos,
  revelar,
  textoCompartilhar,
  type EstadoDesafio,
} from './regras'
import { gravarProgresso, lerProgresso, resumo, salvarPartida, sequencia } from './progresso'

const DIF = ['difícil', 'difícil', 'média', 'média', 'fácil', 'fácil']

function relogio(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${dois(Math.floor(s / 3600))}:${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`
}

export function Desafio({ onSair, onAdivinhai }: { onSair: () => void; onAdivinhai: () => void }) {
  useVoltar(onSair)
  useTopo('desafio')
  const chave = useMemo(() => chaveDoDia(), [])
  const carta = useMemo(() => cartaDoDia(chave, CARTAS), [chave])
  const pistas = useMemo(() => pistasDoDia(chave, carta), [chave, carta])
  const categoria = CATEGORIAS.find((c) => c.id === carta.categoria)

  const [progresso, setProgresso] = useState(lerProgresso)
  const [estado, setEstado] = useState<EstadoDesafio>(() =>
    progresso.atual?.chave === chave ? progresso.atual : novoDesafio(chave),
  )
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [confirmarDesistir, setConfirmarDesistir] = useState(false)
  // a chuva de adesivos só cai no instante do acerto, não ao reabrir um desafio já resolvido
  const [acertouAgora, setAcertouAgora] = useState(false)

  const [comecouAgora] = useState(() => progresso.atual?.chave !== chave)
  useEffect(() => {
    if (comecouAgora) registrar('desafio_inicio')
  }, [comecouAgora])

  function atualizar(novo: EstadoDesafio) {
    if (novo === estado) return
    const p = salvarPartida(progresso, novo)
    gravarProgresso(p)
    setProgresso(p)
    setEstado(novo)
    if (novo.fim && !estado.fim) registrar('desafio_fim', novo.fim, novo.reveladas)
    if (novo.fim === 'acertou' && !estado.fim) setAcertouAgora(true)
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!texto.trim()) {
      setAviso('Escreva um palpite antes de chutar.')
      return
    }
    const novo = palpitar(estado, carta, texto)
    setAviso(novo.fim ? '' : `Não é "${texto.trim()}". Lá vai mais uma pista!`)
    setTexto('')
    atualizar(novo)
  }

  return (
    <main className="config desafio">
      {acertouAgora && <ChuvaAdesivos Icone={IconZoomQuestion} onde="no Desafio do dia" fixa />}
      <div className="desafio-topo">
        <button className="voltar" onClick={onSair}>← Início</button>
        <span className="curio-tag">{categoria && <IconeCategoria id={categoria.id} size={14} />} {categoria?.nome}</span>
      </div>
      <h1 className="desafio-titulo">Desafio do dia <small>#{numeroDoDesafio(chave)}</small></h1>

      {estado.fim ? (
        <Resultado estado={estado} resposta={carta.resposta} pistas={pistas} dias={progresso.dias} onAdivinhai={onAdivinhai} />
      ) : (
        <>
          <p className="desafio-casas" aria-label={`Pista ${estado.reveladas} de ${MAX_PISTAS}`}>
            <span aria-hidden="true">{quadradinhos(estado, '🟨')}</span> pista {estado.reveladas} de {MAX_PISTAS}
          </p>
          <ol className="desafio-pistas">
            {pistas.slice(0, estado.reveladas).map((p, i) => (
              <li key={i} className={i === estado.reveladas - 1 ? 'nova' : ''}>
                <small>Pista {i + 1} · {DIF[i]}</small>
                {p}
              </li>
            ))}
          </ol>
          {aviso && <p className="desafio-aviso" role="status">{aviso}</p>}
          <form className="desafio-form" onSubmit={enviar}>
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Seu palpite…"
              aria-label="Seu palpite"
              aria-describedby="desafio-ajuda"
              autoComplete="off"
              enterKeyHint="send"
            />
            <div className="desafio-botoes">
              <button className="primario" type="submit">Chutar</button>
              <button
                className="secundario"
                type="button"
                disabled={estado.reveladas >= MAX_PISTAS}
                onClick={() => {
                  setAviso('')
                  atualizar(revelar(estado))
                }}
              >
                {estado.reveladas >= MAX_PISTAS ? 'Última pista' : 'Mais uma pista'}
              </button>
            </div>
            <small id="desafio-ajuda" className="desafio-ajuda">
              Chute errado revela a próxima pista. Acento e maiúscula não importam.
            </small>
          </form>
          {estado.palpites.length > 0 && (
            <p className="desafio-errados">Errados: {estado.palpites.join(', ')}</p>
          )}
          <button className="desafio-desistir" type="button" onClick={() => setConfirmarDesistir(true)}>
            Desistir de hoje
          </button>
          {confirmarDesistir && (
            <Confirmar
              titulo="Desistir do desafio de hoje?"
              texto="A resposta aparece e o dia conta como não acertado. Amanhã tem outro."
              nao="Continuar tentando"
              sim="Desistir"
              onNao={() => setConfirmarDesistir(false)}
              onSim={() => {
                setConfirmarDesistir(false)
                atualizar(desistir(estado))
              }}
            />
          )}
        </>
      )}
    </main>
  )
}

function Resultado({
  estado,
  resposta,
  pistas,
  dias,
  onAdivinhai,
}: {
  estado: EstadoDesafio
  resposta: string
  pistas: string[]
  dias: Record<string, { acertou: boolean; pistas: number }>
  onAdivinhai: () => void
}) {
  const seq = sequencia(dias, estado.chave)
  const { jogados, acertos } = resumo(dias)
  const [falta, setFalta] = useState(() => msAteAmanha())
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setFalta(msAteAmanha()), 1000)
    return () => clearInterval(id)
  }, [])

  async function compartilhar() {
    const texto = textoCompartilhar(estado, seq, location.origin)
    registrar('compartilhou', 'desafio')
    try {
      if (navigator.share) {
        await navigator.share({ text: texto })
        return
      }
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
    } catch {
      /* a pessoa cancelou o compartilhamento */
    }
  }

  const acertou = estado.fim === 'acertou'
  // virou o dia com a tela aberta: o resultado mostrado é o de ontem
  const virou = chaveDoDia() !== estado.chave

  return (
    <section className="desafio-resultado">
      <Mascote pose={acertou ? 'comemorando' : 'detetive'} tamanho={110} />
      <h2>
        {acertou
          ? estado.reveladas === 1 ? 'Acertou de primeira!' : `Acertou com ${estado.reveladas} pistas!`
          : 'Não foi dessa vez'}
      </h2>
      <div className="desafio-resposta">
        <small>A resposta era</small>
        <strong>{resposta}</strong>
        <a href={linkChatGPT(resposta)} target="_blank" rel="noopener noreferrer">Pesquisar no ChatGPT ↗</a>
      </div>
      <pre className="desafio-placar" aria-label="Resultado para compartilhar">{quadradinhos(estado)}</pre>
      <div className="desafio-numeros">
        <div><b>{jogados}</b><small>jogados</small></div>
        <div><b>{acertos}%</b><small>acertos</small></div>
        <div><b>{seq}</b><small>{seq === 1 ? 'dia seguido' : 'dias seguidos'}</small></div>
      </div>
      <button className="primario desafio-compartilhar" onClick={compartilhar}>
        {copiado ? 'Copiado! Cole onde quiser' : 'Compartilhar resultado'}
      </button>
      <p className="desafio-proximo">
        {virou ? 'O novo desafio já saiu: volte ao início para jogar.' : `Próximo desafio em ${relogio(falta)}`}
      </p>
      <details className="desafio-todas">
        <summary>Ver as {MAX_PISTAS} pistas</summary>
        <ol>
          {pistas.map((p, i) => (
            <li key={i}>
              <small>Pista {i + 1} · {DIF[i]}</small>
              {p}
            </li>
          ))}
        </ol>
      </details>
      <button className="secundario" onClick={onAdivinhai}>Jogar uma partida de Adivinhaí</button>
    </section>
  )
}
