import { contrast, fitText, luminance, pickTextColor } from './text'
import { fontOf } from './palettes'

export type StyleId = 'mesh' | 'grain' | 'pattern' | 'glass' | 'accent' | 'poster' | 'bold' | 'marker' | 'card' | 'quote' | 'echo' | 'motion'
export const STYLES: { id: StyleId, label: string }[] = [
  { id: 'mesh', label: 'Mesh' },
  { id: 'grain', label: 'Grain' },
  { id: 'pattern', label: 'Pattern' },
  { id: 'glass', label: 'Glass' },
  { id: 'accent', label: 'Shape' },
  { id: 'poster', label: 'Poster' },
  { id: 'bold', label: 'Bold' },
  { id: 'marker', label: 'Marker' },
  { id: 'card', label: 'Card' },
  { id: 'quote', label: 'Quote' },
  { id: 'echo', label: 'Echo' },
  { id: 'motion', label: 'Motion' },
]

export const SIZES = { square: [1080, 1080], story: [1080, 1920] } as const

export interface PostState {
  text: string
  style: StyleId
  colors: string[]
  seed: number
  font: string
  size: keyof typeof SIZES
  align: CanvasTextAlign
  textColor: string // 'auto' or #hex
  grain: boolean
}

type Ctx = CanvasRenderingContext2D
type Rand = () => number

