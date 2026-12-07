// Contagem anônima de uso: só o nome da ação, um detalhe curto e um número. Nada que identifique a pessoa.
// Usado pelo app (para enviar) e pelo Worker (para conferir antes de gravar).

export const EVENTOS = [
  'jogo', // detalhe: id do jogo aberto
  'desafio_inicio',
  'desafio_fim', // detalhe: acertou | errou; valor: pistas usadas
  'compartilhou', // detalhe: o que foi compartilhado
  'instalou',
  'curiosidade',
  'neste_dia',
] as const

export type NomeEvento = (typeof EVENTOS)[number]

export interface Evento {
  nome: NomeEvento
  detalhe: string
  valor: number
}

/** Confere o que chegou de fora; devolve null para qualquer coisa fora do combinado. */
export function validarEvento(bruto: unknown): Evento | null {
  if (!bruto || typeof bruto !== 'object') return null
  const { nome, detalhe = '', valor = 0 } = bruto as Record<string, unknown>
  if (typeof nome !== 'string' || !(EVENTOS as readonly string[]).includes(nome)) return null
  if (typeof detalhe !== 'string' || !/^[a-z_]{0,20}$/.test(detalhe)) return null
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0 || valor > 100) return null
  return { nome: nome as NomeEvento, detalhe, valor }
}
