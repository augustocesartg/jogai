import { numeroDoDia } from './dia'

export interface FatoDoDia {
  ano: number
  texto: string
  /** artigo da Wikipédia relacionado, quando houver */
  artigo?: { titulo: string; resumo: string; url: string; imagem?: string }
}

interface RespostaWiki {
  selected?: {
    year: number
    text: string
    pages?: {
      titles?: { normalized?: string }
      extract?: string
      thumbnail?: { source?: string }
      content_urls?: { mobile?: { page?: string }; desktop?: { page?: string } }
    }[]
  }[]
}

const CHAVE_CACHE = 'jogai:nesteDia'

/**
 * Limpa o texto que vem da Wikipédia: tira parênteses (nomes em outra língua, "(imagem)", datas de vida),
 * pontuação solta que sobra deles e corta resumos longos em até `frases` frases.
 */
export function limparTexto(texto: string, frases = Infinity): string {
  let t = texto
  let antes
  do {
    antes = t
    t = t.replace(/\s*\([^()]*\)/g, '')
  } while (t !== antes)
  t = t
    .replace(/\s*[;,]\s*([;,.])/g, '$1')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
  if (Number.isFinite(frases)) {
    // fim de frase = pontuação seguida de maiúscula (não corta em "a.C., um")
    const partes = t.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/)
    if (partes.length > frases) t = partes.slice(0, frases).join(' ')
  }
  return t
}

const limparFato = (f: FatoDoDia): FatoDoDia => ({
  ...f,
  texto: limparTexto(f.texto),
  artigo: f.artigo && { ...f.artigo, resumo: limparTexto(f.artigo.resumo, 3) },
})

function lerCache(dia: string): FatoDoDia[] | null {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE_CACHE) ?? 'null')
    return c?.dia === dia && Array.isArray(c.fatos) && c.fatos.length > 0 ? (c.fatos as FatoDoDia[]).map(limparFato) : null
  } catch {
    return null
  }
}

function guardarCache(dia: string, fatos: FatoDoDia[]) {
  try {
    localStorage.setItem(CHAVE_CACHE, JSON.stringify({ dia, fatos }))
  } catch {
    // sem armazenamento: busca de novo na próxima vez
  }
}

export function converter(r: RespostaWiki): FatoDoDia[] {
  return (r.selected ?? [])
    .filter((f) => typeof f.year === 'number' && f.text)
    .map((f) => {
      const p = f.pages?.[0]
      const url = p?.content_urls?.mobile?.page ?? p?.content_urls?.desktop?.page
      return limparFato({
        ano: f.year,
        texto: f.text,
        artigo: p?.titles?.normalized && url ? { titulo: p.titles.normalized, resumo: p.extract ?? '', url, imagem: p.thumbnail?.source } : undefined,
      })
    })
}

/** Fatos de "Neste dia" da Wikipédia em português. Devolve null sem internet. O resultado fica guardado por dia. */
export async function buscarNesteDia(chave: string): Promise<FatoDoDia[] | null> {
  const cache = lerCache(chave)
  if (cache) return cache
  const [, m, d] = chave.split('-')
  try {
    const res = await fetch(`https://pt.wikipedia.org/api/rest_v1/feed/onthisday/selected/${m}/${d}`)
    if (!res.ok) return null
    const fatos = converter(await res.json())
    if (fatos.length === 0) return null
    guardarCache(chave, fatos)
    return fatos
  } catch {
    return null
  }
}

/** O fato em destaque do dia; os demais ficam para a janela. */
export function indiceDoDestaque(chave: string, total: number): number {
  return total > 0 ? numeroDoDia(chave) % total : 0
}
