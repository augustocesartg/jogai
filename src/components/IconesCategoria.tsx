import {
  IconBallFootball,
  IconBox,
  IconBuildingBank,
  IconCalendar,
  IconDeviceLaptop,
  IconFlask,
  IconMapPin,
  IconMovie,
  IconPalette,
  IconUser,
  IconWorld,
  type Icon,
} from '@tabler/icons-react'

// Ícones das categorias de todos os jogos, no mesmo traço do resto do app (no lugar dos emojis do sistema).
const ICONES: Record<string, Icon> = {
  // Perguntaí e Palavras Cruzadas
  ciencia: IconFlask,
  arte: IconPalette,
  artes: IconPalette,
  esporte: IconBallFootball,
  entretenimento: IconMovie,
  geografia: IconWorld,
  historia: IconBuildingBank,
  // Adivinhaí
  pessoa: IconUser,
  lugar: IconMapPin,
  coisa: IconBox,
  ano: IconCalendar,
  digital: IconDeviceLaptop,
}

export function IconeCategoria({ id, size = 18, ...resto }: { id: string; size?: number; x?: number; y?: number; color?: string; stroke?: number }) {
  const Icone = ICONES[id] ?? IconBox
  return <Icone size={size} aria-hidden="true" className="icone-cat" {...resto} />
}
