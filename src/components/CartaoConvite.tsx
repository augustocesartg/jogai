import { IconBrandWhatsapp, IconCopy, IconShare } from '@tabler/icons-react'
import { useState } from 'react'
import { linkWhatsApp, textoConvite } from '../plataforma/convidar'
import { registrar } from '../plataforma/metricas'

/** Convida outras pessoas para o app: WhatsApp direto, ou o compartilhamento do aparelho (no computador, copia). */
export function CartaoConvite() {
  const [aviso, setAviso] = useState('')
  const texto = textoConvite(location.origin)
  const compartilha = typeof navigator.share === 'function'

  async function outro() {
    registrar('compartilhou', 'convite_outro')
    if (compartilha) {
      // cancelar o compartilhamento não é erro
      await navigator.share({ text: texto }).catch(() => undefined)
      return
    }
    try {
      await navigator.clipboard.writeText(texto)
      setAviso('Convite copiado! É só colar na conversa.')
    } catch {
      setAviso(`Não deu para copiar. O endereço é ${location.host}`)
    }
  }

  return (
    <section className="cartao-convite" aria-labelledby="convite-titulo">
      <h2 id="convite-titulo">Chame a galera</h2>
      <p>Grátis, sem cadastro e sem anúncios.</p>
      <a className="convite-botao zap" href={linkWhatsApp(texto)} target="_blank" rel="noopener noreferrer" onClick={() => registrar('compartilhou', 'convite_whatsapp')}>
        <IconBrandWhatsapp size={22} aria-hidden="true" /> Convidar no WhatsApp
      </a>
      <button className="convite-botao" onClick={() => void outro()}>
        {compartilha ? <IconShare size={20} aria-hidden="true" /> : <IconCopy size={20} aria-hidden="true" />}
        {compartilha ? 'Outro app' : 'Copiar convite'}
      </button>
      <p className="convite-aviso" role="status">{aviso}</p>
    </section>
  )
}
