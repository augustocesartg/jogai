import { expect, it } from 'vitest'
import { criarRng } from '../../plataforma/rng'
import { BANCO } from './banco'
import { criarPartida } from './motor'
import { pularAteOFim } from './pular'

it('quem está fora pula para o resultado, e as cartas que não viu continuam novas', () => {
  for (let s = 0; s < 40; s++) {
    const rng = criarRng(s)
    const jogadores = ['Eu', 'Beto', 'Caio', 'Duda'].map((nome, i) => ({ nome, bot: i === 0 ? null : ('medio' as const) }))
    const e = criarPartida(jogadores, BANCO, rng, { inicio: 1 })
    e.jogadores[0].vidas = 0
    e.ativos = [1, 2, 3]
    const fim = pularAteOFim(e, BANCO, rng)
    expect(fim.vencedor).toBeGreaterThan(0)
    expect(fim.fase).toBe('fim')
    expect(new Set(fim.usadas)).toEqual(new Set([...e.usadas, fim.carta.id]))
  }
})
