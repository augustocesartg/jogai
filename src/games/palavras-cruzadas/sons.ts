import { criarSons, type Nota } from '../../plataforma/sons'

export type Som = 'palavra' | 'vitoria'

const SONS: Record<Som, Nota[]> = {
  palavra: [[523, 0.1, 0.07], [659, 0.1, 0.07], [784, 0.16, 0.07]],
  vitoria: [[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.2], [988, 0.12], [1047, 0.5]],
}

export const tocar = criarSons(SONS)
