import { useEffect, useRef } from 'react'

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

/** Comportamento comum das janelas: foco entra e fica preso, Esc fecha, o fundo não rola e o foco volta ao sair. */
export function useDialogo(onFechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // um botão com autoFocus já pode ter recebido o foco
    if (!caixa.current?.contains(document.activeElement)) caixa.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      // devolver o foco a um campo de digitar faria o teclado do celular subir sozinho
      if (antes?.isConnected && antes.tagName !== 'INPUT') antes.focus()
    }
  }, [])

  function aoTecla(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onFechar()
    if (e.key !== 'Tab' || !caixa.current) return
    const itens = [...caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS)]
    if (itens.length === 0) return
    const primeiro = itens[0]
    const ultimo = itens[itens.length - 1]
    if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === caixa.current)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  return { caixa, aoTecla }
}
