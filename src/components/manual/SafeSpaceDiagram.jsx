import { useEffect, useState } from 'react'
import { useObjectUrl } from '../../hooks/useObjectUrl.js'
import { useFontPreview } from '../../utils/fonts.js'
import { measureLogo, visibleBounds } from '../../utils/imageColor.js'

// Box of the Figma frames: 580 x 360.
const BOX = { width: 580, height: 360 }
// Guide color of the diagram: the muted accent of the manual (from the brand color), at 93%.
const GUIDE_COLOR = 'var(--manual-accent-muted)'
const GUIDE_OPACITY = 0.93
// Safe space `s` = height of the wordmark letters, detected in the logo image. Without a row
// of letters (an icon, for example) it is 15% of the smaller side of the visible logo.
const FALLBACK_RATIO = 0.15
// The diagram never touches the edge of its box.
const PADDING = 20

// Cap height of a letter in a font, as a fraction of the font size (measured on a canvas).
function useCapRatio(letter, font) {
  const [ratio, setRatio] = useState(0.727) // Inter
  const spec = `${font.italic ? 'italic ' : ''}${font.weight} 100px ${font.fontFamily}`
  useEffect(() => {
    let alive = true
    const measure = () => {
      const context = document.createElement('canvas').getContext('2d')
      context.font = spec
      const ascent = context.measureText(letter).actualBoundingBoxAscent
      // A failed measure (font not ready) keeps the Inter cap height.
      if (alive && ascent / 100 > 0.3 && ascent / 100 < 1.2) setRatio(ascent / 100)
    }
    if (document.fonts && document.fonts.load) {
      document.fonts.load(spec, letter).then(measure, measure)
    } else {
      measure()
    }
    return () => {
      alive = false
    }
  }, [spec, letter, font.ready])
  return ratio
}

// Measures the logo for the diagram. The bounds come from the pixels rendered at the exact size
// the logo is drawn (alpha > 8), and the size is reduced until the whole diagram (the outer
// rectangle included) fits the box with its padding, measuring again at every size. The letter
// height `s` comes from the high resolution analysis of the file (the main wordmark row).
// Returns { image: { width, height }, inner: { x, y, width, height } (pixels of the image), s }.
async function measureDiagram(file, area) {
  const base = await visibleBounds(file)
  const availWidth = BOX.width - 2 * PADDING
  const availHeight = BOX.height - 2 * PADDING
  // The logo is contained in its area, never stretched.
  const drawn = Math.min(area[0], area[1] * base.ratio)
  let width = Math.max(1, Math.round(drawn))
  let height = Math.max(1, Math.round(drawn / base.ratio))
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const bounds = await measureLogo(file, width, height)
    const inner = { x: bounds.x0, y: bounds.y0, width: bounds.x1 - bounds.x0, height: bounds.y1 - bounds.y0 }
    const s =
      base.letterHeight !== null
        ? base.letterHeight * height
        : FALLBACK_RATIO * Math.min(inner.width, inner.height)
    const need = Math.min(1, availWidth / (inner.width + 2 * s), availHeight / (inner.height + 2 * s))
    if (need >= 0.999 || attempt === 4 || width <= 1 || height <= 1) return { image: { width, height }, inner, s }
    width = Math.max(1, Math.floor(width * need))
    height = Math.max(1, Math.floor(height * need))
  }
  return null
}

// The logo with its safe space: inner rectangle exactly on the visible pixels of the logo,
// outer rectangle expanded by `s` on all sides, the reference letter in each gap and a crossed
// square of s x s in each corner. Drawn as SVG, so it scales with its box; centered in the box.
export default function SafeSpaceDiagram({ file, identity, letter, area }) {
  const url = useObjectUrl(file)
  const [model, setModel] = useState(null)
  useEffect(() => {
    let alive = true
    setModel(null)
    measureDiagram(file, area).then((value) => alive && setModel(value))
    return () => {
      alive = false
    }
  }, [file, area])

  const principalFont = identity.tipografia.find((font) => font.type === 'principal')
  const preview = useFontPreview(principalFont || null, principalFont ? principalFont.selectedWeights : null)
  const font = principalFont
    ? preview
    : { fontFamily: 'Inter, sans-serif', weight: 700, italic: false, ready: true }
  const capRatio = useCapRatio(letter, font)

  if (!url || !model) return <svg className="manual-safe" viewBox={`0 0 ${BOX.width} ${BOX.height}`} />

  // The diagram is centered in the box: the logo is placed so that the outer rectangle is.
  const { s } = model
  const outerWidth = model.inner.width + 2 * s
  const outerHeight = model.inner.height + 2 * s
  const originX = (BOX.width - outerWidth) / 2 + s - model.inner.x
  const originY = (BOX.height - outerHeight) / 2 + s - model.inner.y
  const image = { x: originX, y: originY, width: model.image.width, height: model.image.height }
  const inner = { x: originX + model.inner.x, y: originY + model.inner.y, width: model.inner.width, height: model.inner.height }
  const outer = { x: inner.x - s, y: inner.y - s, width: outerWidth, height: outerHeight }
  const innerRight = inner.x + inner.width
  const innerBottom = inner.y + inner.height
  const outerRight = outer.x + outer.width
  const outerBottom = outer.y + outer.height
  const cx = inner.x + inner.width / 2
  const cy = inner.y + inner.height / 2
  // The reference letters have the height of the gap between the two lines (s, minus the 1px line).
  const letterHeight = Math.max(1, s - 1)
  const fontSize = letterHeight / capRatio

  const letterAt = (x, y, rotate) => (
    <text
      x={x}
      y={y + letterHeight / 2}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      textAnchor="middle"
      fontFamily={font.fontFamily}
      fontWeight={font.weight}
      fontStyle={font.italic ? 'italic' : 'normal'}
      fontSize={fontSize}
      style={{ fill: GUIDE_COLOR, fillOpacity: GUIDE_OPACITY }}
    >
      {letter}
    </text>
  )

  const corners = [
    [outer.x, outer.y],
    [innerRight, outer.y],
    [outer.x, innerBottom],
    [innerRight, innerBottom],
  ]

  return (
    <svg className="manual-safe" viewBox={`0 0 ${BOX.width} ${BOX.height}`} role="img" aria-label="Safe space">
      <g>
      <image href={url} x={image.x} y={image.y} width={image.width} height={image.height} preserveAspectRatio="xMidYMid meet" />
      <g fill="none" strokeWidth="1" style={{ stroke: GUIDE_COLOR, strokeOpacity: GUIDE_OPACITY }}>
        <rect x={outer.x} y={outer.y} width={outer.width} height={outer.height} />
        <rect x={inner.x} y={inner.y} width={inner.width} height={inner.height} />
        {corners.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width={s} height={s} />
            <line x1={x} y1={y} x2={x + s} y2={y + s} />
            <line x1={x + s} y1={y} x2={x} y2={y + s} />
          </g>
        ))}
      </g>
      {letterAt(cx, outer.y + s / 2, 0)}
      {letterAt(cx, innerBottom + s / 2, 0)}
      {letterAt(outer.x + s / 2, cy, -90)}
      {letterAt(innerRight + s / 2, cy, 90)}
      </g>
    </svg>
  )
}
