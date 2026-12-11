import type { Pose } from '../components/Mascote'

// Nome e frase de cada jogo: a mesma frase na home e na tela do jogo.

export const FRASE: Record<string, string> = {
  etop: 'Diga o que está no Top 10, blefe e conteste com “Não é top!”',
  adivinhai: 'Descubra a resposta com o mínimo de pistas. Contra bots ou online com amigos',
  perguntai: 'Gire a roleta, responda e junte as fichas',
  cruzadas: 'História, artes, ciência e geografia',
}

/** figurino do mascote em cada jogo (lobby online, carregando) */
export const POSE: Record<string, Pose> = {
  etop: 'boas-vindas',
  adivinhai: 'detetive',
  perguntai: 'boas-vindas',
  cruzadas: 'escritor',
}
