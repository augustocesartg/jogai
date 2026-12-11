/** regras do jogo: na configuração ("Como jogar") e no botão "?" da partida */
export function RegrasPerguntai() {
  return (
    <ul>
      <li>Na sua vez, gire a roleta: ela sorteia uma das 6 categorias ou a Coroa.</li>
      <li>Responda a pergunta de 4 alternativas. Acertou? Avança uma casa na sua trilha e joga de novo. Errou? Passa a vez.</li>
      <li>A trilha tem 4 casas: 3 de avanço e a Coroa. Na Coroa, escolha uma categoria que você ainda não tem e acerte para ganhar a ficha. Se errar, volta ao início da trilha.</li>
      <li>Tirar a Coroa na roleta também vale a ficha, mas errar só passa a vez.</li>
      <li>Curingas (1 de cada, uso único): <b>Bomba</b> tira 2 erradas, <b>Chance dupla</b> dá uma segunda tentativa, <b>Tiro extra</b> gira de novo e <b>Passar</b> troca a pergunta.</li>
      <li>Duelo (3 ou mais jogadores): na Coroa, desafie quem tem uma ficha que você não tem, apostando uma ficha sua. Quem acertar primeiro leva a ficha.</li>
      <li>Vence quem juntar as fichas primeiro.</li>
      <li>No computador: <b>A</b> a <b>D</b> respondem e <b>espaço</b> gira a roleta.</li>
    </ul>
  )
}
