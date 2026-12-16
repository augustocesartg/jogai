import { describe, expect, it } from 'vitest'
import { normalizarPalpite } from '../adivinhai/palpite'
import { criarRng } from '../../plataforma/rng'
import { BANCO } from './banco'
import { aplicar, criarPartida, jaDito, podemContestar, posicaoNoTop } from './motor'
import type { Acao, Estado } from './types'

const rng = criarRng(7)
const nova = (n = 3, opcoes = {}) =>
  criarPartida(Array.from({ length: n }, (_, i) => ({ nome: `J${i}`, bot: null })), BANCO, rng, { inicio: 0, ...opcoes })
const ag = (e: Estado, a: Acao) => aplicar(e, a, BANCO, rng)
/** um item certo e uma pegadinha da carta atual */
const certo = (e: Estado, k = 0) => e.carta.itens[k].nome
const errado = (e: Estado, k = 0) => e.carta.pegadinhas[k]

describe('banco do É top', () => {
  it('cada carta tem 10 itens, pegadinhas e nenhuma pegadinha que conte como certa', () => {
    const ids = new Set<string>()
    for (const c of BANCO) {
      expect(ids.has(c.id), c.id).toBe(false)
      ids.add(c.id)
      expect(c.itens, c.id).toHaveLength(10)
      expect(c.pegadinhas.length, c.id).toBeGreaterThanOrEqual(5)
      for (const p of c.pegadinhas) expect(posicaoNoTop(c, p), `${c.id}: ${p}`).toBeNull()
      c.itens.forEach((it, i) => {
        expect(posicaoNoTop(c, it.nome), `${c.id}: ${it.nome}`).toBe(i)
        for (const a of it.aceitas ?? []) expect(posicaoNoTop(c, a), `${c.id}: ${a}`).toBe(i)
      })
      const formas = c.itens.flatMap((it) => [it.nome, ...(it.aceitas ?? [])].map(normalizarPalpite))
      expect(formas.filter((f, i) => formas.indexOf(f) !== i), c.id).toEqual([])
    }
    expect(BANCO.length).toBeGreaterThanOrEqual(100)
  })

  it('aceita acento, maiúscula e uma letra trocada em nomes longos, mas não confunde parecidos', () => {
    const c = BANCO.find((x) => x.id === 'paises-area')!
    expect(posicaoNoTop(c, 'canada')).toBe(1)
    expect(posicaoNoTop(c, 'EUA')).toBe(3)
    expect(posicaoNoTop(c, 'Austrlia')).toBe(5)
    expect(posicaoNoTop(c, 'Áustria')).toBeNull()
    expect(posicaoNoTop(c, 'México')).toBeNull()
  })
})

describe('monte do É top', () => {
  const areaDe = (id: string) => BANCO.find((c) => c.id === id)!.area
  const monteDe = (usadas: string[], semente = 3) => {
    const e = criarPartida([{ nome: 'A', bot: null }, { nome: 'B', bot: null }], BANCO, criarRng(semente), { usadas })
    return [e.carta.id, ...e.monte]
  }

  it('não repete a área em seguida nas primeiras 40 cartas', () => {
    for (let s = 0; s < 30; s++) {
      const areas = monteDe([], s).slice(0, 40).map(areaDe)
      expect(areas.filter((a, i) => i > 0 && a === areas[i - 1])).toEqual([])
    }
  })

  it('mostra todas as novas antes das vistas, e as mais recentes só no fim', () => {
    const ids = BANCO.map((c) => c.id)
    const vistas = ids.slice(0, 60)
    const monte = monteDe(vistas)
    expect([...monte].sort()).toEqual([...ids].sort())
    expect(monte.slice(0, ids.length - 60).some((id) => vistas.includes(id))).toBe(false)
    expect(monte.slice(-12).sort()).toEqual(vistas.slice(-12).sort())
  })

  it('as cartas antigas não voltam sempre na mesma ordem', () => {
    const ids = BANCO.map((c) => c.id)
    expect(monteDe(ids, 1)).not.toEqual(monteDe(ids, 2))
  })
})

