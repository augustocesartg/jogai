import { describe, expect, it } from 'vitest'
import { criarRng } from '../../plataforma/rng'
import { etopServidor as j, MS_JANELA, MS_PALPITAR, MS_PROXIMA } from './servidor'
import type { Estado } from './types'

const rng = criarRng(7)
const criar = (humanos: string[], opcoes: unknown = { bots: 0 }) => j.criar(humanos, opcoes, [], rng)!
const certo = (e: Estado) => e.carta.itens.find((_, k) => !e.ditos.some((d) => d.indice === k))!.nome
const errado = (e: Estado) => e.carta.pegadinhas[0]

describe('etopServidor (contrato da sala online)', () => {
  it('cria com humanos e bots, sem repetir nome de humano, e respeita as opções', () => {
    const e = criar(['Ana', 'Beto'], { bots: 2, nivel: 'dificil', cartas: 3 })
    const nomes = j.jogadores(e).map((x) => x.nome)
    expect(nomes.slice(0, 2)).toEqual(['Ana', 'Beto'])
    expect(new Set(nomes).size).toBe(4)
    expect(e.cartasParaVencer).toBe(3)
    expect(e.jogadores[2].bot).toBe('dificil')
  })

  it('recusa partida com menos de 2 jogadores e limita os bots a 3', () => {
    expect(j.criar(['Ana'], { bots: 0 }, [], rng)).toBeNull()
    expect(j.jogadores(criar(['Ana'], { bots: 99 }))).toHaveLength(4)
    expect(criar(['Ana', 'Beto'], { cartas: 99 }).cartasParaVencer).toBe(4)
  })

  it('só aceita ação de quem pode agir e não confia no jogador que o cliente informa', () => {
    const e = criar(['Ana', 'Beto'])
    const outro = (e.vez + 1) % 2
    expect(j.aplicar(e, { tipo: 'palpitar', texto: certo(e) }, outro, rng)).toBeNull()
    expect(j.aplicar(e, { tipo: 'palpitar', jogador: e.vez, texto: certo(e) }, outro, rng)).toBeNull()
    expect(j.aplicar(e, { tipo: 'bobagem' }, e.vez, rng)).toBeNull()
    expect(j.aplicar(e, { tipo: 'palpitar', texto: 'x'.repeat(200) }, e.vez, rng)).toBeNull()
    expect(j.aplicar(e, { tipo: 'palpitar', texto: certo(e) }, e.vez, rng)!.fase).toBe('contestar')
  })

  it('só o servidor fecha a janela de contestação; o primeiro a contestar leva', () => {
    let e = criar(['Ana', 'Beto', 'Caio'])
    const autor = e.vez
    e = j.aplicar(e, { tipo: 'palpitar', texto: errado(e) }, autor, rng)!
    expect(j.aplicar(e, { tipo: 'aceitar' }, (autor + 1) % 3, rng)).toBeNull()
    const [a, b] = [(autor + 1) % 3, (autor + 2) % 3]
    const depois = j.aplicar(e, { tipo: 'contestar' }, a, rng)!
    expect(depois.resultado).toMatchObject({ tipo: 'contestacao', contestador: a })
    // quem chegou depois não muda nada
    expect(j.aplicar(depois, { tipo: 'contestar' }, b, rng)).toBeNull()
  })

  it('agenda: tempo para palpitar, janela de contestação e próxima carta sozinha', () => {
    let e = criar(['Ana', 'Beto'])
    expect(j.agenda(e)).toEqual({ jogador: e.vez, tipo: 'humano', ms: MS_PALPITAR })
    expect(j.automatico(e, j.agenda(e)!, rng)).toEqual({ tipo: 'passar', jogador: e.vez })
    e = j.aplicar(e, { tipo: 'palpitar', texto: certo(e) }, e.vez, rng)!
    expect(j.agenda(e)).toEqual({ jogador: null, tipo: 'proxima', ms: MS_JANELA })
    expect(j.automatico(e, j.agenda(e)!, rng)).toEqual({ tipo: 'aceitar' })
    e = j.aplicar(e, j.automatico(e, j.agenda(e)!, rng), -1, rng)!
    e = j.aplicar(e, { tipo: 'passar' }, e.vez, rng)!
    expect(e.fase).toBe('fimRodada')
    expect(j.agenda(e)).toEqual({ jogador: null, tipo: 'proxima', ms: MS_PROXIMA, chave: 'fim-1' })
    expect(j.aplicar(e, j.automatico(e, j.agenda(e)!, rng), -1, rng)!.fase).toBe('palpitar')
  })

  describe('próxima carta: espera todo mundo terminar de ver', () => {
    const fimDeRodada = (nomes = ['Ana', 'Beto', 'Caio'], opcoes: unknown = { bots: 0 }) => {
      let e = criar(nomes, opcoes)
      while (e.fase === 'palpitar') e = j.aplicar(e, { tipo: 'passar' }, e.vez, rng)!
      return e
    }
    const toca = (e: Estado, i: number) => j.aplicar(e, { tipo: 'proxima' }, i, rng)!

    it('o toque de um não vira a carta dos outros, e repetir não muda nada', () => {
      let e = toca(fimDeRodada(), 1)
      expect(e.fase).toBe('fimRodada')
      expect(e.prontos).toEqual([1])
      expect(j.aplicar(e, { tipo: 'proxima' }, 1, rng)).toBeNull()
      expect(j.semEspera!(e, [0, 1, 2])).toBeNull()
      e = toca(toca(e, 0), 2)
      expect(j.semEspera!(e, [0, 1, 2])).toEqual({ tipo: 'proxima' })
      e = j.aplicar(e, { tipo: 'proxima' }, -1, rng)!
      expect(e.fase).toBe('palpitar')
      expect(e.prontos).toEqual([])
    })

    it('não espera quem caiu, quem já foi eliminado nem bot', () => {
      let e = fimDeRodada(['Ana', 'Beto', 'Caio'], { bots: 1 })
      e = { ...e, jogadores: e.jogadores.map((x, i) => (i === 2 ? { ...x, vidas: 0 } : x)) }
      e = toca(e, 0)
      expect(j.semEspera!(e, [0, 1, 2])).toBeNull()
      expect(j.semEspera!(e, [0, 2])).toEqual({ tipo: 'proxima' })
    })

    it('se só eliminados assistem, a carta espera por eles; sem ninguém, não anda', () => {
      let e = fimDeRodada(['Ana', 'Beto'], { bots: 2 })
      e = { ...e, jogadores: e.jogadores.map((x) => (x.bot ? x : { ...x, vidas: 0 })) }
      expect(j.semEspera!(e, [0])).toBeNull()
      expect(j.semEspera!(e, [])).toBeNull()
      expect(j.semEspera!(toca(e, 0), [0])).toEqual({ tipo: 'proxima' })
    })

    it('o prazo é o mesmo enquanto a espera é a mesma', () => {
      const e = fimDeRodada()
      expect(j.agenda(toca(e, 0))!.chave).toBe(j.agenda(e)!.chave)
    })
  })

  it('a agenda é a mesma se recalculada (a reação dos bots não sorteia de novo)', () => {
    let e = criar(['Ana'], { bots: 3, nivel: 'dificil' })
    e = { ...e, vez: 0 }
    e = j.aplicar(e, { tipo: 'palpitar', texto: errado(e) }, 0, rng)!
    expect(j.agenda(e)).toEqual(j.agenda(e))
  })

  it('a visão não entrega a lista nem diz quais palpites são certos antes do fim da rodada', () => {
    let e = criar(['Ana', 'Beto'])
    e = j.aplicar(e, { tipo: 'palpitar', texto: certo(e) }, e.vez, rng)!
    const v = j.visao(e, 0) as Estado
    expect(v.carta.itens).toEqual([])
    expect(v.monte).toEqual([])
    expect(v.ditos[0].indice).toBeNull()
    // as sugestões continuam: respostas e pegadinhas juntas, em ordem alfabética
    expect(v.carta.pegadinhas).toHaveLength(e.carta.itens.length + e.carta.pegadinhas.length)
    expect(JSON.stringify(v)).not.toContain('"aceitas"')
    e = j.aplicar(e, { tipo: 'aceitar' }, -1, rng)!
    e = j.aplicar(e, { tipo: 'passar' }, e.vez, rng)!
    const fim = j.visao(e, 0) as Estado
    expect(fim.carta.itens).toHaveLength(10)
    expect(fim.ditos[0].indice).not.toBeNull()
  })

  it('partida só com bots chega ao fim pela agenda', () => {
    let e = criar(['Ana'], { bots: 3 })
    e = { ...e, jogadores: e.jogadores.map((x) => ({ ...x, bot: 'medio' as const })) }
    for (let n = 0; n < 2000 && !j.terminou(e); n++) {
      const a = j.agenda(e)!
      const depois = j.aplicar(e, j.automatico(e, a, rng), a.jogador ?? -1, rng)
      expect(depois).not.toBeNull()
      e = depois!
    }
    expect(j.terminou(e)).toBe(true)
  })
})
