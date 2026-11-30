import { AppleLogo, PuzzlePiece, Swatches, TextT, TrademarkRegistered } from '@phosphor-icons/react'

// Empty state of the folders (Figma node 6554:23092). `icon` is the Phosphor icon of the folder
// card (Fill); `actions` are the buttons: `primary` is the black one, `secondary` the outlined
// one that only exists on the palette. The texts come from the product copy.
export const FOLDER_EMPTY_STATES = {
  logo: {
    Icon: TrademarkRegistered,
    title: 'Adicione sua logo',
    text: 'Adicione a logo principal e as versões da sua logo.',
    primary: { label: 'Fazer upload', action: 'upload' },
  },
  icone: {
    Icon: AppleLogo,
    title: 'Adicione seu ícone',
    text: 'Adicione o símbolo compacto da sua marca e as versões dele.',
    primary: { label: 'Fazer upload', action: 'upload' },
  },
  'paleta-de-cores': {
    Icon: Swatches,
    title: 'Crie sua paleta',
    text: 'Adicione as cores da sua marca ou gere a paleta a partir da sua logo.',
    primary: { label: 'Criar paleta', action: 'create-palette' },
    secondary: { label: 'Gerar a partir da logo', action: 'generate-palette' },
  },
  tipografia: {
    Icon: TextT,
    title: 'Adicione sua tipografia',
    text: 'Escolha uma fonte gratuita ou envie as fontes da sua marca.',
    primary: { label: 'Adicionar tipografia', action: 'add-font' },
  },
  elementos: {
    Icon: PuzzlePiece,
    title: 'Adicione seus elementos',
    text: 'Adicione padrões, ilustrações e outros recursos visuais da sua marca.',
    primary: { label: 'Fazer upload', action: 'upload' },
  },
}
