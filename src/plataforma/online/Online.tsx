import { IconCrown, IconLink } from '@tabler/icons-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Mascote } from '../../components/Mascote'
import { NOME, POSE } from '../catalogo'
import { gravarNome } from '../preferencias'
import { JOGOS_CLIENTE } from '../jogos'
import { useTopo } from '../topo'
import { linkDoConvite } from './convite'
import { ALFABETO_CODIGO, MAX_JOGADORES, TAMANHO_CODIGO, codigoValido } from './protocolo'
import { criarSala, useSala, type ErroConexao } from './useSala'

interface Props {
  /** jogo para o qual criar a sala (quando se chega pelo menu do jogo) */
  jogo?: string
  nome: string
  codigoInicial?: string
  /** jogo que veio no link do convite */
  jogoDoConvite?: string
  onSair: () => void
}

const MENSAGEM_ERRO: Record<ErroConexao, string> = {
  servidor: 'Não deu para falar com o servidor. Confira sua internet e tente de novo.',
  cheia: `Essa sala já tem ${MAX_JOGADORES} jogadores.`,
  inexistente: 'Sala não encontrada. Confira o código ou peça um novo link.',
  invalido: 'Você entrou nessa sala em outra aba ou aparelho.',
  iniciada: 'Essa partida já começou. Só quem já estava na sala pode voltar.',
}

function irParaSala(codigo: string | null) {
  try {
    history.replaceState(null, '', codigo ? `/sala/${codigo}` : '/')
  } catch {
    // ambiente sem history: o link só não aparece na barra
  }
}

export function Online({ jogo, nome: nomeInicial, codigoInicial, jogoDoConvite, onSair }: Props) {
  const [nome, setNome] = useState(nomeInicial)
  // quem chega por um link confirma o nome antes de entrar
  const [confirmado, setConfirmado] = useState(!codigoInicial)
  const [codigo, setCodigo] = useState<string | null>(codigoInicial && codigoValido(codigoInicial) ? codigoInicial : null)
  // link com um código que não existe nem pode existir: avisa em vez de abrir outra tela calada
  const [linkRuim, setLinkRuim] = useState(codigoInicial !== undefined && !codigoValido(codigoInicial))
  useTopo(`${codigo}-${confirmado}-${linkRuim}`)
  useEffect(() => {
    if (!codigo) return
    const antes = document.title
    document.title = `Sala ${codigo} · Jogaí`
    return () => {
      document.title = antes
    }
  }, [codigo])

  function entrar(c: string) {
    irParaSala(c)
    setCodigo(c)
  }
  function voltar() {
    irParaSala(null)
    setCodigo(null)
  }
  function sairDoOnline() {
    irParaSala(null)
    onSair()
  }

  if (linkRuim) {
    return (
      <ErroDeSala
        titulo="Link não encontrado"
        mensagem={`O código “${codigoInicial}” não existe. Confira as letras ou peça um novo link.`}
        rotuloVoltar="← Início"
        onVoltar={sairDoOnline}
      >
        <button className="primario adv-jogar" onClick={() => { irParaSala(null); setLinkRuim(false); setConfirmado(true) }}>Digitar o código</button>
        <button className="secundario" onClick={sairDoOnline}>Voltar ao início</button>
      </ErroDeSala>
    )
  }

  if (codigo && !confirmado) {
    return (
      <main className="config adv-config">
        <button className="voltar" onClick={sairDoOnline}>← Voltar</button>
        <div className="config-topo">
          <Mascote pose={POSE[jogoDoConvite ?? ''] ?? 'boas-vindas'} tamanho={120} />
          <div>
            <h1>Sala {codigo}</h1>
            <p className="sub">{jogoDoConvite ? `Convite para jogar ${NOME[jogoDoConvite]}` : 'Você foi convidado'}</p>
          </div>
        </div>
        <label className="adv-campo">
          <span>Seu nome</span>
          <input value={nome} maxLength={16} placeholder="Você" onChange={(e) => setNome(e.target.value)} />
        </label>
        <button
          className="primario adv-jogar"
          onClick={() => {
            if (nome.trim()) gravarNome(nome.trim())
            setNome((n) => n.trim() || 'Você')
            setConfirmado(true)
          }}
        >
          Entrar na sala
        </button>
      </main>
    )
  }

  if (!codigo) {
    return (
      <Entrada
        jogo={jogo}
        sugestao={jogoDoConvite}
        onEntrar={entrar}
        onSair={sairDoOnline}
      />
    )
  }
  return <Espera key={codigo} codigo={codigo} nome={nome} jogoDoMenu={jogo} onSair={voltar} onInicio={sairDoOnline} />
}

