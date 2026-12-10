import { useEffect, useRef } from 'react'

// O app troca de tela sem mudar de endereço. Para o voltar do celular (e do navegador) não fechar o Jogaí,
// cada tela que tem um "← Voltar" se registra aqui: enquanto houver alguma, fica uma entrada extra no
// histórico, e o voltar do aparelho faz o mesmo que o botão da tela mais recente.

const pilha: { current: () => void }[] = []
let armado = false
let ignorarProximo = false

function armar() {
  if (armado) return
  armado = true
  history.pushState({ jogai: true }, '')
}

function desarmarSeVazio() {
  if (pilha.length > 0 || !armado) return
  armado = false
  // a entrada extra ficou no histórico (saída pelo botão da tela): tira ela sem disparar nenhuma ação
  if (history.state?.jogai) {
    ignorarProximo = true
    history.back()
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorarProximo) {
      ignorarProximo = false
      return
    }
    armado = false
    const topo = pilha[pilha.length - 1]
    if (!topo) return
    topo.current()
    // a tela ainda pode ter para onde voltar (ex.: só fechou uma janela): arma de novo depois do React reagir
    setTimeout(() => {
      if (pilha.length > 0) armar()
    }, 0)
  })
}

/**
 * Liga o voltar do aparelho à ação `aoVoltar` enquanto a tela estiver aberta.
 * `fundo`: só vale quando nenhuma tela de dentro se registrou (o React liga os filhos antes dos pais).
 */
export function useVoltar(aoVoltar: () => void, ativo = true, fundo = false) {
  const ref = useRef(aoVoltar)
  useEffect(() => {
    ref.current = aoVoltar
  })
  useEffect(() => {
    if (!ativo) return
    const item = { current: () => ref.current() }
    if (fundo) pilha.unshift(item)
    else pilha.push(item)
    armar()
    return () => {
      const i = pilha.indexOf(item)
      if (i >= 0) pilha.splice(i, 1)
      setTimeout(desarmarSeVazio, 0)
    }
  }, [ativo, fundo])
}
