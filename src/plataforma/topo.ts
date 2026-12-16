import { useEffect } from 'react'

let primeira = true

/**
 * A cada troca de tela, volta ao topo (a rolagem de uma não pode esconder o começo da próxima) e leva o foco para
 * ela, para o teclado e o leitor de tela não ficarem presos no botão que sumiu.
 */
export function useTopo(tela: unknown) {
  useEffect(() => {
    window.scrollTo(0, 0)
    // ao abrir o app o foco fica onde o navegador pôs
    const abrindo = primeira
    primeira = false
    const main = document.querySelector('main')
    // um campo com autoFocus (o palpite, a grade) já é o lugar certo
    if (abrindo || !main || main.contains(document.activeElement)) return
    const alvo = main.querySelector('h1') ?? main
    alvo.tabIndex = -1
    alvo.focus({ preventScroll: true })
  }, [tela])
}
