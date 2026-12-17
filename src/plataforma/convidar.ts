/** Convite para conhecer o app (o de uma partida é o link da sala, em `online/convite.ts`). */
export const textoConvite = (origem: string) =>
  `Bora jogar Jogaí? Tem É top, Adivinhaí, Perguntaí e cruzadinha. É grátis e abre direto no navegador: ${origem}`

/** abre o WhatsApp com a mensagem pronta; a pessoa escolhe para quem mandar */
export const linkWhatsApp = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`
