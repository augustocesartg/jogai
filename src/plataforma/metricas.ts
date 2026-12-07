import type { NomeEvento } from './eventos'

/** Avisa o servidor de uma ação, sem esperar resposta e sem atrapalhar se falhar (ou se estiver offline). */
export function registrar(nome: NomeEvento, detalhe = '', valor = 0) {
  if (import.meta.env.DEV) return
  try {
    const corpo = new Blob([JSON.stringify({ nome, detalhe, valor })], { type: 'application/json' })
    navigator.sendBeacon?.('/api/evento', corpo)
  } catch {
    /* métrica perdida não faz falta para quem joga */
  }
}
