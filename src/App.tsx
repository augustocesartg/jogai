import { IconChartPie, IconChevronRight, IconLayoutGrid, IconListNumbers, IconSettings, IconZoomQuestion } from '@tabler/icons-react'
import { lazy, Suspense, useState } from 'react'
import { DicaInstalar } from './components/DicaInstalar'
import { Mascote } from './components/Mascote'
import { Configuracoes } from './components/Configuracoes'
import { Curiosidades } from './curiosidades/Curiosidades'
import { chaveDoDia, dataCurta } from './curiosidades/dia'
import { CartaoDesafio } from './games/adivinhai/desafio/CartaoDesafio'
import { lerConfig } from './games/adivinhai/progresso'
import { registrar } from './plataforma/metricas'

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
  const [salaInicial, setSalaInicial] = useState(() => location.pathname.match(/^\/sala\/([A-Z0-9]{4})$/)?.[1])
  const [jogo, setJogo] = useState<string | null>(null)

  let tela
  if (salaInicial) {
    tela = <Online nome={lerConfig().nome || 'Você'} codigoInicial={salaInicial} onSair={() => setSalaInicial(undefined)} />
  } else if (jogo === 'cruzadas') tela = <PalavrasCruzadas onSair={() => setJogo(null)} />
  else if (jogo === 'adivinhai') tela = <Adivinhai onSair={() => setJogo(null)} />
  else if (jogo === 'perguntai') tela = <Perguntai onSair={() => setJogo(null)} />
  else if (jogo === 'etop') tela = <ETop onSair={() => setJogo(null)} />
  else if (jogo === 'config') tela = <Configuracoes onSair={() => setJogo(null)} />
  else if (jogo === 'desafio') tela = <Desafio onSair={() => setJogo(null)} onAdivinhai={() => setJogo('adivinhai')} />
  else
    tela = (
      <Home
        onJogar={(id) => {
          registrar('jogo', id)
          setJogo(id)
        }}
        onConfig={() => setJogo('config')}
      />
    )

  return (
    <Suspense fallback={<p className="carregando">Carregando…</p>}>{tela}</Suspense>
  )
}

const JOGOS: { id: string; nome: string; texto: string; Icone: typeof IconListNumbers; classe: string }[] = [
  { id: 'etop', nome: 'É top', texto: 'Diga o que está no Top 10, blefe e conteste com “Não é top!”', Icone: IconListNumbers, classe: 'etop' },
  { id: 'adivinhai', nome: 'Adivinhaí', texto: 'Descubra a resposta com o mínimo de pistas. Contra bots ou online com amigos', Icone: IconZoomQuestion, classe: 'adivinhai' },
  { id: 'perguntai', nome: 'Perguntaí', texto: 'Gire a roleta, responda e junte as fichas', Icone: IconChartPie, classe: 'perguntai' },
  { id: 'cruzadas', nome: 'Palavras Cruzadas', texto: 'História, artes, ciência e geografia', Icone: IconLayoutGrid, classe: '' },
]

function Home({ onJogar, onConfig }: { onJogar: (id: string) => void; onConfig: () => void }) {
  return (
    <main className="home">
      <header className="topo-barra">
        <h1 className="logo">Jogaí</h1>
        <button className="engrenagem" onClick={onConfig} aria-label="Configurações">
          <IconSettings size={24} aria-hidden="true" />
        </button>
      </header>
      <div className="topo-mascote">
        <Mascote pose="boas-vindas" tamanho={84} className="mascote-home" />
        <p className="balao">Bora jogar?</p>
      </div>

      <DicaInstalar />

      <h2 className="secao secao-hoje">Hoje · {dataCurta(chaveDoDia())}</h2>
      <CartaoDesafio onJogar={() => onJogar('desafio')} />
      <Curiosidades />

      <h2 className="secao">Jogos</h2>
      <ul className="lista-jogos">
        {JOGOS.map(({ id, nome, texto, Icone, classe }) => (
          <li key={id}>
            <button className={`cartao-jogo destaque ${classe}`} onClick={() => onJogar(id)}>
              <span className="emoji">
                <Icone size={26} aria-hidden="true" />
              </span>
              <span className="textos">
                <strong>{nome}</strong>
                <small>{texto}</small>
              </span>
              <IconChevronRight className="seta" size={26} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <footer className="rodape">Jogaí · jogos de palavras e conhecimento</footer>
    </main>
  )
}
