import { useMemo } from 'react'
import { chaveDoDia } from '../../../curiosidades/dia'
import { numeroDoDesafio } from './regras'
import { lerProgresso, sequencia } from './progresso'

/** Cartão da home: chama para o desafio de hoje ou mostra como foi. Não carrega as cartas. */
export function CartaoDesafio({ onJogar }: { onJogar: () => void }) {
  const chave = useMemo(() => chaveDoDia(), [])
  const { dias, atual } = useMemo(() => lerProgresso(), [])
  const hoje = dias[chave]
  const seq = sequencia(dias, chave)
  const emAndamento = !hoje && atual?.chave === chave

  return (
    <button className="cartao-desafio" onClick={onJogar}>
      <span className="curio-linha">
        <span className="desafio-rotulo">Desafio do dia · #{numeroDoDesafio(chave)}</span>
        {seq > 0 && <span className="curio-tag amarela">🔥 {seq} {seq === 1 ? 'dia' : 'dias'}</span>}
      </span>
      <strong>{hoje ? (hoje.acertou ? `Você acertou com ${hoje.pistas} ${hoje.pistas === 1 ? 'pista' : 'pistas'}!` : 'Hoje não deu. Amanhã tem outro!') : 'Quem, o quê ou onde?'}</strong>
      <small>
        {hoje ? 'Veja o resultado e desafie os amigos.' : 'Descubra com o mínimo de pistas. A mesma para todo mundo.'}
      </small>
      <span className="desafio-chamada">{hoje ? 'Ver resultado ▶' : emAndamento ? 'Continuar ▶' : 'Jogar o de hoje ▶'}</span>
    </button>
  )
}
