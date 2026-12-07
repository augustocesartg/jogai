// Mostra a contagem de uso do Jogaí (eventos gravados pelo Worker no Workers Analytics Engine).
// Precisa de CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN (permissão "Account Analytics: Read"),
// no ambiente ou no arquivo .env.metricas (fora do git).
// Uso: npm run metricas            (últimos 7 dias)
//      npm run metricas -- 30      (últimos 30 dias)

const conta = process.env.CLOUDFLARE_ACCOUNT_ID
const token = process.env.CLOUDFLARE_API_TOKEN
if (!conta || !token) {
  console.error('Faltam CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN (veja o README, seção Métricas).')
  process.exit(1)
}
const dias = Math.min(90, Math.max(1, Number(process.argv[2]) || 7))

async function consultar(sql) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${conta}/analytics_engine/sql`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: sql,
  })
  const texto = await r.text()
  if (!r.ok) throw new Error(`Cloudflare respondeu ${r.status}: ${texto}`)
  return JSON.parse(texto).data
}

// _sample_interval: com muito tráfego a Cloudflare grava por amostragem; somá-lo devolve o total real
const porEvento = await consultar(`
  SELECT blob1 AS evento, blob2 AS detalhe, SUM(_sample_interval) AS total
  FROM jogai_eventos
  WHERE timestamp > NOW() - INTERVAL '${dias}' DAY
  GROUP BY evento, detalhe
  ORDER BY total DESC
  FORMAT JSON`)

const porDia = await consultar(`
  SELECT toDate(timestamp) AS dia,
    SUM(IF(blob1 = 'jogo', _sample_interval, 0)) AS jogos,
    SUM(IF(blob1 = 'desafio_inicio', _sample_interval, 0)) AS desafios,
    SUM(IF(blob1 = 'desafio_fim' AND blob2 = 'acertou', _sample_interval, 0)) AS acertos,
    SUM(IF(blob1 = 'compartilhou', _sample_interval, 0)) AS compartilhou,
    SUM(IF(blob1 = 'instalou', _sample_interval, 0)) AS instalou
  FROM jogai_eventos
  WHERE timestamp > NOW() - INTERVAL '${dias}' DAY
  GROUP BY dia
  ORDER BY dia DESC
  FORMAT JSON`)

const pistas = await consultar(`
  SELECT double1 AS pistas, SUM(_sample_interval) AS total
  FROM jogai_eventos
  WHERE blob1 = 'desafio_fim' AND blob2 = 'acertou' AND timestamp > NOW() - INTERVAL '${dias}' DAY
  GROUP BY pistas
  ORDER BY pistas
  FORMAT JSON`)

console.log(`\nJogaí · últimos ${dias} dias\n\nPor dia`)
console.table(porDia)
console.log('Por evento')
console.table(porEvento)
console.log('Desafio: com quantas pistas acertaram')
console.table(pistas)
