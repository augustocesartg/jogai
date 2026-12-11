// Preferências que valem para o app inteiro: o nome do jogador e mais tempo nas ações com relógio.

const CHAVE_NOME = 'jogai:nome'
const CHAVE_TEMPO = 'jogai:mais-tempo'
// antes o nome ficava na configuração de cada jogo: o primeiro encontrado vira o nome global
const CONFIGS_ANTIGAS = ['jogai:adivinhai:config', 'jogai:perguntai:config', 'jogai:etop:config']

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave)
  } catch {
    return null
  }
}

function gravar(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
}

/** nome como o jogador escreveu (pode ser vazio) */
export function lerNome(): string {
  const salvo = ler(CHAVE_NOME)
  if (salvo !== null) return salvo
  for (const c of CONFIGS_ANTIGAS) {
    try {
      const nome = (JSON.parse(ler(c) ?? 'null') as { nome?: unknown } | null)?.nome
      // "Você" era o que ficava gravado quando ninguém escrevia nada
      if (typeof nome === 'string' && nome.trim() && nome.trim() !== 'Você') return nome.trim().slice(0, 16)
    } catch {
      /* configuração antiga ilegível: segue procurando */
    }
  }
  return ''
}

export function gravarNome(nome: string) {
  gravar(CHAVE_NOME, nome.slice(0, 16))
}

/** nome para usar na partida: "Você" quando ninguém escreveu nada */
export const nomeParaJogar = () => lerNome().trim() || 'Você'

/** dobra o tempo das ações cronometradas (ex.: a janela do "Não é top!") */
export function maisTempo(): boolean {
  return ler(CHAVE_TEMPO) === '1'
}

export function definirMaisTempo(valor: boolean) {
  gravar(CHAVE_TEMPO, valor ? '1' : '0')
}
