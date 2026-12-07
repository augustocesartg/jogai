import { registrar } from '../plataforma/metricas'

// o Chrome/Edge do Android avisam quando o site pode ser instalado; o aviso chega cedo e uma vez só,
// então fica guardado aqui (fora do React) para a home usar mesmo depois de entrar e sair de um jogo
export interface AvisoInstalar extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let aviso: AvisoInstalar | null = null
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // segura a barrinha do navegador: quem oferece é o botão do Jogaí
    aviso = e as AvisoInstalar
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    registrar('instalou')
    aviso = null
    avisar()
  })
}

export const avisoAtual = () => aviso

export function ouvirAviso(f: () => void): () => void {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

// o aviso só serve uma vez: depois de usado, o navegador manda outro numa próxima visita se a pessoa recusar
export async function instalar(): Promise<boolean> {
  if (!aviso) return false
  const atual = aviso
  aviso = null
  avisar()
  await atual.prompt()
  return (await atual.userChoice).outcome === 'accepted'
}
