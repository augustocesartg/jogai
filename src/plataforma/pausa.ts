import { useSyncExternalStore } from 'react'

// No jogo contra bots o relógio para enquanto a pessoa não está vendo a partida: app em segundo plano
// ou uma janela (regras, "sair?") por cima. Ao voltar, quem usa `voltas` recomeça a contagem inteira.

interface Ritmo {
  /** a partida está à vista e nada a cobre */
  ativo: boolean
  /** quantas vezes a partida já foi retomada */
  voltas: number
}

let janelas = 0
let ritmo: Ritmo = { ativo: true, voltas: 0 }
const ouvintes = new Set<() => void>()

function atualizar() {
  const ativo = janelas === 0 && (typeof document === 'undefined' || document.visibilityState !== 'hidden')
  if (ativo === ritmo.ativo) return
  ritmo = { ativo, voltas: ritmo.voltas + (ativo ? 1 : 0) }
  ouvintes.forEach((f) => f())
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', atualizar)

/** uma janela abriu por cima da tela; devolve a função que avisa que ela fechou */
export function janelaAberta(): () => void {
  janelas++
  atualizar()
  return () => {
    janelas--
    atualizar()
  }
}

function ouvir(f: () => void) {
  ouvintes.add(f)
  return () => {
    ouvintes.delete(f)
  }
}

export const ritmoAtual = () => ritmo

export const useRitmo = () => useSyncExternalStore(ouvir, ritmoAtual, ritmoAtual)
