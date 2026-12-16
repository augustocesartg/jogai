// Mantém o app na versão mais nova. Ao abrir, o service worker já busca a página na rede; aqui é o outro caso:
// o app estava em segundo plano e voltou do jeito que estava. Se saiu versão nova, recarrega, mas só na home,
// para nunca interromper uma partida.

const REFERENCIA = /(?:src|href)="(\/assets\/[^"]+)"/g

/** a página publicada usa algum arquivo que a página aberta não carregou (o nome muda com o conteúdo) */
export function temVersaoNova(html: string, carregados: Set<string>): boolean {
  return [...html.matchAll(REFERENCIA)].some((m) => !carregados.has(m[1]))
}

// a checagem que demora mais que isso chega quando a pessoa já está olhando a home: fica para a próxima vez
const MS_PARA_RECARREGAR = 4000

let pendente = false
let conferindo = false
let voltouEm = 0
let mexeu = false

export const atualizacaoPendente = () => pendente

const naHome = () => document.querySelector('main.home') !== null && document.querySelector('[aria-modal="true"]') === null

/** recarrega se há versão nova esperando e a pessoa está na home */
export function aplicarAtualizacao() {
  if (!pendente || !naHome()) return
  // sair de um jogo desfaz uma entrada do histórico (voltar.ts), e isso cancelaria a recarga: espera terminar
  setTimeout(() => {
    if (pendente && naHome()) location.reload()
  }, 300)
}

async function conferir() {
  if (conferindo) return
  conferindo = true
  try {
    if (!pendente) {
      const res = await fetch('/', { cache: 'no-store' })
      if (!res.ok) return
      const carregados = new Set(
        [...document.querySelectorAll('script[src], link[href]')].map((el) => el.getAttribute('src') ?? el.getAttribute('href') ?? ''),
      )
      pendente = temVersaoNova(await res.text(), carregados)
    }
    // recarregar no meio de um toque ou da leitura assusta: só logo na volta e se a pessoa ainda não mexeu
    if (!mexeu && Date.now() - voltouEm < MS_PARA_RECARREGAR) aplicarAtualizacao()
  } catch {
    /* sem internet: confere na próxima volta */
  } finally {
    conferindo = false
  }
}

export function vigiarAtualizacoes() {
  const marcar = () => {
    mexeu = true
  }
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchmove']) window.addEventListener(ev, marcar, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    voltouEm = Date.now()
    mexeu = false
    void conferir()
  })
}
