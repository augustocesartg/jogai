// Partida em andamento guardada no aparelho, para continuar depois de sair ou de o celular recarregar a página.

const VERSAO = 1
const chave = (jogo: string) => `jogai:partida:${jogo}`

interface Envelope<T> {
  v: number
  dados: T
}

export function lerPartidaSalva<T>(jogo: string): T | null {
  try {
    const e = JSON.parse(localStorage.getItem(chave(jogo)) ?? 'null') as Envelope<T> | null
    return e && e.v === VERSAO && e.dados ? e.dados : null
  } catch {
    return null
  }
}

export function salvarPartida<T>(jogo: string, dados: T) {
  try {
    localStorage.setItem(chave(jogo), JSON.stringify({ v: VERSAO, dados } satisfies Envelope<T>))
  } catch {
    /* sem espaço ou sem armazenamento: a partida só não fica salva */
  }
}

export function apagarPartida(jogo: string) {
  try {
    localStorage.removeItem(chave(jogo))
  } catch {
    /* nada a fazer */
  }
}
