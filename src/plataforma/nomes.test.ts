import { expect, it } from 'vitest'
import { NOMES_BOTS as ADIVINHAI } from '../games/adivinhai/motor'
import { NOMES_BOTS as ETOP } from '../games/e-top/motor'
import { NOMES_BOTS as PERGUNTAI } from '../games/perguntai/motor'
import { nomeNoPlacar, nomesDosBots } from './nomes'

it('nenhum bot tem o nome do jogador, e ainda há nomes para a mesa cheia', () => {
  for (const [lista, max] of [[ADIVINHAI, 5], [PERGUNTAI, 5], [ETOP, 9]] as const) {
    const nomes = nomesDosBots(lista, ' ana ', max)
    expect(nomes).toHaveLength(max)
    expect(nomes).not.toContain('Ana')
    expect(nomesDosBots(lista, 'Zeca', max)).toHaveLength(max)
  }
})

it('mostra o nome de quem está na tela', () => {
  expect(nomeNoPlacar('Ana', true)).toBe('Ana (você)')
  expect(nomeNoPlacar('Você', true)).toBe('Você')
  expect(nomeNoPlacar('Beto', false)).toBe('Beto')
})
