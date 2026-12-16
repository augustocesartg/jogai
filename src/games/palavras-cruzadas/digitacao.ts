/** Casa de uma palavra, do jeito que a digitação precisa ver. */
export interface CasaPalavra {
  /** letra que já está na casa */
  letra?: string
  /** certa ou revelada: não muda mais */
  travada: boolean
}

/**
 * Digitar `ch` na casa `i`: onde a letra entra e para onde o cursor vai. Numa casa travada, a mesma letra só avança
 * (quem digita a palavra inteira) e outra letra vai para a próxima casa livre (quem digita só o que falta).
 */
export function aoDigitar(casas: CasaPalavra[], i: number, ch: string): { escrever: number | null; cursor: number } {
  const fim = casas.length - 1
  if (!casas[i].travada) return { escrever: i, cursor: Math.min(fim, i + 1) }
  if (casas[i].letra === ch) return { escrever: null, cursor: Math.min(fim, i + 1) }
  const livre = casas.findIndex((c, k) => k > i && !c.travada)
  return livre < 0 ? { escrever: null, cursor: i } : { escrever: livre, cursor: Math.min(fim, livre + 1) }
}
