const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR')

/** nomes para os bots, pulando o do jogador: ninguém quer duas Anas no placar */
export function nomesDosBots(lista: string[], jogador: string, quantos: number): string[] {
  return lista.filter((n) => !igual(n, jogador)).slice(0, quantos)
}

/** no placar, quem está nesta tela aparece pelo nome: "Ana (você)", ou só "Você" quando não escreveu nenhum */
export function nomeNoPlacar(nome: string, souEu: boolean): string {
  return !souEu ? nome : igual(nome, 'Você') || !nome.trim() ? 'Você' : `${nome} (você)`
}
