// Progresso do desafio do dia, guardado no aparelho. Fica fora do pedaço das cartas para a home ler sem carregá-las.
import { numeroDoDia } from '../../../curiosidades/dia'
import type { EstadoDesafio } from './regras'

const CHAVE = 'jogai:desafio'

export interface ResultadoDia {
  acertou: boolean
  pistas: number
}

export interface ProgressoDesafio {
  /** a partida do dia em andamento (ou a última jogada) */
  atual: EstadoDesafio | null
  /** resultado de cada dia jogado, por data AAAA-MM-DD */
  dias: Record<string, ResultadoDia>
}

const VAZIO: ProgressoDesafio = { atual: null, dias: {} }

export function lerProgresso(): ProgressoDesafio {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as ProgressoDesafio | null
    if (!p || typeof p !== 'object' || typeof p.dias !== 'object' || p.dias === null) return VAZIO
    return { atual: p.atual ?? null, dias: p.dias }
  } catch {
    return VAZIO
  }
}

export function gravarProgresso(p: ProgressoDesafio) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p))
  } catch {
    /* sem armazenamento: o desafio vale só nesta visita */
  }
}

/** Guarda a partida; quando ela termina, anota o resultado do dia. */
export function salvarPartida(p: ProgressoDesafio, e: EstadoDesafio): ProgressoDesafio {
  const dias = e.fim ? { ...p.dias, [e.chave]: { acertou: e.fim === 'acertou', pistas: e.reveladas } } : p.dias
  return { atual: e, dias }
}

/** Dias seguidos com desafio jogado, contando até hoje (ou até ontem, se hoje ainda não jogou). */
export function sequencia(dias: Record<string, ResultadoDia>, hoje: string): number {
  const jogados = new Set(Object.keys(dias).map(numeroDoDia))
  let n = numeroDoDia(hoje)
  if (!jogados.has(n)) n--
  let total = 0
  while (jogados.has(n)) {
    total++
    n--
  }
  return total
}

export function resumo(dias: Record<string, ResultadoDia>) {
  const lista = Object.values(dias)
  const acertos = lista.filter((d) => d.acertou).length
  return {
    jogados: lista.length,
    acertos: lista.length ? Math.round((acertos / lista.length) * 100) : 0,
  }
}
