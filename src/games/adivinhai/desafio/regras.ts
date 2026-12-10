import { conferirPalpite } from '../palpite'
import { criarRng, embaralhar } from '../../../plataforma/rng'
import { numeroDoDia } from '../../../curiosidades/dia'
import type { Carta, Dif } from '../types'

/** dia do desafio #1 */
export const INICIO = '2026-12-07'
export const MAX_PISTAS = 6
/** da mais difícil para a mais fácil: quem acerta cedo mostra que sabia mais */
const ORDEM: Dif[] = ['d', 'd', 'm', 'm', 'f', 'f']

export interface EstadoDesafio {
  chave: string
  /** quantas pistas já estão à mostra (1 a 6) */
  reveladas: number
  palpites: string[]
  fim: 'acertou' | 'errou' | null
}

export const numeroDoDesafio = (chave: string) => numeroDoDia(chave) - numeroDoDia(INICIO) + 1

/**
 * Carta do dia: as cartas numa ordem fixa embaralhada, uma por dia, sem repetir até o banco acabar.
 * Se o banco de cartas mudar, a ordem muda junto (cartas novas entram no rodízio).
 */
export function cartaDoDia(chave: string, cartas: Carta[]): Carta {
  const ordem = embaralhar(
    [...cartas].sort((a, b) => a.id.localeCompare(b.id)),
    criarRng(20261207),
  )
  const n = ordem.length
  return ordem[(((numeroDoDesafio(chave) - 1) % n) + n) % n]
}

/** As 6 pistas do dia, sempre as mesmas para todo mundo: 2 difíceis, 2 médias e 2 fáceis. */
export function pistasDoDia(chave: string, carta: Carta): string[] {
  const rng = criarRng(numeroDoDia(chave))
  const porDif = (dif: Dif) => embaralhar(carta.pistas.filter(([d]) => d === dif).map(([, t]) => t), rng)
  const grupos: Record<Dif, string[]> = { d: porDif('d'), m: porDif('m'), f: porDif('f') }
  return ORDEM.map((dif) => grupos[dif].shift() ?? '')
}

export const novoDesafio = (chave: string): EstadoDesafio => ({ chave, reveladas: 1, palpites: [], fim: null })

export function palpitar(e: EstadoDesafio, carta: Carta, texto: string): EstadoDesafio {
  if (e.fim || !texto.trim()) return e
  if (conferirPalpite(carta, texto)) return { ...e, palpites: [...e.palpites, texto.trim()], fim: 'acertou' }
  return revelar({ ...e, palpites: [...e.palpites, texto.trim()] })
}

/** Mostra mais uma pista; sem pistas sobrando, a rodada termina sem acerto. */
export function revelar(e: EstadoDesafio): EstadoDesafio {
  if (e.fim) return e
  if (e.reveladas >= MAX_PISTAS) return { ...e, fim: 'errou' }
  return { ...e, reveladas: e.reveladas + 1 }
}

/** Desistir do dia: conta como não acertado. */
export function desistir(e: EstadoDesafio): EstadoDesafio {
  return e.fim ? e : { ...e, fim: 'errou' }
}

/** 🟥🟥🟩⬜⬜⬜: uma casa por pista, sem revelar a resposta. `atual` marca a pista em jogo (na tela, 🟨). */
export function quadradinhos(e: EstadoDesafio, atual = '⬜'): string {
  return Array.from({ length: MAX_PISTAS }, (_, i) => {
    if (i < e.reveladas - 1) return '🟥'
    if (i === e.reveladas - 1) return e.fim === 'acertou' ? '🟩' : e.fim === 'errou' ? '🟥' : atual
    return '⬜'
  }).join('')
}

export function textoCompartilhar(e: EstadoDesafio, sequencia: number, endereco: string): string {
  const placar = e.fim === 'acertou' ? `${e.reveladas}/${MAX_PISTAS}` : `X/${MAX_PISTAS}`
  const linhas = [`Jogaí #${numeroDoDesafio(e.chave)} 🕵️ ${placar}`, quadradinhos(e)]
  if (sequencia > 1) linhas.push(`🔥 ${sequencia} dias seguidos`)
  linhas.push(endereco)
  return linhas.join('\n')
}

/** Milissegundos até a meia-noite de Brasília (UTC−3, sem horário de verão). */
export function msAteAmanha(agora: Date = new Date()): number {
  const brasilia = agora.getTime() - 3 * 3_600_000
  const dia = 86_400_000
  return dia - (((brasilia % dia) + dia) % dia)
}
