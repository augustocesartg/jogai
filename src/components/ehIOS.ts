// o iPhone não deixa o site oferecer um botão "Instalar": a dica ensina o caminho pelo Compartilhar
export function ehIOS(userAgent: string, plataforma: string, toques: number): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true
  // iPad no modo "site para computador" se apresenta como Mac, mas tem tela de toque
  return plataforma === 'MacIntel' && toques > 1
}
