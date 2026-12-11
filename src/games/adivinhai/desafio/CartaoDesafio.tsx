import { IconCalendarStar, IconFlame } from '@tabler/icons-react'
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

  const frase = hoje
    ? hoje.acertou
      ? `Você acertou com ${hoje.pistas} ${hoje.pistas === 1 ? 'pista' : 'pistas'}!`
      : 'Hoje não deu. Amanhã tem outro!'
    : 'Quem, o quê ou onde?'

  return (
    <button className="cartao-desafio" onClick={onJogar}>
      <span className="curio-linha">
        <strong className="desafio-nome">
          <IconCalendarStar size={22} aria-hidden="true" /> Desafio do dia <span>#{numeroDoDesafio(chave)}</span>
        </strong>
        {seq > 0 && <span className="curio-tag amarela"><IconFlame size={14} aria-hidden="true" /> {seq} {seq === 1 ? 'dia jogando' : 'dias jogando'}</span>}
      </span>
      <span className="desafio-frase">{frase}</span>
      <small>
        {hoje ? 'Veja o resultado e desafie os amigos.' : 'A mesma carta para todo mundo. Quanto menos pistas, melhor.'}
      </small>
      <span className="desafio-chamada">{hoje ? 'Ver resultado ▶' : emAndamento ? 'Continuar ▶' : 'Jogar o de hoje ▶'}</span>
    </button>
  )
}
