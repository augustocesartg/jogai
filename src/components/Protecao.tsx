import { Component, type ReactNode } from 'react'
import { Mascote } from './Mascote'

/** Se um jogo não carregar (internet caiu, saiu versão nova) ou quebrar, mostra o que fazer em vez de uma tela branca. */
export class Protecao extends Component<{ children: ReactNode; onInicio: () => void }, { falhou: boolean }> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  render() {
    if (!this.state.falhou) return this.props.children
    return (
      <main className="config adv-config sala-erro">
        <div className="config-topo">
          <Mascote pose="detetive" tamanho={110} />
          <div>
            <h1>Essa tela não abriu</h1>
            <p className="adv-erro" role="alert">Confira sua internet e tente de novo. Suas partidas salvas continuam aqui.</p>
          </div>
        </div>
        <div className="rodape-jogar">
          <button className="primario adv-jogar" onClick={() => location.reload()}>Tentar de novo</button>
          <button className="secundario" onClick={this.props.onInicio}>Voltar ao início</button>
        </div>
      </main>
    )
  }
}
