import { useState } from 'react'
import { lerPartidaSalva } from '../../plataforma/partidaSalva'
import { FRASE } from '../../plataforma/catalogo'
import { useTopo } from '../../plataforma/topo'
import { useVoltar } from '../../plataforma/voltar'
import { BotoesJogar } from '../../components/ConfigJogo'
import { IconeCategoria } from '../../components/IconesCategoria'
import { Mascote } from '../../components/Mascote'
import { BANCO } from './banco'
import { Jogo, type CruzadinhaSalva } from './Jogo'
import { gerarTabuleiroDenso } from './gerador'
import { gravarMaterias, gravarVistas, lerMaterias, lerVistas } from './progresso'
import { MATERIAS, type Materia, type Tabuleiro } from './types'

const TODAS = MATERIAS.map((m) => m.id)

/** "3 de 12 palavras", para o botão de continuar */
function progressoDe({ tabuleiro, letras }: CruzadinhaSalva): string {
  const certas = tabuleiro.palavras.filter((p) =>
    [...p.palavra.chave].every((ch, i) => letras[`${p.linha + (p.direcao === 'V' ? i : 0)},${p.coluna + (p.direcao === 'H' ? i : 0)}`] === ch),
  ).length
  return `${certas} de ${tabuleiro.palavras.length} palavras`
}

export function PalavrasCruzadas({ onSair, continuar }: { onSair: () => void; continuar?: boolean }) {
  // vindo do "Continuar" da home: abre direto na cruzadinha salva
  const [inicio] = useState(() => (continuar ? lerPartidaSalva<CruzadinhaSalva>('cruzadas') : null))
  const [materias, setMaterias] = useState<Materia[]>(() => {
    const salvas = lerMaterias(TODAS).filter((m) => TODAS.includes(m))
    return salvas.length ? salvas : TODAS
  })
  const [tabuleiro, setTabuleiro] = useState<Tabuleiro | null>(inicio?.tabuleiro ?? null)
  const [rodada, setRodada] = useState(inicio ? 1 : 0)
  const [retomar, setRetomar] = useState<CruzadinhaSalva | undefined>(inicio ?? undefined)
  const salva = tabuleiro ? null : lerPartidaSalva<CruzadinhaSalva>('cruzadas')
  useVoltar(onSair, !tabuleiro)
  useTopo(tabuleiro)

  function alternar(m: Materia) {
    setMaterias((atual) => {
      const novo = atual.includes(m) ? atual.filter((x) => x !== m) : [...atual, m]
      if (novo.length === 0) return atual
      gravarMaterias(novo)
      return novo
    })
  }

  function iniciar() {
    const pool = materias.flatMap((m) => BANCO[m])
    let vistas = lerVistas()
    const naoVistas = pool.filter((p) => !vistas.has(p.id))
    if (naoVistas.length < 60) {
      // ciclo reinicia para estas matérias
      const ids = new Set(pool.map((p) => p.id))
      vistas = new Set([...vistas].filter((id) => !ids.has(id)))
    }
    const t = gerarTabuleiroDenso(pool, vistas, { tamanho: 11 })
    t.palavras.forEach((c) => vistas.add(c.palavra.id))
    gravarVistas(vistas)
    setRetomar(undefined)
    setTabuleiro(t)
    setRodada((r) => r + 1)
  }

  if (tabuleiro) {
    return (
      <Jogo
        key={rodada}
        tabuleiro={tabuleiro}
        retomar={retomar}
        onNovo={iniciar}
        onConfig={() => setTabuleiro(null)}
      />
    )
  }

  return (
    <main className="config">
      <button className="voltar" onClick={onSair}>← Início</button>
      <div className="config-topo">
        <Mascote pose="escritor" tamanho={120} />
        <div>
          <h1>Palavras Cruzadas</h1>
          <p className="sub">{FRASE.cruzadas}</p>
        </div>
      </div>
      <h2 className="secao">Matérias</h2>
      <div className="chips">
        {MATERIAS.map((m) => (
          <button
            key={m.id}
            className={'chip' + (materias.includes(m.id) ? ' ativo' : '')}
            onClick={() => alternar(m.id)}
            aria-pressed={materias.includes(m.id)}
          >
            <IconeCategoria id={m.id} /> {m.nome}
          </button>
        ))}
      </div>
      <BotoesJogar
        onJogar={iniciar}
        ondeParou={salva ? progressoDe(salva) : undefined}
        rotuloContinuar="Continuar cruzadinha ▶"
        rotuloNova="Nova cruzadinha"
        onContinuar={
          salva
            ? () => {
                setRetomar(salva)
                setTabuleiro(salva.tabuleiro)
                setRodada((r) => r + 1)
              }
            : undefined
        }
      />
    </main>
  )
}
