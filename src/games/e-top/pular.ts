import type { Rng } from '../../plataforma/rng'
import { jogadaBot, reacaoBot } from './bots'
import { aplicar, janelaDe, podemContestar } from './motor'
import type { CategoriaTop, Estado } from './types'

const MAX_PASSOS = 5000

/**
 * Para quem já está fora e não quer assistir: os bots terminam a partida de uma vez.
 * As cartas puladas continuam novas para as próximas partidas; só a última, que aparece na tela, conta como vista.
 */
export function pularAteOFim(inicio: Estado, banco: CategoriaTop[], rng: Rng): Estado {
  let e = inicio
  for (let passo = 0; passo < MAX_PASSOS && e.vencedor === null; passo++) {
    if (e.fase === 'palpitar') e = aplicar(e, jogadaBot(e, e.vez, rng), banco, rng)
    else if (e.fase === 'contestar') {
      const atual = e
      const primeiro = podemContestar(e)
        .map((i) => ({ i, ...reacaoBot(atual, i, rng) }))
        .filter((r) => r.contesta && r.ms < janelaDe(atual))
        .sort((a, b) => a.ms - b.ms)[0]
      e = aplicar(e, primeiro ? { tipo: 'contestar', jogador: primeiro.i } : { tipo: 'aceitar' }, banco, rng)
    } else e = aplicar(e, { tipo: 'proxima' }, banco, rng)
  }
  return { ...e, usadas: [...inicio.usadas.filter((id) => id !== e.carta.id), e.carta.id] }
}
