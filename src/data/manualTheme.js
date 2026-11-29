import { luminance, sortColors, toneHex } from './palette.js'
import { principalHex } from './manualIcon.js'
import { upperHex } from './manualPalette.js'
import { sortLogos } from './logoTypes.js'

const contrastOnWhite = (hex) => 1.05 / (luminance(hex) + 0.05)

// Logo for the wide header slot: the horizontal one, otherwise the one with the widest
// aspect ratio (width / height). Ties and missing sizes fall back to the type order.
export function headerLogo(identity) {
  const ordered = sortLogos(identity.logos)
  const horizontal = ordered.find((logo) => logo.type === 'horizontal')
  if (horizontal) return horizontal
  const ratio = (logo) => (logo.width && logo.height ? logo.width / logo.height : 0)
  return ordered.reduce((best, logo) => (best === null || ratio(logo) > ratio(best) ? logo : best), null)
}

// Accent colors of the brand manual, from the "Cor da marca". They are the CSS variables
// --manual-accent-soft, --manual-accent-muted and --manual-accent of the manual, so they follow
// the palette:
//  - soft: its tone 100 (selected backgrounds);
//  - muted: its tone 300 (unselected icons, guides, decorative lines); when that is below 1.6:1
//    against white (very light brand colors) the first darker tone that reaches 1.6:1;
//  - accent: its principal hex (selected icon and text, links, hover text); when that is below
//    4.5:1 against white, the darkest existing tone that passes.
// Without a brand color: #EFEFEF, #BDBDBD and #1A1A1A.
export const ACCENT_FALLBACK = { soft: '#EFEFEF', muted: '#BDBDBD', accent: '#1A1A1A' }
const MIN_MUTED_CONTRAST = 1.6
const MIN_ACCENT_CONTRAST = 4.5

export function accentColors(identity) {
  const brand = sortColors(identity.paleta).find((color) => color.category === 'marca')
  if (!brand) return ACCENT_FALLBACK
  const main = principalHex(brand)
  const saved = Array.isArray(brand.tones) && brand.tones.length > 0 ? brand.tones : [{ step: 500, hex: main }]
  const tones = saved.map((tone) => ({ step: tone.step, hex: upperHex(tone.hex) })).sort((a, b) => a.step - b.step)
  const toneAt = (step) => tones.find((tone) => tone.step === step)?.hex || upperHex(toneHex(main, step))

  const soft = toneAt(100)

  const tone300 = toneAt(300)
  let muted = tone300
  if (contrastOnWhite(tone300) < MIN_MUTED_CONTRAST) {
    const darker = tones.filter((tone) => tone.step > 300).find((tone) => contrastOnWhite(tone.hex) >= MIN_MUTED_CONTRAST)
    muted = darker ? darker.hex : tones[tones.length - 1].hex
  }

  let accent = main
  if (contrastOnWhite(accent) < MIN_ACCENT_CONTRAST) {
    const passing = tones
      .filter((tone) => contrastOnWhite(tone.hex) >= MIN_ACCENT_CONTRAST)
      .sort((a, b) => luminance(a.hex) - luminance(b.hex))
    accent = passing.length > 0 ? passing[0].hex : ACCENT_FALLBACK.accent
  }
  return { soft, muted, accent }
}
