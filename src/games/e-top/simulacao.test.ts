import { describe, expect, it } from 'vitest'
import { criarRng } from '../../plataforma/rng'
import { BANCO } from './banco'
import { jogadaBot, reacaoBot } from './bots'
import { aplicar, criarPartida, janelaDe, podemContestar } from './motor'
import type { Estado, NivelBot } from './types'

function simular(semente: number, n: number, nivel: NivelBot): Estado {
  const rng = criarRng(semente)
  let e = criarPartida(Array.from({ length: n }, (_, i) => ({ nome: `B${i}`, bot: nivel })), BANCO, rng)
  for (let passo = 0; passo < 5000 && e.vencedor === null; passo++) {
    if (e.fase === 'palpitar') e = aplicar(e, jogadaBot(e, e.vez, rng), BANCO, rng)
    else if (e.fase === 'contestar') {
      const quem = podemContestar(e)
        .map((i) => ({ i, ...reacaoBot(e, i, rng) }))
        .filter((r) => r.contesta && r.ms < janelaDe(e, -1))
        .sort((a, b) => a.ms - b.ms)[0]
      e = aplicar(e, quem ? { tipo: 'contestar', jogador: quem.i } : { tipo: 'aceitar' }, BANCO, rng)
    } else e = aplicar(e, { tipo: 'proxima' }, BANCO, rng)
  }
  return e
}

describe('partidas só com bots', () => {
  it('sempre terminam, com um vencedor e regras respeitadas', () => {
    const rodadas: number[] = []
    for (let s = 1; s <= 60; s++) {
      const n = 2 + (s % 9)
      const e = simular(s, n, (['facil', 'medio', 'dificil'] as const)[s % 3])
      expect(e.vencedor, `semente ${s}`).not.toBeNull()
      const v = e.jogadores[e.vencedor!]
      expect(v.vidas > 0).toBe(true)
      expect(v.cartas.length >= e.cartasParaVencer || e.jogadores.filter((j) => j.vidas > 0).length === 1).toBe(true)
      rodadas.push(e.rodada)
    }
    // partidas nem curtas demais nem intermináveis
    const media = rodadas.reduce((a, b) => a + b, 0) / rodadas.length
    expect(media).toBeGreaterThan(3)
    expect(media).toBeLessThan(25)
  })
})
