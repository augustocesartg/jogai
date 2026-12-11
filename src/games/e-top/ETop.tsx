import { useState } from 'react'
import { lerPartidaSalva } from '../../plataforma/partidaSalva'
import { Online } from '../../plataforma/online/Online'
import { Configuracao } from './Configuracao'
import { Partida } from './Partida'
import type { ConfigETop } from './progresso'
import type { Estado } from './types'

export function ETop({ onSair }: { onSair: () => void }) {
  const [config, setConfig] = useState<ConfigETop | null>(null)
  const [rodada, setRodada] = useState(0)
  const [retomar, setRetomar] = useState<Estado | undefined>()
  const [online, setOnline] = useState<string | null>(null)
  // lido a cada volta à configuração: a partida pode ter sido salva ou terminada
  const salva = config ? null : lerPartidaSalva<{ config: ConfigETop; estado: Estado }>('etop')

  if (online !== null) return <Online jogo="etop" nome={online} onSair={() => setOnline(null)} />

  if (!config) {
    return (
      <Configuracao
        onSair={onSair}
        onOnline={setOnline}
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
