import type { Agenda, JogoServidor } from '../../plataforma/jogo'
import { MAX_JOGADORES, MIN_JOGADORES } from '../../plataforma/online/protocolo'
import { criarRng } from '../../plataforma/rng'
import { BANCO } from './banco'
import { jogadaBot, reacaoBot } from './bots'
import { aplicar, criarPartida, esperadosNaCarta, NOMES_BOTS, podemContestar } from './motor'
import type { Acao, Estado, NivelBot } from './types'
import { visaoDe } from './visao'

/** Tempo de cada um para palpitar; acabou, conta como passar. */
export const MS_PALPITAR = 30_000
/** Janela do "Não é top!" na sala: um pouco maior que no solo, por causa da demora da internet. */
export const MS_JANELA = 5_000
/** Limite para ver a carta revelada: só para alguém distraído não travar a sala. */
export const MS_PROXIMA = 60_000
export const MAX_BOTS = 3

const TEXTO_MAX = 60

/** Número fixo para a mesma situação da partida: a reação dos bots não muda se a agenda for recalculada. */
function semente(e: Estado): number {
  let h = 2166136261
  for (const ch of `${e.carta.id}|${e.seq}|${e.ditos.length}`) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** O bot que grita "Não é top!" primeiro dentro da janela, se algum gritar. */
function botQueContesta(e: Estado): { i: number; ms: number } | null {
  const rng = criarRng(semente(e))
  const reacoes = podemContestar(e)
    .filter((i) => e.jogadores[i].bot !== null)
    .map((i) => ({ i, ...reacaoBot(e, i, rng) }))
    .filter((r) => r.contesta && r.ms < MS_JANELA)
    .sort((a, b) => a.ms - b.ms)
  return reacoes[0] ? { i: reacoes[0].i, ms: reacoes[0].ms } : null
}

/** Lê uma ação vinda da rede e põe nela quem agiu (nunca confia no que o cliente diz sobre isso). */
function acaoValida(a: unknown, jogador: number, servidor: boolean): Acao | null {
  if (typeof a !== 'object' || a === null) return null
  const x = a as Record<string, unknown>
  if (x.tipo === 'palpitar' && typeof x.texto === 'string' && x.texto.trim() && x.texto.length <= TEXTO_MAX) {
    return { tipo: 'palpitar', jogador, texto: x.texto }
  }
  if (x.tipo === 'passar') return { tipo: 'passar', jogador }
  if (x.tipo === 'contestar') return { tipo: 'contestar', jogador }
  // o toque de uma pessoa só diz que ela terminou; quem vira a carta é o servidor
  if (x.tipo === 'proxima') return servidor ? { tipo: 'proxima' } : { tipo: 'pronto', jogador }
  // só o servidor fecha a janela de contestação
  if (x.tipo === 'aceitar' && servidor) return { tipo: 'aceitar' }
  return null
}

/** O É top na sala online: as regras são as mesmas do modo solo (`motor.ts`). */
export const etopServidor: JogoServidor<Estado> = {
  id: 'etop',

  criar(humanos, opcoes, usadas, rng) {
    const o = (typeof opcoes === 'object' && opcoes !== null ? opcoes : {}) as { nivel?: unknown; bots?: unknown; cartas?: unknown }
    const nivel: NivelBot = o.nivel === 'facil' || o.nivel === 'dificil' ? o.nivel : 'medio'
    const bots = Math.max(0, Math.min(MAX_BOTS, Math.floor(Number(o.bots) || 0)))
    if (humanos.length > MAX_JOGADORES || humanos.length + bots < MIN_JOGADORES) return null
    // bot nunca leva o nome de um humano da sala
    const ocupados = new Set(humanos.map((n) => n.toLowerCase()))
    const nomesBots = NOMES_BOTS.filter((n) => !ocupados.has(n.toLowerCase())).concat(NOMES_BOTS.map((n) => `${n} 2`))
    return criarPartida(
      [...humanos.map((nome) => ({ nome, bot: null })), ...Array.from({ length: bots }, (_, i) => ({ nome: nomesBots[i], bot: nivel }))],
      BANCO,
      rng,
      { cartasParaVencer: o.cartas === 3 ? 3 : 4, usadas },
    )
  },

  jogadores: (e) => e.jogadores.map((j) => ({ nome: j.nome, bot: j.bot !== null })),

  aplicar(e, acao, eu, rng) {
    const servidor = eu < 0
    // `eu` = -1 só quando é o próprio servidor agindo (a ação dele já traz o jogador)
    const jogador = servidor ? Number((acao as { jogador?: unknown } | null)?.jogador ?? -1) : eu
    const a = acaoValida(acao, jogador, servidor)
    if (!a) return null
    const depois = aplicar(e, a, BANCO, rng)
    // ação inválida não muda nada e não pode reiniciar o relógio da sala
    return depois === e ? null : depois
  },

  visao: (e, eu) => visaoDe(e, eu),

  terminou: (e) => e.vencedor !== null,

  agenda(e): Agenda | null {
    if (e.vencedor !== null || e.fase === 'fim') return null
    if (e.fase === 'fimRodada') return { jogador: null, tipo: 'proxima', ms: MS_PROXIMA, chave: `fim-${e.rodada}` }
    if (e.fase === 'contestar') {
      const bot = botQueContesta(e)
      return bot ? { jogador: bot.i, tipo: 'bot', ms: bot.ms } : { jogador: null, tipo: 'proxima', ms: MS_JANELA }
    }
    if (e.jogadores[e.vez].bot !== null) return { jogador: e.vez, tipo: 'bot', ms: 1100 + (semente(e) % 900) }
    return { jogador: e.vez, tipo: 'humano', ms: MS_PALPITAR }
  },

  automatico(e, a, rng): Acao {
    if (e.fase === 'fimRodada') return { tipo: 'proxima' }
    if (e.fase === 'contestar') return a.tipo === 'bot' && a.jogador !== null ? { tipo: 'contestar', jogador: a.jogador } : { tipo: 'aceitar' }
    const i = a.jogador ?? e.vez
    if (a.tipo === 'bot') return jogadaBot(e, i, rng)
    // tempo esgotado: passa a vez (sem perder coração)
    return { tipo: 'passar', jogador: i }
  },

  semEspera(e, presentes): Acao | null {
    if (e.fase !== 'fimRodada') return null
    const esperados = esperadosNaCarta(e, presentes)
    return esperados.length > 0 && esperados.every((i) => e.prontos?.includes(i)) ? { tipo: 'proxima' } : null
  },

  usadas: (e) => e.usadas,
}
