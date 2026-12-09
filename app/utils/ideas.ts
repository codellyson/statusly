import type { PostState, StyleId } from './render'
import { paletteOf } from './palettes'

// Ready-made posts for the Ideas gallery: one tap loads them into the editor to remix.
const RAW: [string, StyleId, string, string, PostState['size'], number][] = [
  ['Good things take time.', 'poster', 'Peach', 'archivo', 'story', 3],
  ['Soft life loading…', 'marker', 'Blush', 'dmserif', 'square', 11],
  ['NEW DROP FRIDAY', 'bold', 'Ember', 'bebas', 'story', 7],
  ['Be the energy you want to attract.', 'quote', 'Velvet', 'playfair', 'square', 4],
  ['Less scrolling, more living.', 'echo', 'Night gold', 'inter', 'story', 5],
  ['Protect your peace.', 'card', 'Sage', 'grotesk', 'square', 9],
  ['Keep moving.', 'motion', 'Deep sea', 'archivo', 'square', 2],
  ['Sunday reset.', 'mesh', 'Lilac', 'lora', 'story', 23],
  ['We are open this Saturday!', 'accent', 'Butter', 'archivo', 'square', 31],
  ['Proud of how far you’ve come.', 'grain', 'Dusk', 'lora', 'story', 27],
  ['Coffee first.', 'card', 'Espresso', 'dmserif', 'square', 8],
  ['Happy birthday, Tolu! 🎉', 'pattern', 'Citrus', 'caveat', 'square', 14],
  ['Slow progress is still progress.', 'quote', 'Sand', 'dmserif', 'story', 19],
  ['DREAM BIG. START SMALL.', 'bold', 'Lagoon', 'bebas', 'square', 6],
  ['Thank you for 1,000 customers 💛', 'glass', 'Aurora', 'grotesk', 'square', 42],
  ['Closed for the holidays. Back Jan 3.', 'poster', 'Pine', 'inter', 'square', 12],
]

export const IDEAS: Partial<PostState>[] = RAW.map(([text, style, palette, font, size, seed]) =>
  ({ text, style, font, size, seed, colors: [...paletteOf(palette).colors] }))
