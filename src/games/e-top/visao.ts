import type { Estado } from './types'

/**
 * O que um jogador da sala online pode ver. Tem a mesma forma do estado, para a tela ser a mesma do modo solo,
 * mas antes do fim da rodada a lista certa não vai junto: as sugestões viram uma lista só (respostas e pegadinhas
 * misturadas, em ordem alfabética) e nenhum palpite diz se está no Top 10, a não ser os confirmados por contestação.
 */
export type Visao = Estado

export function visaoDe(e: Estado, _eu: number): Visao {
  const revelar = e.fase === 'fimRodada' || e.fase === 'fim'
  const { monte: _monte, usadas: _usadas, ...resto } = e
  if (revelar) return { ...resto, monte: [], usadas: [] }
  const sugestoes = [...e.carta.itens.map((i) => i.nome), ...e.carta.pegadinhas].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return {
    ...resto,
    monte: [],
    usadas: [],
    carta: { ...e.carta, itens: [], pegadinhas: sugestoes },
    ditos: e.ditos.map((d) => ({ ...d, indice: d.confirmado ? d.indice : null })),
  }
}
