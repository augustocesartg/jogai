import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useVoltar } from '../plataforma/voltar'

interface Props {
  titulo: ReactNode
  onFechar: () => void
  children: ReactNode
  /** botões do rodapé; sem eles, aparece só "Fechar" */
  acoes?: ReactNode
  /** conteúdo trocado dentro da mesma janela (volta a rolagem ao topo) */
  chaveConteudo?: string | number
}

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Janela que sobe de baixo, com título, foco preso dentro dela, fundo travado e o voltar do aparelho fechando. */
export function Janela({ titulo, onFechar, children, acoes, chaveConteudo }: Props) {
  const idTitulo = useId()
  const caixa = useRef<HTMLDivElement>(null)
  useVoltar(onFechar)

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    caixa.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      antes?.focus?.()
    }
  }, [])

  useEffect(() => {
    caixa.current?.scrollTo?.({ top: 0 })
  }, [chaveConteudo])

  function tecla(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onFechar()
    if (e.key !== 'Tab' || !caixa.current) return
    const itens = [...caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS)]
    if (itens.length === 0) return
    const primeiro = itens[0]
    const ultimo = itens[itens.length - 1]
    if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === caixa.current)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  return (
    <div className="janela-fundo" onClick={onFechar}>
      <div
        ref={caixa}
        className="janela"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={tecla}
      >
        <div className="janela-alca" aria-hidden="true" />
        <h2 id={idTitulo}>{titulo}</h2>
        <div className="janela-corpo">{children}</div>
        <div className="janela-rodape">{acoes ?? <button className="janela-fechar" onClick={onFechar}>Fechar</button>}</div>
      </div>
    </div>
  )
}

/** Pergunta de confirmação no mesmo estilo da janela. */
export function Confirmar({
  titulo,
  texto,
  sim,
  nao,
  onSim,
  onNao,
}: {
  titulo: string
  texto: string
  sim: string
  nao: string
  onSim: () => void
  onNao: () => void
}) {
  return (
    <Janela
      titulo={titulo}
      onFechar={onNao}
      acoes={
        <>
          <button className="janela-ia" onClick={onNao} autoFocus>{nao}</button>
          <button className="janela-fechar" onClick={onSim}>{sim}</button>
        </>
      }
    >
      <p>{texto}</p>
    </Janela>
  )
}
