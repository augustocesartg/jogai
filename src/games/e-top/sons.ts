import { criarSons, type Nota } from '../../plataforma/sons'

export { definirSom, somLigado } from '../../plataforma/sons'

export type Som = 'palpite' | 'contesta' | 'certo' | 'errado' | 'carta' | 'vez' | 'vitoria' | 'derrota'

const SONS: Record<Som, Nota[]> = {
  palpite: [[659, 0.08, 0.05]],
  contesta: [[392, 0.1, 0.08], [523, 0.16, 0.08]],
  certo: [[523, 0.12], [659, 0.12], [784, 0.2]],
  errado: [[294, 0.16, 0.07], [247, 0.3, 0.07]],
  carta: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]],
  vez: [[587, 0.1, 0.05]],
  vitoria: [[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.2], [988, 0.12], [1047, 0.5]],
  derrota: [[392, 0.24, 0.06], [349, 0.24, 0.06], [330, 0.24, 0.06], [294, 0.5, 0.06]],
}

export const tocar = criarSons(SONS)
