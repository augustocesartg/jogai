import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { jogadaBot } from './bots'
import { CARTAS } from './cartas'
import { aplicar, criarPartida, NOMES_BOTS, type ConfigJogador } from './motor'
import { gravarCartasUsadas, lerCartasUsadas, type ConfigAdivinhai } from './progresso'
import { Confirmar } from '../../components/Janela'
import { apagarPartida, salvarPartida } from '../../plataforma/partidaSalva'
import { nomesDosBots } from '../../plataforma/nomes'
import { useRitmo } from '../../plataforma/pausa'
import { criarRng } from '../../plataforma/rng'
import { useVoltar } from '../../plataforma/voltar'
import { TelaPartida } from './TelaPartida'
import type { Acao, Estado } from './types'
import { visaoDe } from './visao'

function jogadoresDe(c: ConfigAdivinhai): ConfigJogador[] {
  return [
    { nome: c.nome, bot: null },
    ...nomesDosBots(NOMES_BOTS, c.nome, c.bots).map((nome) => ({ nome, bot: c.nivel })),
  ]
}

interface Props {
  /** partida salva para continuar */
  retomar?: Estado
  config: ConfigAdivinhai
  onNova: () => void
  onConfig: () => void
}

export function Partida({ config, retomar, onNova, onConfig }: Props) {
  const [{ rng, inicial }] = useState(() => {
    const rng = criarRng(Math.floor(Math.random() * 2 ** 32))
    const inicial = retomar ?? criarPartida(jogadoresDe(config), CARTAS, rng, { nivel: config.nivel, usadas: lerCartasUsadas() })
    return { rng, inicial }
  })
  const [estado, setEstado] = useState<Estado>(inicial)
  const estadoRef = useRef<Estado>(inicial)

  const executar = useCallback(
    (a: Acao) => {
      const depois = aplicar(estadoRef.current, a, CARTAS, rng)
      estadoRef.current = depois
      setEstado(depois)
    },
    [rng],
  )

  const cartasUsadas = estado.cartasUsadas.join('|')
  useEffect(() => {
    gravarCartasUsadas(cartasUsadas ? cartasUsadas.split('|') : [])
  }, [cartasUsadas])


  // a partida fica salva a cada jogada; terminada, sai do aparelho
  useEffect(() => {
    if (estado.vencedor === null) salvarPartida('adivinhai', { config, estado })
    else apagarPartida('adivinhai')
  }, [estado, config])

  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const sair = () => (estado.vencedor === null ? setConfirmarSaida(true) : onConfig())
  useVoltar(sair)

  const visao = useMemo(() => visaoDe(estado), [estado])
  const r = estado.rodada
  const jogador = estado.jogadores[r.vez]

  const { ativo } = useRitmo()

  // jogada automática dos bots, com uma pausa para dar para acompanhar
  useEffect(() => {
    if (estado.vencedor !== null || r.fase === 'fim' || jogador.bot === null || !ativo) return
    const t = setTimeout(() => executar(jogadaBot(estadoRef.current, rng)), 1000 + rng() * 700)
    return () => clearTimeout(t)
  }, [estado, r.fase, jogador.bot, rng, executar, ativo])

  return (
    <>
      <TelaPartida visao={visao} eu={0} agir={executar} onNova={onNova} onSair={sair} />
      {confirmarSaida && (
        <Confirmar
          titulo="Sair da partida?"
          texto="Ela fica salva e você pode continuar depois."
          nao="Continuar jogando"
          sim="Sair"
          onNao={() => setConfirmarSaida(false)}
          onSim={onConfig}
        />
      )}
    </>
  )
}