/** Tela de problema com a sala: diz o que houve e oferece a saída. */
function ErroDeSala({ titulo, mensagem, rotuloVoltar, onVoltar, children }: { titulo: string; mensagem: string; rotuloVoltar: string; onVoltar: () => void; children: ReactNode }) {
  return (
    <main className="config adv-config sala-erro">
      <button className="voltar" onClick={onVoltar}>{rotuloVoltar}</button>
      <div className="config-topo">
        <Mascote pose="detetive" tamanho={110} />
        <div>
          <h1>{titulo}</h1>
          <p className="adv-erro" role="alert">{mensagem}</p>
        </div>
      </div>
      <div className="rodape-jogar">{children}</div>
    </main>
  )
}

/** `jogo`: de onde a pessoa veio; sem ele (chegou por um link), ela escolhe, e `sugestao` já vem marcada */
function Entrada({ jogo: jogoDoMenu, sugestao, onEntrar, onSair }: { jogo?: string; sugestao?: string; onEntrar: (c: string) => void; onSair: () => void }) {
  const [escolhido, setEscolhido] = useState(sugestao ?? 'etop')
  const jogo = jogoDoMenu ?? escolhido
  const [texto, setTexto] = useState('')
  const [criando, setCriando] = useState(false)
  const [falha, setFalha] = useState('')
  const valido = codigoValido(texto)

  async function criar() {
    setCriando(true)
    setFalha('')
    try {
      onEntrar(await criarSala(jogo))
    } catch {
      setFalha('Não foi possível criar a sala. Verifique a conexão e tente de novo.')
      setCriando(false)
    }
  }

  return (
    <main className="config adv-config">
      <button className="voltar" onClick={onSair}>← {jogoDoMenu ? NOME[jogoDoMenu] : 'Início'}</button>
      <div className="config-topo">
        <Mascote pose={POSE[jogo] ?? 'boas-vindas'} tamanho={120} />
        <div>
          <h1>Jogar online</h1>
          <p className="sub">Com amigos, por link</p>
        </div>
      </div>

      {!jogoDoMenu && (
        <div className="adv-campo">
          <span>Qual jogo?</span>
          <div className="chips">
            {Object.keys(JOGOS_CLIENTE).map((id) => (
              <button key={id} className={'chip' + (escolhido === id ? ' ativo' : '')} aria-pressed={escolhido === id} onClick={() => setEscolhido(id)}>
                {NOME[id]}
              </button>
            ))}
          </div>
        </div>
      )}

      <button className="primario adv-jogar" onClick={criar} disabled={criando}>
        {criando ? 'Criando…' : jogoDoMenu ? 'Criar sala' : `Criar sala de ${NOME[jogo]}`}
      </button>
      {falha && <p className="adv-erro" role="alert">{falha}</p>}

      <div className="adv-campo">
        <span>Ou entre com um código</span>
        <form
          className="adv-codigo"
          onSubmit={(e) => {
            e.preventDefault()
            if (valido) onEntrar(texto)
          }}
        >
          <input
            value={texto}
            maxLength={TAMANHO_CODIGO}
            placeholder="ABCD"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Código da sala"
            onChange={(e) =>
              setTexto([...e.target.value.toUpperCase()].filter((c) => ALFABETO_CODIGO.includes(c)).join(''))
            }
          />
          <button className="secundario" type="submit" disabled={!valido}>Entrar</button>
        </form>
      </div>
    </main>
  )
}

