import { CASAS } from './types'

/** regras do jogo: na configuração ("Como jogar") e no botão "?" da partida */
export function RegrasAdivinhai() {
  return (
    <ul>
      <li>Cada rodada tem uma carta secreta: pessoa, lugar, coisa, ano ou mundo digital.</li>
      <li>Na sua vez, escolha um número de 1 a 20 para ouvir uma pista, e então dê um palpite ou passe.</li>
      <li>Quem acerta avança <b>20 − pistas usadas</b> casas. Menos pistas, mais casas!</li>
      <li>O <b>Mediador</b> também tem um peão e avança a cada pista que não leva ao acerto (1 casa; com 3 ou mais jogadores ele anda um pouco mais devagar, para ficar justo).</li>
      <li>Alguns números escondem comandos: perca a vez, avance 2, volte 1 ou escolha outro número.</li>
      <li>Quem chegar à casa {CASAS} primeiro vence, jogador ou Mediador.</li>
    </ul>
  )
}
