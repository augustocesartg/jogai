import type { JogoCliente } from './jogo'
import { etopCliente } from '../games/e-top/online'
import { adivinhaiCliente } from '../games/adivinhai/online'
import { perguntaiCliente } from '../games/perguntai/online'

/** Jogos que têm modo online, pelo id que a sala guarda. */
export const JOGOS_CLIENTE: Record<string, JogoCliente> = {
  adivinhai: adivinhaiCliente,
  perguntai: perguntaiCliente,
  etop: etopCliente,
}
