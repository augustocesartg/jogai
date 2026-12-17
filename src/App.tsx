import { IconChartPie, IconChevronRight, IconLayoutGrid, IconListNumbers, IconPlayerPlayFilled, IconSettings, IconZoomQuestion } from '@tabler/icons-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { CartaoConvite } from './components/CartaoConvite'
import { DicaInstalar } from './components/DicaInstalar'
import { Mascote } from './components/Mascote'
import { Protecao } from './components/Protecao'
import { Configuracoes } from './components/Configuracoes'
import { Curiosidades } from './curiosidades/Curiosidades'
import { chaveDoDia, dataCurta } from './curiosidades/dia'
import { CartaoDesafio } from './games/adivinhai/desafio/CartaoDesafio'
import { aplicarAtualizacao, atualizacaoPendente } from './plataforma/atualizacao'
import { FRASE, NOME, POSE } from './plataforma/catalogo'
import { lerConvite } from './plataforma/online/convite'
import { registrar } from './plataforma/metricas'
import { lerPartidaSalva } from './plataforma/partidaSalva'
import { nomeParaJogar } from './plataforma/preferencias'
import { useTopo } from './plataforma/topo'
import { ehPrimeiraEntrada, homeVista, saudacao } from './plataforma/saudacao'

// cada jogo é um pedaço separado: a home abre leve e o jogo carrega ao entrar (o service worker guarda tudo para o offline)
const Adivinhai = lazy(() => import('./games/adivinhai/Adivinhai').then((m) => ({ default: m.Adivinhai })))
const PalavrasCruzadas = lazy(() =>
  import('./games/palavras-cruzadas/PalavrasCruzadas').then((m) => ({ default: m.PalavrasCruzadas })),
)
const Desafio = lazy(() => import('./games/adivinhai/desafio/Desafio').then((m) => ({ default: m.Desafio })))
const Perguntai = lazy(() => import('./games/perguntai/Perguntai').then((m) => ({ default: m.Perguntai })))
const ETop = lazy(() => import('./games/e-top/ETop').then((m) => ({ default: m.ETop })))
const Online = lazy(() => import('./plataforma/online/Online').then((m) => ({ default: m.Online })))


export default function App() {
  // link de convite: /sala/ABCD abre direto a sala, de qualquer jogo
  const [convite, setConvite] = useState(() => lerConvite(location.pathname, location.search))
  const [jogo, setJogo] = useState<string | null>(null)
  const [continuar, setContinuar] = useState(false)
  useTopo(jogo)
  useEffect(() => {
    const tela = jogo === 'config' ? 'Configurações' : jogo === 'desafio' ? 'Desafio do dia' : jogo && NOME[jogo]
    document.title = tela ? `${tela} · Jogaí` : 'Jogaí'
  }, [jogo])
  const sair = () => {
    setContinuar(false)
    setJogo(null)
  }

  let tela
  if (convite) {
    tela = <Online nome={nomeParaJogar()} codigoInicial={convite.codigo} jogoDoConvite={convite.jogo} onSair={() => setConvite(null)} />
  } else if (jogo === 'cruzadas') tela = <PalavrasCruzadas onSair={sair} continuar={continuar} />
  else if (jogo === 'adivinhai') tela = <Adivinhai onSair={sair} continuar={continuar} />
  else if (jogo === 'perguntai') tela = <Perguntai onSair={sair} continuar={continuar} />
  else if (jogo === 'etop') tela = <ETop onSair={sair} continuar={continuar} />
  else if (jogo === 'config') tela = <Configuracoes onSair={() => setJogo(null)} />
  else if (jogo === 'desafio') tela = <Desafio onSair={() => setJogo(null)} onAdivinhai={() => setJogo('adivinhai')} />
  else
    tela = (
      <Home
        onJogar={(id, retomar) => {
          registrar('jogo', id)
          setContinuar(!!retomar)
          setJogo(id)
        }}
        onConfig={() => setJogo('config')}
      />
    )

  return (
    <div className="tela-jogo" data-jogo={convite ? convite.jogo : (jogo ?? 'home')}>
      <Protecao key={jogo ?? (convite ? 'sala' : 'home')} onInicio={() => { setConvite(null); sair() }}>
      <Suspense
        fallback={
          <div className="carregando" role="status">
            <Mascote pose={POSE[jogo ?? ''] ?? 'boas-vindas'} tamanho={96} />
            <p>Abrindo o jogo…</p>
          </div>
        }
      >
        {tela}
      </Suspense>
      </Protecao>
    </div>
  )
}

const JOGOS: { id: string; nome: string; Icone: typeof IconListNumbers; classe: string }[] = [
  { id: 'etop', nome: 'É top', Icone: IconListNumbers, classe: 'etop' },
  { id: 'adivinhai', nome: 'Adivinhaí', Icone: IconZoomQuestion, classe: 'adivinhai' },
  { id: 'perguntai', nome: 'Perguntaí', Icone: IconChartPie, classe: 'perguntai' },
  { id: 'cruzadas', nome: 'Palavras Cruzadas', Icone: IconLayoutGrid, classe: '' },
]

function Home({ onJogar, onConfig }: { onJogar: (id: string, continuar?: boolean) => void; onConfig: () => void }) {
  const [fala] = useState(() => saudacao())
  const [entrada] = useState(ehPrimeiraEntrada)
  useEffect(() => {
    // saiu versão nova durante a partida: entra agora, e a fala da vitória fica para depois da recarga
    if (atualizacaoPendente()) aplicarAtualizacao()
    else homeVista()
  }, [])
  // partidas paradas no meio: o cartão do jogo oferece continuar direto
  const [salvas] = useState(() => new Set(JOGOS.map((j) => j.id).filter((id) => lerPartidaSalva(id) !== null)))

  return (
    <main className={entrada ? 'home entrada' : 'home'}>
      <header className="topo-barra">
        <h1 className="logo">Jogaí</h1>
        <div className="topo-mascote">
          <p className="balao">{fala}</p>
          <Mascote pose="boas-vindas" tamanho={46} className="mascote-home" />
        </div>
        <button className="engrenagem" onClick={onConfig} aria-label="Configurações">
          <IconSettings size={24} aria-hidden="true" />
        </button>
      </header>

      <DicaInstalar />

      <h2 className="secao secao-hoje">Hoje · {dataCurta(chaveDoDia())}</h2>
      <CartaoDesafio onJogar={() => onJogar('desafio')} />
      <Curiosidades />

      <h2 className="secao">Jogos</h2>
      <ul className="lista-jogos">
        {JOGOS.map(({ id, nome, Icone, classe }) => (
          <li key={id} className={salvas.has(id) ? 'com-salva' : undefined}>
            <button className={`cartao-jogo destaque ${classe}`} onClick={() => onJogar(id)}>
              <span className="emoji">
                <Icone size={26} aria-hidden="true" />
              </span>
              <span className="textos">
                <strong>{nome}</strong>
                <small>{FRASE[id]}</small>
              </span>
              <IconChevronRight className="seta" size={26} aria-hidden="true" />
            </button>
            {salvas.has(id) && (
              <button className="continuar-salva" onClick={() => onJogar(id, true)} aria-label={`Continuar a partida de ${nome}`}>
                <span>Partida em andamento</span>
                <b>Continuar <IconPlayerPlayFilled size={14} aria-hidden="true" /></b>
              </button>
            )}
          </li>
        ))}
      </ul>

      <CartaoConvite />

      <footer className="rodape">Jogaí · jogos de palavras e conhecimento</footer>
    </main>
  )
}
