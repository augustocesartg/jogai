import type { NivelBot } from './types'

export interface ConfigETop {
  nome: string
  bots: number
  nivel: NivelBot
  /** cartas para vencer: 3 (curta) ou 4 */
  cartas: number
}

export const CONFIG_PADRAO: ConfigETop = { nome: '', bots: 3, nivel: 'medio', cartas: 4 }

const K_CONFIG = 'jogai:etop:config'
const K_VISTAS = 'jogai:etop:vistas'

export function lerConfig(): ConfigETop {
  try {
    const bruto = localStorage.getItem(K_CONFIG)
    if (!bruto) return CONFIG_PADRAO
    const c = JSON.parse(bruto) as Partial<ConfigETop>
    return {
      nome: typeof c.nome === 'string' ? c.nome.slice(0, 16) : '',
      bots: typeof c.bots === 'number' ? Math.min(9, Math.max(1, Math.round(c.bots))) : CONFIG_PADRAO.bots,
      nivel: c.nivel === 'facil' || c.nivel === 'dificil' ? c.nivel : 'medio',
      cartas: c.cartas === 3 ? 3 : 4,
    }
  } catch {
    return CONFIG_PADRAO
  }
}

export function gravarConfig(c: ConfigETop) {
  try {
    localStorage.setItem(K_CONFIG, JSON.stringify(c))
  } catch {
    /* sem armazenamento: segue sem persistir */
  }
}

/** Cartas já jogadas (da mais antiga para a mais recente), para não repetir entre partidas. */
export function lerVistas(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(K_VISTAS) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function gravarVistas(ids: string[]) {
  try {
    localStorage.setItem(K_VISTAS, JSON.stringify(ids.slice(-200)))
  } catch {
    /* sem armazenamento: segue sem persistir */
  }
}
