/** regras do jogo: na configuração ("Como jogar") e no botão "?" da partida */
export function RegrasETop() {
  return (
    <ul>
      <li>Cada rodada tem uma carta com um tema, como “Maiores países do mundo em território”. Só a carta sabe as 10 respostas.</li>
      <li>Na sua vez, diga algo que está no Top 10 (sem repetir) ou passe. Quem passa sai da rodada, mas não perde nada.</li>
      <li>Depois de cada palpite, qualquer um ainda na rodada pode gritar <b>Não é top!</b></li>
      <li>Contestou e acertou? Quem palpitou perde um coração e você ganha a carta. Contestou e errou? Você perde um coração e sai da rodada.</li>
      <li>Se todo mundo passar, quem sobrar leva a carta. Quem diz o décimo item sem ser contestado também leva.</li>
      <li>Sem corações, você está fora. Vence quem juntar as cartas primeiro ou quem for o último com corações.</li>
      <li>No computador: <b>espaço</b> ou <b>N</b> grita “Não é top!”.</li>
    </ul>
  )
}