describe('rodada do É top', () => {
  it('palpite abre a contestação; sem contestação, a vez passa', () => {
    let e = nova()
    e = ag(e, { tipo: 'palpitar', jogador: 0, texto: certo(e) })
    expect(e.fase).toBe('contestar')
    expect(podemContestar(e)).toEqual([1, 2])
    e = ag(e, { tipo: 'aceitar' })
    expect(e.fase).toBe('palpitar')
    expect(e.vez).toBe(1)
  })

  it('recusa palpite repetido e fora da vez', () => {
    let e = nova()
    e = ag(ag(e, { tipo: 'palpitar', jogador: 0, texto: certo(e) }), { tipo: 'aceitar' })
    expect(jaDito(e, certo(e).toUpperCase())).toBe(true)
    expect(ag(e, { tipo: 'palpitar', jogador: 1, texto: certo(e) })).toBe(e)
    expect(ag(e, { tipo: 'palpitar', jogador: 2, texto: certo(e, 1) })).toBe(e)
  })

  it('contestação certa: quem errou perde coração e quem contestou leva a carta', () => {
    let e = nova()
    e = ag(e, { tipo: 'palpitar', jogador: 0, texto: errado(e) })
    e = ag(e, { tipo: 'contestar', jogador: 2 })
    expect(e.jogadores[0].vidas).toBe(3)
    expect(e.jogadores[2].cartas).toHaveLength(1)
    expect(e.fase).toBe('fimRodada')
    e = ag(e, { tipo: 'proxima' })
    expect(e.vez).toBe(0)
    expect(e.ativos).toEqual([0, 1, 2])
    expect(e.ditos).toEqual([])
  })

  it('contestação errada: quem contestou perde coração, sai da rodada e o jogo segue do próximo', () => {
    let e = nova()
    e = ag(e, { tipo: 'palpitar', jogador: 0, texto: certo(e) })
    e = ag(e, { tipo: 'contestar', jogador: 1 })
    expect(e.jogadores[1].vidas).toBe(3)
    expect(e.ativos).toEqual([0, 2])
    expect(e.ditos[0].confirmado).toBe(true)
    expect(e.vez).toBe(2)
    expect(e.fase).toBe('palpitar')
  })

  it('quem sobra sozinho na rodada leva a carta', () => {
    let e = nova()
    e = ag(e, { tipo: 'passar', jogador: 0 })
    e = ag(e, { tipo: 'passar', jogador: 1 })
    expect(e.resultado).toEqual({ tipo: 'sobrou', jogador: 2 })
    expect(e.jogadores[2].cartas).toHaveLength(1)
  })

  it('quem diz o décimo item sem ser contestado leva a carta', () => {
    let e = nova(2)
    for (let k = 0; k < 10; k++) {
      e = ag(e, { tipo: 'palpitar', jogador: e.vez, texto: certo(e, k) })
      e = ag(e, { tipo: 'aceitar' })
    }
    expect(e.resultado).toEqual({ tipo: 'completou', jogador: 1 })
  })

  it('vence quem junta as cartas; sem corações, o jogador está fora', () => {
    let e = nova(3, { cartasParaVencer: 3 })
    for (let r = 0; r < 3; r++) {
      // o jogador 0 sempre erra e o 1 sempre contesta
      while (e.vez !== 0) e = ag(e, { tipo: 'proxima' })
      e = ag(e, { tipo: 'palpitar', jogador: 0, texto: errado(e) })
      e = ag(e, { tipo: 'contestar', jogador: 1 })
      if (e.fase === 'fimRodada') e = ag(e, { tipo: 'proxima' })
      if (e.vez !== 0) e = ag(ag(e, { tipo: 'passar', jogador: e.vez }), { tipo: 'proxima' })
    }
    expect(e.jogadores[1].cartas.length).toBeGreaterThanOrEqual(3)
    expect(e.vencedor).toBe(1)
    expect(e.fase).toBe('fim')
  })

  it('o último com corações vence', () => {
    let e = nova(2)
    e.jogadores[0].vidas = 1
    e = ag(e, { tipo: 'palpitar', jogador: 0, texto: errado(e) })
    e = ag(e, { tipo: 'contestar', jogador: 1 })
    expect(e.jogadores[0].vidas).toBe(0)
    expect(e.vencedor).toBe(1)
  })

  it('não repete cartas na mesma partida', () => {
    let e = nova(2)
    const vistas = new Set([e.carta.id])
    for (let r = 0; r < 20; r++) {
      e.jogadores.forEach((j) => (j.cartas = []))
      e = ag(e, { tipo: 'passar', jogador: e.vez })
      e = ag(e, { tipo: 'proxima' })
      vistas.add(e.carta.id)
    }
    expect(vistas.size).toBe(21)
  })
})
