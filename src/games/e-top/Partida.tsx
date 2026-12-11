import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Confirmar } from '../../components/Janela'
import { apagarPartida, salvarPartida } from '../../plataforma/partidaSalva'
import { criarRng } from '../../plataforma/rng'
import { maisTempo } from '../../plataforma/preferencias'
import { useVoltar } from '../../plataforma/voltar'
import { BANCO } from './banco'
import { jogadaBot, reacaoBot } from './bots'
import { aplicar, criarPartida, janelaDe, NOMES_BOTS, podemContestar, type ConfigJogador } from './motor'
import { gravarVistas, lerVistas, type ConfigETop } from './progresso'
import { TelaPartida } from './TelaPartida'
import type { Acao, Estado } from './types'

function jogadoresDe(c: ConfigETop): ConfigJogador[] {
  return [{ nome: c.nome, bot: null }, ...Array.from({ length: c.bots }, (_, i) => ({ nome: NOMES_BOTS[i], bot: c.nivel }))]
}

interface Props {
  config: ConfigETop
  /** partida salva para continuar */
  retomar?: Estado
  onNova: () => void
  onConfig: () => void
}

export function Partida({ config, retomar, onNova, onConfig }: Props) {
  const [{ rng, inicial }] = useState(() => {
    const rng = criarRng(Math.floor(Math.random() * 2 ** 32))
    const inicial =
      retomar ??
      criarPartida(jogadoresDe(config), BANCO, rng, {
        cartasParaVencer: config.cartas,
        usadas: lerVistas(),
        // contra bots você sempre começa
        inicio: 0,
      })
    return { rng, inicial }
  })
  const [estado, setEstado] = useState<Estado>(inicial)
  const estadoRef = useRef<Estado>(inicial)
  const [fator] = useState(() => (maisTempo() ? 2 : 1))
  // fora da tela (outro app, tela apagada) o relógio para; ao voltar, a janela de contestação recomeça inteira
  const [visivel, setVisivel] = useState(() => document.visibilityState !== 'hidden')
  const [voltas, setVoltas] = useState(0)
  useEffect(() => {
    const mudou = () => {
      const v = document.visibilityState !== 'hidden'
      setVisivel(v)
      if (v) setVoltas((n) => n + 1)
    }
    document.addEventListener('visibilitychange', mudou)
    return () => document.removeEventListener('visibilitychange', mudou)
  }, [])

  const executar = useCallback(
    (a: Acao) => {
      const antes = estadoRef.current
      const depois = aplicar(antes, a, BANCO, rng)
      if (depois === antes) return
      estadoRef.current = depois
      setEstado(depois)
    },
    [rng],
  )

  const usadas = estado.usadas.join('|')
  useEffect(() => {
    gravarVistas(usadas ? usadas.split('|') : [])
  }, [usadas])

  // bots: a vez deles, a contestação (quem grita primeiro) e o fim da janela sem contestação
  useEffect(() => {
    if (estado.vencedor !== null || !visivel) return
    const timers: ReturnType<typeof setTimeout>[] = []
    if (estado.fase === 'palpitar' && estado.jogadores[estado.vez].bot) {
      const bot = estado.vez
      timers.push(setTimeout(() => executar(jogadaBot(estadoRef.current, bot, rng)), 1100 + rng() * 900))
    } else if (estado.fase === 'contestar') {
      const base = janelaDe(estado)
      // o tempo extra é só para você: os bots reagem no mesmo ritmo de sempre
      const janela = podemContestar(estado).includes(0) ? base * fator : base
      const primeiro = podemContestar(estado)
        .filter((i) => estado.jogadores[i].bot)
        .map((i) => ({ i, ...reacaoBot(estado, i, rng) }))
        .filter((r) => r.contesta && r.ms < base)
        .sort((a, b) => a.ms - b.ms)[0]
      if (primeiro) timers.push(setTimeout(() => executar({ tipo: 'contestar', jogador: primeiro.i }), primeiro.ms))
      else timers.push(setTimeout(() => executar({ tipo: 'aceitar' }), janela))
    } else if (estado.fase === 'fimRodada' && estado.jogadores[0].vidas === 0) {
      // você está fora: a partida segue sozinha até o fim
      timers.push(setTimeout(() => executar({ tipo: 'proxima' }), 3500))
    }
    return () => timers.forEach(clearTimeout)
  }, [estado, rng, executar, visivel, fator])

  // a partida fica salva a cada jogada; terminada, sai do aparelho
  useEffect(() => {
    if (estado.vencedor === null) salvarPartida('etop', { config, estado })
    else apagarPartida('etop')
  }, [estado, config])

  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const sair = () => (estado.vencedor === null ? setConfirmarSaida(true) : onConfig())
  useVoltar(sair)

  const janela = useMemo(() => (podemContestar(estado).includes(0) ? janelaDe(estado) * fator : janelaDe(estado)), [estado, fator])
  return (
    <>
      <TelaPartida estado={estado} eu={0} janelaMs={janela} chaveJanela={voltas} agir={executar} onNova={onNova} onSair={sair} />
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