// mulberry32: same seed always gives the same background, so favourites redraw exactly.
function rng(seed: number): Rand {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T>(r: Rand, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

function mesh(ctx: Ctx, w: number, h: number, c: string[], r: Rand) {
  ctx.fillStyle = c[0]!
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 7; i++) {
    const x = r() * w, y = r() * h, rad = (0.5 + r() * 0.6) * Math.max(w, h)
    const col = c[1 + (i % 3)]!
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, rgba(col, 0.8))
    g.addColorStop(0.5, rgba(col, 0.35))
    g.addColorStop(1, rgba(col, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  // milky highlight: gives the soft, creamy look of studio mesh gradients
  const x = r() * w, y = r() * h * 0.6, rad = Math.max(w, h) * 0.55
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
  g.addColorStop(0, 'rgba(255,255,255,0.22)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function linear(ctx: Ctx, w: number, h: number, c: string[], r: Rand) {
  const a = r() * Math.PI * 2, d = Math.hypot(w, h) / 2
  const dx = Math.cos(a) * d, dy = Math.sin(a) * d
  const g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy)
  g.addColorStop(0, c[1]!)
  g.addColorStop(0.55, c[2]!)
  g.addColorStop(1, c[3]!)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function grain(ctx: Ctx, w: number, h: number, amount: number, r: Rand) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const t = tile.getContext('2d')!
  const img = t.createImageData(256, 256)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() * 255
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  t.putImageData(img, 0, 0)
  ctx.save()
  ctx.globalAlpha = amount
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function pattern(ctx: Ctx, w: number, h: number, c: string[], r: Rand) {
  ctx.fillStyle = c[0]!
  ctx.fillRect(0, 0, w, h)
  const kind = pick(r, ['dots', 'grid', 'waves', 'stripes', 'confetti'] as const)
  const s = w / (9 + Math.floor(r() * 10))
  ctx.save()
  if (kind === 'dots') {
    for (let row = 0, y = s / 2; y < h + s; row++, y += s)
      for (let x = (row % 2) * s / 2; x < w + s; x += s) {
        ctx.fillStyle = c[1 + ((row + Math.round(x / s)) % 3)]!
        ctx.beginPath(); ctx.arc(x, y, s * 0.16, 0, Math.PI * 2); ctx.fill()
      }
  }
  else if (kind === 'grid') {
    ctx.strokeStyle = rgba(c[1]!, 0.5); ctx.lineWidth = Math.max(2, s * 0.04)
    for (let x = 0; x <= w; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
    for (let y = 0; y <= h; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
  }
  else if (kind === 'waves') {
    ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'
    for (let i = 0, y = 0; y < h + s; i++, y += s) {
      ctx.strokeStyle = c[1 + (i % 3)]!
      ctx.beginPath()
      for (let x = -10; x <= w + 10; x += 8) ctx.lineTo(x, y + Math.sin(x / s * 2) * s * 0.25)
      ctx.stroke()
    }
  }
  else if (kind === 'stripes') {
    ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI / 4)
    const d = Math.hypot(w, h)
    for (let i = 0, x = -d; x < d; i++, x += s) { ctx.fillStyle = rgba(c[1 + (i % 3)]!, 0.8); ctx.fillRect(x, -d, s / 2, d * 2) }
  }
  else {
    for (let i = 0; i < 140; i++) {
      ctx.save()
      ctx.translate(r() * w, r() * h); ctx.rotate(r() * Math.PI)
      ctx.fillStyle = c[1 + (i % 3)]!
      ctx.fillRect(-s * 0.25, -s * 0.08, s * 0.5, s * 0.16)
      ctx.restore()
    }
  }
  ctx.restore()
}

function accent(ctx: Ctx, w: number, h: number, c: string[], r: Rand) {
  ctx.fillStyle = c[0]!
  ctx.fillRect(0, 0, w, h)
  const m = Math.min(w, h)
  const shape = pick(r, ['circle', 'ring', 'band', 'half', 'pair'] as const)
  ctx.save()
  if (shape === 'circle') {
    ctx.fillStyle = c[1]!
    ctx.beginPath(); ctx.arc(w * (0.75 + r() * 0.2), h * (0.1 + r() * 0.2), m * 0.45, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = c[2]!
    ctx.beginPath(); ctx.arc(w * 0.1, h * 0.92, m * 0.22, 0, Math.PI * 2); ctx.fill()
  }
  else if (shape === 'ring') {
    ctx.strokeStyle = c[1]!; ctx.lineWidth = m * 0.07
    ctx.beginPath(); ctx.arc(w / 2, h / 2, m * 0.42, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = rgba(c[2]!, 0.6); ctx.lineWidth = m * 0.02
    ctx.beginPath(); ctx.arc(w / 2, h / 2, m * 0.49, 0, Math.PI * 2); ctx.stroke()
  }
  else if (shape === 'band') {
    ctx.translate(w / 2, h / 2); ctx.rotate(-0.35 + r() * 0.2)
    ctx.fillStyle = c[1]!; ctx.fillRect(-w, -m * 0.2, w * 2, m * 0.4)
    ctx.fillStyle = c[2]!; ctx.fillRect(-w, m * 0.24, w * 2, m * 0.05)
  }
  else if (shape === 'half') {
    ctx.fillStyle = c[1]!
    ctx.beginPath(); ctx.arc(w / 2, h, w * 0.32, Math.PI, 0); ctx.fill()
    ctx.fillStyle = c[2]!
    ctx.beginPath(); ctx.arc(w / 2, 0, w * 0.2, 0, Math.PI); ctx.fill()
  }
  else {
    ctx.globalAlpha = 0.9
    ctx.fillStyle = c[1]!; ctx.beginPath(); ctx.arc(w * 0.3, h * 0.35, m * 0.32, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = c[3]!; ctx.beginPath(); ctx.arc(w * 0.7, h * 0.65, m * 0.32, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// Frosted card without ctx.filter (Safari lacks it): shrink the background, stretch it back = blur.
function glassPanel(ctx: Ctx, x: number, y: number, pw: number, ph: number, radius: number) {
  const { width: w, height: h } = ctx.canvas
  const small = document.createElement('canvas')
  small.width = Math.ceil(w / 28); small.height = Math.ceil(h / 28)
  const s = small.getContext('2d')!
  s.imageSmoothingQuality = 'high'
  s.drawImage(ctx.canvas, 0, 0, small.width, small.height)
  ctx.save()
  ctx.beginPath(); ctx.roundRect(x, y, pw, ph, radius); ctx.clip()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, w, h)
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(x, y, pw, ph)
  ctx.restore()
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.roundRect(x, y, pw, ph, radius); ctx.stroke()
}

// Typographic layouts after Pinterest quote posters: paper, big type, small print details.
const lumOf = (hex: string) => { const n = parseInt(hex.slice(1), 16); return luminance(n >> 16, (n >> 8) & 255, n & 255) }
const isDark = (hex: string) => lumOf(hex) < 0.2
function vivid(c: string[]) {
  const sat = (hex: string) => { const n = parseInt(hex.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255]; return Math.max(...v) - Math.min(...v) }
  return c.slice(1).reduce((a, b) => (sat(b) > sat(a) ? b : a))
}
function paper(ctx: Ctx, w: number, h: number, c: string[]) {
  ctx.fillStyle = isDark(c[0]!) ? c[0]! : '#f1ebe1'
  ctx.fillRect(0, 0, w, h)
}
// hairline rules and tiny caps in the corners, like a printed poster
function printDetails(ctx: Ctx, w: number, h: number, ink: string, dot: string, seed: number) {
  const m = w * 0.08, small = Math.round(w * 0.02)
  ctx.save()
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(2, w * 0.002)
  ctx.beginPath(); ctx.moveTo(m, m * 1.5); ctx.lineTo(w - m, m * 1.5); ctx.moveTo(m, h - m * 1.5); ctx.lineTo(w - m, h - m * 1.5); ctx.stroke()
  ctx.font = `800 ${small}px "Inter", sans-serif`
  ctx.letterSpacing = `${small * 0.2}px`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(`N° ${String(seed % 1000).padStart(3, '0')}`, m, m * 1.5 - small * 0.8)
  ctx.textAlign = 'right'
  ctx.fillText('WORDS TO KEEP', w - m, h - m * 1.5 + small * 1.8)
  ctx.globalAlpha = 1
  ctx.fillStyle = dot
  ctx.beginPath(); ctx.arc(w - m - w * 0.05, h - m * 1.5 - w * 0.09, w * 0.045, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function sampleLuminance(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const d = ctx.getImageData(Math.max(0, x), Math.max(0, y), Math.max(1, w), Math.max(1, h)).data
  const out: number[] = []
  for (let i = 0; i < d.length; i += 4 * 16) out.push(luminance(d[i]!, d[i + 1]!, d[i + 2]!))
  return out
}

export function render(canvas: HTMLCanvasElement, s: PostState) {
  const [w, h] = SIZES[s.size]
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const r = rng(s.seed)
  const glass = s.style === 'glass'
  const f = fontOf(s.font)
  const family = `"${f.family}", system-ui, sans-serif`
  const story = s.size === 'story'
  // poster and bold: uppercase, tight leading, anchored to the top like a printed poster
  const base = s.style === 'poster' ? { pad: 0.08, lh: 0.95, maxH: story ? 0.55 : 0.5, max: 0.3, upper: true, topAt: 0.2 }
    : s.style === 'bold' ? { pad: 0.07, lh: 0.92, maxH: story ? 0.7 : 0.74, max: 0.35, upper: true, topAt: 0.07 }
      : s.style === 'marker' ? { pad: 0.12, lh: 1.4, maxH: story ? 0.5 : 0.6, max: 0.11, upper: false, topAt: 0 }
        : s.style === 'card' ? { pad: 0.24, lh: 1.15, maxH: story ? 0.4 : 0.48, max: 0.09, upper: true, topAt: 0 }
          : s.style === 'quote' ? { pad: 0.12, lh: 1.25, maxH: story ? 0.42 : 0.46, max: 0.1, upper: false, topAt: 0 }
            : s.style === 'echo' || s.style === 'motion' ? { pad: 0.09, lh: 0.95, maxH: story ? 0.4 : 0.44, max: 0.17, upper: true, topAt: 0 }
        : { pad: glass ? 0.16 : 0.1, lh: 1.2, maxH: story ? 0.5 : 0.62, max: 0.13, upper: false, topAt: 0 }
  // long posts: a wall of tight capitals is unreadable, so drop to sentence case, open the leading, give more room
  const dense = s.text.length > 120
  const L = !dense ? base : {
    ...base,
    upper: false,
    lh: Math.max(base.lh, 1.3),
    pad: Math.min(base.pad, s.style === 'card' ? 0.15 : 0.1),
    maxH: s.style === 'poster' ? (story ? 0.6 : 0.56) : Math.max(base.maxH, story ? 0.6 : 0.7),
  }
  const lineHeight = L.lh
  const text = (L.upper ? s.text.toUpperCase() : s.text).trim() || ' '

  // layout first: the glass card wraps the text block
  const pad = w * L.pad
  const maxW = w - pad * 2
  ctx.font = `${f.weight} 100px ${family}`
  const measure = (t: string) => ctx.measureText(t).width
  // never so big that one word has to break across lines
  const longest = Math.max(...text.split(/\s+/).map(measure), 1)
  const fit = fitText(measure, text, maxW, h * L.maxH, { max: Math.max(w * 0.03, Math.min(w * L.max, maxW * 100 / longest)), min: w * 0.03, lineHeight })
  const blockH = fit.lines.length * fit.size * lineHeight
  // quote: text sits a little low to leave room for the big quote mark above it
  const top = L.topAt ? w * L.topAt : (h - blockH) / 2 + (s.style === 'quote' ? w * 0.09 : 0)

  if (s.style === 'poster' || s.style === 'marker' || s.style === 'card' || s.style === 'quote') paper(ctx, w, h, s.colors)
  else if (s.style === 'echo' || s.style === 'motion') { ctx.fillStyle = s.colors[0]!; ctx.fillRect(0, 0, w, h) }
  else if (s.style === 'bold') { ctx.fillStyle = vivid(s.colors); ctx.fillRect(0, 0, w, h) }
  else if (s.style === 'mesh' || glass) mesh(ctx, w, h, s.colors, r)
  else if (s.style === 'grain') linear(ctx, w, h, s.colors, r)
  else if (s.style === 'pattern') pattern(ctx, w, h, s.colors, r)
  else accent(ctx, w, h, s.colors, r)

  if (s.style === 'grain') grain(ctx, w, h, 0.22, r)
  else if (s.grain) grain(ctx, w, h, 0.12, r)

  if (glass) glassPanel(ctx, w * 0.09, top - w * 0.08, w * 0.82, blockH + w * 0.16, w * 0.05)
  // card: a flat block of colour on paper, the text printed inside it
  if (s.style === 'card') {
    // tall block like a print card, never shorter than 0.62w
    const ch = Math.max(blockH + w * 0.16, w * 0.62)
    ctx.fillStyle = vivid(s.colors)
    ctx.fillRect(pad - w * 0.06, top + blockH / 2 - ch / 2, maxW + w * 0.12, ch)
  }

  // Contrast: 4.5:1 for normal text, 3:1 once it is large, checked on nearly all of the area behind the words.
  const need = fit.size < w * 0.07 ? 4.5 : 3
  const lums = () => sampleLuminance(ctx, pad, top, maxW, blockH)
  const reads = (c: string, ls: number[]) => ls.filter(l => contrast(lumOf(c), l) < need).length <= ls.length * 0.08
  let samples = lums(), auto = pickTextColor(samples)
  // patterns always cross the letters, shapes only sometimes: either way a plate in the base colour goes behind the words
  if (s.style === 'pattern' || (s.style === 'accent' && !reads(auto.color, samples))) {
    // hug the widest line, not the whole text column
    const m = fit.size * 0.6, tw = Math.max(...fit.lines.map(l => measure(l))) * fit.size / 100
    const px = s.align === 'left' ? pad : s.align === 'right' ? w - pad - tw : (w - tw) / 2
    // base colour, lifted a touch so the plate reads as a label and not a bite out of the shapes
    ctx.beginPath(); ctx.roundRect(px - m, top - m * 0.7, tw + m * 2, blockH + m * 1.4, m)
    ctx.fillStyle = rgba(s.colors[0]!, 0.94); ctx.fill()
    ctx.fillStyle = isDark(s.colors[0]!) ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)'; ctx.fill()
    samples = lums(); auto = pickTextColor(samples)
  }
  // gradients: veil the whole post a step at a time, darker under white text, lighter under black
  for (let i = 0; i < 6 && !reads(auto.color, samples); i++) {
    ctx.fillStyle = auto.color === '#ffffff' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)'
    ctx.fillRect(0, 0, w, h)
    samples = lums(); auto = pickTextColor(samples)
  }
  let color = s.textColor === 'auto' ? auto.color : s.textColor
  let shadow = s.textColor === 'auto' && !reads(auto.color, samples)
  // flat paper and colour fields never need a shadow
  if (L.upper || s.style === 'marker' || s.style === 'quote') shadow = false
  if (s.style === 'poster') printDetails(ctx, w, h, color, vivid(s.colors), s.seed)

  ctx.save()
  ctx.font = `${f.weight} ${fit.size}px ${family}`
  const x = s.align === 'left' ? pad : s.align === 'right' ? w - pad : w / 2
  const lineY = (i: number) => top + (i + 0.5) * fit.size * lineHeight
  if (s.style === 'marker') {
    // highlighter stroke behind the last line, slightly tilted like a real pen
    const last = fit.lines.length - 1, lw = ctx.measureText(fit.lines[last]!).width
    const lx = s.align === 'left' ? x : s.align === 'right' ? x - lw : x - lw / 2
    // on dark paper light text would sit on a light band, so the band drops below it as an underline
    const dark = isDark(s.colors[0]!)
    ctx.save()
    ctx.translate(lx + lw / 2, lineY(last) + fit.size * (dark ? 0.42 : 0.12)); ctx.rotate(-0.015)
    ctx.fillStyle = rgba(vivid(s.colors), dark ? 0.9 : 0.7)
    const bh = fit.size * (dark ? 0.16 : 0.56)
    ctx.beginPath(); ctx.roundRect(-lw / 2 - fit.size * 0.15, -bh / 2, lw + fit.size * 0.3, bh, bh / 2); ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.textAlign = s.align
  ctx.textBaseline = 'middle'
  if (s.style === 'quote') {
    ctx.save()
    ctx.font = `700 ${w * 0.42}px "Playfair Display", serif`
    // pale palettes vanish on cream paper, so the mark falls back to the text colour
    const mark = vivid(s.colors)
    ctx.fillStyle = contrast(lumOf(mark), lumOf(isDark(s.colors[0]!) ? s.colors[0]! : '#f1ebe1')) < 1.6 ? color : mark
    ctx.textBaseline = 'alphabetic'
    ctx.fillText('“', x, top + w * 0.14)
    ctx.restore()
  }
  // echo: faded copies of the block stacked above and below; motion: a smear trailing to the left
  const ghost = (dx: number, dy: number, a: number) => {
    ctx.globalAlpha = a
    fit.lines.forEach((line, i) => ctx.fillText(line, x + dx, lineY(i) + dy))
    ctx.globalAlpha = 1
  }
  if (s.style === 'echo' && !dense) for (const k of [-2, -1, 1, 2]) ghost(0, k * (blockH + fit.size * 0.1), k * k === 1 ? 0.22 : 0.09)
  if (s.style === 'echo' && dense) {
    // long text: only the first line echoes upward and the last line downward
    const step = fit.size * lineHeight, last = fit.lines.length - 1
    for (const k of [1, 2, 3]) {
      ctx.globalAlpha = 0.24 / k
      ctx.fillText(fit.lines[0]!, x, lineY(0) - k * step)
      ctx.fillText(fit.lines[last]!, x, lineY(last) + k * step)
    }
    ctx.globalAlpha = 1
  }
  const smear = dense ? 5 : 12
  if (s.style === 'motion') for (let j = smear; j >= 1; j--) ghost(-j * fit.size * 0.05, 0, (dense ? 0.03 : 0.05) + (smear - j) * 0.012)
  if (shadow) {
    ctx.shadowColor = color === '#ffffff' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.6)'
    ctx.shadowBlur = fit.size * 0.35
  }
  fit.lines.forEach((line, i) => ctx.fillText(line, x, lineY(i)))
  ctx.restore()
  // what the text was drawn with, so callers and tests can check contrast
  return { color, shadow, size: fit.size, box: { x: pad, y: top, w: maxW, h: blockH } }
}
