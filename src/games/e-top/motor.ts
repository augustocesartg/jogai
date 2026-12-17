import { distancia, normalizarPalpite } from '../adivinhai/palpite'
import { embaralhar, type Rng } from '../../plataforma/rng'
import { VIDAS, type Acao, type Area, type CategoriaTop, type Dito, type Estado, type Evento, type NivelBot } from './types'

export const NOMES_BOTS = ['Ana', 'Beto', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gui', 'Helô', 'Iuri', 'Lia']
const CORES = ['#FFC83D', '#4FD8A6', '#FF7AB6', '#8B7BFF', '#5AA9FF', '#FF9A4D', '#E0A21B', '#10B981', '#EC4899', '#3B82F6']
export const corDe = (i: number) => CORES[i % CORES.length]

export interface ConfigJogador {
  nome: string
  bot: NivelBot | null
}

export interface OpcoesPartida {
  /** cartas para vencer: 3 (curta) ou 4 */
  cartasParaVencer?: number
  /** ids já vistos em partidas anteriores (da mais antiga para a mais recente) */
  usadas?: string[]
  /** quem começa (padrão: sorteado) */
  inicio?: number
}

const formas = (c: CategoriaTop, i: number) => [c.itens[i].nome, ...(c.itens[i].aceitas ?? [])].map(normalizarPalpite)

/**
 * Posição do palpite no Top 10, ou null se não está na lista.
 * Aceita acento e maiúscula diferentes, as formas alternativas e 1 letra trocada em nomes longos,
 * desde que o texto não seja exatamente uma das pegadinhas (ex.: "Áustria" não vira "Austrália").
 */
export function posicaoNoTop(c: CategoriaTop, texto: string): number | null {
  const p = normalizarPalpite(texto)
  if (!p) return null
  for (let i = 0; i < c.itens.length; i++) if (formas(c, i).includes(p)) return i
  if (/\d/.test(p) || p.length < 6) return null
  if (c.pegadinhas.some((x) => normalizarPalpite(x) === p)) return null
  for (let i = 0; i < c.itens.length; i++) {
    if (formas(c, i).some((f) => f.length >= 6 && distancia(f, p) <= 1)) return i
  }
  return null
}

/** Texto como aparece na tela: o nome oficial quando é do Top 10 ou uma pegadinha, senão o que a pessoa digitou. */
function textoDe(c: CategoriaTop, texto: string, indice: number | null): string {
  if (indice !== null) return c.itens[indice].nome
  // pegadinha também sai com o nome certinho: a forma escrita não denuncia se o palpite está ou não na lista
  const pegadinha = c.pegadinhas.find((p) => normalizarPalpite(p) === normalizarPalpite(texto))
  if (pegadinha) return pegadinha
  const t = texto.trim().replace(/\s+/g, ' ').slice(0, 40)
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** O palpite já foi dito nesta rodada (mesmo item do Top 10 ou mesmo texto). */
export function jaDito(e: Estado, texto: string): boolean {
  const p = normalizarPalpite(texto)
  const indice = posicaoNoTop(e.carta, texto)
  return e.ditos.some((d) => (indice !== null && d.indice === indice) || normalizarPalpite(d.texto) === p)
}

/** Quantos itens do Top 10 já foram ditos (o jogo sabe; a tela não mostra). */
const acertados = (e: Estado) => new Set(e.ditos.filter((d) => d.indice !== null).map((d) => d.indice)).size

export const vivos = (e: Estado) => e.jogadores.map((_, i) => i).filter((i) => e.jogadores[i].vidas > 0)

/** Próximo jogador da lista `quem`, em sentido horário a partir de `de` (sem contar `de`). */
function proximoEntre(e: Estado, de: number, quem: number[]): number {
  const n = e.jogadores.length
  for (let k = 1; k <= n; k++) {
    const i = (de + k) % n
    if (quem.includes(i)) return i
  }
  return de
}

/** Quantas cartas já vistas, da mais antiga para a mais nova, são embaralhadas juntas ao voltarem. */
const BLOCO_ANTIGAS = 12

/** Reordena o mínimo para não sair a mesma área duas vezes seguidas, enquanto houver outra no grupo. */
function alternarAreas(cartas: CategoriaTop[], areaAnterior?: Area): CategoriaTop[] {
  const resto = [...cartas]
  const ordem: CategoriaTop[] = []
  let anterior = areaAnterior
  while (resto.length > 0) {
    const k = Math.max(0, resto.findIndex((c) => c.area !== anterior))
    const [carta] = resto.splice(k, 1)
    ordem.push(carta)
    anterior = carta.area
  }
  return ordem
}

/**
 * Sorteia o monte: cartas nunca vistas primeiro, depois as vistas há mais tempo.
 * As antigas são embaralhadas em blocos, para não voltarem sempre na mesma ordem.
 */
function montarMonte(banco: CategoriaTop[], usadas: string[], rng: Rng, areaAnterior?: Area): string[] {
  const novas = banco.filter((c) => !usadas.includes(c.id))
  const antigas = usadas.flatMap((id) => banco.find((c) => c.id === id) ?? [])
  const grupos = [novas]
  for (let i = 0; i < antigas.length; i += BLOCO_ANTIGAS) grupos.push(antigas.slice(i, i + BLOCO_ANTIGAS))
  const monte: CategoriaTop[] = []
  for (const g of grupos) monte.push(...alternarAreas(embaralhar(g, rng), monte.at(-1)?.area ?? areaAnterior))
  return monte.map((c) => c.id)
}

function puxarCarta(e: Estado, banco: CategoriaTop[], rng: Rng): CategoriaTop {
  if (e.monte.length === 0) e.monte = montarMonte(banco, [], rng, e.carta?.area).filter((id) => id !== e.carta?.id)
  const id = e.monte.shift()!
  e.usadas = [...e.usadas.filter((x) => x !== id), id]
  return banco.find((c) => c.id === id)!
}

export function criarPartida(jogadores: ConfigJogador[], banco: CategoriaTop[], rng: Rng, opcoes: OpcoesPartida = {}): Estado {
  if (jogadores.length < 2) throw new Error('São precisos 2 jogadores ou mais')
  const usadas = [...(opcoes.usadas ?? [])]
  const sorteado = Math.floor(rng() * jogadores.length)
  const inicio = opcoes.inicio !== undefined && opcoes.inicio < jogadores.length ? opcoes.inicio : sorteado
  const e: Estado = {
    jogadores: jogadores.map((j, i) => ({ id: `j${i}`, nome: j.nome, bot: j.bot, vidas: VIDAS, cartas: [] })),
    cartasParaVencer: opcoes.cartasParaVencer === 3 ? 3 : 4,
    carta: banco[0],
    monte: montarMonte(banco, usadas, rng),
    usadas,
    rodada: 1,
    vez: inicio,
    ativos: jogadores.map((_, i) => i),
    ditos: [],
    fase: 'palpitar',
    resultado: null,
    vencedor: null,
    eventos: [{ tipo: 'rodada', numero: 1 }],
    historico: [],
    seq: 0,
  }
  e.carta = puxarCarta(e, banco, rng)
  return e
}

function clonar(e: Estado): Estado {
  return {
    ...e,
    jogadores: e.jogadores.map((j) => ({ ...j, cartas: [...j.cartas] })),
    monte: [...e.monte],
    usadas: [...e.usadas],
    ativos: [...e.ativos],
    ditos: e.ditos.map((d) => ({ ...d })),
    historico: [...e.historico],
    eventos: [],
  }
}

/** Tira um coração; sem corações, o jogador está fora da partida (e da rodada). */
function perderVida(e: Estado, i: number) {
  const j = e.jogadores[i]
  j.vidas = Math.max(0, j.vidas - 1)
  if (j.vidas === 0) {
    e.ativos = e.ativos.filter((x) => x !== i)
    e.eventos.push({ tipo: 'eliminado', jogador: i })
    e.historico.push(`${j.nome} está fora!`)
  }
}

/** Fecha a rodada dando a carta a `ganhador` e confere se a partida acabou. */
function darCarta(e: Estado, ganhador: number, resultado: Estado['resultado']) {
  e.jogadores[ganhador].cartas.push(e.carta.id)
  e.resultado = resultado
  e.eventos.push({ tipo: 'carta', jogador: ganhador })
  e.historico.push(`${e.jogadores[ganhador].nome} ganhou a carta “${e.carta.tema}”`)
  e.fase = 'fimRodada'
  conferirFim(e)
}

function conferirFim(e: Estado) {
  const campeao = e.jogadores.findIndex((j) => j.cartas.length >= e.cartasParaVencer)
  const restantes = vivos(e)
  if (campeao >= 0) e.vencedor = campeao
  else if (restantes.length === 1) e.vencedor = restantes[0]
  if (e.vencedor !== null) e.fase = 'fim'
}

/** Depois de um palpite que ficou valendo: rodada encerrada, ou a vez passa ao próximo ativo. */
function seguir(e: Estado, autor: number) {
  if (e.vencedor !== null) {
    e.fase = 'fim'
    return
  }
  if (e.ativos.length === 1) return darCarta(e, e.ativos[0], { tipo: 'sobrou', jogador: e.ativos[0] })
  if (acertados(e) >= e.carta.itens.length) return darCarta(e, autor, { tipo: 'completou', jogador: autor })
  e.vez = proximoEntre(e, autor, e.ativos)
  e.fase = 'palpitar'
}

/** Quem pode contestar o último palpite agora. */
export function podemContestar(e: Estado): number[] {
  if (e.fase !== 'contestar') return []
  const autor = e.ditos[e.ditos.length - 1].jogador
  return e.ativos.filter((i) => i !== autor)
}

/** Quanto tempo fica aberta a chance de gritar "Não é top!": mais longa quando `eu` pode contestar. */
export function janelaDe(e: Estado, eu = 0): number {
  return podemContestar(e).includes(eu) ? 4000 : 2200
}

/**
 * Na sala online, de quem a próxima carta depende: quem ainda joga e está conectado.
 * Se só sobrou gente eliminada assistindo, depende dela.
 */
export function esperadosNaCarta(e: Estado, presentes: number[]): number[] {
  const humanos = presentes.filter((i) => e.jogadores[i] && e.jogadores[i].bot === null)
  const jogando = humanos.filter((i) => e.jogadores[i].vidas > 0)
  return jogando.length > 0 ? jogando : humanos
}

export function aplicar(e: Estado, a: Acao, banco: CategoriaTop[], rng: Rng): Estado {
  if (e.vencedor !== null && a.tipo !== 'proxima') return e

  if (a.tipo === 'palpitar') {
    if (e.fase !== 'palpitar' || a.jogador !== e.vez || !a.texto.trim() || jaDito(e, a.texto)) return e
    const n = clonar(e)
    const indice = posicaoNoTop(n.carta, a.texto)
    const dito: Dito = { jogador: a.jogador, texto: textoDe(n.carta, a.texto, indice), indice }
    n.ditos.push(dito)
    n.fase = 'contestar'
    n.eventos.push({ tipo: 'palpite', jogador: a.jogador, texto: dito.texto })
    n.historico.push(`${n.jogadores[a.jogador].nome}: “${dito.texto}” é top`)
    n.seq++
    return n
  }

  if (a.tipo === 'passar') {
    if (e.fase !== 'palpitar' || a.jogador !== e.vez) return e
    const n = clonar(e)
    n.ativos = n.ativos.filter((i) => i !== a.jogador)
    n.eventos.push({ tipo: 'passou', jogador: a.jogador })
    n.historico.push(`${n.jogadores[a.jogador].nome} passou`)
    if (n.ativos.length === 1) darCarta(n, n.ativos[0], { tipo: 'sobrou', jogador: n.ativos[0] })
    else n.vez = proximoEntre(n, a.jogador, n.ativos)
    n.seq++
    return n
  }

  if (a.tipo === 'contestar') {
    if (!podemContestar(e).includes(a.jogador)) return e
    const n = clonar(e)
    const dito = n.ditos[n.ditos.length - 1]
    const certa = dito.indice === null
    n.eventos.push({ tipo: 'contestou', contestador: a.jogador, autor: dito.jogador, texto: dito.texto, certa })
    const nomeC = n.jogadores[a.jogador].nome
    if (certa) {
      n.historico.push(`${nomeC} contestou: “${dito.texto}” não é top!`)
      perderVida(n, dito.jogador)
      darCarta(n, a.jogador, { tipo: 'contestacao', certa: true, contestador: a.jogador, autor: dito.jogador, texto: dito.texto })
    } else {
      dito.confirmado = true
      n.historico.push(`${nomeC} contestou, mas “${dito.texto}” é top`)
      n.ativos = n.ativos.filter((i) => i !== a.jogador)
      perderVida(n, a.jogador)
      conferirFim(n)
      seguir(n, dito.jogador)
    }
    n.seq++
    return n
  }

  if (a.tipo === 'aceitar') {
    if (e.fase !== 'contestar') return e
    const n = clonar(e)
    seguir(n, n.ditos[n.ditos.length - 1].jogador)
    n.seq++
    return n
  }

  if (a.tipo === 'pronto') {
    const prontos = e.prontos ?? []
    if (e.fase !== 'fimRodada' || !e.jogadores[a.jogador] || prontos.includes(a.jogador)) return e
    // não mexe em `seq`: nada aconteceu no jogo, então a tela não repete sons nem avisos
    return { ...clonar(e), prontos: [...prontos, a.jogador] }
  }

  // próxima carta
  if (e.fase !== 'fimRodada') return e
  const n = clonar(e)
  const ganhador = n.resultado?.tipo === 'contestacao' ? n.resultado.contestador : (n.resultado?.jogador ?? n.vez)
  n.carta = puxarCarta(n, banco, rng)
  n.rodada++
  n.ativos = vivos(n)
  n.ditos = []
  n.resultado = null
  n.prontos = []
  n.vez = proximoEntre(n, ganhador, n.ativos)
  n.fase = 'palpitar'
  n.eventos.push({ tipo: 'rodada', numero: n.rodada } satisfies Evento)
  n.seq++
  return n
}
