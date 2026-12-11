// o iPhone não deixa o site oferecer um botão "Instalar": a dica ensina o caminho pelo Compartilhar
export function ehIOS(userAgent: string, plataforma: string, toques: number): boolean {
  if (/Android/.test(userAgent)) return false
  if (/iPhone|iPad|iPod/.test(userAgent)) return true
  // iPad no modo "site para computador" se apresenta como Mac, mas tem tela de toque
  return plataforma === 'MacIntel' && toques > 1
}

export function ehAndroid(userAgent: string): boolean {
  return /Android/.test(userAgent)
}

/** O Jogaí já está aberto como app instalado (tela inicial do celular). */
export function appInstalado(): boolean {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)
  )
}
