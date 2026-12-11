import { IconCheck, IconDeviceMobile, IconMoon, IconSun } from '@tabler/icons-react'
import { useSyncExternalStore } from 'react'
import { definirTema, ouvirTema, temaAtual, type Tema } from '../plataforma/tema'

const OPCOES: { id: Tema; nome: string; dica?: string; Icone: typeof IconSun }[] = [
  { id: 'auto', nome: 'Automático', dica: 'Segue o celular', Icone: IconDeviceMobile },
  { id: 'claro', nome: 'Claro', Icone: IconSun },
  { id: 'escuro', nome: 'Escuro', Icone: IconMoon },
]

/** Escolha do tema: automático (segue o celular), claro ou escuro. */
export function SeletorTema() {
  const tema = useSyncExternalStore(ouvirTema, temaAtual, temaAtual)
  return (
    <div className="grupo-config" role="group" aria-labelledby="config-tema">
      {OPCOES.map(({ id, nome, dica, Icone }) => (
        <button key={id} className={'linha-config' + (tema === id ? ' ativa' : '')} aria-pressed={tema === id} onClick={() => definirTema(id)}>
          <Icone size={22} aria-hidden="true" />
          <span>
            {nome}
            {dica && <small>{dica}</small>}
          </span>
          {tema === id && <IconCheck className="fim" size={22} aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}
