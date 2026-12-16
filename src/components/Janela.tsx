import { useEffect, useId, type ReactNode } from 'react'
import { janelaAberta } from '../plataforma/pausa'
import { useVoltar } from '../plataforma/voltar'
import { useDialogo } from './dialogo'

interface Props {
  titulo: ReactNode
  onFechar: () => void
  children: ReactNode
  /** botões do rodapé; sem eles, aparece só "Fechar" */
  acoes?: ReactNode
  /** conteúdo trocado dentro da mesma janela (volta a rolagem ao topo) */
  chaveConteudo?: string | number
}

/** Janela que sobe de baixo, com título, foco preso dentro dela, fundo travado e o voltar do aparelho fechando. */
export function Janela({ titulo, onFechar, children, acoes, chaveConteudo }: Props) {
  const idTitulo = useId()
  const { caixa, aoTecla } = useDialogo(onFechar)
  useVoltar(onFechar)

  // a partida por baixo espera enquanto a janela está aberta
  useEffect(janelaAberta, [])

  useEffect(() => {
    caixa.current?.scrollTo?.({ top: 0 })
  }, [caixa, chaveConteudo])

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
        onKeyDown={aoTecla}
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
