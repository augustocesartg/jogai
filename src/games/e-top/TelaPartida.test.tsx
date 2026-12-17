import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { criarRng } from '../../plataforma/rng'
import { BANCO } from './banco'
import { aplicar, criarPartida } from './motor'
import { TelaPartida } from './TelaPartida'
import type { Acao, Estado } from './types'

const rng = criarRng(5)
const ag = (e: Estado, a: Acao) => aplicar(e, a, BANCO, rng)
const html = (e: Estado) =>
  renderToStaticMarkup(<TelaPartida estado={e} eu={0} janelaMs={4000} agir={() => {}} onNova={() => {}} onSair={() => {}} />)

describe('fim da rodada do É top', () => {
  it('mostra os blefes que ninguém contestou, mas não o que foi pego', () => {
    let e = criarPartida([{ nome: 'Eu', bot: null }, { nome: 'Ana', bot: null }, { nome: 'Beto', bot: null }], BANCO, rng, { inicio: 0 })
    const [blefe, pego] = e.carta.pegadinhas
    e = ag(ag(e, { tipo: 'palpitar', jogador: 0, texto: blefe }), { tipo: 'aceitar' })
    e = ag(e, { tipo: 'palpitar', jogador: 1, texto: pego })
    e = ag(e, { tipo: 'contestar', jogador: 2 })
    const tela = html(e)
    expect(tela).toContain('Passaram batido')
    expect(tela).toContain(`“${blefe}” (Você)`)
    expect(tela).not.toContain(`“${pego}” (Ana)`)
  })

  it('na sala, mostra quem está pronto e só deixa tocar uma vez', () => {
    let e = criarPartida([{ nome: 'Eu', bot: null }, { nome: 'Ana', bot: null }, { nome: 'Beto', bot: null }], BANCO, rng, { inicio: 0 })
    e = ag(ag(e, { tipo: 'passar', jogador: 0 }), { tipo: 'passar', jogador: 1 })
    const sala = (x: Estado) =>
      renderToStaticMarkup(<TelaPartida estado={x} eu={0} janelaMs={5000} presentes={[0, 1]} agir={() => {}} onNova={null} onSair={() => {}} />)
    expect(sala(e)).toContain('0 de 2 prontos')
    expect(sala(e)).toContain('Próxima carta')
    const depois = sala(ag(e, { tipo: 'pronto', jogador: 0 }))
    expect(depois).toContain('1 de 2 prontos')
    expect(depois).toContain('Esperando Ana…')
    expect(depois).not.toContain('Próxima carta')
  })

  it('sem blefes, não mostra a linha', () => {
    let e = criarPartida([{ nome: 'Eu', bot: null }, { nome: 'Ana', bot: null }], BANCO, rng, { inicio: 0 })
    e = ag(e, { tipo: 'passar', jogador: 0 })
    expect(html(e)).not.toContain('Passaram batido')
  })
})