function Espera({ codigo, nome, jogoDoMenu, onSair, onInicio }: { codigo: string; nome: string; jogoDoMenu?: string; onSair: () => void; onInicio: () => void }) {
  const { sala, fimEm, conexao, erro, sair, enviar, tentarDeNovo } = useSala(codigo, nome)
  const [copiado, setCopiado] = useState(false)
  const jogo = sala ? JOGOS_CLIENTE[sala.jogo] : undefined
  const link = linkDoConvite(location.origin, codigo, sala?.jogo)

  async function compartilhar() {
    try {
      if (navigator.share) {
        await navigator.share({ title: jogo?.nome ?? 'Jogaí', text: `Bora jogar ${jogo?.nome ?? 'Jogaí'} comigo?`, url: link })
        return
      }
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // compartilhamento cancelado
    }
  }

  function voltar() {
    sair()
    onSair()
  }

  if (erro) {
    return (
      <ErroDeSala titulo={`Sala ${codigo}`} mensagem={MENSAGEM_ERRO[erro]} rotuloVoltar={`← ${jogoDoMenu ? NOME[jogoDoMenu] : 'Início'}`} onVoltar={onInicio}>
        {erro === 'servidor' ? (
          <button className="primario adv-jogar" onClick={tentarDeNovo}>Tentar de novo</button>
        ) : (
          <button className="primario adv-jogar" onClick={onSair}>Criar ou entrar em outra sala</button>
        )}
        <button className="secundario" onClick={onInicio}>{jogoDoMenu ? 'Jogar contra robôs' : 'Voltar ao início'}</button>
      </ErroDeSala>
    )
  }

  const souAnfitriao = sala?.anfitriao === sala?.voce

  if (sala?.visao && jogo) {
    return (
      <div data-jogo={sala.jogo}>
        <jogo.Partida
          visao={sala.visao}
          eu={sala.eu}
          presentes={sala.jogadores.flatMap((j, i) => (j.conectado ? [i] : []))}
          fimEm={fimEm}
          agir={(acao) => enviar({ t: 'agir', acao })}
          onNova={souAnfitriao ? () => enviar({ t: 'revanche' }) : null}
          esperaNova="Aguardando o anfitrião começar outra partida."
          onSair={voltar}
          rotuloSair="← Sair da sala"
          extra={conexao !== 'conectado' ? <p className="adv-espera">Reconectando…</p> : null}
        />
      </div>
    )
  }
  const humanos = sala?.jogadores.length ?? 0

  return (
    <main className="config adv-config" data-jogo={sala?.jogo}>
      <button className="voltar" onClick={voltar}>← Sair da sala</button>
      <div className="config-topo">
        <Mascote pose={(sala && POSE[sala.jogo]) ?? 'boas-vindas'} tamanho={100} />
        <div>
          <h1>Sala {codigo}</h1>
          <p className="sub">
            {conexao === 'conectado' ? 'Aguardando jogadores' : conexao === 'conectando' ? 'Conectando…' : 'Reconectando…'}
          </p>
        </div>
      </div>

      {sala && (
        <>
          <button className="primario adv-jogar" onClick={compartilhar}>
            {copiado ? 'Link copiado!' : <><IconLink size={20} aria-hidden="true" /> Convidar amigos</>}
          </button>

          <div className="adv-campo">
            <span>Jogadores ({sala.jogadores.length}/{MAX_JOGADORES})</span>
            <ul className="adv-lista-sala">
              {sala.jogadores.map((j) => (
                <li key={j.id} className={j.conectado ? '' : 'off'}>
                  <span className="ponto" aria-hidden="true" />
                  <b>{j.nome}</b>
                  {j.id === sala.voce && <small> (você)</small>}
                  {j.id === sala.anfitriao && <small> <IconCrown size={14} aria-hidden="true" /> anfitrião</small>}
                  {!j.conectado && <small> offline</small>}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {!sala ? null : souAnfitriao && jogo ? (
        <jogo.Lobby humanos={humanos} onIniciar={(opcoes) => enviar({ t: 'iniciar', opcoes })} />
      ) : (
        <small>O anfitrião inicia a partida quando todos entrarem.</small>
      )}
    </main>
  )
}
