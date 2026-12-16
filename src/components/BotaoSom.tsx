import { IconVolume, IconVolumeOff } from '@tabler/icons-react'
import { useState } from 'react'
import { definirSom, somLigado } from '../plataforma/sons'

/** liga e desliga os efeitos sonoros, no topo da partida */
export function BotaoSom() {
  const [som, setSom] = useState(somLigado)
  const Icone = som ? IconVolume : IconVolumeOff
  return (
    <button
      className="adv-som"
      aria-label={som ? 'Desligar o som' : 'Ligar o som'}
      onClick={() => {
        definirSom(!som)
        setSom(!som)
      }}
    >
      <Icone size={22} aria-hidden="true" />
    </button>
  )
}
