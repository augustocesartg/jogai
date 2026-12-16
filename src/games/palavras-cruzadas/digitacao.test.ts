import { describe, expect, it } from 'vitest'
import { aoDigitar, type CasaPalavra } from './digitacao'

/** digita `texto` a partir da primeira casa; minúscula = casa travada, ponto = vazia */
function digitar(modelo: string, texto: string) {
  const casas: CasaPalavra[] = [...modelo].map((c) => (c === '.' ? { travada: false } : { letra: c.toUpperCase(), travada: true }))
  let i = 0
  for (const ch of texto) {
    const r = aoDigitar(casas, i, ch)
    if (r.escrever !== null) casas[r.escrever] = { letra: ch, travada: false }
    i = r.cursor
  }
  return casas.map((c) => c.letra ?? '.').join('')
}

describe('digitar com letras já travadas', () => {
  it('a palavra inteira entra certa, com a primeira letra travada', () => expect(digitar('s.....', 'STALIN')).toBe('STALIN'))
  it('só o que falta também entra certo', () => expect(digitar('s.....', 'TALIN')).toBe('STALIN'))
  it('com travas no meio e no fim', () => {
    expect(digitar('s.a..n', 'STALIN')).toBe('STALIN')
    expect(digitar('s.a..n', 'TLI')).toBe('STALIN')
  })
  it('sem nada travado', () => expect(digitar('....', 'GATO')).toBe('GATO'))
})
