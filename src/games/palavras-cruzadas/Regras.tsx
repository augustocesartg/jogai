/** regras da cruzadinha, no botão "?" da partida */
export function RegrasCruzadas() {
  return (
    <ul>
      <li>Toque numa casa ou numa dica para escolher a palavra. Toque de novo na mesma casa para trocar entre horizontal e vertical.</li>
      <li>Digite as letras: o cursor anda sozinho. Acentos não importam.</li>
      <li>A palavra fica verde quando está certa e a dica avança para a próxima que falta.</li>
      <li>Travou? <b>Revelar letra</b> mostra uma letra da palavra escolhida (conta como ajuda no resumo).</li>
      <li>A cruzadinha fica salva no aparelho: dá para sair e continuar depois.</li>
    </ul>
  )
}
