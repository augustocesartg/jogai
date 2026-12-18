import { IconChevronRight, IconClockPlus, IconDownload, IconInfoCircle, IconVolume, IconVolumeOff } from '@tabler/icons-react'
import { useState, useSyncExternalStore } from 'react'
import { definirMaisTempo, maisTempo } from '../plataforma/preferencias'
import { definirSom, somLigado } from '../plataforma/sons'
import { CampoNome } from './ConfigJogo'
import { useVoltar } from '../plataforma/voltar'
import { avisoAtual, instalar, ouvirAviso } from './avisoInstalar'
import { appInstalado, ehIOS } from './ehIOS'
import { Janela } from './Janela'
import { SeletorTema } from './SeletorTema'

/** Configurações do app: aparência, som e informações. */
export function Configuracoes({ onSair }: { onSair: () => void }) {
  useVoltar(onSair)
  const [som, setSom] = useState(somLigado)
  const [tempo, setTempo] = useState(maisTempo)
  const [aberta, setAberta] = useState<'iphone' | 'sobre' | null>(null)
  const aviso = useSyncExternalStore(ouvirAviso, avisoAtual)
  const iphone = ehIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)
  const podeInstalar = !appInstalado() && (aviso !== null || iphone)

  return (
    <main className="config configuracoes">
      <button className="voltar" onClick={onSair}>← Início</button>
      <h1>Configurações</h1>

      <section className="secao-config">
        <h2>Jogador</h2>
        <CampoNome />
        <small className="ajuda-config">Aparece no placar de todos os jogos e nas salas online.</small>
      </section>

      <section className="secao-config">
        <h2 id="config-tema">Aparência</h2>
        <SeletorTema />
      </section>

      <section className="secao-config">
        <h2>Som</h2>
        <div className="grupo-config">
          <button
            className="linha-config"
            role="switch"
            aria-checked={som}
            onClick={() => {
              definirSom(!som)
              setSom(!som)
            }}
          >
            {som ? <IconVolume size={22} aria-hidden="true" /> : <IconVolumeOff size={22} aria-hidden="true" />}
            <span>
              Efeitos sonoros
              <small>Vale para todos os jogos</small>
            </span>
            <i className={'interruptor fim' + (som ? ' ligado' : '')} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="secao-config">
        <h2>Acessibilidade</h2>
        <div className="grupo-config">
          <button
            className="linha-config"
            role="switch"
            aria-checked={tempo}
            onClick={() => {
              definirMaisTempo(!tempo)
              setTempo(!tempo)
            }}
          >
            <IconClockPlus size={22} aria-hidden="true" />
            <span>
              Mais tempo para reagir
              <small>Dobra o tempo do “Não é top!” contra robôs</small>
            </span>
            <i className={'interruptor fim' + (tempo ? ' ligado' : '')} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="secao-config">
        <h2>Sobre</h2>
        <div className="grupo-config">
          {podeInstalar && (
            <button className="linha-config" onClick={() => (aviso ? void instalar() : setAberta('iphone'))}>
              <IconDownload size={22} aria-hidden="true" />
              <span>
                Instalar o Jogaí
                <small>Abre como app, até sem internet</small>
              </span>
              <IconChevronRight className="fim" size={22} aria-hidden="true" />
            </button>
          )}
          <button className="linha-config" onClick={() => setAberta('sobre')}>
            <IconInfoCircle size={22} aria-hidden="true" />
            <span>Sobre e créditos</span>
            <IconChevronRight className="fim" size={22} aria-hidden="true" />
          </button>
        </div>
      </section>

      {aberta === 'iphone' && (
        <Janela titulo="Instalar no iPhone" onFechar={() => setAberta(null)}>
          <p>
            No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>. O Jogaí aparece com os outros apps e
            abre em tela cheia.
          </p>
        </Janela>
      )}
      {aberta === 'sobre' && (
        <Janela titulo="Sobre o Jogaí" onFechar={() => setAberta(null)}>
          <p>Jogos de palavras e conhecimento para jogar sozinho, contra robôs ou com amigos. Sem cadastro e sem anúncios.</p>
          <p className="janela-fonte">
            Fatos do “Neste dia”: Wikipédia em português. Fontes de cada lista do É top aparecem no fim da rodada. Ícones: Tabler Icons.
            Letras: Fredoka e Nunito.
          </p>
        </Janela>
      )}
    </main>
  )
}
