import { useEffect } from 'react'

/** volta ao topo sempre que `tela` muda: a rolagem de uma tela não pode esconder o começo da próxima */
export function useTopo(tela: unknown) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tela])
}
