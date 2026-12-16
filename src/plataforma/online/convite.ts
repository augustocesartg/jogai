/** O convite é /sala/CODIGO?jogo=etop: o jogo vai junto para a tela dizer do que se trata antes de conectar. */
export interface Convite {
  codigo: string
  jogo?: string
}

const JOGOS_ONLINE = ['etop', 'adivinhai', 'perguntai']

/** lê o endereço aberto; código em minúsculas vale, e um código impossível também volta, para a tela poder avisar */
export function lerConvite(caminho: string, busca: string): Convite | null {
  const m = caminho.match(/^\/sala\/([^/]+)\/?$/)
  if (!m) return null
  let codigo = m[1]
  try {
    codigo = decodeURIComponent(codigo)
  } catch {
    // endereço quebrado: mostra como veio
  }
  const jogo = new URLSearchParams(busca).get('jogo')
  return { codigo: codigo.trim().toUpperCase().slice(0, 8), jogo: jogo && JOGOS_ONLINE.includes(jogo) ? jogo : undefined }
}

export const linkDoConvite = (origem: string, codigo: string, jogo?: string) => `${origem}/sala/${codigo}${jogo ? `?jogo=${jogo}` : ''}`
