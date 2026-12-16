import { expect, it } from 'vitest'
import { janelaAberta, ritmoAtual } from './pausa'

it('para com uma janela aberta e conta uma volta só quando a última fecha', () => {
  const { voltas } = ritmoAtual()
  const a = janelaAberta()
  const b = janelaAberta()
  expect(ritmoAtual()).toEqual({ ativo: false, voltas })
  a()
  expect(ritmoAtual().ativo).toBe(false)
  b()
  expect(ritmoAtual()).toEqual({ ativo: true, voltas: voltas + 1 })
})
