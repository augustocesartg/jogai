export type NivelBot = 'facil' | 'medio' | 'dificil'

export type Area = 'geografia' | 'ciencia' | 'historia' | 'brasil' | 'esporte' | 'cultura' | 'numeros'

export interface ItemTop {
  nome: string
  /** outras formas aceitas (sem acento e maiúscula importarem) */
  aceitas?: string[]
}

/** Carta de categoria: o tema na frente e as 10 respostas certas no verso. */
export interface CategoriaTop {
  id: string
  tema: string
  area: Area
  /** as 10 respostas, na ordem do ranking (ou da sequência) */
  itens: ItemTop[]
  /** respostas plausíveis que NÃO estão no Top 10 (usadas nas sugestões e pelos bots ao blefar) */
  pegadinhas: string[]
  fonte: string
}

export interface Jogador {
  id: string
  nome: string
  bot: NivelBot | null
  /** corações: 4 no começo, 0 = "Tô fora" */
  vidas: number
  /** ids das cartas de categoria conquistadas */
  cartas: string[]
}

export interface Dito {
  jogador: number
  /** como aparece na tela (o nome oficial quando é do Top 10) */
  texto: string
  /** posição no Top 10 (0 a 9) ou null se não está na lista */
  indice: number | null
  /** confirmado como Top 10 depois de uma contestação errada */
  confirmado?: boolean
}

export type Resultado =
  | { tipo: 'contestacao'; certa: true; contestador: number; autor: number; texto: string }
  | { tipo: 'sobrou'; jogador: number }
  | { tipo: 'completou'; jogador: number }

export type Evento =
  | { tipo: 'palpite'; jogador: number; texto: string }
  | { tipo: 'passou'; jogador: number }
  | { tipo: 'contestou'; contestador: number; autor: number; texto: string; certa: boolean }
  | { tipo: 'eliminado'; jogador: number }
  | { tipo: 'carta'; jogador: number }
  | { tipo: 'rodada'; numero: number }

export type Fase = 'palpitar' | 'contestar' | 'fimRodada' | 'fim'

export interface Estado {
  jogadores: Jogador[]
  cartasParaVencer: number
  carta: CategoriaTop
  /** ids das próximas cartas do monte */
  monte: string[]
  /** ids das cartas já jogadas nesta partida e nas anteriores (para não repetir) */
  usadas: string[]
  rodada: number
  vez: number
  /** quem ainda está na rodada (não passou nem errou contestação) */
  ativos: number[]
  ditos: Dito[]
  fase: Fase
  /** quem ganhou a carta desta rodada (fase fimRodada/fim) */
  resultado: Resultado | null
  vencedor: number | null
  eventos: Evento[]
  historico: string[]
  seq: number
  /** no fim da rodada online: quem já terminou de ver a carta */
  prontos?: number[]
}

export type Acao =
  | { tipo: 'palpitar'; jogador: number; texto: string }
  | { tipo: 'passar'; jogador: number }
  | { tipo: 'contestar'; jogador: number }
  /** a janela de contestação acabou sem ninguém contestar */
  | { tipo: 'aceitar' }
  /** terminei de ver a carta revelada (sala online) */
  | { tipo: 'pronto'; jogador: number }
  | { tipo: 'proxima' }

export const VIDAS = 4
