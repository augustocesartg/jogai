import { normalizarPalpite } from '../adivinhai/palpite'
import type { Rng } from '../../plataforma/rng'
import type { Acao, Estado, NivelBot } from './types'

/** Quanto de cada Top 10 o bot "sabe" (e com que chance reconhece uma resposta errada). */
const SABE: Record<NivelBot, number> = { facil: 0.3, medio: 0.5, dificil: 0.7 }
/** Chance de blefar quando não sabe mais nada. */
const BLEFE: Record<NivelBot, number> = { facil: 0.45, medio: 0.4, dificil: 0.3 }
/** Chance de contestar um palpite de que não sabe nada. */
const DESCONFIA: Record<NivelBot, number> = { facil: 0.1, medio: 0.15, dificil: 0.22 }

const sortear = <T>(lista: T[], rng: Rng): T => lista[Math.floor(rng() * lista.length)]

/** Número fixo em [0, 1) para o par (bot, coisa): o que o bot sabe não muda durante a partida. */
function semente(texto: string): number {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967296
}

const sabe = (e: Estado, i: number, coisa: string) =>
  semente(`${e.jogadores[i].id}|${e.carta.id}|${normalizarPalpite(coisa)}`) < SABE[e.jogadores[i].bot ?? 'medio']

/** A jogada do bot na vez dele: um item que ele sabe, um blefe ou passar. */
export function jogadaBot(e: Estado, i: number, rng: Rng): Acao {
  const nivel = e.jogadores[i].bot ?? 'medio'
  const ditos = new Set(e.ditos.map((d) => d.indice))
  const ditosTexto = new Set(e.ditos.map((d) => normalizarPalpite(d.texto)))
  const livres = e.carta.itens.map((_, k) => k).filter((k) => !ditos.has(k))
  const conhecidos = livres.filter((k) => sabe(e, i, e.carta.itens[k].nome))
  if (conhecidos.length > 0) return { tipo: 'palpitar', jogador: i, texto: e.carta.itens[sortear(conhecidos, rng)].nome }

  // não sabe mais nada: blefa com algo que "parece" certo, ou passa. Com um coração só, arrisca menos;
  // se só sobrar mais um jogador, passar entrega a carta, então arrisca mais.
  let chance = BLEFE[nivel]
  if (e.ativos.length === 2) chance += 0.25
  if (e.jogadores[i].vidas === 1) chance *= 0.4
  const candidatos = [
    ...livres.map((k) => e.carta.itens[k].nome),
    ...e.carta.pegadinhas.filter((p) => !ditosTexto.has(normalizarPalpite(p)) && !sabe(e, i, p)),
  ]
  if (candidatos.length > 0 && rng() < chance) return { tipo: 'palpitar', jogador: i, texto: sortear(candidatos, rng) }
  return { tipo: 'passar', jogador: i }
}

/** Se o bot contesta o último palpite e quanto ele demora para gritar "Não é top!". */
export function reacaoBot(e: Estado, i: number, rng: Rng): { contesta: boolean; ms: number } {
  const nivel = e.jogadores[i].bot ?? 'medio'
  const d = e.ditos[e.ditos.length - 1]
  const ms = (nivel === 'facil' ? 1300 : 800) + rng() * 2000
  const cauteloso = e.jogadores[i].vidas === 1 ? 0.5 : 1
  if (d.indice !== null && sabe(e, i, e.carta.itens[d.indice].nome)) return { contesta: false, ms }
  if (d.indice === null && sabe(e, i, d.texto)) return { contesta: rng() < 0.9 * cauteloso, ms }
  return { contesta: rng() < DESCONFIA[nivel] * cauteloso, ms }
}
