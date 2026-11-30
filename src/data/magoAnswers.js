import { normalize, formatFileSize } from '../utils/format.js'
import { buildLogoVersionsZip, buildOriginalLogosZip } from '../utils/download.js'
import { LOGO_TYPES, sortLogos } from './logoTypes.js'
import { CATEGORIES, CATEGORY_ORDER, sortColors, sortTones } from './palette.js'

// MOCK of the Mago AI. Replace answerFor() with a real call later: it receives the user
// text and the identity and resolves with an answer object the chat knows how to render:
//   { kind: 'logos', logos, single, missing, zip: null, zipPromise: Promise<{ blob, fileName, sizeLabel }> | null }
//   (`single` is the label of the one asked type, `missing` the labels of asked types the identity
//   does not have; the zip is built when the answer is created and the chat shows a skeleton
//   until it is ready)
//   { kind: 'noLogos', text? }
//   { kind: 'unknown', text }
//   { kind: 'blocks', blocks, category? }  (the color answers; see blocksFor)
//
// blocksFor(answer) turns any answer into the lines the chat plays one after the other:
//   { type: 'text', segments: [{ t, b? }], link?: { label, slug } }
//   { type: 'chips', chips: [{ hex, name? }] }
//   { type: 'tiles', logos }
//   { type: 'zip' }

export const UNKNOWN_TEXT =
  'Ainda estou aprendendo a buscar esse tipo de conteúdo. Por enquanto, posso te ajudar a encontrar suas logos.'

// "logo", "logos", "logotipo(s)", "logomarca(s)": a word that starts with "logo".
export function matchesLogoIntent(text) {
  return /\blogo/.test(normalize(text))
}

const plain = (t) => ({ type: 'text', segments: [{ t }] })

