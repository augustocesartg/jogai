import { useState } from 'react'
import { lerPartidaSalva } from '../../plataforma/partidaSalva'
import { useTopo } from '../../plataforma/topo'
import type { Estado } from './types'
import { Configuracao } from './Configuracao'
import { Online } from '../../plataforma/online/Online'
import { Partida } from './Partida'
import type { ConfigAdivinhai } from './progresso'

export function Adivinhai({ onSair, continuar }: { onSair: () => void; continuar?: boolean }) {
  // vindo do "Continuar" da home: abre direto na partida salva
  const [inicio] = useState(() => (continuar ? lerPartidaSalva<{ config: ConfigAdivinhai; estado: Estado }>('adivinhai') : null))
  const [config, setConfig] = useState<ConfigAdivinhai | null>(inicio?.config ?? null)
  const [rodada, setRodada] = useState(inicio ? 1 : 0)
  const [online, setOnline] = useState<string | null>(null)
  const [retomar, setRetomar] = useState<Estado | undefined>(inicio?.estado)
  useTopo(config ?? online)
  // lido a cada volta à configuração: a partida pode ter sido salva ou terminada
  const salva = config ? null : lerPartidaSalva<{ config: ConfigAdivinhai; estado: Estado }>('adivinhai')

  if (online !== null) {
    return (
      <Online
        jogo="adivinhai"
        nome={online}
        onSair={() => setOnline(null)}
      />
    )
  }

  if (!config) {
    return (
      <Configuracao
        onSair={onSair}
        onOnline={setOnline}
        ondeParou={salva ? `Rodada ${salva.estado.rodadaNum} · você na casa ${salva.estado.jogadores[0].pos}` : undefined}
        onJogar={(c) => {
          setRetomar(undefined)
          setConfig(c)
          setRodada((n) => n + 1)
        }}
        onContinuar={
          salva
            ? () => {
                setRetomar(salva.estado)
                setConfig(salva.config)
                setRodada((n) => n + 1)
              }
            : undefined
        }
      />
    )
  }
  return (
    <Partida
      key={rodada}
      config={config}
      retomar={retomar}
      onNova={() => {
        setRetomar(undefined)
        setRodada((n) => n + 1)
      }}
      onConfig={() => setConfig(null)}
    />
  )
}
