import { describe, expect, it } from 'vitest'
import { temVersaoNova } from './atualizacao'

const pagina = (js: string, css: string) =>
  `<link rel="icon" href="/favicon.svg" /><script type="module" crossorigin src="/assets/${js}"></script><link rel="stylesheet" crossorigin href="/assets/${css}">`

describe('temVersaoNova', () => {
  const carregados = new Set(['/favicon.svg', '/assets/index-a.js', '/assets/index-a.css', '/assets/ETop-a.js'])

  it('é a mesma versão quando tudo o que a página usa já está carregado', () => {
    expect(temVersaoNova(pagina('index-a.js', 'index-a.css'), carregados)).toBe(false)
  })
  it('percebe mudança só no código ou só no estilo', () => {
    expect(temVersaoNova(pagina('index-b.js', 'index-a.css'), carregados)).toBe(true)
    expect(temVersaoNova(pagina('index-a.js', 'index-b.css'), carregados)).toBe(true)
  })
  it('ignora respostas que não são a página do app (ex.: login de Wi-Fi público)', () => {
    expect(temVersaoNova('<h1>Entre na rede</h1>', carregados)).toBe(false)
  })
})
