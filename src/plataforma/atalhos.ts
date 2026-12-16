import { useEffect, useRef } from 'react'

/**
 * Atalhos de teclado de uma tela de jogo. `teclas` liga a tecla (e.key, minúscula) à ação; quem está
 * digitando num campo não dispara nada, e com uma janela aberta os atalhos ficam parados.
 */
export function useAtalhos(teclas: Record<string, (() => void) | undefined>) {
  const atual = useRef(teclas)
  useEffect(() => {
    atual.current = teclas
  })
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const alvo = e.target as HTMLElement | null
      if (alvo?.closest('input, textarea, select, [contenteditable="true"]')) return
      // espaço e Enter num botão em foco acionam o botão, não o jogo
      if ((e.key === ' ' || e.key === 'Enter') && alvo?.closest('button, a, summary, [role="switch"]')) return
      if (document.querySelector('[aria-modal="true"]')) return
      const acao = atual.current[e.key.toLowerCase()]
      if (!acao) return
      e.preventDefault()
      acao()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}
