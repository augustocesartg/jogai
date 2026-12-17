import { describe, expect, it } from 'vitest'
import { linkWhatsApp, textoConvite } from './convidar'
import { validarEvento } from './eventos'

describe('convite para o app', () => {
  it('o link do WhatsApp leva a mensagem inteira, com acentos e endereço', () => {
    const texto = textoConvite('https://exemplo.com')
    const url = new URL(linkWhatsApp(texto))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('text')).toBe(texto)
    // o endereço no fim, sem pontuação colada, para virar link na conversa
    expect(texto.endsWith(' https://exemplo.com')).toBe(true)
  })

  it('os detalhes enviados para a contagem de uso são aceitos', () => {
    for (const detalhe of ['convite_whatsapp', 'convite_outro']) expect(validarEvento({ nome: 'compartilhou', detalhe })).not.toBeNull()
  })
})