// "A", "A e B", "A, B e C".
const joinList = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`

// ---------- logos by type ----------

const LOGO_TYPE_WORDS = {
  principal: /\b(principal|principais)\b/,
  secundaria: /\b(secundaria|secundarias)\b/,
  vertical: /\b(vertical|verticais)\b/,
  horizontal: /\b(horizontal|horizontais)\b/,
  tagline: /\b(tagline|taglines|slogan|slogans)\b/,
}
const LOGO_TYPE_LABELS = {
  principal: 'principal',
  secundaria: 'secundária',
  vertical: 'vertical',
  horizontal: 'horizontal',
  tagline: 'com tagline',
}

// The logo types a message asks for, in type order. Empty means all of them: "todas", "todos",
// "tudo" or no type word at all.
export function askedLogoTypes(text) {
  const normalized = normalize(text)
  if (/\b(todas|todos|tudo)\b/.test(normalized)) return []
  return LOGO_TYPES.map((type) => type.id).filter((id) => LOGO_TYPE_WORDS[id].test(normalized))
}

export function blocksFor(answer) {
  if (answer.kind === 'blocks') return answer.blocks
  if (answer.kind === 'logos') {
    const { logos, single, missing = [] } = answer
    const blocks = [
      {
        type: 'text',
        segments: [{ t: single ? `Segue a sua logo ${single} em` : 'Segue todas as logos que encontrei em' }],
        link: { label: 'Logos', slug: 'logo' },
      },
      { type: 'tiles', logos },
    ]
    if (answer.zipPromise) {
      blocks.push(plain(single ? 'Ou baixe com todas as versões' : 'Ou baixe todas juntas'), { type: 'zip' })
    }
    if (missing.length > 0) blocks.push(plain(`Ainda não há logo ${joinList(missing)} nesta identidade.`))
    return blocks
  }
  if (answer.kind === 'noLogos') {
    return [
      {
        type: 'text',
        segments: [{ t: answer.text || 'Você ainda não adicionou nenhuma logo.' }],
        link: { label: 'Adicionar logo', slug: 'logo' },
      },
    ]
  }
  return [plain(answer.text)]
}

// ---------- colors ----------

const COLOR_FOLDER = 'paleta-de-cores'
const upper = (hex) => String(hex).toUpperCase()

// Wording of each category: "A cor [singular] é", "As cores [plural] são", "uma cor [missing]".
const CATEGORY_WORDS = {
  marca: { singular: 'da marca', plural: 'da marca', missing: 'da marca' },
  primaria: { singular: 'primária', plural: 'primárias', missing: 'primária' },
  secundaria: { singular: 'secundária', plural: 'secundárias', missing: 'secundária' },
}

export const ASK_WHICH_COLOR_TEXT =
  'De qual cor você quer ver os tons? Cor da marca, primária ou secundária?'

// Which color answer a message asks for, or null. The logo intent is checked before this.
//   'marca' | 'primaria' | 'secundaria' | 'tons' (a follow-up about tones) | 'paleta' (all colors)
export function colorIntent(text) {
  const normalized = normalize(text)
  if (/\bcor da marca\b|\bcor principal\b|\bcor mais importante\b/.test(normalized)) return 'marca'
  if (/\bprimarias?\b/.test(normalized)) return 'primaria'
  if (/\bsecundarias?\b/.test(normalized)) return 'secundaria'
  if (/\b(tons?|derivad\w*|complementar\w*|variacao|variacoes)\b/.test(normalized)) return 'tons'
  if (/\b(cor|cores|paleta)\b/.test(normalized)) return 'paleta'
  return null
}

// The color category of the last color answer the Mago gave in the conversation, if any.
function lastColorCategory(messages) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message.role === 'mago' && message.answer?.category) return message.answer.category
  }
  return null
}

const addColorLink = { label: 'Adicionar cor', slug: COLOR_FOLDER }

// Chips with the tones of a color, by step. The principal tone is marked.
function toneChips(color) {
  const tones = sortTones(color.tones || [])
  if (tones.length === 0) return [{ hex: upper(color.hex), main: true }]
  return tones.map((tone) => ({ hex: upper(tone.hex), step: tone.step, main: Boolean(tone.isMain) }))
}

// The blocks of one category: only its colors and their derived tones.
function categoryBlocks(categoryId, colors) {
  const words = CATEGORY_WORDS[categoryId]
  if (colors.length === 1) {
    const [color] = colors
    return [
      { type: 'text', segments: [{ t: `A cor ${words.singular} é ` }, { t: color.name, b: true }, { t: ':' }] },
      { type: 'chips', chips: [{ hex: upper(color.hex) }] },
      plain('Os tons derivados dela são:'),
      { type: 'chips', chips: toneChips(color) },
    ]
  }
  // Several colors: "A e B" (or "A, B e C"), then one line with the tones of each.
  const segments = [{ t: `As cores ${words.plural} são ` }]
  colors.forEach((color, index) => {
    if (index > 0) segments.push({ t: index === colors.length - 1 ? ' e ' : ', ' })
    segments.push({ t: color.name, b: true })
  })
  segments.push({ t: '.' })
  return [
    { type: 'text', segments },
    ...colors.flatMap((color) => [
      { type: 'text', segments: [{ t: color.name, b: true }, { t: ':' }] },
      { type: 'chips', chips: toneChips(color) },
    ]),
  ]
}

const colorsOf = (identity, categoryId) =>
  sortColors((identity.paleta || []).filter((color) => color.category === categoryId))

// `category` is remembered so a later "e os tons?" knows which colors it is about.
function categoryAnswer(categoryId, identity) {
  const colors = colorsOf(identity, categoryId)
  if (colors.length === 0) {
    return {
      kind: 'blocks',
      category: categoryId,
      blocks: [
        {
          type: 'text',
          segments: [{ t: `Você ainda não adicionou uma cor ${CATEGORY_WORDS[categoryId].missing}.` }],
          link: addColorLink,
        },
      ],
    }
  }
  return { kind: 'blocks', category: categoryId, blocks: categoryBlocks(categoryId, colors) }
}

// Every category, each in the format of the category answers. Empty categories are skipped.
function paletteAnswer(identity) {
  const blocks = CATEGORY_ORDER.flatMap((categoryId) => {
    const colors = colorsOf(identity, categoryId)
    return colors.length > 0 ? categoryBlocks(categoryId, colors) : []
  })
  if (blocks.length === 0) {
    return {
      kind: 'blocks',
      blocks: [{ type: 'text', segments: [{ t: 'Você ainda não adicionou cores à paleta.' }], link: addColorLink }],
    }
  }
  return { kind: 'blocks', blocks }
}

// `history` are the messages of the conversation so far (used by the tones follow-up).
export async function answerFor(text, identity, history = []) {
  if (!matchesLogoIntent(text)) {
    const color = colorIntent(text)
    if (color === 'paleta') return paletteAnswer(identity)
    if (color === 'tons') {
      const last = lastColorCategory(history)
      return last ? categoryAnswer(last, identity) : { kind: 'unknown', text: ASK_WHICH_COLOR_TEXT }
    }
    if (color) return categoryAnswer(color, identity)
    return { kind: 'unknown', text: UNKNOWN_TEXT }
  }
  const asked = askedLogoTypes(text)
  const mapLogo = (logo) => ({
    id: logo.id,
    type: logo.type,
    file: logo.file,
    fileName: logo.fileName,
    monoVersions: logo.monoVersions || [],
  })
  const ordered = sortLogos(identity.logos || [])
  // Originals only in the tiles (monochrome versions are not shown), ordered by type.
  const logos = (asked.length === 0 ? ordered : ordered.filter((logo) => asked.includes(logo.type))).map(mapLogo)
  const missingTypes = asked.filter((id) => !logos.some((logo) => logo.type === id))
  const missingLabels = missingTypes.map((id) => LOGO_TYPE_LABELS[id])

  if (logos.length === 0) {
    if (asked.length === 0) return { kind: 'noLogos' }
    const phrase =
      asked.length === 1 ? `uma logo ${missingLabels[0]}` : `as logos ${joinList(missingLabels)}`
    return { kind: 'noLogos', text: `Você ainda não adicionou ${phrase}.` }
  }

  const toZip = (blob, fileName) => ({ blob, fileName, sizeLabel: formatFileSize(blob.size) })
  // One logo of an asked type: the zip has the original and its monochrome versions, and only
  // exists when there are versions. Several logos: the zip has the originals.
  const single = asked.length > 0 && logos.length === 1 ? LOGO_TYPE_LABELS[logos[0].type] : null
  let zipPromise = null
  if (single) {
    if (logos[0].monoVersions.length > 0) {
      zipPromise = buildLogoVersionsZip(logos[0]).then((blob) => toZip(blob, `Logo-${logos[0].type}.zip`))
    }
  } else if (logos.length > 1) {
    zipPromise = buildOriginalLogosZip(logos).then((blob) => toZip(blob, 'Logos.zip'))
  }
  return { kind: 'logos', logos, single, missing: missingLabels, zip: null, zipPromise }
}
