const CHAVE_VITORIA = 'jogai:vitoria'
const CHAVE_ENTROU = 'jogai:entrou'

function ler(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave)
  } catch {
    return null
  }
}

function gravar(chave: string, valor: string | null) {
  try {
    if (valor === null) sessionStorage.removeItem(chave)
    else sessionStorage.setItem(chave, valor)
  } catch {
    // sem armazenamento, a home só cumprimenta e não faz entrada
  }
}

/** guarda onde foi a última vitória ("no É top", "na cruzadinha") para o mascote comentar na home */
export function marcarVitoria(onde: string) {
  gravar(CHAVE_VITORIA, onde)
}

/** fala do mascote na home: comenta a vitória; fora isso, varia com a hora. Não altera nada (seguro para render). */
export function saudacao(agora = new Date()): string {
  const vitoria = ler(CHAVE_VITORIA)
  if (vitoria) return `Mandou bem ${vitoria}! Mais uma?`
  const h = agora.getHours()
  if (h < 5) return 'Ainda acordado? Uma rapidinha?'
  if (h < 12) return 'Bom dia! Bora jogar?'
  if (h < 18) return 'Boa tarde! Bora jogar?'
  return 'Boa noite! Uma rodada?'
}

/** a home faz a entrada dos adesivos só na primeira visita da sessão */
export function ehPrimeiraEntrada(): boolean {
  return ler(CHAVE_ENTROU) === null
}

/** chamado depois que a home aparece: a vitória já foi comentada e a entrada já foi feita */
export function homeVista() {
  gravar(CHAVE_VITORIA, null)
  gravar(CHAVE_ENTROU, '1')
}
