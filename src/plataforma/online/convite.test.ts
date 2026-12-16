import { expect, it } from 'vitest'
import { lerConvite, linkDoConvite } from './convite'

it('lê o código e o jogo do link', () => {
  const u = new URL(linkDoConvite('https://x.dev', 'ABCD', 'etop'))
  expect(lerConvite(u.pathname, u.search)).toEqual({ codigo: 'ABCD', jogo: 'etop' })
})
it('aceita minúsculas e links antigos, sem o jogo', () => expect(lerConvite('/sala/abcd', '')).toEqual({ codigo: 'ABCD', jogo: undefined }))
it('código impossível volta para a tela avisar', () => expect(lerConvite('/sala/AB10', '?jogo=nada')).toEqual({ codigo: 'AB10', jogo: undefined }))
it('outros endereços não são convite', () => expect(lerConvite('/', '')).toBeNull())
