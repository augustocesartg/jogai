import type { JogoCliente } from '../../plataforma/jogo'
import { Lobby, PartidaOnline } from './ComponentesOnline'
import { lerVistas } from './progresso'

export const etopCliente: JogoCliente = {
  id: 'etop',
  nome: 'É top',
  lerVistas,
  Lobby,
  Partida: PartidaOnline,
}
