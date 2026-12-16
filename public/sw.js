// Service worker do Jogaí: o app todo funciona offline depois da primeira visita.
// Ao abrir, a página vem da rede (versão nova na hora); se ela demorar ou não houver internet, vale a guardada.
// Os demais arquivos: stale-while-revalidate.
// O nome do cache só muda se o formato mudar: trocar apaga os arquivos de quem está com a versão anterior aberta.
const CACHE = 'jogai-v4'
const ESPERA_REDE = 2000
const BASE = ['/', '/favicon.svg', '/manifest.webmanifest', '/icon-192.png']

const lerLista = async (res) => {
  try {
    return res?.ok ? await res.json() : []
  } catch {
    return []
  }
}

// Guarda a página e todos os arquivos do build (lista em /precache.json, gerada pelo Vite), inclusive os
// pedaços de cada jogo carregados sob demanda, para funcionar offline já na primeira visita.
// Se a lista não existir (ex.: servidor de desenvolvimento), cai nos JS/CSS citados na própria página.
async function precache() {
  const cache = await caches.open(CACHE)
  const res = await fetch('/', { cache: 'reload' })
  if (!res.ok) throw new Error('página indisponível')
  const html = await res.clone().text()
  const listaNova = await fetch('/precache.json', { cache: 'reload' }).catch(() => undefined)
  const guardarLista = listaNova?.clone()
  let assets = await lerLista(listaNova)
  const temLista = assets.length > 0
  if (!temLista) assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])

  // o nome de cada asset muda com o conteúdo: o que já está guardado não precisa baixar de novo
  const guardados = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
  await cache.addAll([...BASE.filter((u) => u !== '/'), ...new Set(assets.filter((a) => !guardados.has(a)))])
  // a página entra por último: sem internet, ela nunca aponta para arquivos que faltam
  await cache.put('/', res)

  if (!temLista) return
  // sobram só os arquivos desta versão e os da anterior, que ainda pode estar aberta
  const anterior = await lerLista(await cache.match('/precache.json'))
  if (anterior.length > 0) {
    const manter = new Set([...assets, ...anterior])
    for (const a of guardados) if (a.startsWith('/assets/') && !manter.has(a)) await cache.delete(a)
  }
  await cache.put('/precache.json', guardarLista)
}

/** a página que veio da rede é diferente da guardada: guarda a versão nova inteira */
async function guardarSeNova(res) {
  const guardada = await (await caches.open(CACHE)).match('/')
  if (guardada && (await guardada.text()) === (await res.text())) return
  await precache()
}

async function abrirPagina(rede) {
  const limite = new Promise((ok) => setTimeout(ok, ESPERA_REDE))
  const daRede = await Promise.race([rede, limite])
  if (daRede?.ok) return daRede
  const guardada = await (await caches.open(CACHE)).match('/')
  return guardada ?? (await rede) ?? Response.error()
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  // pedido explícito pela rede (ex.: conferir se saiu versão nova)
  if (req.cache === 'no-store') return

  if (req.mode === 'navigate') {
    let copia
    const rede = fetch(req)
      .then((res) => {
        if (res.ok && res.headers.get('content-type')?.includes('text/html')) copia = res.clone()
        return res
      })
      .catch(() => undefined)
    e.respondWith(abrirPagina(rede))
    e.waitUntil(rede.then(() => copia && guardarSeNova(copia)).catch(() => undefined))
    return
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // ignoreVary: scripts de módulo pedem com cabeçalho Origin e o servidor responde Vary: Origin,
      // o que impediria casar com a cópia guardada no precache
      const emCache = await cache.match(req, { ignoreVary: true })
      const rede = fetch(req)
        .then((res) => {
          // asset que saiu do ar volta como a página inicial: isso não pode ser guardado no lugar dele
          const trocado = url.pathname.startsWith('/assets/') && res.headers.get('content-type')?.includes('text/html')
          if (res.ok && !trocado) cache.put(req, res.clone())
          return res
        })
        .catch(() => undefined)
      return emCache ?? (await rede) ?? Response.error()
    }),
  )
})
