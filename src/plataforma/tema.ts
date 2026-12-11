// Tema claro ou escuro. "auto" segue o celular e troca junto com ele.
// O index.html aplica a mesma regra antes do React carregar, para a página não piscar no tema errado.

export type Tema = 'auto' | 'claro' | 'escuro'

const CHAVE = 'jogai:tema'
const COR_BARRA = { claro: '#FFF3D6', escuro: '#140E2E' }

export function lerTema(): Tema {
  try {
    const t = localStorage.getItem(CHAVE)
    return t === 'claro' || t === 'escuro' ? t : 'auto'
  } catch {
    return 'auto'
  }
}

const sistemaEscuro = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches

/** O tema que vale agora, resolvendo o "auto" pelo celular. */
export function temaEfetivo(t: Tema, escuroNoSistema: boolean): 'claro' | 'escuro' {
  return t === 'auto' ? (escuroNoSistema ? 'escuro' : 'claro') : t
}

let atual: Tema = lerTema()
const ouvintes = new Set<() => void>()

function aplicar() {
  if (typeof document === 'undefined') return
  const efetivo = temaEfetivo(atual, sistemaEscuro())
  document.documentElement.classList.toggle('escuro', efetivo === 'escuro')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[efetivo])
}

if (typeof window !== 'undefined') {
  aplicar()
  matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (atual === 'auto') aplicar()
  })
}

export function definirTema(t: Tema) {
  atual = t
  try {
    if (t === 'auto') localStorage.removeItem(CHAVE)
    else localStorage.setItem(CHAVE, t)
  } catch {
    /* sem armazenamento: vale só nesta visita */
  }
  aplicar()
  ouvintes.forEach((f) => f())
}

export const temaAtual = () => atual
export function ouvirTema(f: () => void) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}
