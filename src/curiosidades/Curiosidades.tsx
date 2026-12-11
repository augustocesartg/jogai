import { IconBulb, IconHistory } from '@tabler/icons-react'
import { useEffect, useMemo, useState } from 'react'
import { Janela } from '../components/Janela'
import type { Curiosidade } from './banco'
import { chaveDoDia, curiosidadeDoDia, dataCurta } from './dia'
import { linkChatGPT } from './ia'
import { registrar } from '../plataforma/metricas'
import { buscarNesteDia, indiceDoDestaque, type FatoDoDia } from './nesteDia'

function SaberMais({ assunto }: { assunto: string }) {
  return (
    <a className="janela-link" href={linkChatGPT(assunto)} target="_blank" rel="noopener noreferrer">
      Perguntar mais ao ChatGPT ↗
    </a>
  )
}

export function Curiosidades() {
  const dia = useMemo(() => chaveDoDia(), [])
  const [curiosidade, setCuriosidade] = useState<Curiosidade | null>(null)
  const [fatos, setFatos] = useState<FatoDoDia[] | null>(null)
  const [aberta, setAberta] = useState<'curiosidade' | 'neste-dia' | null>(null)
  const [escolhido, setEscolhido] = useState(0)

  // o banco (centenas de textos) é um pedaço à parte, para a home abrir leve
  useEffect(() => {
    let vivo = true
    import('./banco').then((m) => vivo && setCuriosidade(curiosidadeDoDia(dia, m.CURIOSIDADES)))
    buscarNesteDia(dia).then((f) => {
      if (!vivo || !f) return
      setFatos(f)
      setEscolhido(indiceDoDestaque(dia, f.length))
    })
    return () => {
      vivo = false
    }
  }, [dia])

  const fato = fatos?.[escolhido]
  const fechar = () => setAberta(null)

  return (
    <>
      <section className="curiosidades" aria-label="Curiosidades">
        {curiosidade && (
          <button className="cartao-curio curiosidade" onClick={() => {
            setAberta('curiosidade')
            registrar('curiosidade')
          }}>
            <strong><IconBulb size={18} aria-hidden="true" /> {curiosidade.titulo}</strong>
            <small>{curiosidade.resumo}</small>
            <span className="curio-tags">
              <span className="curio-tag amarela">Curiosidade</span>
              <span className="curio-tag">{curiosidade.categoria}</span>
            </span>
          </button>
        )}

        {fato && (
          <button className="cartao-curio neste-dia" onClick={() => {
            setAberta('neste-dia')
            registrar('neste_dia')
          }}>
            <strong><IconHistory size={18} aria-hidden="true" /> Neste dia, em {fato.ano}</strong>
            <small className="curio-fato">{fato.texto}</small>
          </button>
        )}
      </section>

      {aberta === 'curiosidade' && curiosidade && (
        <Janela titulo={curiosidade.titulo} onFechar={fechar}>
          <span className="curio-tag">{curiosidade.categoria}</span>
          <p>{curiosidade.texto}</p>
          <p className="janela-fonte">Fonte: {curiosidade.fonte}</p>
          <SaberMais assunto={`${curiosidade.titulo}. ${curiosidade.resumo}`} />
        </Janela>
      )}

      {aberta === 'neste-dia' && fato && fatos && (
        <Janela titulo={`Neste dia, ${dataCurta(dia)} de ${fato.ano}`} onFechar={fechar} chaveConteudo={escolhido}>
          {fato.artigo?.imagem && <img className="janela-imagem" src={fato.artigo.imagem} alt="" />}
          <p>{fato.texto}</p>
          {fato.artigo?.resumo && <p className="janela-resumo">{fato.artigo.resumo}</p>}
          <p className="janela-fonte">
            Fonte: Wikipédia
            {fato.artigo && (
              <>
                {' · '}
                <a href={fato.artigo.url} target="_blank" rel="noopener noreferrer">{fato.artigo.titulo}</a>
              </>
            )}
          </p>
          <SaberMais assunto={`${fato.texto} (${fato.ano})`} />
          {fatos.length > 1 && (
            <div className="janela-outros">
              <p className="janela-fonte">Outros fatos deste dia</p>
              {fatos.map((f, i) =>
                i === escolhido ? null : (
                  <button key={i} className="janela-outro" onClick={() => setEscolhido(i)}>
                    <b>{f.ano}</b> {f.texto}
                  </button>
                ),
              )}
            </div>
          )}
        </Janela>
      )}
    </>
  )
}
