import { describe, expect, it } from 'vitest'
import { CARTAS } from '../cartas'
import {
  desistir,
  INICIO,
  MAX_PISTAS,
  cartaDoDia,
  msAteAmanha,
  novoDesafio,
  numeroDoDesafio,
  palpitar,
  pistasDoDia,
  quadradinhos,
  revelar,
  textoCompartilhar,
} from './regras'
import { resumo, salvarPartida, sequencia } from './progresso'
import { validarEvento } from '../../../plataforma/eventos'

const diaMais = (chave: string, n: number) => {
  const d = new Date(`${chave}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

describe('carta do dia', () => {
  it('começa no #1 e conta os dias', () => {
    expect(numeroDoDesafio(INICIO)).toBe(1)
    expect(numeroDoDesafio(diaMais(INICIO, 30))).toBe(31)
  })

  it('é a mesma no mesmo dia e não repete até o banco acabar', () => {
    expect(cartaDoDia(INICIO, CARTAS).id).toBe(cartaDoDia(INICIO, [...CARTAS].reverse()).id)
    const ids = new Set(Array.from({ length: CARTAS.length }, (_, i) => cartaDoDia(diaMais(INICIO, i), CARTAS).id))
    expect(ids.size).toBe(CARTAS.length)
    expect(cartaDoDia(diaMais(INICIO, CARTAS.length), CARTAS).id).toBe(cartaDoDia(INICIO, CARTAS).id)
  })

  it('toda carta tem pistas de sobra para as 6 do dia, da difícil para a fácil', () => {
    for (const carta of CARTAS) {
      const pistas = pistasDoDia(INICIO, carta)
      expect(pistas).toHaveLength(MAX_PISTAS)
      expect(new Set(pistas).size, carta.id).toBe(MAX_PISTAS)
      const dif = pistas.map((p) => carta.pistas.find(([, t]) => t === p)![0])
      expect(dif).toEqual(['d', 'd', 'm', 'm', 'f', 'f'])
    }
  })
})

describe('partida', () => {
  const carta = cartaDoDia(INICIO, CARTAS)

  it('acerta com as pistas que já tinha', () => {
    let e = novoDesafio(INICIO)
    e = palpitar(e, carta, 'resposta errada qualquer')
    expect(e.reveladas).toBe(2)
    e = palpitar(e, carta, carta.resposta.toUpperCase())
    expect(e.fim).toBe('acertou')
    expect(e.reveladas).toBe(2)
    expect(quadradinhos(e)).toBe('🟥🟩⬜⬜⬜⬜')
    expect(palpitar(e, carta, 'outra')).toBe(e)
  })

  it('termina sem acerto quando as pistas acabam', () => {
    let e = novoDesafio(INICIO)
    for (let i = 1; i < MAX_PISTAS; i++) e = revelar(e)
    expect(e.reveladas).toBe(MAX_PISTAS)
    expect(e.fim).toBeNull()
    e = palpitar(e, carta, 'nada a ver')
    expect(e.fim).toBe('errou')
    expect(quadradinhos(e)).toBe('🟥🟥🟥🟥🟥🟥')
  })

  it('texto para compartilhar não revela a resposta', () => {
    const e = palpitar(novoDesafio(INICIO), carta, carta.resposta)
    const t = textoCompartilhar(e, 3, 'https://jogai.exemplo')
    expect(t).toBe(`Jogaí #1 🕵️ 1/6\n🟩⬜⬜⬜⬜⬜\n🔥 3 dias seguidos\nhttps://jogai.exemplo`)
    expect(t.toLowerCase()).not.toContain(carta.resposta.toLowerCase())
    expect(textoCompartilhar({ ...e, fim: 'errou', reveladas: 6 }, 1, 'x')).toContain('X/6')
  })

  it('conta o tempo até a meia-noite de Brasília', () => {
    expect(msAteAmanha(new Date('2026-12-07T02:59:00Z'))).toBe(60_000)
    expect(msAteAmanha(new Date('2026-12-07T03:00:00Z'))).toBe(86_400_000)
  })
})

describe('progresso', () => {
  it('anota o resultado só quando a partida termina', () => {
    const vazio = { atual: null, dias: {} }
    const andando = salvarPartida(vazio, novoDesafio(INICIO))
    expect(andando.dias).toEqual({})
    const fim = salvarPartida(andando, { ...novoDesafio(INICIO), reveladas: 3, fim: 'acertou' })
    expect(fim.dias[INICIO]).toEqual({ acertou: true, pistas: 3 })
  })

  it('sequência conta dias seguidos até hoje ou ontem', () => {
    const dias = {
      '2026-12-05': { acertou: true, pistas: 2 },
      '2026-12-06': { acertou: false, pistas: 6 },
      '2026-12-07': { acertou: true, pistas: 4 },
    }
    expect(sequencia(dias, '2026-12-07')).toBe(3)
    expect(sequencia(dias, '2026-12-08')).toBe(3)
    expect(sequencia(dias, '2026-12-09')).toBe(0)
    expect(resumo(dias)).toEqual({ jogados: 3, acertos: 67 })
  })
})

describe('eventos', () => {
  it('aceita só eventos conhecidos e dados curtos', () => {
    expect(validarEvento({ nome: 'desafio_fim', detalhe: 'acertou', valor: 3 })).toEqual({
      nome: 'desafio_fim',
      detalhe: 'acertou',
      valor: 3,
    })
    expect(validarEvento({ nome: 'instalou' })).toEqual({ nome: 'instalou', detalhe: '', valor: 0 })
    expect(validarEvento({ nome: 'outro' })).toBeNull()
    expect(validarEvento({ nome: 'jogo', detalhe: 'Fulano <b>' })).toBeNull()
    expect(validarEvento({ nome: 'jogo', valor: 1e9 })).toBeNull()
    expect(validarEvento(null)).toBeNull()
  })
})

describe('desistir e quadradinhos da tela', () => {
  it('desistir encerra como erro sem revelar mais pistas', () => {
    const e = desistir(novoDesafio(INICIO))
    expect(e.fim).toBe('errou')
    expect(e.reveladas).toBe(1)
    expect(desistir(e)).toBe(e)
  })
  it('marca a pista em jogo só quando pedido', () => {
    const e = novoDesafio(INICIO)
    expect(quadradinhos(e)).toBe('⬜⬜⬜⬜⬜⬜')
    expect(quadradinhos(e, '🟨')).toBe('🟨⬜⬜⬜⬜⬜')
  })
})
