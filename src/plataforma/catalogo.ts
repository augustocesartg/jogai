import type { Pose } from '../components/Mascote'

// Nome e frase de cada jogo: a mesma frase na home e na tela do jogo.

export const NOME: Record<string, string> = {
  etop: 'É top',
  adivinhai: 'Adivinhaí',
  perguntai: 'Perguntaí',
  cruzadas: 'Palavras Cruzadas',
}

export const FRASE: Record<string, string> = {
  etop: 'Acerte o Top 10 ou blefe sem ser pego. Contra robôs ou online',
  adivinhai: 'Descubra com o mínimo de pistas. Contra robôs ou online',
  perguntai: 'Gire a roleta e junte as fichas. Contra robôs ou online',
  cruzadas: 'História, artes, ciência e geografia',
}

/** figurino do mascote em cada jogo (lobby online, carregando) */
export const POSE: Record<string, Pose> = {
  etop: 'boas-vindas',
  adivinhai: 'detetive',
  perguntai: 'boas-vindas',
  cruzadas: 'escritor',
}
